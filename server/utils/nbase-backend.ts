import { generateCookie } from 'hono/cookie'
import { parse } from 'hono/utils/cookie'
import { z } from 'zod'
import type { SessionUser } from '../../shared/core/types/auth.types'
import { GENERIC_ERROR_MESSAGE } from '../../shared/messages/common'
import { type BackendResponse, backendRequest } from './backend-client'
import { getTokenExpiration } from './jwt'
import { type NbaseSchema, nbaseResponse } from './nbase-api'
import { accessTokenCookieOptions, createAccessTokenCookie, createClearAccessTokenCookie } from './session-cookie'

export const refreshTokenCookieName = process.env.COOKIE_REFRESH_TOKEN || 'adas-3-refresh'
const ciudadaniaTransactionCookieName = 'adas-3-ciudadania-tx'
const BACKEND_TRANSACTION_COOKIE = 'ciudadania_tx'
const CIUDADANIA_TRANSACTION_MAX_AGE_SECONDS = 600

const roleSummarySchema = z.object({ id: z.string(), code: z.string(), name: z.string() })

const sessionSchema = nbaseResponse(
  'SessionDto',
  z.object({
    user: z.object({
      id: z.string(),
      email: z.string(),
      givenNames: z.string().nullable(),
      firstSurname: z.string().nullable(),
      secondSurname: z.string().nullable(),
      documentType: z.string().nullable(),
      documentNumber: z.string().nullable(),
      birthDate: z.string().nullable(),
      ciudadaniaLinked: z.boolean(),
      hasPassword: z.boolean(),
      isActive: z.boolean(),
      hasPhoto: z.boolean(),
      photoUpdatedAt: z.string().nullable(),
      hasCover: z.boolean(),
      coverUpdatedAt: z.string().nullable(),
      createdAt: z.string(),
      roles: z.array(roleSummarySchema),
    }),
    activeRole: roleSummarySchema,
    permissions: z.array(z.string()),
  })
)

const logoutResponseSchema = nbaseResponse('LogoutResponseDto', z.object({ endSessionUrl: z.string().optional() }))
const tokensSchema = z.object({ accessToken: z.string(), refreshToken: z.string() })
const authResponseSchema = nbaseResponse('AuthResponseDto', sessionSchema.extend({ tokens: tokensSchema }))

type NbaseSession = z.infer<typeof sessionSchema>

export type NbaseResult<T> = { ok: true; value: T } | { ok: false; status: number; message: string }

function toSessionUser({ user, activeRole, permissions }: NbaseSession): SessionUser {
  return { ...user, activeRole, permissions }
}

export function errorFrom(status: number, data: unknown): { ok: false; status: number; message: string } {
  const message = (data as { message?: unknown } | null)?.message
  const text = Array.isArray(message) ? message.join('. ') : typeof message === 'string' ? message : GENERIC_ERROR_MESSAGE
  return { ok: false, status: status >= 400 && status < 500 ? status : 502, message: text }
}

function readCookie(request: Request | undefined, name: string) {
  const header = request?.headers.get('cookie')
  return header ? parse(header, name)[name] : undefined
}

function createRefreshTokenCookie(refreshToken: string) {
  const expiresAt = getTokenExpiration(refreshToken)
  const maxAge = expiresAt ? Math.max(expiresAt - Math.floor(Date.now() / 1000), 0) : undefined
  return generateCookie(refreshTokenCookieName, refreshToken, { ...accessTokenCookieOptions, maxAge })
}

export function createClearSessionCookies() {
  return [createClearAccessTokenCookie(), generateCookie(refreshTokenCookieName, '', { ...accessTokenCookieOptions, maxAge: 0 })]
}

export type NbaseSessionResult = {
  user: SessionUser
  accessToken: string
  setCookieHeaders: string[]
}

function toSessionResult(data: unknown, status: number): NbaseResult<NbaseSessionResult> {
  const parsed = authResponseSchema.safeParse(data)
  if (!parsed.success) {
    return { ok: false, status: 502, message: `Respuesta de sesión inválida del backend (HTTP ${status})` }
  }

  const { tokens } = parsed.data
  return {
    ok: true,
    value: {
      user: toSessionUser(parsed.data),
      accessToken: tokens.accessToken,
      setCookieHeaders: [createAccessTokenCookie(tokens.accessToken), createRefreshTokenCookie(tokens.refreshToken)],
    },
  }
}

function fromSessionResponse(response: BackendResponse<unknown>): NbaseResult<NbaseSessionResult> {
  return response.ok ? toSessionResult(response.data, response.status) : errorFrom(response.status, response.data)
}

export async function nbaseLogin(email: string, password: string) {
  return fromSessionResponse(
    await backendRequest({ method: 'POST', path: '/auth/login', body: { email, password } satisfies NbaseSchema<'LoginDto'> })
  )
}

async function switchRole(refreshToken: string, roleId: string) {
  return fromSessionResponse(
    await backendRequest({
      method: 'POST',
      path: '/auth/switch-role',
      body: { refreshToken, roleId } satisfies NbaseSchema<'SwitchRoleDto'>,
    })
  )
}

export async function nbaseRefresh(request: Request) {
  const refreshToken = readCookie(request, refreshTokenCookieName)
  if (!refreshToken) {
    return errorFrom(401, { message: 'Autenticación requerida' })
  }
  return fromSessionResponse(
    await backendRequest({ method: 'POST', path: '/auth/refresh', body: { refreshToken } satisfies NbaseSchema<'RefreshTokenDto'> })
  )
}

export async function nbaseSwitchRole(request: Request | undefined, roleId: string) {
  const refreshToken = readCookie(request, refreshTokenCookieName)
  if (!refreshToken) {
    return errorFrom(401, { message: 'Autenticación requerida' })
  }
  return switchRole(refreshToken, roleId)
}

/** Sesión nueva tras cambiar la contraseña: el backend revoca todas las sesiones, incluida la actual. */
export async function nbaseReopenSession(email: string, password: string, activeRoleId: string) {
  const response = await backendRequest({
    method: 'POST',
    path: '/auth/login',
    body: { email, password } satisfies NbaseSchema<'LoginDto'>,
  })
  if (!response.ok) return errorFrom(response.status, response.data)

  const parsed = authResponseSchema.safeParse(response.data)
  if (!parsed.success || parsed.data.activeRole.id === activeRoleId) return toSessionResult(response.data, response.status)

  return switchRole(parsed.data.tokens.refreshToken, activeRoleId)
}

export async function nbaseFetchProfile(
  accessToken: string
): Promise<{ status: 'authenticated'; user: SessionUser } | { status: 'invalid' } | { status: 'unavailable' }> {
  const response = await backendRequest({
    method: 'GET',
    path: '/auth/me',
    headers: { authorization: `Bearer ${accessToken}` },
  })

  if (response.status === 401 || response.status === 403) {
    return { status: 'invalid' }
  }

  const parsed = sessionSchema.safeParse(response.data)
  return response.ok && parsed.success ? { status: 'authenticated', user: toSessionUser(parsed.data) } : { status: 'unavailable' }
}

export async function nbaseLogout(request: Request | undefined): Promise<{ url?: string; setCookieHeaders: string[] }> {
  const refreshToken = readCookie(request, refreshTokenCookieName)
  let url: string | undefined

  if (refreshToken) {
    const response = await backendRequest({
      method: 'POST',
      path: '/auth/logout',
      body: { refreshToken } satisfies NbaseSchema<'LogoutDto'>,
    })
    const parsed = logoutResponseSchema.safeParse(response.data)
    url = response.ok && parsed.success ? parsed.data.endSessionUrl : undefined
  }

  return { url, setCookieHeaders: createClearSessionCookies() }
}

export async function nbaseChangePassword(accessToken: string, currentPassword: string, newPassword: string) {
  const response = await backendRequest({
    method: 'PATCH',
    path: '/users/me/password',
    body: { currentPassword, newPassword } satisfies NbaseSchema<'ChangePasswordDto'>,
    headers: { authorization: `Bearer ${accessToken}` },
  })
  return response.ok ? { ok: true as const, value: undefined } : errorFrom(response.status, response.data)
}

/**
 * Inicia el login con Ciudadanía desde el servidor: obtiene la URL de autorización y la cookie de
 * transacción (state, nonce, PKCE) del backend, y la reemite como cookie del frontend para el callback.
 */
export async function nbaseStartCiudadania(): Promise<NbaseResult<{ url: string; setCookieHeaders: string[] }>> {
  const response = await backendRequest({ method: 'GET', path: '/auth/ciudadania/login', redirect: 'manual' })
  const location = response.headers.get('location')
  const transaction = response.headers
    .getSetCookie()
    .map(header => parse(header, BACKEND_TRANSACTION_COOKIE)[BACKEND_TRANSACTION_COOKIE])
    .find(Boolean)

  if (response.status !== 302 || !location || !transaction) {
    return errorFrom(response.status, response.data)
  }

  return {
    ok: true,
    value: {
      url: location,
      setCookieHeaders: [
        generateCookie(ciudadaniaTransactionCookieName, transaction, {
          ...accessTokenCookieOptions,
          maxAge: CIUDADANIA_TRANSACTION_MAX_AGE_SECONDS,
        }),
      ],
    },
  }
}

export async function nbaseCompleteCiudadania(
  request: Request | undefined,
  callbackQuery: Record<string, string | undefined>
): Promise<NbaseResult<NbaseSessionResult>> {
  const transaction = readCookie(request, ciudadaniaTransactionCookieName)
  if (!transaction) {
    return errorFrom(401, { message: 'La sesión de ingreso con Ciudadanía expiró. Vuelva a intentarlo.' })
  }

  const response = await backendRequest({
    method: 'GET',
    path: '/auth/ciudadania/callback',
    query: callbackQuery,
    headers: { cookie: `${BACKEND_TRANSACTION_COOKIE}=${transaction}` },
  })

  const clearTransaction = generateCookie(ciudadaniaTransactionCookieName, '', { ...accessTokenCookieOptions, maxAge: 0 })
  const result = response.ok ? toSessionResult(response.data, response.status) : errorFrom(response.status, response.data)
  return result.ok
    ? { ok: true, value: { ...result.value, setCookieHeaders: [...result.value.setCookieHeaders, clearTransaction] } }
    : result
}
