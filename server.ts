import { serveStatic } from '@hono/bun'
import { type Context, Hono, type MiddlewareHandler } from 'hono'
import { deleteCookie, getCookie } from 'hono/cookie'
import { secureHeaders } from 'hono/secure-headers'
import { serverActions } from './server/generated/server-actions.generated'
import { requestLoggerMiddleware } from './server/middleware/logger.middleware'
import { prepareActionResponse } from './server/utils/action-response'
import { verifyEd25519 } from './server/utils/auth.utils'
import { invalidateSessionCache, verifyBackendSession } from './server/utils/auth-session'
import { backendFetch } from './server/utils/backend-client'
import { showBanner } from './server/utils/banner'
import { getExtraConnectSources, getInlineScriptHashes } from './server/utils/csp'
import { deserializeData } from './server/utils/deserialize.utils'
import { getTokenExpiration } from './server/utils/jwt'
import { logger } from './server/utils/logger'
import { nbaseRefresh, refreshTokenCookieName } from './server/utils/nbase-backend'
import { requestContextMiddleware, type ServerEnv } from './server/utils/request-context'
import { accessTokenCookieName, accessTokenCookieOptions } from './server/utils/session-cookie'
import { requiresActionSignature } from './shared/core/action-signature'
import { endpoints } from './shared/endpoints'
import { fileActionNames } from './shared/generated/file-actions.generated'

type ServerActionHandler = (input?: unknown, request?: Request) => Promise<unknown>

export const app = new Hono<ServerEnv>()

const isProduction = process.env.NODE_ENV === 'production'
const forceSignActions = process.env.VITE_SIGN_ACTION === 'true'
const bodySizeMb = Number.parseInt(process.env.HONO_MAX_BODY_SIZE || '32', 10)

const staticMimes: Record<string, string> = {
  css: 'text/css; charset=utf-8',
  html: 'text/html; charset=utf-8',
  ico: 'image/vnd.microsoft.icon',
  js: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8',
  map: 'application/json; charset=utf-8',
  png: 'image/png',
  svg: 'image/svg+xml',
  txt: 'text/plain; charset=utf-8',
  webmanifest: 'application/manifest+json',
}

const inlineScriptHashes = isProduction ? getInlineScriptHashes() : []

app.use('*', requestContextMiddleware)
app.use('*', requestLoggerMiddleware)
app.use(
  '*',
  secureHeaders({
    referrerPolicy: 'strict-origin-when-cross-origin',
    removePoweredBy: true,
    xContentTypeOptions: 'nosniff',
    xFrameOptions: 'SAMEORIGIN',
    strictTransportSecurity: isProduction ? 'max-age=31536000; includeSubDomains' : undefined,
    contentSecurityPolicy: isProduction
      ? {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          scriptSrc: ["'self'", ...inlineScriptHashes],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          fontSrc: ["'self'"],
          connectSrc: ["'self'", ...getExtraConnectSources()],
          workerSrc: ["'self'"],
          frameSrc: ["'self'", 'blob:'],
          manifestSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'self'"],
          formAction: ["'self'"],
        }
      : undefined,
  })
)

// SameSite=Lax no cubre subdominios hermanos ni formularios `text/plain`: exigir JSON obliga al navegador
// a un preflight CORS que el BFF no autoriza, y `Sec-Fetch-Site` descarta lo que no venga del propio origen.
const rejectCrossSiteWrites: MiddlewareHandler = async (context, next) => {
  if (context.req.method === 'GET' || context.req.method === 'HEAD') {
    return next()
  }

  const fetchSite = context.req.header('sec-fetch-site')
  const contentType = context.req.header('content-type') ?? ''

  if ((fetchSite && fetchSite !== 'same-origin') || !/^application\/json\b/i.test(contentType)) {
    return context.json({ status: 'error', message: 'Petición rechazada' }, 403)
  }

  return next()
}

app.use('/api/*', rejectCrossSiteWrites)
app.use(`${endpoints.actions.call}/*`, rejectCrossSiteWrites)

// 5xx, 408 o 429 son fallos transitorios: la sesión sigue vigente y el cliente reintenta más tarde.
function isRejectedRefresh(status: number) {
  return status >= 400 && status < 500 && status !== 408 && status !== 429
}

app.onError((error, context) => {
  logger.error(error, {
    method: context.req.method,
    path: context.req.path,
  })
  return context.json(
    {
      status: 'error',
      message: isProduction ? 'Internal server error' : error.message || 'Internal server error',
    },
    500
  )
})

app.post('/api/auth/clear-cookie', context => {
  const token = getCookie(context, accessTokenCookieName)
  if (token) {
    invalidateSessionCache(token)
  }

  deleteCookie(context, accessTokenCookieName, accessTokenCookieOptions)
  deleteCookie(context, refreshTokenCookieName, accessTokenCookieOptions)
  return context.json({ status: 'success' })
})

app.get('/api/auth/verify', async context => {
  const token = getCookie(context, accessTokenCookieName)
  // El cliente no lee las cookies HttpOnly: sin cookie de refresco no intenta renovar la sesión (un visitante anónimo).
  const canRefresh = Boolean(getCookie(context, refreshTokenCookieName))
  if (!token) {
    return context.json({ isAuthenticated: false, canRefresh })
  }

  const session = await verifyBackendSession(token)
  if (session.status === 'unavailable') {
    return context.json({ isAuthenticated: false, canRefresh, message: 'El servicio de autenticación no está disponible' }, 503)
  }

  if (session.status === 'invalid') {
    deleteCookie(context, accessTokenCookieName, accessTokenCookieOptions)
    return context.json({ isAuthenticated: false, canRefresh })
  }

  return context.json({
    isAuthenticated: true,
    user: session.user,
    expiresAt: getTokenExpiration(token),
  })
})

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// El backend decide el acceso: la imagen propia o cualquiera con `users:read`.
app.get('/api/users/:id/:image{photo|cover}', async context => {
  const token = getCookie(context, accessTokenCookieName)
  const id = context.req.param('id')
  if (!token) return context.body(null, 401)
  if (!uuidPattern.test(id)) return context.body(null, 404)

  const init = { headers: { authorization: `Bearer ${token}` } }
  const response =
    context.req.param('image') === 'cover'
      ? await backendFetch({ method: 'GET', path: '/users/{id}/cover', params: { id } }, init)
      : await backendFetch({ method: 'GET', path: '/users/{id}/photo', params: { id } }, init)
  if (!response.ok) return context.body(null, response.status === 401 || response.status === 403 ? response.status : 404)

  return context.body(await response.arrayBuffer(), 200, {
    'Content-Type': response.headers.get('content-type') ?? 'image/webp',
    'Cache-Control': 'private, max-age=86400',
  })
})

app.post('/api/auth/refresh-token', async context => {
  const currentAccessToken = getCookie(context, accessTokenCookieName)
  const result = await nbaseRefresh(context.req.raw)

  if (!result.ok) {
    if (!isRejectedRefresh(result.status)) {
      return context.json({ status: 'error', message: result.message }, 503)
    }

    deleteCookie(context, accessTokenCookieName, accessTokenCookieOptions)
    deleteCookie(context, refreshTokenCookieName, accessTokenCookieOptions)
    return context.json({ status: 'error', message: result.message }, result.status === 403 ? 403 : 401)
  }

  if (currentAccessToken) {
    invalidateSessionCache(currentAccessToken)
  }
  for (const header of result.value.setCookieHeaders) {
    context.header('Set-Cookie', header, { append: true })
  }
  return context.json({ status: 'success', newExp: getTokenExpiration(result.value.accessToken), user: result.value.user })
})

app.post(`${endpoints.actions.call}/:actionName`, async context => {
  const actionName = context.req.param('actionName')
  const bodyText = await context.req.text()

  if (requiresActionSignature(forceSignActions, new URL(context.req.url).hostname)) {
    const isValidRequest = await verifyEd25519(context.req.raw, bodyText, actionName)
    if (!isValidRequest) {
      return context.json({ status: 'error', message: 'Petición rechazada' }, 401)
    }
  }

  let rawBody: unknown = {}

  if (bodyText) {
    try {
      rawBody = JSON.parse(bodyText)
    } catch {
      return context.json({ status: 'error', message: 'JSON inválido' }, 400)
    }
  }

  const actionRegistry = serverActions as Record<string, ServerActionHandler>
  // Solo propiedades propias: `constructor` o `toString` vienen de Object.prototype y no son acciones.
  const action = Object.hasOwn(actionRegistry, actionName) ? actionRegistry[actionName] : undefined

  if (typeof action !== 'function') {
    return context.json({ status: 'error', message: `Acción "${actionName}" no encontrada` }, 404)
  }

  const body = await deserializeData(rawBody)
  const result = await action(body, context.req.raw)
  const response = prepareActionResponse(result, fileActionNames.has(actionName) ? 'file' : 'json')

  for (const header of response.cookies) {
    context.header('Set-Cookie', header, { append: true })
  }

  context.status(response.status as Parameters<typeof context.status>[0])
  if (response.file) {
    for (const [name, value] of Object.entries(response.file.headers)) context.header(name, value)
    return context.body(response.file.body)
  }
  return context.json(response.body)
})

if (isProduction) {
  // Los nombres de /assets y workbox llevan hash: el contenido nunca cambia bajo la misma URL.
  const cacheForever = (_path: string, context: Context) => {
    context.header('Cache-Control', 'public, max-age=31536000, immutable')
  }
  const revalidateAlways = (_path: string, context: Context) => {
    context.header('Cache-Control', 'no-cache')
  }

  app.use(
    '/assets/*',
    serveStatic({
      root: './dist',
      mimes: staticMimes,
      precompressed: true,
      onFound: cacheForever,
    })
  )

  app.use(
    '/favicon.ico',
    serveStatic({
      path: './dist/favicon.ico',
      mimes: staticMimes,
      precompressed: true,
      onFound: revalidateAlways,
    })
  )
  app.use(
    '/manifest.webmanifest',
    serveStatic({
      path: './dist/manifest.webmanifest',
      mimes: staticMimes,
      precompressed: true,
      onFound: revalidateAlways,
    })
  )
  app.use(
    '/robots.txt',
    serveStatic({
      path: './dist/robots.txt',
      mimes: staticMimes,
      precompressed: true,
      onFound: revalidateAlways,
    })
  )

  // El service worker se sirve desde la raíz para que su scope cubra toda la aplicación.
  app.use(
    '/sw.js',
    serveStatic({
      path: './dist/sw.js',
      mimes: staticMimes,
      precompressed: true,
      onFound: revalidateAlways,
    })
  )
  app.use(
    '/registerSW.js',
    serveStatic({
      path: './dist/registerSW.js',
      mimes: staticMimes,
      precompressed: true,
      onFound: revalidateAlways,
    })
  )
  app.use(
    '/workbox-*',
    serveStatic({
      root: './dist',
      mimes: staticMimes,
      precompressed: true,
      onFound: cacheForever,
    })
  )

  app.get(
    '*',
    serveStatic({
      path: './dist/index.html',
      mimes: staticMimes,
      precompressed: true,
      onFound: revalidateAlways,
    })
  )
}

showBanner()

const serverPort = Number.parseInt(process.env.SERVER_PORT || '7311', 10)

export default {
  port: serverPort,
  fetch(request: Request, server: { requestIP(request: Request): { address: string } | null }) {
    return app.fetch(request, { peerAddress: server.requestIP(request)?.address })
  },
  maxRequestBodySize: bodySizeMb * 1024 * 1024,
}
