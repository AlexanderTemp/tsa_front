import { describe, expect, test } from 'bun:test'
import path from 'node:path'
import ts from 'typescript'
import { crudTableSyncNotes, syncCrudTable } from '../scripts/_shared/crud-table-sync'
import { planCrud } from '../scripts/_shared/generators/crud'
import { createWorkspace } from '../scripts/_shared/generators/workspace'
import { describeCrudResource, readNbaseContract } from '../scripts/_shared/nbase-endpoints'
import type { JsonSchema } from '../src/dev/contract-checker/core/openapi-contract'

const projectRoot = path.join(import.meta.dir, '..')
const files = {
  schema: 'shared/schemas/admin/producto-crud.schema.ts',
  service: 'server/services/admin/producto.service.ts',
  table: 'src/features/admin/components/producto-table.tsx',
}

function generatedSources() {
  const workspace = createWorkspace(projectRoot)
  planCrud(workspace, 'admin', {
    columns: ['name', 'code', 'sortOrder'],
    endpoint: '/parameters',
    form: { create: true, name: 'producto' },
    managePermissions: [],
    name: 'producto',
    page: null,
    permissions: ['parameters:manage'],
    roles: [],
    title: 'Productos',
  })
  const read = (file: string) => workspace.read(file) ?? ''
  return { schema: read(files.schema), service: read(files.service), table: read(files.table) }
}

/** El listado de `/parameters` con `name` renombrado a `label`, sin `sortOrder`, con `isPublic` y sin ordenar por `code`. */
function changedResource() {
  const document = structuredClone(readNbaseContract(projectRoot))
  const row = document.components?.schemas?.ParameterResponseDto as JsonSchema
  const { name, sortOrder: _, ...rest } = row.properties ?? {}
  row.properties = { ...rest, label: name as JsonSchema, isPublic: { title: 'Público', type: 'boolean' } }
  row.required = Object.keys(row.properties)

  const sort = document.paths['/api/v1/parameters']?.get?.parameters?.find(parameter => parameter.name === 'sort')?.schema
  if (sort) {
    sort.enum = (sort.enum ?? []).flatMap(value => {
      const field = String(value).replace(/^-/, '')
      return field === 'code' || field === 'sortOrder' ? [] : [String(value).replace('name', 'label')]
    })
  }
  return describeCrudResource(document, '/parameters')
}

const syntaxErrors = (changed: Partial<typeof files>) =>
  Object.entries(changed).flatMap(
    ([key, source]) =>
      ts
        .transpileModule(source, { fileName: files[key as keyof typeof files], reportDiagnostics: true })
        .diagnostics?.map(diagnostic => `${key}: ${diagnostic.messageText}`) ?? []
  )

describe('actualizar una tabla de CRUD desde el contrato', () => {
  const sources = generatedSources()

  test('una tabla recién generada coincide con el contrato', () => {
    const result = syncCrudTable(files, sources, describeCrudResource(readNbaseContract(projectRoot), '/parameters'))
    expect(result?.files).toEqual({})
    expect(result && crudTableSyncNotes(result.sync)).toEqual([])
  })

  test('renombra el campo del mismo tipo, quita el que ya no está y ajusta el orden', () => {
    const result = syncCrudTable(files, sources, changedResource())
    if (!result) throw new Error('Se esperaba una tabla de CRUD.')

    expect(result.sync).toEqual({
      added: [
        { column: true, name: 'label' },
        { column: true, name: 'isPublic' },
      ],
      removed: [
        { name: 'name', suggested: 'label' },
        { name: 'sortOrder', suggested: null },
      ],
      sorting: { added: [], removed: ['code'] },
    })
    expect(result.choices).toEqual({ columns: [], renames: { name: 'label' } })
    expect(crudTableSyncNotes(result.sync)).toEqual([
      'name ya no está en la respuesta y label es nuevo y del mismo tipo: posible cambio de nombre.',
      'Campos que ya no están en la respuesta: sortOrder.',
      'Campos nuevos en la respuesta: isPublic.',
      'Columnas que la tabla ordena y el backend ya no: code.',
    ])

    const { schema = '', service = '', table = '' } = result.files
    expect(schema).toContain('label: z.string()')
    expect(schema).toContain('isPublic: z.boolean()')
    expect(schema).not.toMatch(/\bname: z|sortOrder/)
    expect(service).toContain("const sortFields = { label: 'label', status: 'isActive' }")
    expect(table).toContain(`{ id: 'label', header: "Nombre", isRowHeader: true, allowsSorting: true, cell: item => item.label }`)
    expect(table).toContain(`{ id: 'code', header: "Código", cell: item => item.code }`)
    expect(table).toContain('String(item.label)')
    expect(table).not.toMatch(/item\.name|sortOrder/)
    expect(syntaxErrors(result.files)).toEqual([])
  })

  test('sin renombrar, quita la columna, pasa el encabezado de fila a otra y agrega la columna elegida', () => {
    const result = syncCrudTable(files, sources, changedResource(), { columns: ['isPublic'], renames: {} })
    if (!result) throw new Error('Se esperaba una tabla de CRUD.')

    const { table = '' } = result.files
    expect(table).not.toContain("id: 'name'")
    expect(table).toContain(`{ id: 'code', header: "Código", isRowHeader: true, cell: item => item.code }`)
    expect(table).toContain(`{ id: 'isPublic', header: "Público", cell: item => item.isPublic ? 'Sí' : 'No' }`)
    expect(result.notes).toContain('La tabla usa name fuera de su columna: ajustarlo a mano; bun run check:types lo marca.')
    expect(syntaxErrors(result.files)).toEqual([])
  })
})
