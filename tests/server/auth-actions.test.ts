import { afterEach, describe, expect, mock, test } from 'bun:test'
import { login, recoverPassword } from '../../server/actions/core/auth.actions'
import { prepareActionResponse } from '../../server/utils/action-response'
import { invalidateSessionCache } from '../../server/utils/auth-session'
import { createSessionResponse, createTestJwt, testUser } from './test-auth-data'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
  invalidateSessionCache()
})

// happy-dom filtra Set-Cookie de Headers, por eso la respuesta se simula a mano.
function createLoginResponse(accessToken: string, refreshToken: string) {
  const { activeRole, permissions, ...user } = testUser
  const body = JSON.stringify({ user, activeRole, permissions, tokens: { accessToken, refreshToken } })

  return {
    ok: true,
    status: 200,
    headers: { get: () => null, getSetCookie: () => [] },
    text: () => Promise.resolve(body),
  } as unknown as Response
}

describe('auth.login', () => {
  test('stores both tokens in HttpOnly cookies without returning them', async () => {
    const accessToken = createTestJwt()
    const refreshToken = createTestJwt(Math.floor(Date.now() / 1000) + 7200)
    const fetchMock = mock((_input: string | URL | Request, _init?: RequestInit) =>
      Promise.resolve(createLoginResponse(accessToken, refreshToken))
    )
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const response = prepareActionResponse(await login({ email: 'admin@example.com', password: 'Contraseña1!' }))
    const body = response.body as Record<string, unknown> & { data: Record<string, unknown> }

    expect(response.status).toBe(200)
    expect(JSON.stringify(body)).not.toContain(accessToken)
    expect(JSON.stringify(body)).not.toContain(refreshToken)
    expect(body.data).toEqual(testUser)
    expect(body.sessionExpiresAt).toBeNumber()
    expect(response.cookies.some(cookie => cookie.startsWith(`adas-3-token=${accessToken}`) && cookie.includes('HttpOnly'))).toBe(true)
    expect(response.cookies.some(cookie => cookie.startsWith(`adas-3-refresh=${refreshToken}`) && cookie.includes('HttpOnly'))).toBe(true)
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ email: 'admin@example.com', password: 'Contraseña1!' })
  })
})

describe('auth.recoverPassword', () => {
  const input = { oldPassword: 'Anterior1!', newPassword: 'Nueva123!', confirmPassword: 'Nueva123!' }
  const otherRole = { id: '7b1f0c1e-0000-4000-8000-000000000002', code: 'USUARIO', name: 'Usuario' }
  const request = {
    headers: { get: (name: string) => (name.toLowerCase() === 'cookie' ? `adas-3-token=${createTestJwt()}` : null) },
  } as Request

  function mockBackend(routes: Record<string, () => Response>) {
    const fetchMock = mock((input: string | URL | Request, _init?: RequestInit) => {
      const path = new URL(String(input)).pathname
      const route = Object.entries(routes).find(([suffix]) => path.endsWith(suffix))
      return Promise.resolve(route ? route[1]() : createSessionResponse())
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch
    return fetchMock
  }
  const calledPaths = (fetchMock: ReturnType<typeof mockBackend>) => fetchMock.mock.calls.map(([url]) => new URL(String(url)).pathname)

  test('abre una sesión nueva con la nueva contraseña, porque el backend revoca las anteriores', async () => {
    const accessToken = createTestJwt()
    const fetchMock = mockBackend({
      '/users/me/password': () => new Response(JSON.stringify({ success: true })),
      '/auth/login': () => createLoginResponse(accessToken, createTestJwt()),
    })

    const response = prepareActionResponse(await recoverPassword(input, request))

    expect(response.status).toBe(200)
    expect(response.cookies.some(cookie => cookie.startsWith(`adas-3-token=${accessToken}`))).toBe(true)
    expect(calledPaths(fetchMock)).not.toContain('/api/v1/auth/switch-role')
    const loginCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/auth/login'))
    expect(JSON.parse(String(loginCall?.[1]?.body))).toEqual({ email: testUser.email, password: 'Nueva123!' })
  })

  test('restaura el rol activo si el login abre la sesión con otro', async () => {
    const { activeRole: _activeRole, permissions, ...user } = testUser
    const fetchMock = mockBackend({
      '/users/me/password': () => new Response(JSON.stringify({ success: true })),
      '/auth/login': () =>
        new Response(
          JSON.stringify({
            user,
            activeRole: otherRole,
            permissions: [],
            tokens: { accessToken: createTestJwt(), refreshToken: 'refresh-nuevo' },
          })
        ),
      '/auth/switch-role': () => createLoginResponse(createTestJwt(), createTestJwt()),
    })

    const response = prepareActionResponse(await recoverPassword(input, request))

    expect(response.status).toBe(200)
    expect((response.body as { data: { permissions: string[] } }).data.permissions).toEqual(permissions)
    const switchCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/auth/switch-role'))
    expect(JSON.parse(String(switchCall?.[1]?.body))).toEqual({ refreshToken: 'refresh-nuevo', roleId: testUser.activeRole.id })
  })

  test('si no puede abrir la sesión nueva, borra las cookies y responde 401', async () => {
    mockBackend({
      '/users/me/password': () => new Response(JSON.stringify({ success: true })),
      '/auth/login': () => new Response(JSON.stringify({ message: 'Demasiadas solicitudes' }), { status: 429 }),
    })

    const response = prepareActionResponse(await recoverPassword(input, request))

    expect(response.status).toBe(401)
    expect(response.cookies.join('\n')).toContain('adas-3-token=;')
    expect(response.cookies.join('\n')).toContain('adas-3-refresh=;')
  })

  test('no toca la sesión si el backend rechaza la contraseña actual', async () => {
    const fetchMock = mockBackend({
      '/users/me/password': () => new Response(JSON.stringify({ message: 'La contraseña actual es incorrecta' }), { status: 400 }),
    })

    const response = prepareActionResponse(await recoverPassword(input, request))

    expect(response.status).toBe(400)
    expect(response.cookies).toEqual([])
    expect(calledPaths(fetchMock)).not.toContain('/api/v1/auth/login')
  })
})
