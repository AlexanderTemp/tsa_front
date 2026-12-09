import { afterAll, afterEach, beforeAll, describe, expect, mock, test } from 'bun:test'
import { app } from '../../server'
import { invalidateSessionCache } from '../../server/utils/auth-session'
import { refreshTokenCookieName } from '../../server/utils/nbase-backend'
import { accessTokenCookieName } from '../../server/utils/session-cookie'
import { createTestJwt, testUser } from './test-auth-data'

const originalFetch = globalThis.fetch
const domHeaders = globalThis.Headers
const domResponse = globalThis.Response

// happy-dom (preload de los tests) descarta en Request y Response las cabeceras que el navegador prohíbe a los
// scripts: Cookie, Sec-Fetch-Site y Set-Cookie. Las rutas se prueban con las clases nativas de Bun.
beforeAll(async () => {
  const nativeResponse = await Bun.fetch('data:text/plain,')
  globalThis.Response = nativeResponse.constructor as typeof Response
  globalThis.Headers = nativeResponse.headers.constructor as typeof Headers
})

afterAll(() => {
  globalThis.Headers = domHeaders
  globalThis.Response = domResponse
})

afterEach(() => {
  globalThis.fetch = originalFetch
  invalidateSessionCache()
})

function post(path: string, init: { body?: string; headers?: Record<string, string> } = {}) {
  const body = init.body ?? '{}'
  const request = {
    method: 'POST',
    url: `http://localhost${path}`,
    headers: new Headers({ 'content-type': 'application/json', 'sec-fetch-site': 'same-origin', ...init.headers }),
    text: () => Promise.resolve(body),
  }
  return app.fetch(request as unknown as Request)
}

function mockBackend(status: number, body: unknown = {}) {
  const fetchMock = mock((_input: string | URL | Request, _init?: RequestInit) =>
    Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      headers: { get: () => null, getSetCookie: () => [] },
      text: () => Promise.resolve(JSON.stringify(body)),
    } as unknown as Response)
  )
  globalThis.fetch = fetchMock as unknown as typeof fetch
  return fetchMock
}

describe('POST /call/:actionName', () => {
  test('no resuelve propiedades heredadas de Object.prototype como acciones', async () => {
    const response = await post('/call/constructor', {
      body: JSON.stringify({ setCookieHeaders: `${accessTokenCookieName}=atacante; Path=/` }),
    })

    expect(response.status).toBe(404)
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  test('rechaza cuerpos que no son JSON, como los de un formulario text/plain', async () => {
    const response = await post('/call/auth.logout', { headers: { 'content-type': 'text/plain' } })

    expect(response.status).toBe(403)
  })

  test('rechaza peticiones de otro sitio u otro subdominio', async () => {
    for (const fetchSite of ['cross-site', 'same-site']) {
      const response = await post('/call/auth.logout', { headers: { 'sec-fetch-site': fetchSite } })
      expect({ fetchSite, status: response.status }).toEqual({ fetchSite, status: 403 })
    }
  })
})

describe('auth.loginCiudadania', () => {
  test('rechaza un callback sin code ni state antes de llamar al backend', async () => {
    const fetchMock = mockBackend(200)

    const response = await post('/call/auth.loginCiudadania', { body: 'null' })

    expect(response.status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('auth.logout', () => {
  test('con el access token vencido revoca el refresh token y borra las cookies', async () => {
    const fetchMock = mockBackend(200, {})

    const response = await post('/call/auth.logout', {
      headers: { cookie: `${accessTokenCookieName}=${createTestJwt(1)}; ${refreshTokenCookieName}=refresh-1` },
    })

    expect(response.status).toBe(200)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/auth/logout')
    expect(response.headers.getSetCookie().join('\n')).toContain(`${accessTokenCookieName}=;`)
    expect(response.headers.getSetCookie().join('\n')).toContain(`${refreshTokenCookieName}=;`)
  })
})

describe('POST /api/auth/refresh-token', () => {
  const sessionCookies = { cookie: `${accessTokenCookieName}=${createTestJwt()}; ${refreshTokenCookieName}=refresh-1` }

  test('devuelve el usuario y la expiración de la sesión renovada', async () => {
    const expiresAt = Math.floor(Date.now() / 1000) + 1200
    const accessToken = createTestJwt(expiresAt)
    const refreshToken = createTestJwt(expiresAt + 7200)
    const { activeRole, permissions, ...user } = testUser
    const fetchMock = mockBackend(200, { user, activeRole, permissions, tokens: { accessToken, refreshToken } })

    const response = await post('/api/auth/refresh-token', { headers: sessionCookies })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'success', user: testUser, newExp: expiresAt })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ refreshToken: 'refresh-1' })
    expect(response.headers.getSetCookie().join('\n')).toContain(`${accessTokenCookieName}=${accessToken}`)
    expect(response.headers.getSetCookie().join('\n')).toContain(`${refreshTokenCookieName}=${refreshToken}`)
  })

  test('conserva las cookies si el backend no está disponible', async () => {
    mockBackend(500)

    const response = await post('/api/auth/refresh-token', { headers: sessionCookies })

    expect(response.status).toBe(503)
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  test('borra la cookie de sesión si el backend rechaza el refresh token', async () => {
    mockBackend(401, { message: 'Token inválido' })

    const response = await post('/api/auth/refresh-token', { headers: sessionCookies })

    expect(response.status).toBe(401)
    expect(response.headers.getSetCookie().join('\n')).toContain(`${accessTokenCookieName}=;`)
    expect(response.headers.getSetCookie().join('\n')).toContain(`${refreshTokenCookieName}=;`)
  })
})

describe('GET /api/auth/verify', () => {
  const get = (cookie?: string) =>
    app.fetch({
      method: 'GET',
      url: 'http://localhost/api/auth/verify',
      headers: new Headers(cookie ? { cookie } : {}),
    } as unknown as Request)

  test('indica si hay cookie de refresco para que el cliente no intente renovar sin ella', async () => {
    expect(await (await get()).json()).toEqual({ isAuthenticated: false, canRefresh: false })
    expect(await (await get(`${refreshTokenCookieName}=token-de-refresco`)).json()).toEqual({ isAuthenticated: false, canRefresh: true })
  })
})

describe('GET /api/users/:id/photo y /cover', () => {
  const get = (path: string, cookie?: string) =>
    app.fetch({ method: 'GET', url: `http://localhost${path}`, headers: new Headers(cookie ? { cookie } : {}) } as unknown as Request)
  const userId = '7b1f0c1e-0000-4000-8000-000000000001'

  test('reenvía la foto al backend con el access token de la cookie', async () => {
    const token = createTestJwt()
    const fetchMock = mock((_input: string | URL | Request, _init?: RequestInit) =>
      Promise.resolve(new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/webp' } }))
    )
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const response = await get(`/api/users/${userId}/photo`, `${accessTokenCookieName}=${token}`)

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/webp')
    expect(String(fetchMock.mock.calls[0]?.[0])).toEndWith(`/users/${userId}/photo`)
    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('authorization')).toBe(`Bearer ${token}`)
  })

  test('reenvía la portada al endpoint de portada', async () => {
    const fetchMock = mock((_input: string | URL | Request, _init?: RequestInit) =>
      Promise.resolve(new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/webp' } }))
    )
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const response = await get(`/api/users/${userId}/cover`, `${accessTokenCookieName}=${createTestJwt()}`)

    expect(response.status).toBe(200)
    expect(String(fetchMock.mock.calls[0]?.[0])).toEndWith(`/users/${userId}/cover`)
  })

  test('sin sesión o con un id que no es UUID no llama al backend', async () => {
    const fetchMock = mockBackend(200)

    expect((await get(`/api/users/${userId}/photo`)).status).toBe(401)
    expect((await get('/api/users/..%2Froles/photo', `${accessTokenCookieName}=${createTestJwt()}`)).status).toBe(404)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('cabeceras hacia el backend', () => {
  const login = (headers: Record<string, string>) =>
    app.fetch(
      {
        method: 'POST',
        url: 'http://localhost/call/auth.login',
        headers: new Headers({ 'content-type': 'application/json', 'sec-fetch-site': 'same-origin', ...headers }),
        text: () => Promise.resolve(JSON.stringify({ email: 'ana@example.com', password: 'Clave123!' })),
      } as unknown as Request,
      { peerAddress: '10.0.0.9' }
    )
  const sentHeaders = (fetchMock: ReturnType<typeof mockBackend>) => new Headers(fetchMock.mock.calls[0]?.[1]?.headers)

  test('agrega el par a X-Forwarded-For y reenvía el navegador y el id de la petición', async () => {
    const fetchMock = mockBackend(401, { message: 'Credenciales inválidas' })

    await login({ 'x-forwarded-for': '203.0.113.7, 10.0.0.2', 'user-agent': 'Navegador/1.0', 'x-request-id': 'kong-123' })

    const headers = sentHeaders(fetchMock)
    expect(headers.get('x-forwarded-for')).toBe('203.0.113.7, 10.0.0.2, 10.0.0.9')
    expect(headers.get('user-agent')).toBe('Navegador/1.0')
    expect(headers.get('x-request-id')).toBe('kong-123')
  })

  test('genera un id propio si el recibido no es seguro para los logs', async () => {
    const fetchMock = mockBackend(401, { message: 'Credenciales inválidas' })

    await login({ 'x-request-id': 'id con espacios; y=1' })

    expect(sentHeaders(fetchMock).get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/)
    expect(sentHeaders(fetchMock).get('x-forwarded-for')).toBe('10.0.0.9')
  })
})
