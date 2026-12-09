import { describe, expect, test } from 'bun:test'
import { type NbaseOperationScan, scanActionEndpoints, scanSource } from '../scripts/_shared/nbase-operations'

function scan(file: string, source: string) {
  const result: NbaseOperationScan = { operations: new Map(), problems: [] }
  scanSource(file, source, result)
  return result
}

describe('endpoints que usa el BFF', () => {
  test('toma método y ruta literales de cada llamada al backend', () => {
    const result = scan(
      'server/services/demo.service.ts',
      `nbaseRequest(token, { method: 'GET', path: '/users/{id}', params: { id } }, schema)
       backendRequest({ method: 'POST', path: '/auth/login', body })
       backendFetch({ method: 'PUT', path: '/users/me/photo' }, { body })`
    )

    expect([...result.operations.keys()]).toEqual(['GET /api/v1/users/{id}', 'POST /api/v1/auth/login', 'PUT /api/v1/users/me/photo'])
    expect(result.problems).toEqual([])
  })

  test('una ruta que no es literal no se puede verificar y se informa', () => {
    const result = scan('server/services/demo.service.ts', 'const path = "/users"\nnbaseRequest(token, { method: "GET", path })')

    expect(result.operations.size).toBe(0)
    expect(result.problems).toEqual([
      expect.objectContaining({ file: 'server/services/demo.service.ts', line: 2, message: expect.stringContaining('literales') }),
    ])
  })

  test('los wrappers que reenvían el endpoint no cuentan como llamadas propias', () => {
    const result = scan('server/utils/nbase-client.ts', 'backendRequest({ ...request, headers })')

    expect(result.problems).toEqual([])
  })

  test('asocia a cada action, por su clave del contrato, los endpoints que llama en su cuerpo', () => {
    const endpoints = scanActionEndpoints(
      'server/actions/demo/demo.actions.ts',
      `export const listRoles = protectedAction(contracts.listRoles, async (_input, token) =>
         toActionResult(await nbaseRequest(token, { method: 'GET', path: '/roles' }), 'Listo.'))
       export const saveRoleAction = protectedAction(contracts.saveRole, async (input, token) =>
         toActionResult(await saveRole(token, input), 'Guardado.'))
       const helper = () => nbaseRequest(token, { method: 'GET', path: '/users' })`
    )

    expect([...endpoints]).toEqual([
      ['listRoles', ['GET /roles']],
      ['saveRole', []],
    ])
  })
})
