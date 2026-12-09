import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { loadGroups, loadOptions } from '../../server/actions/core/parameters.actions'
import { invalidateSessionCache } from '../../server/utils/auth-session'
import { accessTokenCookieName } from '../../server/utils/session-cookie'
import { parameterActionContracts } from '../../shared/contracts/parameters.contracts'
import { createSessionResponse, createTestJwt, testUser } from './test-auth-data'

const originalFetch = globalThis.fetch
const originalBackendBaseUrl = process.env.BACKEND_BASE_URL
const backendBaseUrl = 'http://nbase.test/api/v1'
const readerRole = { id: 'role-reader', code: 'LECTOR', name: 'Lector' }
const readerSession = { ...testUser, activeRole: readerRole, roles: [readerRole], permissions: [] }

beforeEach(() => {
  process.env.BACKEND_BASE_URL = backendBaseUrl
  invalidateSessionCache()
})

afterEach(() => {
  globalThis.fetch = originalFetch
  if (originalBackendBaseUrl === undefined) delete process.env.BACKEND_BASE_URL
  else process.env.BACKEND_BASE_URL = originalBackendBaseUrl
  invalidateSessionCache()
})

function createRequest() {
  const cookie = `${accessTokenCookieName}=${createTestJwt()}`

  return {
    headers: {
      get(name: string) {
        return name.toLowerCase() === 'cookie' ? cookie : null
      },
    },
  } as Request
}

function installFetch(optionResponse: (url: URL) => Response | Promise<Response>) {
  const paths: string[] = []
  const fetchMock = mock((input: RequestInfo | URL, _init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    paths.push(url.pathname)

    if (url.pathname.endsWith('/auth/me')) {
      return Promise.resolve(createSessionResponse(readerSession))
    }

    return Promise.resolve(optionResponse(url))
  })
  globalThis.fetch = fetchMock as unknown as typeof fetch
  return { fetchMock, paths }
}

describe('parameter options action', () => {
  test('declares a protected action without admin roles or permissions', () => {
    expect(parameterActionContracts.loadOptions).toMatchObject({
      access: 'protected',
      name: 'parameters.loadOptions',
    })
    expect(parameterActionContracts.loadOptions).not.toHaveProperty('allowedRoles')
    expect(parameterActionContracts.loadOptions).not.toHaveProperty('permissions')
  })

  test('requires a session and does not call the backend without one', async () => {
    const fetchMock = mock(() => Promise.resolve(new Response(null, { status: 200 })))
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const result = await loadOptions({ group: 'ESTADO-CIVIL' }, new Request('http://localhost/action'))

    expect(result).toMatchObject({ status: 'error', code: 401 })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('allows a signed-in user without permissions, normalizes the group, and preserves backend order', async () => {
    const options = [
      { code: 'CASADO', name: 'Casado', description: null },
      { code: 'SOLTERO', name: 'Soltero', description: 'Sin vínculo matrimonial.' },
    ]
    const { fetchMock, paths } = installFetch(() => Response.json(options))

    const result = await loadOptions({ group: '  estado-civil  ' }, createRequest())

    expect(result).toEqual({
      status: 'success',
      message: 'Opciones cargadas correctamente.',
      data: options,
    })
    expect(paths).toEqual(['/api/v1/auth/me', '/api/v1/parameters/groups/ESTADO-CIVIL'])
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(new Headers(fetchMock.mock.calls[1]?.[1]?.headers).get('authorization')).toStartWith('Bearer ')
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('GET')
  })

  test('rejects an invalid group after authentication without requesting options', async () => {
    const { fetchMock, paths } = installFetch(() => Response.json([]))

    const result = await loadOptions({ group: 'estado civil' }, createRequest())

    expect(result).toMatchObject({ status: 'error', code: 400 })
    expect(paths).toEqual(['/api/v1/auth/me'])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test('preserves backend status and message', async () => {
    installFetch(() => Response.json({ message: 'El grupo no está disponible.' }, { status: 403 }))

    const result = await loadOptions({ group: 'ESTADO-CIVIL' }, createRequest())

    expect(result).toEqual({ status: 'error', code: 403, message: 'El grupo no está disponible.' })
  })

  test('rejects a malformed option array as a bad backend response', async () => {
    installFetch(() => Response.json([{ code: 'SIN-DESCRIPCION', name: 'Incompleto' }]))

    const result = await loadOptions({ group: 'ESTADO-CIVIL' }, createRequest())

    expect(result).toMatchObject({ status: 'error', code: 502 })
    expect(result.message).toContain('Respuesta inválida del backend')
  })
})

describe('parameter groups action', () => {
  test('declares a protected action without admin roles or permissions', () => {
    expect(parameterActionContracts.loadGroups).toMatchObject({
      access: 'protected',
      name: 'parameters.loadGroups',
    })
    expect(parameterActionContracts.loadGroups).not.toHaveProperty('allowedRoles')
    expect(parameterActionContracts.loadGroups).not.toHaveProperty('permissions')
    expect(parameterActionContracts.loadGroups).not.toHaveProperty('inputSchema')
  })

  test('requires a session and does not call the backend without one', async () => {
    const fetchMock = mock(() => Promise.resolve(new Response(null, { status: 200 })))
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const result = await loadGroups(undefined, new Request('http://localhost/action'))

    expect(result).toMatchObject({ status: 'error', code: 401 })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('allows a signed-in reader without permissions and preserves backend order', async () => {
    const groups = [{ group: 'ESTADO-CIVIL' }, { group: 'TIPO-DOCUMENTO' }]
    const { fetchMock, paths } = installFetch(() => Response.json(groups))

    const result = await loadGroups(undefined, createRequest())

    expect(result).toEqual({
      status: 'success',
      message: 'Grupos cargados correctamente.',
      data: groups,
    })
    expect(paths).toEqual(['/api/v1/auth/me', '/api/v1/parameters/groups'])
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(new Headers(fetchMock.mock.calls[1]?.[1]?.headers).get('authorization')).toStartWith('Bearer ')
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('GET')
  })

  test('preserves backend status and message', async () => {
    installFetch(() => Response.json({ message: 'No se pudieron cargar los grupos.' }, { status: 403 }))

    const result = await loadGroups(undefined, createRequest())

    expect(result).toEqual({ status: 'error', code: 403, message: 'No se pudieron cargar los grupos.' })
  })

  test('rejects a malformed group array as a bad backend response', async () => {
    installFetch(() => Response.json([{ group: 'grupo inválido' }]))

    const result = await loadGroups(undefined, createRequest())

    expect(result).toMatchObject({ status: 'error', code: 502 })
    expect(result.message).toContain('Respuesta inválida del backend')
  })
})
