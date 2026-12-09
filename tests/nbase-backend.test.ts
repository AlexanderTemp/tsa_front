import { afterEach, describe, expect, mock, test } from 'bun:test'
import { nbaseCompleteCiudadania, nbaseFetchProfile, nbaseLogin, nbaseRefresh, nbaseStartCiudadania } from '../server/utils/nbase-backend'

const originalFetch = globalThis.fetch

function jwt(expiresInSeconds: number) {
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expiresInSeconds })).toString('base64url')
  return `header.${payload}.signature`
}

const session = {
  user: {
    id: 'u1',
    email: 'juan@example.com',
    givenNames: 'Juan',
    firstSurname: 'Pérez',
    secondSurname: null,
    documentType: 'CI',
    documentNumber: '1234567-1A',
    birthDate: '1990-02-01',
    ciudadaniaLinked: true,
    hasPassword: false,
    hasPhoto: true,
    photoUpdatedAt: '2026-10-01T00:00:00.000Z',
    hasCover: false,
    coverUpdatedAt: null,
    createdAt: '2026-01-15T12:00:00.000Z',
    isActive: true,
    roles: [
      { id: 'r1', code: 'USUARIO', name: 'Usuario' },
      { id: 'r2', code: 'TECNICO', name: 'Técnico' },
    ],
  },
  activeRole: { id: 'r2', code: 'TECNICO', name: 'Técnico' },
  permissions: ['parameters:manage'],
}

type FakeResponse = { status?: number; body?: unknown; headers?: Record<string, string>; setCookie?: string[] }

function mockFetch(handler: (url: URL, init: RequestInit) => FakeResponse) {
  const fn = mock((input: string | URL, init?: RequestInit) => {
    const { status = 200, body, headers = {}, setCookie = [] } = handler(new URL(input.toString()), init ?? {})
    return Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      headers: { get: (name: string) => headers[name.toLowerCase()] ?? null, getSetCookie: () => setCookie },
      text: () => Promise.resolve(body === undefined ? '' : JSON.stringify(body)),
    })
  })
  globalThis.fetch = fn as unknown as typeof fetch
  return fn
}

const requestWithCookie = (cookie: string) =>
  ({ headers: { get: (name: string) => (name.toLowerCase() === 'cookie' ? cookie : null) } }) as unknown as Request

const authBody = (): FakeResponse => ({
  body: { ...session, tokens: { accessToken: jwt(900), refreshToken: jwt(3600) } },
})

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('nbase backend adapter', () => {
  test('returns the session user with its active role and permissions and stores both tokens in cookies', async () => {
    mockFetch(authBody)

    const result = await nbaseLogin('juan@example.com', 'Strong123!')

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.user).toEqual({ ...session.user, activeRole: session.activeRole, permissions: session.permissions })
    expect(JSON.stringify(result.value.user)).not.toContain('refreshToken')
    expect(result.value.setCookieHeaders.map(cookie => cookie.split('=')[0])).toEqual(['adas-3-token', 'adas-3-refresh'])
    expect(result.value.setCookieHeaders.every(cookie => cookie.includes('HttpOnly'))).toBe(true)
  })

  test('joins validation messages returned by the backend', async () => {
    mockFetch(() => ({ status: 400, body: { statusCode: 400, message: ['email must be an email'] } }))

    const result = await nbaseLogin('juan', 'x')

    expect(result).toEqual({ ok: false, status: 400, message: 'email must be an email' })
  })

  test('refreshes with the refresh token kept in the BFF cookie', async () => {
    const fetchMock = mockFetch(authBody)

    const result = await nbaseRefresh(requestWithCookie('adas-3-refresh=stored-refresh'))

    expect(result.ok).toBe(true)
    const [, init] = fetchMock.mock.calls[0] as [URL, RequestInit]
    expect(JSON.parse(init.body as string)).toEqual({ refreshToken: 'stored-refresh' })
  })

  test('treats 401 on profile verification as an invalid session', async () => {
    mockFetch(() => ({ status: 401, body: { statusCode: 401 } }))

    expect(await nbaseFetchProfile(jwt(900))).toEqual({ status: 'invalid' })
  })

  test('re-issues the backend login transaction as a frontend cookie and forwards it on the callback', async () => {
    const fetchMock = mockFetch(url =>
      url.pathname.endsWith('/auth/ciudadania/login')
        ? {
            status: 302,
            headers: { location: 'https://proveedor.example/auth?state=s' },
            setCookie: ['ciudadania_tx=signed-transaction; Path=/api/v1/auth/ciudadania; HttpOnly; SameSite=Lax'],
          }
        : authBody()
    )

    const start = await nbaseStartCiudadania()
    expect(start.ok).toBe(true)
    if (!start.ok) return
    expect(start.value.url).toBe('https://proveedor.example/auth?state=s')
    const [transactionCookie = ''] = start.value.setCookieHeaders
    expect(transactionCookie).toStartWith('adas-3-ciudadania-tx=signed-transaction')
    expect(transactionCookie).toContain('Path=/')

    const complete = await nbaseCompleteCiudadania(requestWithCookie('adas-3-ciudadania-tx=signed-transaction'), {
      code: 'abc',
      state: 's',
      iss: undefined,
    })

    expect(complete.ok).toBe(true)
    const [callbackUrl, init] = fetchMock.mock.calls[1] as [URL, RequestInit]
    expect(callbackUrl.searchParams.get('code')).toBe('abc')
    expect(new Headers(init.headers).get('cookie')).toBe('ciudadania_tx=signed-transaction')
  })

  test('asks to start again when the transaction cookie expired', async () => {
    const result = await nbaseCompleteCiudadania(requestWithCookie(''), { code: 'abc', state: 's' })

    expect(result.ok).toBe(false)
  })
})
