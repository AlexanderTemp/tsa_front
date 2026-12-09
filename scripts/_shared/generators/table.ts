import type { TableOptions } from '../../../src/dev/feature-builder/core/generator-options'
import { jsxTextAttribute, stringLiteral } from '../../../src/dev/form-builder/core/source-literals'
import { type NbaseCrudColumn, type NbaseListEndpoint, readListEndpoint } from '../nbase-endpoints'
import { scanActionEndpoints } from '../nbase-operations'
import { addNamedImports, ensureFeatureExists } from './action'
import { GeneratorError } from './errors'
import { lowerFirst, singleQuoted, toCamelCase, toPascalCase } from './naming'
import type { GeneratorWorkspace } from './workspace'

function cellValue({ display, name, nullable }: NbaseCrudColumn) {
  const value = `item.${name}`
  const access = nullable ? '?.' : '.'

  switch (display) {
    case 'number':
      return `${value}${access}toLocaleString('es')`
    case 'boolean':
      return `${value} ? 'Sí' : 'No'`
    case 'list':
      return `${value}${access}join(', ')`
    default:
      return value
  }
}

export function isSortableColumn(column: NbaseCrudColumn, sortFields: readonly string[]) {
  return column.display !== 'list' && sortFields.includes(column.name)
}

export function columnLine(column: NbaseCrudColumn, isRowHeader: boolean, sortFields: readonly string[]) {
  const sorting = isSortableColumn(column, sortFields) ? ', allowsSorting: true' : ''
  const header = stringLiteral(column.label)

  if (column.display === 'date' || column.display === 'datetime') {
    const withTime = column.display === 'datetime' ? ', withTime: true' : ''
    return `        { type: 'date', id: '${column.name}', header: ${header}${sorting}, value: item => item.${column.name}${withTime} },`
  }

  return `        { id: '${column.name}', header: ${header}${isRowHeader ? ', isRowHeader: true' : ''}${sorting}, cell: item => ${cellValue(column)} },`
}

/** Columnas elegidas en el orden indicado; sin nombres, las tres primeras de la fila. */
export function pickColumns(available: NbaseCrudColumn[], names: string[], endpoint: string) {
  if (available.length === 0) {
    throw new GeneratorError(`La fila de ${endpoint} no tiene campos que se puedan mostrar como columna.`)
  }
  if (names.length === 0) return available.slice(0, 3)

  return names.map(name => {
    const column = available.find(candidate => candidate.name === name)
    if (!column) {
      throw new GeneratorError(
        `La columna "${name}" no es un campo de la fila de ${endpoint}. ` +
          `Columnas disponibles: ${available.map(candidate => candidate.name).join(', ')}.`
      )
    }
    return column
  })
}

type TableTemplateOptions = {
  featureDirectoryName: string
  tableFileName: string
  title: string
}

function createTableTemplate(options: TableTemplateOptions) {
  const componentName = `${toPascalCase(options.featureDirectoryName)}${toPascalCase(options.tableFileName)}Table`
  const rowTypeName = `${toPascalCase(options.tableFileName)}Row`
  const rowsName = `${toCamelCase(options.tableFileName)}Rows`

  return `import { useDataTable } from '@/shared/hooks/use-data-table'
import { DataTable } from '@/shared/ui/data-table'

type ${rowTypeName} = {
  id: string
  owner: string
  isActive: boolean
  updatedAt: string
}

// Datos de ejemplo. Para datos del backend, reemplazar \`localItems\` por \`fetchAction\` (ver docs/guides/tablas.md).
const ${rowsName}: ${rowTypeName}[] = [
  { id: '1', owner: '${singleQuoted(options.title)} Ops', isActive: true, updatedAt: '2026-04-14T10:00:00' },
  { id: '2', owner: '${singleQuoted(options.title)} QA', isActive: true, updatedAt: '2026-04-14T10:35:00' },
  { id: '3', owner: '${singleQuoted(options.title)} Core', isActive: false, updatedAt: '2026-04-14T11:05:00' },
]

export function ${componentName}() {
  const table = useDataTable({
    initialSortDescriptor: { column: 'updatedAt', direction: 'descending' },
    localItems: ${rowsName},
    searchKeys: ['owner'],
  })

  return (
    <DataTable
      ${jsxTextAttribute('ariaLabel', options.title)}
      columns={[
        { id: 'owner', header: 'Responsable', isRowHeader: true, allowsSorting: true, cell: row => row.owner },
        { type: 'date', id: 'updatedAt', header: 'Actualizado', allowsSorting: true, value: row => row.updatedAt, withTime: true },
        { type: 'status', isActive: row => row.isActive },
      ]}
      ${jsxTextAttribute('searchPlaceholder', `Buscar en ${lowerFirst(options.title)}…`)}
      table={table}
    />
  )
}
`
}

type ListTableTemplateOptions = TableTemplateOptions & {
  columns: NbaseCrudColumn[]
  fetchActionName: string
  list: NbaseListEndpoint
}

function createListTableTemplate({ columns, featureDirectoryName, fetchActionName, list, tableFileName, title }: ListTableTemplateOptions) {
  const componentName = `${toPascalCase(featureDirectoryName)}${toPascalCase(tableFileName)}Table`
  const filter = list.hasStatus && list.isActiveFilter
  const statusColumn = list.hasStatus
    ? `\n        { type: 'status'${list.sortFields.includes('isActive') ? ", id: 'isActive', allowsSorting: true" : ''}, isActive: item => item.isActive },`
    : ''
  const search = list.isSearchable ? jsxTextAttribute('searchPlaceholder', `Buscar en ${lowerFirst(title)}…`) : 'isSearchable={false}'

  return `${filter ? "import { useState } from 'react'\n" : ''}import { useDataTable } from '@/shared/hooks/use-data-table'
${filter ? "import { type StatusFilter, toIsActiveFilter } from '@/shared/lib/status-filter'\n" : ''}import { DataTable } from '@/shared/ui/data-table'
${filter ? "import { StatusFilterSelect } from '@/shared/ui/data-table-filters'\n" : ''}import { ${fetchActionName} } from '../lib/${featureDirectoryName}.actions'

export function ${componentName}() {
${filter ? "  const [status, setStatus] = useState<StatusFilter>('all')\n" : ''}  const table = useDataTable({ fetchAction: ${fetchActionName}${filter ? ', fetchData: { isActive: toIsActiveFilter(status) }' : ''} })

  return (
    <DataTable
      ${jsxTextAttribute('ariaLabel', title)}
      columns={[
${columns.map((column, index) => columnLine(column, index === 0, list.sortFields)).join('\n')}${statusColumn}
      ]}
${filter ? '      filters={<StatusFilterSelect onChange={setStatus} value={status} />}\n' : ''}      ${search}
      table={table}
    />
  )
}
`
}

/**
 * Endpoint que llama la action: el de un bloque de action de la misma generación o, si la action ya existe, el que
 * llama en su cuerpo en `server/actions`.
 */
function resolveActionEndpoint(
  workspace: GeneratorWorkspace,
  featureDirectoryName: string,
  actionKey: string,
  pendingEndpoints: ReadonlyMap<string, string>
) {
  const pending = pendingEndpoints.get(actionKey)
  if (pending) return pending

  const serverFile = `server/actions/${featureDirectoryName}/${featureDirectoryName}.actions.ts`
  const source = workspace.read(serverFile)
  const endpoints = source ? scanActionEndpoints(serverFile, source).get(actionKey) : undefined

  if (!endpoints) {
    throw new GeneratorError(`La action "${actionKey}" no existe en ${serverFile}.`)
  }
  if (endpoints.length !== 1) {
    throw new GeneratorError(
      endpoints.length === 0
        ? `La action "${actionKey}" no llama directamente a un endpoint de NBase: la tabla no puede leer sus columnas del contrato.`
        : `La action "${actionKey}" llama a varios endpoints de NBase (${endpoints.join(', ')}): la tabla necesita uno solo.`
    )
  }
  return endpoints[0] as string
}

function withListFetchAction(source: string | null, featureDirectoryName: string, actionKey: string) {
  const name = `${actionKey}TableAction`
  if (source?.includes(`export const ${name} =`)) return source

  const withImport = addNamedImports(source ?? '', { module: '@/shared/lib/table-action', names: ['createNbaseListFetchAction'] })
  return `${withImport.trimEnd()}\n\nexport const ${name} = createNbaseListFetchAction('${toCamelCase(featureDirectoryName)}.${actionKey}')\n`
}

export function planTable(
  workspace: GeneratorWorkspace,
  featureDirectoryName: string,
  options: TableOptions,
  pendingEndpoints: ReadonlyMap<string, string> = new Map()
) {
  ensureFeatureExists(workspace, featureDirectoryName)
  const tableFile = `src/features/${featureDirectoryName}/components/${options.name}-table.tsx`

  if (workspace.exists(tableFile)) {
    throw new GeneratorError(`La tabla ya existe: ${tableFile}`, 409)
  }

  const base = { featureDirectoryName, tableFileName: options.name, title: options.title }
  if (!options.action) {
    workspace.write(tableFile, createTableTemplate(base))
    return
  }

  const endpoint = resolveActionEndpoint(workspace, featureDirectoryName, options.action, pendingEndpoints)
  const list = readListEndpoint(workspace.root, endpoint)
  if (!list) {
    throw new GeneratorError(
      `${endpoint}, que llama la action "${options.action}", no es un listado paginado ({ items, meta } con id en cada fila).`
    )
  }

  const clientFile = `src/features/${featureDirectoryName}/lib/${featureDirectoryName}.actions.ts`
  workspace.write(clientFile, withListFetchAction(workspace.read(clientFile), featureDirectoryName, options.action))
  workspace.write(
    tableFile,
    createListTableTemplate({
      ...base,
      columns: pickColumns(list.columns, options.columns, endpoint),
      fetchActionName: `${options.action}TableAction`,
      list,
    })
  )
}
