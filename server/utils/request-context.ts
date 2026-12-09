import { AsyncLocalStorage } from 'node:async_hooks'
import { randomUUID } from 'node:crypto'
import type { MiddlewareHandler } from 'hono'

// biome-ignore lint/style/useNamingConvention: nombre que exige Hono.
export type ServerEnv = { Bindings: { peerAddress?: string } }

type RequestContext = {
  forwardedFor?: string
  requestId: string
  userAgent?: string
}

const storage = new AsyncLocalStorage<RequestContext>()
const requestIdPattern = /^[\w.:-]{1,128}$/

function resolveRequestId(incoming: string | undefined) {
  return incoming && requestIdPattern.test(incoming) ? incoming : randomUUID()
}

/**
 * El BFF actúa como un proxy más de la cadena (Kong → Ingress → BFF): agrega su par a `X-Forwarded-For`
 * y el backend decide en qué saltos confiar (`TRUST_PROXY`). El BFF no interpreta la IP del cliente.
 */
export const requestContextMiddleware: MiddlewareHandler<ServerEnv> = (context, next) => {
  const forwardedFor = [context.req.header('x-forwarded-for'), context.env?.peerAddress].filter(Boolean).join(', ')

  return storage.run(
    {
      forwardedFor: forwardedFor || undefined,
      requestId: resolveRequestId(context.req.header('x-request-id')),
      userAgent: context.req.header('user-agent'),
    },
    next
  )
}

export function currentRequestId() {
  return storage.getStore()?.requestId
}

export function forwardingHeaders(): Record<string, string> {
  const context = storage.getStore()
  if (!context) return {}

  const headers: Record<string, string> = { 'x-request-id': context.requestId }
  if (context.forwardedFor) headers['x-forwarded-for'] = context.forwardedFor
  if (context.userAgent) headers['user-agent'] = context.userAgent
  return headers
}
