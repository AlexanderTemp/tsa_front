import { describe, expect, test } from 'bun:test'
import path from 'node:path'
import { planGeneration } from '../scripts/_shared/generators/generation'
import { createWorkspace } from '../scripts/_shared/generators/workspace'
import {
  crudBodyFields,
  crudFormCompatibility,
  describeNbaseEndpoint,
  listNbaseEndpoints,
  readCrudResourceOfService,
  toZodSource,
} from '../scripts/_shared/nbase-endpoints'
import { contractFormFields } from '../scripts/_shared/nbase-form-fields'
import type { OpenApiDocument } from '../src/dev/contract-checker/core/openapi-contract'
import { suggestEndpointActionName } from '../src/dev/feature-builder/core/defaults'

const projectRoot = path.join(import.meta.dir, '..')

function planEndpointAction(name: string, endpoint: string, target = 'dashboard') {
  const workspace = createWorkspace(projectRoot)
  planGeneration(workspace, {
    blocks: [{ id: 'a', kind: 'action', options: { access: 'protected', endpoint, name, permissions: [], roles: [] } }],
    feature: null,
    target,
  })
  return new Map(workspace.changes().map(change => [change.path, change.content]))
}

describe('endpoints del contrato para generar actions', () => {
  test('ofrece los endpoints con sesión y JSON, y marca los que el BFF ya usa', () => {
    const endpoints = new Map(listNbaseEndpoints(projectRoot).map(endpoint => [endpoint.key, endpoint]))

    expect(endpoints.get('GET /roles/{id}')?.used).toBe(false)
    expect(endpoints.get('GET /users')?.used).toBe(true)
    expect(endpoints.has('POST /auth/login')).toBe(false)
    expect(endpoints.has('PUT /users/me/photo')).toBe(false)
    expect(endpoints.has('GET /users/{id}/photo')).toBe(false)
  })

  test('rechaza los endpoints que no existen o que una action no puede llamar', () => {
    const document = { openapi: '3.0.0', paths: { '/api/v1/auth/login': { post: { responses: {} } } } } as OpenApiDocument

    expect(() => describeNbaseEndpoint(document, 'GET /no-existe')).toThrow('no existe en el contrato')
    expect(() => describeNbaseEndpoint(document, 'POST /auth/login')).toThrow('no se puede generar')
  })

  test('la entrada conserva las reglas de class-validator; la respuesta solo los tipos', () => {
    const document: OpenApiDocument = {
      // Los DTO se nombran en PascalCase, como en el backend; `Object.fromEntries` evita la regla de nombres.
      components: {
        schemas: Object.fromEntries([
          ['NameDto', { type: 'object', properties: { name: { type: 'string', maxLength: 50, nullable: true } }, required: ['name'] }],
        ]),
      },
      openapi: '3.0.0',
      paths: {},
    }
    const schema = { $ref: '#/components/schemas/NameDto' }

    expect(toZodSource(document, schema, 'input')).toBe('z.object({ name: z.string().max(50).nullable() })')
    expect(toZodSource(document, schema, 'output')).toBe('z.object({ name: z.string().nullable() })')
  })

  test('genera la action con los tipos del endpoint: parámetros, cuerpo y respuesta', () => {
    const files = planEndpointAction('update-account', 'PATCH /users/{id}')
    const server = files.get('server/actions/dashboard/dashboard.actions.ts') ?? ''
    const schema = files.get('shared/schemas/dashboard/update-account.schema.ts') ?? ''

    expect(schema).toContain('id: z.uuid(),')
    // Sin formatear: Biome normaliza las comillas al escribir el archivo.
    expect(schema).toContain('gender: z.enum(["FEMENINO", "MASCULINO", "OTRO"]).nullable().optional()')
    expect(server).toContain('const { id, ...body } = input')
    expect(server).toContain("path: '/users/{id}', params: { id }, body: body satisfies NbaseSchema<'UpdateUserDto'>")
    expect(server).toContain("nbaseResponse('UserResponseDto', updateAccountResultSchema)")
    const contracts = files.get('shared/contracts/dashboard.contracts.ts') ?? ''
    expect(contracts).toContain('data: UpdateAccountResult')
    expect(contracts).toContain('defineProtectedActionContract<')
    expect(contracts).toContain('>()({')
  })

  test('permite una clave local de action que ya usa otra feature', () => {
    const files = planEndpointAction('load-users', 'GET /users')
    const contracts = files.get('shared/contracts/dashboard.contracts.ts') ?? ''

    expect(contracts).toContain("name: 'dashboard.loadUsers'")
    expect(contracts).toContain('defineProtectedActionContract<')
    expect(contracts).toContain('>()({')
  })

  test('rechaza un nombre completo de action repetido antes de planificar archivos', () => {
    const workspace = createWorkspace(projectRoot)

    expect(() =>
      planGeneration(workspace, {
        blocks: [
          {
            id: 'a',
            kind: 'action',
            options: { access: 'protected', endpoint: 'GET /users', name: 'load-users', permissions: [], roles: [] },
          },
        ],
        feature: null,
        target: 'admin',
      })
    ).toThrow('Ya existe una action "admin.loadUsers" en shared/contracts/admin.contracts.ts')
    expect(workspace.changes()).toEqual([])
  })

  test('propone un nombre que no repite una clave existente', () => {
    expect(suggestEndpointActionName('GET /roles/{id}', [])).toBe('load-roles')
    expect(suggestEndpointActionName('GET /roles', ['listRoles'])).toBe('list-roles-2')
    expect(suggestEndpointActionName('DELETE /users/{id}', [])).toBe('delete-users')
  })

  test('compara un formulario con el contrato de su CRUD: campos que no acepta, obligatorios que faltan y reglas', () => {
    // Servicio generado y formateado: el listado se lee de su `GET`.
    const service = "nbaseRequest(\n    token,\n    {\n      method: 'GET',\n      path: '/parameters',\n"
    const resource = readCrudResourceOfService(projectRoot, service)
    expect(resource?.path).toBe('/parameters')
    if (!resource) return

    const fields = contractFormFields(crudBodyFields(resource.createBody)).fields
    expect(crudFormCompatibility({ fields, name: 'parametro' }, resource)).toEqual({ notes: [], status: 'compatible' })

    const name = fields.find(field => field.name === 'name')
    const code = fields.find(field => field.name === 'code')
    if (name?.kind !== 'text' || !code) throw new Error('El contrato de /parameters cambió.')
    const confirmacion = { ...name, id: 'confirmacion', name: 'confirmacion' }
    expect(crudFormCompatibility({ fields: [name, confirmacion], name: 'parametro' }, resource).notes).toEqual([
      expect.stringContaining('El formulario parametro tiene campos que /parameters no acepta: confirmacion.'),
      expect.stringContaining('POST /parameters (CreateParameterDto) exige group, code, que el formulario parametro no incluye'),
    ])

    const looseName = { ...name, maxLength: undefined, required: false }
    expect(crudFormCompatibility({ fields: [code, looseName], name: 'parametro' }, resource)).toMatchObject({
      fixes: [{ changes: { maxLength: 150, required: true }, name: 'name' }],
      notes: expect.arrayContaining([
        'name es opcional en el formulario y POST /parameters lo exige.',
        'name: el formulario no limita el largo y POST /parameters admite hasta 150 caracteres.',
      ]),
      status: 'warning',
    })
    expect(readCrudResourceOfService(projectRoot, "method: 'GET', path: '/roles'")).toBeNull()

    const withOtherGet = `export function searchOptions(token: string) {
  return nbaseRequest(token, { method: 'GET', path: '/users' })
}
export async function fetchParametro(token: string, descriptor: LoadInput): Promise<NbaseResult<TableResult<Row>>> {
  return nbaseRequest(token, { method: 'GET', path: '/parameters' })
}`
    expect(readCrudResourceOfService(projectRoot, withOtherGet)?.path).toBe('/parameters')
  })
})
