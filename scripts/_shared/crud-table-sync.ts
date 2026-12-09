import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import type { CrudTableKey, CrudTableSync, CrudTableSyncChoices } from '../../src/dev/flow-map/core/flow-graph'
import { GeneratorError } from './generators/errors'
import { columnLine, isSortableColumn } from './generators/table'
import { applyPlannedFiles, planChanges } from './generators/workspace'
import { type NbaseCrudResource, readCrudResourceOfService } from './nbase-endpoints'

type Edit = { end: number; start: number; text: string }

type CrudTableSources = { schema: string; service: string; table: string }

const identifierPattern = /^[A-Za-z_$][\w$]*$/
const propertyKey = (name: string) => (identifierPattern.test(name) ? name : JSON.stringify(name))
const normalized = (source: string) =>
  source
    .replace(/\s+/g, '')
    .replace(/"/g, "'")
    .replace(/,([)\]}])/g, '$1')
const sortFieldsComment = '/** Columna de la tabla → campo de `sort` que admite el endpoint según el contrato. */'

function applyEdits(source: string, edits: Edit[]) {
  return [...edits]
    .sort((left, right) => right.start - left.start)
    .reduce((text, edit) => text.slice(0, edit.start) + edit.text + text.slice(edit.end), source)
}

const parse = (file: string, source: string) =>
  ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)

/** Quita un elemento de una lista con su coma; conserva un comentario al final de la línea anterior. */
function removeElement(source: string, node: ts.Node): Edit {
  const fullStart = node.getFullStart()
  const leading = source.slice(fullStart, node.getStart())
  const start = leading.includes('\n') ? fullStart + leading.indexOf('\n') : fullStart
  const comma = /^\s*,/.exec(source.slice(node.getEnd()))
  return { end: node.getEnd() + (comma?.[0].length ?? 0), start, text: '' }
}

const isMultiline = (node: ts.Node) => node.getText().includes('\n')

const insertAfter = (node: ts.Node, text: string): Edit => ({
  end: node.getEnd(),
  start: node.getEnd(),
  text: `${isMultiline(node.parent) ? ',\n' : ', '}${text}`,
})

function insertFirst(container: ts.ArrayLiteralExpression | ts.ObjectLiteralExpression, text: string): Edit {
  const list = ts.isObjectLiteralExpression(container) ? container.properties : container.elements
  return { end: list.pos, start: list.pos, text: isMultiline(container) ? `\n${text},` : ` ${text},` }
}

const nameOf = (node: ts.PropertyName) => (ts.isIdentifier(node) || ts.isStringLiteral(node) ? node.text : null)

function objectProperties(object: ts.ObjectLiteralExpression) {
  return new Map(
    object.properties.flatMap(property => {
      const name = ts.isPropertyAssignment(property) ? nameOf(property.name) : null
      return name && ts.isPropertyAssignment(property) ? [[name, property] as const] : []
    })
  )
}

const stringValue = (property: ts.PropertyAssignment | undefined) =>
  property && ts.isStringLiteral(property.initializer) ? property.initializer.text : null

/** El objeto de `z.object({ ... })`, si la expresión es exactamente esa llamada. */
function zodObject(expression: ts.Expression | undefined) {
  if (!expression || !ts.isCallExpression(expression)) return null
  const callee = expression.expression
  const argument = expression.arguments[0]
  const isZodObject =
    ts.isPropertyAccessExpression(callee) &&
    ts.isIdentifier(callee.expression) &&
    callee.expression.text === 'z' &&
    callee.name.text === 'object'
  return isZodObject && argument && ts.isObjectLiteralExpression(argument) ? argument : null
}

function findVariable(sourceFile: ts.SourceFile, name: string) {
  let found: ts.VariableDeclaration | undefined
  const visit = (node: ts.Node) => {
    if (found) return
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name) found = node
    else ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return found
}

function findNode<T extends ts.Node>(root: ts.Node, test: (node: ts.Node) => node is T) {
  let found: T | undefined
  const visit = (node: ts.Node) => {
    if (found) return
    if (test(node)) found = node
    else ts.forEachChild(node, visit)
  }
  visit(root)
  return found
}

function collectNodes<T extends ts.Node>(root: ts.Node, test: (node: ts.Node) => node is T) {
  const found: T[] = []
  const visit = (node: ts.Node) => {
    if (test(node)) found.push(node)
    ts.forEachChild(node, visit)
  }
  visit(root)
  return found
}

type TableColumn = { key: string; node: ts.ObjectLiteralExpression; properties: Map<string, ts.PropertyAssignment>; type: string | null }

function readColumns(table: ts.SourceFile) {
  const attribute = findNode(
    table,
    (node): node is ts.JsxAttribute => ts.isJsxAttribute(node) && ts.isIdentifier(node.name) && node.name.text === 'columns'
  )
  const array = attribute?.initializer && ts.isJsxExpression(attribute.initializer) ? attribute.initializer.expression : undefined
  if (!array || !ts.isArrayLiteralExpression(array)) return null

  const columns = array.elements.flatMap((element): TableColumn[] => {
    if (!ts.isObjectLiteralExpression(element)) return []
    const properties = objectProperties(element)
    const type = stringValue(properties.get('type'))
    const key = stringValue(properties.get('id')) ?? (type === 'status' ? 'status' : null)
    return key && type !== 'actions' ? [{ key, node: element, properties, type }] : []
  })
  return { array, columns }
}

/**
 * Accesos a campos de la fila en el archivo de la tabla: los de un parámetro tipado con el tipo de la fila
 * (`(item: InstructoresRow) => …`) y los de un parámetro sin tipo de una función dentro de `columns` (`cell: item => …`).
 */
function rowFieldAccesses(table: ts.SourceFile, rowType: string | null, columnsArray: ts.ArrayLiteralExpression) {
  const isRowParameter = (parameter: ts.ParameterDeclaration) => {
    if (parameter.type) return ts.isTypeReferenceNode(parameter.type) && parameter.type.typeName.getText(table) === rowType
    return parameter.pos >= columnsArray.pos && parameter.end <= columnsArray.end
  }

  return collectNodes(table, ts.isPropertyAccessExpression).filter(access => {
    if (!ts.isIdentifier(access.expression)) return false
    const name = access.expression.text
    for (let scope: ts.Node | undefined = access.parent; scope; scope = scope.parent) {
      if (!ts.isFunctionLike(scope)) continue
      const parameter = scope.parameters.find(candidate => ts.isIdentifier(candidate.name) && candidate.name.text === name)
      if (parameter) return isRowParameter(parameter)
    }
    return false
  })
}

function validChoices(sync: Omit<CrudTableSync, 'sorting'>, choices: CrudTableSyncChoices | undefined): CrudTableSyncChoices {
  const added = new Set(sync.added.map(field => field.name))
  const removed = new Set(sync.removed.map(field => field.name))
  const renames: Record<string, string> = {}
  const source =
    choices?.renames ?? Object.fromEntries(sync.removed.flatMap(field => (field.suggested ? [[field.name, field.suggested]] : [])))

  for (const [from, to] of Object.entries(source)) {
    if (removed.has(from) && added.has(to) && !Object.values(renames).includes(to)) renames[from] = to
  }
  const targets = new Set(Object.values(renames))
  const columns = (choices?.columns ?? []).filter(
    name => !targets.has(name) && sync.added.some(field => field.name === name && field.column)
  )
  return { columns, renames }
}

export type CrudTableSyncResult = {
  choices: CrudTableSyncChoices
  files: Partial<CrudTableSources>
  notes: string[]
  sync: CrudTableSync
}

/** Actualiza la fila, el orden y las columnas de una tabla de CRUD con el listado del contrato. `null` si los archivos no siguen el formato del generador. */
export function syncCrudTable(
  files: CrudTableSources,
  sources: CrudTableSources,
  resource: NbaseCrudResource,
  requested?: CrudTableSyncChoices
): CrudTableSyncResult | null {
  const service = parse(files.service, sources.service)
  const schema = parse(files.schema, sources.schema)
  const table = parse(files.table, sources.table)

  const rowSchemaCall = findVariable(service, 'rowSchema')?.initializer
  const rowSchemaArgument = rowSchemaCall && ts.isCallExpression(rowSchemaCall) ? rowSchemaCall.arguments[1] : undefined
  const rowSchemaName = rowSchemaArgument && ts.isIdentifier(rowSchemaArgument) ? rowSchemaArgument.text : null
  const rowObject = rowSchemaName ? zodObject(findVariable(schema, rowSchemaName)?.initializer) : null
  const contractObject = zodObject(findVariable(parse('contract.ts', `const row = ${resource.item.zod}`), 'row')?.initializer)
  const tableColumns = readColumns(table)
  if (!rowObject || !contractObject || !tableColumns) return null

  const rowType =
    findNode(
      schema,
      (node): node is ts.TypeAliasDeclaration =>
        ts.isTypeAliasDeclaration(node) && node.type.getText(schema).includes(`typeof ${rowSchemaName}`)
    )?.name.text ?? null
  const code = objectProperties(rowObject)
  const contract = objectProperties(contractObject)
  const contractNames = [...contract.keys()]
  const initializer = (map: Map<string, ts.PropertyAssignment>, name: string) => map.get(name)?.initializer.getText() ?? ''

  const addedNames = contractNames.filter(name => !code.has(name))
  const removedNames = [...code.keys()].filter(name => !contract.has(name))
  const candidates = new Map(
    removedNames.map(name => [
      name,
      addedNames.filter(added => normalized(initializer(contract, added)) === normalized(initializer(code, name))),
    ])
  )
  const isUniqueCandidate = (name: string) => [...candidates.values()].filter(list => list.includes(name)).length === 1
  const fields: Omit<CrudTableSync, 'sorting'> = {
    added: addedNames.map(name => ({ column: resource.columns.some(column => column.name === name), name })),
    removed: removedNames.map(name => {
      const [only, ...others] = candidates.get(name) ?? []
      return { name, suggested: only && others.length === 0 && isUniqueCandidate(only) ? only : null }
    }),
  }
  const choices = validChoices(fields, requested)
  const renamed = (name: string) => choices.renames[name] ?? name
  const deleted = new Set(removedNames.filter(name => !choices.renames[name]))
  const renameTargets = new Set(Object.values(choices.renames))
  const notes: string[] = []

  const schemaEdits: Edit[] = []
  for (const name of removedNames) {
    const property = code.get(name) as ts.PropertyAssignment
    const target = choices.renames[name]
    schemaEdits.push(
      target
        ? { end: property.getEnd(), start: property.getStart(), text: `${propertyKey(target)}: ${initializer(contract, target)}` }
        : removeElement(sources.schema, property)
    )
  }
  const pendingInserts = new Map<ts.Node | null, string[]>()
  for (const name of addedNames.filter(candidate => !renameTargets.has(candidate))) {
    const previous = contractNames
      .slice(0, contractNames.indexOf(name))
      .reverse()
      .map(
        candidate => code.get(candidate) ?? code.get(Object.keys(choices.renames).find(from => choices.renames[from] === candidate) ?? '')
      )
      .find(Boolean)
    const anchor = previous ?? null
    pendingInserts.set(anchor, [...(pendingInserts.get(anchor) ?? []), `${propertyKey(name)}: ${initializer(contract, name)}`])
  }
  for (const [anchor, lines] of pendingInserts) {
    schemaEdits.push(anchor ? insertAfter(anchor, lines.join(',\n')) : insertFirst(rowObject, lines.join(',\n')))
  }

  const sortObject = findVariable(service, 'sortFields')?.initializer
  if (sortObject && !ts.isObjectLiteralExpression(sortObject)) return null
  const oldEntries = sortObject ? [...objectProperties(sortObject)].map(([key, property]) => [key, stringValue(property)] as const) : []
  if (oldEntries.some(([, value]) => value === null)) return null

  const contractSort = new Set(resource.sortFields)
  const columnOf = (name: string) => resource.columns.find(column => column.name === name)
  const sortable = (name: string) => {
    const column = columnOf(name)
    return Boolean(column && isSortableColumn(column, resource.sortFields))
  }
  const mappedOld = oldEntries.map(([key, value]) => [renamed(key), renamed(value as string)] as const)
  const entries = mappedOld.filter(([, value]) => contractSort.has(value))
  const hasEntry = (key: string) => entries.some(([entry]) => entry === key)
  for (const column of tableColumns.columns) {
    const key = renamed(column.key)
    if (hasEntry(key) || deleted.has(column.key)) continue
    if (column.type === 'status') {
      if (contractSort.has('isActive') && !entries.some(([, value]) => value === 'isActive')) entries.push([key, 'isActive'])
    } else if (sortable(key)) {
      entries.push([key, key])
    }
  }
  for (const name of choices.columns) if (sortable(name) && !hasEntry(name)) entries.push([name, name])

  const oldKeys = new Set(mappedOld.map(([key]) => key))
  const newKeys = new Set(entries.map(([key]) => key))
  const sorting = {
    added: [...newKeys].filter(key => !oldKeys.has(key) && !choices.columns.includes(key)),
    removed: [...oldKeys].filter(key => !newKeys.has(key) && !deleted.has(key)),
  }

  const serviceEdits: Edit[] = []
  const sortSource = `{ ${entries.map(([key, value]) => `${propertyKey(key)}: '${value}'`).join(', ')} }`
  if (sortObject) {
    if (normalized(sortObject.getText()) !== normalized(sortSource)) {
      serviceEdits.push({ end: sortObject.getEnd(), start: sortObject.getStart(), text: sortSource })
    }
  } else if (entries.length > 0) {
    const pageQuery = findNode(
      service,
      (node): node is ts.CallExpression =>
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === 'toPageQuery' &&
        node.arguments.length === 1
    )
    const statement = findVariable(service, 'rowSchema')?.parent.parent
    if (pageQuery && statement) {
      serviceEdits.push({
        end: statement.getEnd(),
        start: statement.getEnd(),
        text: `\n\n${sortFieldsComment}\nconst sortFields = ${sortSource}`,
      })
      serviceEdits.push({ end: pageQuery.arguments.end, start: pageQuery.arguments.end, text: ', sortFields' })
    } else {
      notes.push(`El backend ordena por ${entries.map(([key]) => key).join(', ')}: pasar sortFields a toPageQuery en ${files.service}.`)
    }
  }

  const tableEdits: Edit[] = []
  const editedAccesses = new Set<ts.Node>()
  const removedColumns = tableColumns.columns.filter(column => column.type !== 'status' && deleted.has(column.key))
  for (const column of removedColumns) tableEdits.push(removeElement(sources.table, column.node))

  const keptFieldColumns = tableColumns.columns.filter(column => column.type !== 'status' && !deleted.has(column.key))
  const lostRowHeader = removedColumns.some(column => column.properties.has('isRowHeader'))
  const newRowHeader = lostRowHeader ? keptFieldColumns.find(column => !column.properties.has('isRowHeader')) : undefined
  const anchorFor = (column: TableColumn) => column.properties.get('header') ?? column.properties.get('id')

  for (const column of tableColumns.columns) {
    if (deleted.has(column.key) && column.type !== 'status') continue
    const target = choices.renames[column.key]
    const id = column.properties.get('id')
    if (target && id) tableEdits.push({ end: id.initializer.getEnd(), start: id.initializer.getStart(), text: `'${target}'` })

    const extra: string[] = []
    if (column === newRowHeader) extra.push('isRowHeader: true')
    const key = renamed(column.key)
    const sortingProperty = column.properties.get('allowsSorting')
    if (sorting.added.includes(key) && !sortingProperty) extra.push('allowsSorting: true')
    if (sorting.removed.includes(key) && sortingProperty) tableEdits.push(removeElement(sources.table, sortingProperty))

    const anchor = anchorFor(column)
    if (extra.length > 0) tableEdits.push(anchor ? insertAfter(anchor, extra.join(', ')) : insertFirst(column.node, extra.join(', ')))
  }

  const accesses = rowFieldAccesses(table, rowType, tableColumns.array)
  for (const access of accesses) {
    const target = choices.renames[access.name.text]
    if (!target || editedAccesses.has(access)) continue
    editedAccesses.add(access)
    tableEdits.push({ end: access.name.getEnd(), start: access.name.getStart(), text: target })
  }
  const outsideRemoved = accesses.filter(
    access =>
      deleted.has(access.name.text) && !removedColumns.some(column => access.pos >= column.node.pos && access.end <= column.node.end)
  )
  for (const name of new Set(outsideRemoved.map(access => access.name.text))) {
    notes.push(`La tabla usa ${name} fuera de su columna: ajustarlo a mano; bun run check:types lo marca.`)
  }

  const lastFieldColumn = keptFieldColumns.at(-1)
  const newColumns = choices.columns.flatMap(name => {
    const column = columnOf(name)
    return column ? [columnLine(column, false, resource.sortFields).trim().replace(/,$/, '')] : []
  })
  if (newColumns.length > 0) {
    tableEdits.push(
      lastFieldColumn ? insertAfter(lastFieldColumn.node, newColumns.join(',\n')) : insertFirst(tableColumns.array, newColumns.join(',\n'))
    )
  }

  if (removedNames.length > 0) {
    notes.push('Otros archivos que usen la fila, como el modal de edición, los marca bun run check:types si hace falta ajustarlos.')
  }

  const changed: Partial<CrudTableSources> = {}
  if (schemaEdits.length > 0) changed.schema = applyEdits(sources.schema, schemaEdits)
  if (serviceEdits.length > 0) changed.service = applyEdits(sources.service, serviceEdits)
  if (tableEdits.length > 0) changed.table = applyEdits(sources.table, tableEdits)

  return { choices, files: changed, notes, sync: { ...fields, sorting } }
}

export const crudTableFiles = ({ feature, name }: CrudTableKey): CrudTableSources => ({
  schema: `shared/schemas/${feature}/${name}-crud.schema.ts`,
  service: `server/services/${feature}/${name}.service.ts`,
  table: `src/features/${feature}/components/${name}-table.tsx`,
})

/** Tablas generadas por `generate:crud`: servicio con `rowSchema` vinculado a un DTO, schema de la fila y componente de la tabla. */
export function listCrudTables(repositoryRoot: string): CrudTableKey[] {
  const servicesDirectory = path.join(repositoryRoot, 'server/services')
  if (!existsSync(servicesDirectory)) return []

  return readdirSync(servicesDirectory, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .flatMap(entry =>
      readdirSync(path.join(servicesDirectory, entry.name))
        .filter(file => file.endsWith('.service.ts'))
        .map(file => ({ feature: entry.name, name: file.slice(0, -'.service.ts'.length) }))
    )
    .filter(key => {
      const files = crudTableFiles(key)
      if (!existsSync(path.join(repositoryRoot, files.schema)) || !existsSync(path.join(repositoryRoot, files.table))) return false
      return /const rowSchema = nbaseResponse\(/.test(readFileSync(path.join(repositoryRoot, files.service), 'utf8'))
    })
}

function readCrudTable(repositoryRoot: string, key: CrudTableKey, choices?: CrudTableSyncChoices) {
  const files = crudTableFiles(key)
  const sources = {
    schema: readFileSync(path.join(repositoryRoot, files.schema), 'utf8'),
    service: readFileSync(path.join(repositoryRoot, files.service), 'utf8'),
    table: readFileSync(path.join(repositoryRoot, files.table), 'utf8'),
  }
  const resource = readCrudResourceOfService(repositoryRoot, sources.service)
  const result = resource ? syncCrudTable(files, sources, resource, choices) : null
  return result && resource ? { files, resource, result } : null
}

/** `feature` y `name` solo sirven para buscar una tabla de `listCrudTables`; nunca se usan para construir rutas. */
export async function planCrudTableSync(repositoryRoot: string, key: CrudTableKey, choices?: CrudTableSyncChoices) {
  const table = listCrudTables(repositoryRoot).find(candidate => candidate.feature === key.feature && candidate.name === key.name)
  if (!table) throw new GeneratorError(`No existe la tabla de CRUD ${key.feature}/${key.name}.`, 404)
  const crud = readCrudTable(repositoryRoot, table, choices)
  if (!crud) {
    throw new GeneratorError(
      `La tabla ${table.feature}/${table.name} no sigue el formato de generate:crud o su listado no está en el contrato.`,
      422
    )
  }

  const { files, result } = crud
  const changes = (Object.keys(result.files) as Array<keyof CrudTableSources>).map(file => ({
    content: result.files[file] as string,
    path: files[file],
  }))
  return { choices: result.choices, plan: await planChanges(repositoryRoot, changes, result.notes), sync: result.sync }
}

export async function applyCrudTableSync(
  repositoryRoot: string,
  key: CrudTableKey,
  choices: CrudTableSyncChoices,
  expectedHashes: Record<string, string>
) {
  const { plan } = await planCrudTableSync(repositoryRoot, key, choices)
  return { written: applyPlannedFiles(repositoryRoot, plan.files, expectedHashes) }
}

export function crudTableSyncNotes({ added, removed, sorting }: CrudTableSync) {
  const suggested = new Set(removed.flatMap(field => field.suggested ?? []))
  const newFields = added.filter(field => !suggested.has(field.name)).map(field => field.name)
  const gone = removed.filter(field => !field.suggested).map(field => field.name)
  return [
    ...removed.flatMap(field =>
      field.suggested
        ? [`${field.name} ya no está en la respuesta y ${field.suggested} es nuevo y del mismo tipo: posible cambio de nombre.`]
        : []
    ),
    ...(gone.length > 0 ? [`Campos que ya no están en la respuesta: ${gone.join(', ')}.`] : []),
    ...(newFields.length > 0 ? [`Campos nuevos en la respuesta: ${newFields.join(', ')}.`] : []),
    ...(sorting.added.length > 0 ? [`Columnas que el backend permite ordenar y la tabla no: ${sorting.added.join(', ')}.`] : []),
    ...(sorting.removed.length > 0 ? [`Columnas que la tabla ordena y el backend ya no: ${sorting.removed.join(', ')}.`] : []),
  ]
}

export type CrudTableReport = CrudTableKey & { endpoint: string; notes: string[]; table: string }

/** Tablas de CRUD cuya fila, orden o columnas no coinciden con el listado del contrato guardado. */
export function crudTableReport(repositoryRoot: string): CrudTableReport[] {
  return listCrudTables(repositoryRoot).flatMap(key => {
    const crud = readCrudTable(repositoryRoot, key)
    const notes = crud ? crudTableSyncNotes(crud.result.sync) : []
    return crud && notes.length > 0 ? [{ ...key, endpoint: `GET ${crud.resource.path}`, notes, table: crud.files.table }] : []
  })
}
