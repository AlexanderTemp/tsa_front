import { logBackendRequest } from './logger'
import type { NbaseEndpoint, NbasePath } from './nbase-api'
import { forwardingHeaders } from './request-context'

const DEFAULT_BACKEND_BASE_URL = 'http://localhost:7320/api/v1'
// Menor que los 30 s del cliente para dejar tiempo al BFF de responder al fallo del backend.
const BACKEND_TIMEOUT_MS = 10_000

export type BackendRequestOptions<Path extends NbasePath> = NbaseEndpoint<Path> & {
  body?: unknown
  headers?: HeadersInit
  query?: Record<string, string | undefined>
  redirect?: RequestRedirect
}

export type BackendResponse<T> = {
  ok: boolean
  status: number
  headers: Headers
  data: T | null
  text: string
}

export function getBackendBaseUrl() {
  return process.env.BACKEND_BASE_URL || DEFAULT_BACKEND_BASE_URL
}

function fillPathParams<Path extends NbasePath>({ params, path }: NbaseEndpoint<Path>) {
  const values = (params ?? {}) as Record<string, string | undefined>

  return path.replace(/\{(\w+)\}/g, (_match, name: string) => {
    const value = values[name]
    // `.` y `..` no se codifican y la URL los resolvería como segmentos: `/users/..` apuntaría a otro recurso.
    if (!value || value === '.' || value === '..') {
      throw new Error(`Valor inválido para el parámetro "${name}" de ${path}.`)
    }
    return encodeURIComponent(value)
  })
}

function toBackendUrl(path: string, query?: Record<string, string | undefined>) {
  const baseUrl = getBackendBaseUrl()
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  const url = new URL(path.slice(1), normalizedBase)

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (typeof value === 'string' && value.length > 0) {
        url.searchParams.set(key, value)
      }
    }
  }

  return url
}

/** Petición con un cuerpo que no es JSON (multipart) o una respuesta binaria; la respuesta se lee aparte. */
export function backendFetch<Path extends NbasePath>(
  endpoint: NbaseEndpoint<Path>,
  init: { body?: BodyInit; headers?: Record<string, string>; timeoutMs?: number } = {}
) {
  const path = fillPathParams(endpoint)
  logBackendRequest(endpoint.method, path)
  return fetch(toBackendUrl(path), {
    method: endpoint.method,
    headers: { ...forwardingHeaders(), ...init.headers },
    body: init.body,
    signal: AbortSignal.timeout(init.timeoutMs ?? BACKEND_TIMEOUT_MS),
  })
}

export async function backendRequest<Path extends NbasePath>(options: BackendRequestOptions<Path>): Promise<BackendResponse<unknown>> {
  const { body, headers, method, query, redirect = 'follow' } = options
  const requestHeaders = new Headers(forwardingHeaders())
  new Headers(headers).forEach((value, key) => {
    requestHeaders.set(key, value)
  })
  let requestBody: BodyInit | undefined

  if (body !== undefined) {
    requestHeaders.set('content-type', 'application/json')
    requestBody = JSON.stringify(body)
  }

  const path = fillPathParams(options)
  logBackendRequest(method, path, query)
  const response = await fetch(toBackendUrl(path, query), {
    method,
    headers: requestHeaders,
    body: requestBody,
    redirect,
    signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
  })

  const text = await response.text()
  let data: unknown = null

  if (text.length > 0) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  return {
    ok: response.ok,
    status: response.status,
    headers: response.headers,
    data,
    text,
  }
}
