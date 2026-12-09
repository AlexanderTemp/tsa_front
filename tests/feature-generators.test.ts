import { describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { planCrud } from '../scripts/_shared/generators/crud'
import { planGeneration } from '../scripts/_shared/generators/generation'
import { createWorkspace } from '../scripts/_shared/generators/workspace'
import { readNbaseContract } from '../scripts/_shared/nbase-endpoints'
import { createBlock } from '../src/dev/feature-builder/core/defaults'
import {
  type CrudOptions,
  crudOptionsSchema,
  type GenerationRequest,
  type GeneratorBlock,
  generationRequestSchema,
  type TableOptions,
} from '../src/dev/feature-builder/core/generator-options'
import { createFieldSpec } from '../src/dev/form-builder/core/field-catalog'
import { type FormSpec, formSpecSchema, formSpecVersion } from '../src/dev/form-builder/core/form-spec'
import { getFormNames } from '../src/dev/form-builder/core/naming'

const projectRoot = path.join(import.meta.dir, '..')

const crudOptions: CrudOptions = crudOptionsSchema.parse({
  columns: [],
  endpoint: '/parameters',
  form: { create: true, name: 'producto' },
  managePermissions: [],
  name: 'producto',
  page: null,
  permissions: [],
  roles: [],
  title: 'Producto',
})

function createCrudFixture() {
  const root = mkdtempSync(path.join(tmpdir(), 'feature-generators-'))
  const write = (relativePath: string, content: string) => {
    const absolutePath = path.join(root, relativePath)
    mkdirSync(path.dirname(absolutePath), { recursive: true })
    writeFileSync(absolutePath, content)
  }

  write('src/features/inventario/manifest.tsx', 'export default {}\n')
  write('server/generated/nbase-openapi.json', readFileSync(path.join(projectRoot, 'server/generated/nbase-openapi.json'), 'utf8'))

  return { root, write }
}

function expectCrudToRejectPreexistingFormFile(relativePath: string) {
  const fixture = createCrudFixture()
  try {
    fixture.write(relativePath, 'export const handwrittenForm = true\n')
    const workspace = createWorkspace(fixture.root)

    expect(() => planCrud(workspace, 'inventario', crudOptions)).toThrow()
    expect(workspace.changes()).toEqual([])
  } finally {
    rmSync(fixture.root, { force: true, recursive: true })
  }
}

const newFeature: GenerationRequest = {
  blocks: [
    {
      id: 'b1',
      kind: 'page',
      options: {
        description: 'Entradas y salidas.',
        name: 'movimientos',
        navigation: { icon: 'page.dashboard', order: 20, section: 'Operación' },
        noIndex: false,
        permissions: [],
        roles: [],
        route: '/inventario/movimientos',
        title: 'Movimientos',
      },
    },
    {
      id: 'b2',
      kind: 'crud',
      options: {
        columns: [],
        endpoint: '/parameters',
        form: { create: true, name: 'producto' },
        managePermissions: [],
        name: 'producto',
        page: { description: 'Administración de productos.', navigation: null, route: '/inventario/productos', title: 'Productos' },
        permissions: ['parameters:manage'],
        roles: ['administrator'],
        title: 'Productos',
      },
    },
    { id: 'b3', kind: 'action', options: { access: 'public', name: 'export-data', permissions: [], roles: [] } },
    {
      id: 'b4',
      kind: 'modal',
      options: { backdrop: 'blur', name: 'confirmar', placement: 'center', presentation: 'drawer', size: 'md', title: 'Confirmar' },
    },
  ],
  feature: {
    access: 'protected',
    action: null,
    name: 'inventario',
    navigation: { order: 50, section: 'Operación' },
    resource: null,
    permissions: [],
    roles: [],
    route: '/inventario',
    shell: 'workspace',
    title: 'Inventario',
  },
  target: 'inventario',
}

function withCrudOptions(changes: object) {
  return {
    ...newFeature,
    blocks: [{ ...newFeature.blocks[1], options: { ...(newFeature.blocks[1].options as object), ...changes } }],
  } as GenerationRequest
}

function withCrudEndpoint(endpoint: string) {
  return withCrudOptions({ endpoint })
}

function plan(request: GenerationRequest) {
  const workspace = createWorkspace(projectRoot)
  planGeneration(workspace, generationRequestSchema.parse(request))
  return new Map(workspace.changes().map(change => [change.path, change.content]))
}

describe('feature generators', () => {
  test('el CRUD no reemplaza un componente de formulario preexistente sin spec', () => {
    expectCrudToRejectPreexistingFormFile('src/features/inventario/components/producto-form.tsx')
  })

  test('el CRUD no reemplaza un schema de formulario preexistente sin spec', () => {
    expectCrudToRejectPreexistingFormFile('shared/schemas/inventario/producto-form.schema.ts')
  })

  test('el CRUD detecta el spec existente con el nombre normalizado que termina en -form', () => {
    const fixture = createCrudFixture()
    try {
      fixture.write('src/features/inventario/forms/producto.form.json', '{"name":"producto"}\n')
      const workspace = createWorkspace(fixture.root)

      expect(() =>
        planCrud(workspace, 'inventario', {
          ...crudOptions,
          form: { ...crudOptions.form, name: 'producto-form' },
        })
      ).toThrow()
      expect(workspace.changes()).toEqual([])
    } finally {
      rmSync(fixture.root, { force: true, recursive: true })
    }
  })

  test('el CRUD permite claves locales repetidas en otra feature', () => {
    for (const actionKey of ['loadProducto', 'saveProducto', 'setProductoActive']) {
      const fixture = createCrudFixture()
      try {
        fixture.write(
          'shared/contracts/admin.contracts.ts',
          `const adminActionContracts = {\n  ${actionKey}: defineProtectedActionContract<{ ok: true }>()({ name: 'admin.${actionKey}' }),\n}\n`
        )
        const workspace = createWorkspace(fixture.root)

        expect(() => planCrud(workspace, 'inventario', crudOptions)).not.toThrow()
        expect(workspace.changes().some(change => change.path === 'shared/contracts/inventario.contracts.ts')).toBe(true)
      } finally {
        rmSync(fixture.root, { force: true, recursive: true })
      }
    }
  })

  test('el CRUD rechaza nombres completos de action repetidos antes de planificar archivos', () => {
    for (const actionKey of ['loadProducto', 'saveProducto', 'setProductoActive']) {
      const fixture = createCrudFixture()
      try {
        fixture.write(
          'shared/contracts/admin.contracts.ts',
          `const adminActionContracts = {\n  differentLocalKey: defineProtectedActionContract<{ ok: true }>()({ name: 'inventario.${actionKey}' }),\n}\n`
        )
        const workspace = createWorkspace(fixture.root)

        expect(() => planCrud(workspace, 'inventario', crudOptions)).toThrow(`inventario.${actionKey}`)
        expect(workspace.changes()).toEqual([])
      } finally {
        rmSync(fixture.root, { force: true, recursive: true })
      }
    }
  })

  test('una feature con sus propias rutas recibe la página nueva en su paths.ts', () => {
    const block = createBlock('page', 'demo', 'pagina', new Set())
    if (block.kind !== 'page') throw new Error('Se esperaba un bloque de página.')
    const files = plan({
      blocks: [{ ...block, options: { ...block.options, name: 'resumen', route: '/demo/resumen' } }],
      feature: null,
      target: 'demo',
    })

    expect(files.get('src/features/demo/paths.ts')).toContain("resumen: '/demo/resumen'")
    expect(files.get('src/features/demo/manifest.tsx')).toContain('path: demoPaths.resumen')
    expect(files.has('src/shared/config/paths.ts')).toBe(false)
  })

  test('planifica una feature nueva con sus bloques sin escribir en disco', () => {
    const files = plan(newFeature)

    expect([...files.keys()]).toEqual(
      expect.arrayContaining([
        'src/features/inventario/manifest.tsx',
        'src/features/inventario/pages/inventario-page.tsx',
        'src/features/inventario/pages/movimientos-page.tsx',
        'src/features/inventario/forms/producto.form.json',
        'src/features/inventario/components/producto-form.tsx',
        'shared/schemas/inventario/producto-crud.schema.ts',
        'server/services/inventario/producto.service.ts',
        'src/features/inventario/components/producto-table.tsx',
        'src/features/inventario/modals/producto-form.modal.tsx',
        'src/features/inventario/pages/producto-page.tsx',
        'src/features/inventario/modals/confirmar.modal.tsx',
        'shared/schemas/inventario/export-data.schema.ts',
      ])
    )
    expect(files.get('src/shared/config/paths.ts')).toContain("movimientos: '/inventario/movimientos'")
    expect(files.get('src/features/inventario/manifest.tsx')).toContain('path: paths.inventario.producto')
    expect(files.get('shared/contracts/inventario.contracts.ts')).toContain("name: 'inventario.exportData'")
    expect(files.get('shared/contracts/inventario.contracts.ts')).toContain('allowedRoles: [appRoles.administrator]')
    expect(files.get('shared/contracts/inventario.contracts.ts')?.match(/permissions: \['parameters:manage'\]/g)).toHaveLength(3)
    expect(files.get('src/features/inventario/pages/producto-page.tsx')).toContain('<ProductoTable />')
    expect(files.get('src/features/inventario/manifest.tsx')?.match(/panel: true/g)).toHaveLength(3)
    for (const page of ['inventario-page.tsx', 'movimientos-page.tsx']) {
      const source = files.get(`src/features/inventario/pages/${page}`) ?? ''
      expect({ page, usesSectionCard: source.includes('<SectionCard') }).toEqual({ page, usesSectionCard: true })
      expect(source).not.toContain('JSON.stringify')
    }
    expect([...files.keys()].some(file => file.endsWith('.cell.tsx') || file.endsWith('-workspace.tsx'))).toBe(false)

    const formSpec = JSON.parse(files.get('src/features/inventario/forms/producto.form.json') ?? '{}')
    expect(formSpec.items.map((field: { kind: string; name: string }) => `${field.name}:${field.kind}`)).toEqual([
      'group:text',
      'code:text',
      'name:text',
      'description:text',
      'sortOrder:number',
    ])
    expect(formSpec.items[2]).toMatchObject({ maxLength: 150, required: true })
    expect(formSpec.items[4]).toMatchObject({ defaultValue: 0, min: 0, required: false })

    expect(files.get('shared/schemas/inventario/producto-crud.schema.ts')).toContain('description: z.string().nullable()')
    expect(files.get('shared/schemas/inventario/producto-crud.schema.ts')).not.toContain('SetProductoActiveInput')
    const serverActions = files.get('server/actions/inventario/inventario.actions.ts')
    expect(serverActions).toContain('export default inventarioServerActions')
    expect(serverActions).not.toContain('export { inventarioServerActions }')
    for (const name of ['loadProducto', 'saveProducto', 'setProductoActive']) {
      expect(serverActions).toContain(`\nconst ${name} = protectedAction(`)
      expect(serverActions).toContain(`[inventarioActionContracts.${name}.name]: ${name}`)
    }
    const clientActions = files.get('src/features/inventario/lib/inventario.actions.ts')
    expect(clientActions).toContain("export const loadProductoTableAction = createTableFetchAction('inventario.loadProducto')")
    expect(clientActions).not.toContain('loadProductoAction')
    const crudService = files.get('server/services/inventario/producto.service.ts') ?? ''
    expect(crudService).toContain("const rowSchema = nbaseResponse('ParameterResponseDto', productoRowSchema)")
    expect(crudService).toContain("const sortFields = { group: 'group', code: 'code', name: 'name', status: 'isActive' }")
    expect(crudService).toContain(
      "const updateBody: NbaseBodyFields = { fields: ['name', 'description', 'sortOrder'], clearable: ['description'] }"
    )
    expect(crudService).toContain("{ method: 'PATCH', path: '/parameters/{id}', params: { id }, body: toNbaseBody(payload, updateBody) }")
    expect(crudService).toContain("{ method: 'PATCH', path: '/parameters/{id}', params: { id }, body: { isActive } }")
    expect(crudService).toContain('isActive: toQueryValue(descriptor.fetchData?.isActive)')

    const crudTable = files.get('src/features/inventario/components/producto-table.tsx') ?? ''
    expect(crudTable).toContain(`{ id: 'group', header: "Grupo", isRowHeader: true, allowsSorting: true, cell: item => item.group }`)
    expect(crudTable).toContain("{ type: 'status', allowsSorting: true, isActive: item => item.isActive }")
    expect(crudTable).toContain('filters={<StatusFilterSelect onChange={setStatus} value={status} />}')
    expect(crudTable).toContain("label: item.isActive ? 'Inactivar' : 'Activar'")
    expect(crudTable).toContain('createAction={{ label: "Agregar producto"')
    expect(crudTable).not.toContain('Eliminar')
    expect(files.get('src/features/inventario/modals/producto-form.modal.tsx')).toContain(
      'record ? toProductoFormValues(withoutNulls(record)) : undefined'
    )
    expect(files.get('src/features/inventario/modals/producto-form.modal.tsx')).toContain("options: { ...formModalOptions, size: 'lg' }")
    const confirmModal = files.get('src/features/inventario/modals/confirmar.modal.tsx')
    expect(confirmModal).not.toContain('placement')
    expect(confirmModal).not.toContain('presentation')
  })

  test('separa los permisos para consultar de los permisos para modificar', () => {
    const files = plan(withCrudOptions({ managePermissions: ['parameters:manage'], permissions: ['users:read'], roles: [] }))
    const contracts = files.get('shared/contracts/inventario.contracts.ts') ?? ''
    const permissionsOf = (action: string) =>
      contracts.match(new RegExp(`name: 'inventario\\.${action}',[\\s\\S]*?permissions: \\[(.*?)\\]`))?.[1]

    expect(permissionsOf('loadProducto')).toBe("'users:read'")
    expect(permissionsOf('saveProducto')).toBe("'parameters:manage'")
    expect(permissionsOf('setProductoActive')).toBe("'parameters:manage'")
    expect(files.get('src/features/inventario/manifest.tsx')).toContain("permissions: ['users:read']")

    const table = files.get('src/features/inventario/components/producto-table.tsx') ?? ''
    expect(table).toContain("const canManage = useCanAccess({ permissions: ['parameters:manage'] })")
    expect(table).toContain('createAction={canManage ? { label: "Agregar producto"')
    expect(table).toContain("...(canManage\n          ? [\n              {\n                type: 'actions' as const")
  })

  test('agrega bloques a una feature existente leyendo sus archivos', () => {
    const files = plan({
      blocks: [{ id: 'a', kind: 'action', options: { access: 'protected', name: 'load-resumen', permissions: [], roles: [] } }],
      feature: null,
      target: 'admin',
    })
    const contracts = files.get('shared/contracts/admin.contracts.ts') ?? ''

    expect(contracts).toContain("name: 'admin.loadResumen'")
    expect(contracts).toContain("name: 'admin.loadUsers'")
  })

  test('el CRUD usa el proveedor de la feature y permite elegir otro módulo', () => {
    const fixture = createCrudFixture()
    try {
      const contract = readNbaseContract(fixture.root)
      const parameters = contract.paths['/api/v1/parameters']
      contract.paths['/api/v1/warehouses'] = {
        get: parameters.get,
        post: {
          responses: parameters.post?.responses,
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'branchIds'],
                  properties: { name: { type: 'string' }, branchIds: { type: 'array', items: { type: 'string', format: 'uuid' } } },
                },
              },
            },
          },
        },
      }
      contract.paths['/api/v1/warehouses/{id}'] = contract.paths['/api/v1/parameters/{id}']
      fixture.write('server/generated/nbase-openapi.json', JSON.stringify(contract))

      const options = { ...crudOptions, endpoint: '/warehouses' }
      expect(() => planCrud(createWorkspace(fixture.root), 'inventario', options)).toThrow('lib/producto-options.ts')

      const provider = 'export default () => ({ branchIds: [] })\n'
      const registeredModule = 'src/features/catalogos/lib/sucursales.ts'
      fixture.write(registeredModule, provider)
      const register = (catalogs: string[]) =>
        fixture.write('scripts/crud-option-providers.json', JSON.stringify({ '/warehouses': { module: registeredModule, catalogs } }))
      register(['zoneIds'])
      expect(() => planCrud(createWorkspace(fixture.root), 'inventario', options)).toThrow('necesita un proveedor para branchIds')

      register(['branchIds'])
      const sharedWorkspace = createWorkspace(fixture.root)
      planCrud(sharedWorkspace, 'inventario', options)
      expect(sharedWorkspace.read('src/features/inventario/modals/producto-form.modal.tsx')).toContain(
        '@/features/catalogos/lib/sucursales'
      )

      fixture.write('src/features/inventario/lib/producto-options.ts', provider)
      fixture.write('src/features/inventario/lib/sucursales.ts', provider)
      for (const module of [undefined, 'lib/sucursales.ts']) {
        const workspace = createWorkspace(fixture.root)
        planCrud(workspace, 'inventario', { ...options, form: { ...options.form, optionsProvider: module } })
        const modal = workspace.read('src/features/inventario/modals/producto-form.modal.tsx')
        expect(modal).toContain(module ? '@/features/inventario/lib/sucursales' : '@/features/inventario/lib/producto-options')
        expect(modal).toContain('...formOptions.mapRecord?.(record)')
        expect(workspace.read('src/features/inventario/components/producto-form.tsx')).toContain('options.branchIds')
      }

      const listSpec = formSpecSchema.parse(JSON.parse(sharedWorkspace.read('src/features/inventario/forms/producto.form.json') ?? ''))
      const searchSpec = {
        ...listSpec,
        name: 'busqueda',
        items: listSpec.items.map(field =>
          'name' in field && field.name === 'branchIds' ? { ...field, screenOptions: { valueFormat: 'uuid', search: true } } : field
        ),
      }
      fixture.write('src/features/inventario/forms/busqueda.form.json', JSON.stringify(searchSpec))
      fixture.write('src/features/inventario/components/busqueda-form.tsx', 'export {}\n')
      const searchOptions = { ...options, form: { create: false, name: 'busqueda' } }
      const searchWorkspace = createWorkspace(fixture.root)
      expect(() => planCrud(searchWorkspace, 'inventario', searchOptions)).toThrow('búsqueda en el servidor')
      expect(searchWorkspace.changes()).toEqual([])

      fixture.write(registeredModule, 'export default async () => ({ branchIds: { load: async () => [] } })\n')
      planCrud(searchWorkspace, 'inventario', searchOptions)
      expect(searchWorkspace.read('src/features/inventario/modals/producto-form.modal.tsx')).toContain(
        '@/features/catalogos/lib/sucursales'
      )
      const mismatchedOptions = { ...options, form: { ...options.form, optionsProvider: 'lib/sucursales.ts' } }
      fixture.write('src/features/inventario/lib/sucursales.ts', 'export default () => ({ branchIds: { load: async () => [] } })\n')
      expect(() => planCrud(createWorkspace(fixture.root), 'inventario', mismatchedOptions)).toThrow('una lista de opciones')
    } finally {
      rmSync(fixture.root, { force: true, recursive: true })
    }
  })

  test('indica qué bloque falla y por qué', () => {
    const duplicatePage = { ...newFeature, blocks: [newFeature.blocks[0], { ...newFeature.blocks[0], id: 'b9' }] }
    const hiddenColumn = {
      ...newFeature,
      blocks: [{ ...newFeature.blocks[1], options: { ...(newFeature.blocks[1].options as object), columns: ['name', 'clave'] } }],
    } as GenerationRequest

    expect(() => plan(duplicatePage)).toThrow('Página "movimientos": La página ya existe')
    expect(() => plan(hiddenColumn)).toThrow('CRUD "producto": La columna "clave" no es un campo de la fila de GET /parameters.')
    const existingFeature = { ...(newFeature.feature as NonNullable<GenerationRequest['feature']>), name: 'admin' }
    expect(() => plan({ ...newFeature, feature: existingFeature, target: 'admin' })).toThrow('La carpeta de la feature ya existe')
    expect(() => plan({ blocks: newFeature.blocks.slice(2), feature: null, target: 'no-existe' })).toThrow('no existe o no tiene manifest')
    const missingResource = {
      ...newFeature,
      blocks: [{ ...newFeature.blocks[1], options: { ...(newFeature.blocks[1].options as object), endpoint: '/productos' } }],
    } as GenerationRequest
    expect(() => plan(missingResource)).toThrow('CRUD "producto": El contrato no tiene un listado paginado en GET /productos')
    expect(() => plan(withCrudEndpoint('/roles'))).toThrow('El contrato no tiene un listado paginado en GET /roles')
    expect(() =>
      plan(withCrudOptions({ endpoint: '/users', form: { create: true, name: 'producto', optionsProvider: 'lib/falta.ts' } }))
    ).toThrow('No existe el módulo de opciones')
  })

  test('la tabla de una action de listado toma del contrato columnas, orden, búsqueda y filtro de estado', () => {
    const listAction = (endpoint: string, name: string): GeneratorBlock => ({
      id: 'a',
      kind: 'action',
      options: { access: 'protected', endpoint, name, permissions: [], roles: [] },
    })
    const listParameters = listAction('GET /parameters', 'list-parameters')
    const tableBlock = (options: Partial<TableOptions>): GeneratorBlock => ({
      id: 't',
      kind: 'table',
      options: { action: 'listParameters', columns: [], name: 'parametros', title: 'Paramétricas', ...options },
    })
    const files = plan({
      blocks: [tableBlock({ columns: ['code', 'name', 'updatedAt'] }), listParameters],
      feature: null,
      target: 'dashboard',
    })
    const table = files.get('src/features/dashboard/components/parametros-table.tsx') ?? ''

    expect(files.get('src/features/dashboard/lib/dashboard.actions.ts')).toContain(
      "export const listParametersTableAction = createNbaseListFetchAction('dashboard.listParameters')"
    )
    expect(table).toContain('fetchAction: listParametersTableAction, fetchData: { isActive: toIsActiveFilter(status) }')
    expect(table).toMatch(/id: 'code', header: .Código., isRowHeader: true, allowsSorting: true, cell: item => item\.code/)
    expect(table).toMatch(/type: 'date', id: 'updatedAt', header: .Actualizado., value: item => item\.updatedAt, withTime: true/)
    expect(table).toContain("type: 'status', id: 'isActive', allowsSorting: true")
    expect(table).toContain('<StatusFilterSelect')
    expect(table).toContain('searchPlaceholder=')

    expect(() => plan({ blocks: [tableBlock({ action: 'loadParameters' })], feature: null, target: 'admin' })).toThrow(
      'Tabla "parametros": La action "loadParameters" no llama directamente a un endpoint de NBase'
    )
    expect(() => plan({ blocks: [tableBlock({ action: 'noExiste' })], feature: null, target: 'admin' })).toThrow(
      'La action "noExiste" no existe en server/actions/admin/admin.actions.ts.'
    )
    expect(() =>
      plan({ blocks: [listAction('GET /roles', 'list-roles'), tableBlock({ action: 'listRoles' })], feature: null, target: 'dashboard' })
    ).toThrow('GET /roles, que llama la action "listRoles", no es un listado paginado')
    expect(() => plan({ blocks: [listParameters, tableBlock({ columns: ['clave'] })], feature: null, target: 'dashboard' })).toThrow(
      'La columna "clave" no es un campo de la fila de GET /parameters.'
    )
  })

  test('el CRUD de solo lectura no genera formulario, modal ni acciones por fila', () => {
    const audit = plan(withCrudEndpoint('/audit-events'))
    const auditTable = audit.get('src/features/inventario/components/producto-table.tsx') ?? ''

    expect(audit.has('src/features/inventario/forms/producto.form.json')).toBe(false)
    expect(audit.has('src/features/inventario/modals/producto-form.modal.tsx')).toBe(false)
    expect(auditTable).not.toContain("type: 'actions'")
    expect(auditTable).not.toContain("type: 'status'")
    expect(auditTable).not.toContain('createAction=')
    expect(audit.get('shared/contracts/inventario.contracts.ts')).not.toContain('saveProducto')
    expect(audit.get('src/features/inventario/lib/inventario.actions.ts')).not.toContain('createTableMutationAction')
    expect(audit.get('src/features/inventario/lib/inventario.actions.ts')).not.toContain('createServerAction')
  })

  test('un formulario del editor con diferencias con el contrato genera el CRUD con avisos, también de sus reglas', () => {
    const planWithForm = (fieldNames: string[]) => {
      const workspace = createWorkspace(projectRoot)
      const spec = {
        action: { access: 'protected', enabled: false, name: 'submit-cuenta', permissions: [], roles: [], source: 'example' },
        feature: 'admin',
        items: fieldNames.map(name => ({ ...createFieldSpec('text', name, []), label: name, name })),
        name: 'cuenta',
        rules: [],
        submitLabel: 'Guardar',
        title: 'Cuenta',
        version: formSpecVersion,
      }
      workspace.write('src/features/admin/forms/cuenta.form.json', JSON.stringify(spec))
      workspace.write(getFormNames(spec as FormSpec).paths.component, '')
      planGeneration(
        workspace,
        generationRequestSchema.parse({
          blocks: [
            {
              ...newFeature.blocks[1],
              options: {
                ...(newFeature.blocks[1].options as object),
                endpoint: '/users',
                form: { create: false, name: 'cuenta' },
                name: 'cuenta',
                page: null,
              },
            },
          ],
          feature: null,
          target: 'admin',
        })
      )
      return { files: new Map(workspace.changes().map(change => [change.path, change.content])), notes: workspace.notes() }
    }

    const { files, notes } = planWithForm(['email', 'apodo'])
    expect(notes).toEqual([
      expect.stringContaining('El formulario cuenta tiene campos que /users no acepta: apodo. Llegan validados a la server action'),
      expect.stringContaining('POST /users (CreateUserDto) exige roleIds, que el formulario cuenta no incluye'),
      'email es opcional en el formulario y POST /users lo exige.',
      'email: POST /users exige el formato Correo electrónico y el formulario no lo valida.',
    ])
    const table = files.get('src/features/admin/components/cuenta-table.tsx') ?? ''
    expect(table).toContain("label: 'Eliminar'")
    expect(table).toContain("variant: 'danger'")
  })

  test('valida las opciones antes de planificar', () => {
    const result = generationRequestSchema.safeParse({
      ...newFeature,
      feature: { ...newFeature.feature, navigation: { order: 1, section: 'X' }, shell: 'none' },
    })

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe('Una feature sin shell no puede tener navegación.')
  })
})
