import { afterEach, describe, expect, mock, test } from 'bun:test'
import { nbaseRequest } from '../server/utils/nbase-client'

const originalFetch = globalThis.fetch

function mockFetch() {
  const fetchMock = mock((_input: string | URL | Request, _init?: RequestInit) =>
    Promise.resolve({ ok: true, status: 204, headers: new Headers(), text: () => Promise.resolve('') } as unknown as Response)
  )
  globalThis.fetch = fetchMock as unknown as typeof fetch
  return fetchMock
}

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('endpoints tipados de NBase', () => {
  test('reemplaza los parámetros de la ruta con su valor codificado', async () => {
    const fetchMock = mockFetch()

    await nbaseRequest('token', { method: 'DELETE', path: '/users/{id}', params: { id: 'a/b c' } })

    expect(String(fetchMock.mock.calls[0]?.[0])).toEndWith('/users/a%2Fb%20c')
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('DELETE')
  })

  test('rechaza valores que la URL resolvería como otro segmento', async () => {
    const fetchMock = mockFetch()

    await expect(nbaseRequest('token', { method: 'DELETE', path: '/users/{id}', params: { id: '..' } })).rejects.toThrow(
      'Valor inválido para el parámetro "id"'
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

// Verificación de tipos: `bun run check:types` falla si alguna de estas llamadas deja de ser un error.
export function invalidEndpoints() {
  // @ts-expect-error ruta que no existe en el contrato
  nbaseRequest('token', { method: 'GET', path: '/productos' })
  // @ts-expect-error método que la ruta no define
  nbaseRequest('token', { method: 'PUT', path: '/users/{id}', params: { id: '1' } })
  // @ts-expect-error falta el parámetro de la ruta
  nbaseRequest('token', { method: 'GET', path: '/users/{id}' })
  // @ts-expect-error la ruta lleva el prefijo de la API, que ya incluye BACKEND_BASE_URL
  nbaseRequest('token', { method: 'GET', path: '/api/v1/users' })
}
