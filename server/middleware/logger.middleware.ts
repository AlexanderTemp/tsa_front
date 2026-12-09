import type { MiddlewareHandler } from 'hono'
import { logger } from '../utils/logger'
import { currentRequestId } from '../utils/request-context'

const ignoredRequestPaths = new Set(['/favicon.ico', '/manifest.webmanifest', '/robots.txt'])
const ignoredStaticExtensions = new Set([
  '.br',
  '.css',
  '.gz',
  '.ico',
  '.js',
  '.json',
  '.map',
  '.mjs',
  '.png',
  '.svg',
  '.txt',
  '.wasm',
  '.webmanifest',
  '.webp',
])

function getPathExtension(path: string) {
  const lastSegment = path.split('/').pop() || ''
  const dotIndex = lastSegment.lastIndexOf('.')

  return dotIndex === -1 ? '' : lastSegment.slice(dotIndex)
}

function shouldSkipSuccessfulRequestLog(path: string, status: number) {
  if (status >= 400) {
    return false
  }

  if (ignoredRequestPaths.has(path)) {
    return true
  }

  if (path.startsWith('/assets/') || path.startsWith('/.well-known/')) {
    return true
  }

  return ignoredStaticExtensions.has(getPathExtension(path))
}

export const requestLoggerMiddleware: MiddlewareHandler = async (context, next) => {
  const startedAt = performance.now()

  try {
    await next()
  } catch (error) {
    const durationMs = Math.round(performance.now() - startedAt)

    logger['response-error'](`${context.req.method} ${context.req.path}`, {
      durationMs,
      error: error instanceof Error ? error.message : String(error),
      method: context.req.method,
      path: context.req.path,
      requestId: currentRequestId(),
      status: context.res.status || 500,
    })

    throw error
  }

  const durationMs = Math.round(performance.now() - startedAt)
  const status = context.res.status

  if (shouldSkipSuccessfulRequestLog(context.req.path, status)) {
    return
  }

  // Sin query string: el callback de Ciudadanía Digital lleva `code` y `state` en la URL.
  logger.request(`${context.req.method} ${context.req.path}${status >= 400 ? ` ${status}` : ''}`, {
    durationMs,
    method: context.req.method,
    path: context.req.path,
    requestId: currentRequestId(),
    status,
  })
}
