import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { JsonSchema, OpenApiDocument } from '../../src/dev/contract-checker/core/openapi-contract'
import type { NbaseCrudResourceOption, NbaseEndpointOption } from '../../src/dev/feature-builder/core/generator-options'
import type { FormContractEndpoint } from '../../src/dev/form-builder/core/file-plan'
import { compareFieldRules, type TargetCompatibility, type TargetSchema } from '../../src/dev/form-builder/core/form-compatibility'
import type { FieldSpec } from '../../src/dev/form-builder/core/form-spec'
import { GeneratorError } from './generators/errors'
import { nbaseSnapshotFile } from './nbase-openapi'
import { nbaseApiPrefix, operationKey, scanNbaseOperations } from './nbase-operations'

type HttpMethod = 'delete' | 'get' | 'patch' | 'post' | 'put'

type Operation = {
  parameters?: Array<{ in: string; name: string; required?: boolean; schema?: JsonSchema }>
  requestBody?: { content?: Record<string, { schema?: JsonSchema }>; required?: boolean }
  responses?: Record<string, { content?: Record<string, { schema?: JsonSchema }> }>
  security?: unknown[]
  summary?: string
}

type NbaseEndpointResult =
  | { kind: 'dto'; dto: string; schema: JsonSchema }
  | { kind: 'dto-list'; dto: string; schema: JsonSchema }
  | { kind: 'schema'; schema: JsonSchema }
  | { kind: 'empty' }

export type NbaseEndpointField = { name: string; required: boolean; schema: JsonSchema; source: 'body' | 'path' | 'query' }

export type NbaseEndpointDescription = {
  bodyDto: string | null
  fields: NbaseEndpointField[]
  method: Uppercase<HttpMethod>
  path: string
  result: NbaseEndpointResult
  summary: string
}

const httpMethods: HttpMethod[] = ['get', 'post', 'put', 'patch', 'delete']
const jsonType = 'application/json'
const identifierPattern = /^[A-Za-z_$][\w$]*$/
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const refName = (schema: JsonSchema | undefined) => schema?.$ref?.split('/').pop() ?? null

export function readNbaseContract(repositoryRoot: string) {
  return JSON.parse(readFileSync(path.join(repositoryRoot, nbaseSnapshotFile), 'utf8')) as OpenApiDocument
}

function operationsOf(document: OpenApiDocument) {
  return Object.entries(document.paths).flatMap(([contractPath, item]) =>
    httpMethods.flatMap(method => {
      const operation = item[method] as Operation | undefined
      return operation && contractPath.startsWith(nbaseApiPrefix) ? [{ contractPath, method, operation }] : []
    })
  )
}

function successResponse(operation: Operation) {
  const status = Object.keys(operation.responses ?? {})
    .filter(code => code.startsWith('2'))
    .sort()[0]
  return status ? { content: operation.responses?.[status]?.content, status } : null
}

/**
 * Una action solo llama endpoints con sesión porque los públicos son los de autenticación, que el BFF maneja como
 * sesión. Los binarios y multipart necesitan código propio.
 */
function isGeneratable(operation: Operation) {
  const success = successResponse(operation)
  const requestTypes = Object.keys(operation.requestBody?.content ?? {})
  const responseTypes = Object.keys(success?.content ?? {})

  return (
    Boolean(operation.security?.length) &&
    requestTypes.every(type => type === jsonType) &&
    success !== null &&
    (success.status === '204' ? responseTypes.length === 0 : responseTypes.includes(jsonType))
  )
}

const endpointKey = (method: string, contractPath: string) => `${method.toUpperCase()} ${contractPath.slice(nbaseApiPrefix.length)}`

export function listNbaseEndpoints(repositoryRoot: string): NbaseEndpointOption[] {
  const used = new Set(scanNbaseOperations(repositoryRoot).operations.keys())
  const document = readNbaseContract(repositoryRoot)

  return operationsOf(document)
    .filter(({ operation }) => isGeneratable(operation))
    .map(({ contractPath, method, operation }) => {
      const list = method === 'get' ? listDetails(document, operation) : null
      return {
        key: endpointKey(method, contractPath),
        ...(list ? { listColumns: list.columns.map(({ label, name }) => ({ label, name })) } : {}),
        summary: operation.summary ?? '',
        used: used.has(operationKey(method, contractPath)),
      }
    })
    .sort((left, right) => Number(left.used) - Number(right.used) || left.key.localeCompare(right.key))
}

function resolve(document: OpenApiDocument, schema: JsonSchema): JsonSchema {
  const name = refName(schema)
  const resolved = name ? (document.components?.schemas?.[name] ?? {}) : schema
  if (!resolved.allOf) return resolved

  // allOf de @nestjs/swagger (herencia de DTOs y enums con nombre): se combinan propiedades y requeridos. Las claves
  // junto al allOf (`title`, `nullable`) describen ese uso del esquema y prevalecen sobre las de la referencia.
  const { allOf, properties, required, ...siblings } = resolved
  const merged: JsonSchema = { properties: { ...properties }, required: [...(required ?? [])] }
  for (const part of allOf.map(item => resolve(document, item))) {
    Object.assign(merged, part, {
      properties: { ...merged.properties, ...part.properties },
      required: [...(merged.required ?? []), ...(part.required ?? [])],
    })
  }
  return Object.assign(merged, siblings)
}

function describeResult(operation: Operation): NbaseEndpointResult {
  const success = successResponse(operation)
  const schema = success?.content?.[jsonType]?.schema
  if (!schema) return { kind: 'empty' }

  const dto = refName(schema)
  if (dto) return { kind: 'dto', dto, schema }

  const itemDto = schema.type === 'array' ? refName(schema.items) : null
  if (itemDto && schema.items) return { kind: 'dto-list', dto: itemDto, schema: schema.items }

  return { kind: 'schema', schema }
}

export function describeNbaseEndpoint(document: OpenApiDocument, key: string): NbaseEndpointDescription {
  const [method = '', endpointPath = ''] = key.trim().split(/\s+/)
  const found = operationsOf(document).find(
    candidate => candidate.method === method.toLowerCase() && candidate.contractPath === `${nbaseApiPrefix}${endpointPath}`
  )

  if (!found) {
    throw new GeneratorError(`El endpoint "${key}" no existe en el contrato (${nbaseSnapshotFile}).`, 404)
  }
  if (!isGeneratable(found.operation)) {
    throw new GeneratorError(`El endpoint "${key}" no se puede generar: es público o no usa JSON en la petición o la respuesta.`)
  }

  const { operation } = found
  const fields: NbaseEndpointField[] = (operation.parameters ?? [])
    .filter(parameter => parameter.in === 'path' || parameter.in === 'query')
    .map(parameter => ({
      name: parameter.name,
      required: parameter.in === 'path' || Boolean(parameter.required),
      // Un parámetro de ruta vacío no forma una URL válida; con formato (uuid, fecha) basta el formato.
      schema:
        parameter.in === 'path' && !parameter.schema?.format
          ? { minLength: 1, ...parameter.schema }
          : (parameter.schema ?? { type: 'string' }),
      source: parameter.in as 'path' | 'query',
    }))

  const bodySchema = operation.requestBody?.content?.[jsonType]?.schema
  if (bodySchema) {
    const body = resolve(document, bodySchema)
    if (body.type !== 'object' && !body.properties) {
      throw new GeneratorError(`El cuerpo de "${key}" no es un objeto: la action no puede generarlo.`)
    }
    const required = new Set(body.required)
    for (const [name, schema] of Object.entries(body.properties ?? {})) {
      fields.push({ name, required: required.has(name), schema, source: 'body' })
    }
  }

  const names = new Set<string>()
  for (const field of fields) {
    if (!identifierPattern.test(field.name)) {
      throw new GeneratorError(`"${field.name}" de "${key}" no es un nombre de campo válido en TypeScript.`)
    }
    if (names.has(field.name)) {
      throw new GeneratorError(
        `"${field.name}" aparece en la ruta, la consulta o el cuerpo de "${key}" a la vez: la action no puede unirlos.`
      )
    }
    names.add(field.name)
  }

  return {
    bodyDto: refName(bodySchema),
    fields,
    method: found.method.toUpperCase() as Uppercase<HttpMethod>,
    path: endpointPath,
    result: describeResult(operation),
    summary: operation.summary ?? '',
  }
}

const quote = (value: unknown) => JSON.stringify(value)

/**
 * El esquema de entrada (`input`) incluye las restricciones de class-validator y el de salida (`output`) solo los
 * tipos, para no rechazar datos que el backend ya validó.
 */
export function toZodSource(document: OpenApiDocument, schema: JsonSchema, mode: 'input' | 'output', depth = 0): string {
  if (depth > 8) return 'z.unknown()'

  const resolved = resolve(document, schema)
  const nullable = schema.nullable || resolved.nullable ? '.nullable()' : ''
  const strings = (resolved.enum ?? []).filter((value): value is string => typeof value === 'string')

  if (strings.length > 0 && strings.length === resolved.enum?.length) {
    return `z.enum([${strings.map(quote).join(', ')}])${nullable}`
  }

  switch (resolved.type) {
    case 'string':
      return `${stringBase(resolved.format)}${mode === 'input' ? stringRules(resolved) : ''}${nullable}`
    case 'integer':
    case 'number':
      return `z.number()${resolved.type === 'integer' ? '.int()' : ''}${mode === 'input' ? numberRules(resolved) : ''}${nullable}`
    case 'boolean':
      return `z.boolean()${nullable}`
    case 'array': {
      const item = resolved.items ? toZodSource(document, resolved.items, mode, depth + 1) : 'z.unknown()'
      const rules = mode === 'input' ? arrayRules(resolved) : ''
      return `z.array(${item})${rules}${nullable}`
    }
    default:
      if (resolved.properties) return `${objectSource(document, resolved, mode, depth)}${nullable}`
      if (resolved.type === 'object') return `z.record(z.string(), z.unknown())${nullable}`
      return 'z.unknown()'
  }
}

function stringBase(format: string | undefined) {
  switch (format) {
    case 'email':
      return 'z.string().refine(isValidEmail)'
    case 'uuid':
      return 'z.uuid()'
    case 'date':
      return 'z.iso.date()'
    case 'date-time':
      return 'z.iso.datetime({ offset: true })'
    case 'uri':
      return 'z.url()'
    default:
      return 'z.string()'
  }
}

function stringRules(schema: JsonSchema) {
  return [
    schema.minLength === undefined ? '' : `.min(${schema.minLength})`,
    schema.maxLength === undefined ? '' : `.max(${schema.maxLength})`,
    schema.pattern === undefined ? '' : `.regex(new RegExp(${quote(schema.pattern)}))`,
  ].join('')
}

function numberRules(schema: JsonSchema) {
  return `${schema.minimum === undefined ? '' : `.min(${schema.minimum})`}${schema.maximum === undefined ? '' : `.max(${schema.maximum})`}`
}

function arrayRules(schema: JsonSchema) {
  return `${schema.minItems === undefined ? '' : `.min(${schema.minItems})`}${schema.maxItems === undefined ? '' : `.max(${schema.maxItems})`}`
}

function objectSource(document: OpenApiDocument, schema: JsonSchema, mode: 'input' | 'output', depth: number) {
  const required = new Set(schema.required)
  const entries = Object.entries(schema.properties ?? {}).map(([name, property]) => {
    const key = identifierPattern.test(name) ? name : quote(name)
    return `${key}: ${toZodSource(document, property, mode, depth + 1)}${required.has(name) ? '' : '.optional()'}`
  })
  return `z.object({ ${entries.join(', ')} })`
}

export function inputFieldsSource(document: OpenApiDocument, fields: NbaseEndpointField[]) {
  return fields
    .map(field => `  ${field.name}: ${toZodSource(document, field.schema, 'input')}${field.required ? '' : '.optional()'},`)
    .join('\n')
}

export type NbaseBodyField = { name: string; nullable: boolean; required: boolean; schema: JsonSchema }

export type NbaseBody = { dto: string | null; fields: NbaseBodyField[] }

export type NbaseCrudColumn = {
  display: 'boolean' | 'date' | 'datetime' | 'list' | 'number' | 'text'
  label: string
  name: string
  nullable: boolean
}

export type NbaseCrudResource = Omit<NbaseCrudResourceOption, 'columns' | 'formOptionFields'> & {
  columns: NbaseCrudColumn[]
  createBody: NbaseBody | null
  item: { dto: string | null; zod: string }
  param: string
  sortFields: string[]
  updateBody: NbaseBody | null
}

export function toFieldLabel(name: string, schema?: JsonSchema) {
  if (schema?.title?.trim()) return schema.title.trim()
  const words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const propertiesOf = (document: OpenApiDocument, schema: JsonSchema | undefined) =>
  schema ? (resolve(document, schema).properties ?? {}) : {}

function resolveDeep(document: OpenApiDocument, schema: JsonSchema): JsonSchema {
  const resolved = resolve(document, schema)
  return resolved.items ? { ...resolved, items: resolve(document, resolved.items) } : resolved
}

function listItemSchema(document: OpenApiDocument, operation: Operation | undefined) {
  const list = propertiesOf(document, operation?.responses?.['200']?.content?.[jsonType]?.schema)
  return list.items?.items && list.meta ? list.items.items : null
}

const queryParameter = (operation: Operation | undefined, name: string) =>
  operation?.parameters?.find(parameter => parameter.in === 'query' && parameter.name === name)

function describeBody(document: OpenApiDocument, operation: Operation | undefined): NbaseBody | null {
  if (!operation) return null
  const schema = operation.requestBody?.content?.[jsonType]?.schema
  if (!schema) return { dto: null, fields: [] }

  const resolved = resolve(document, schema)
  const required = new Set(resolved.required)
  return {
    dto: refName(schema),
    fields: Object.entries(resolved.properties ?? {}).map(([name, property]) => {
      const fieldSchema = resolveDeep(document, property)
      return { name, nullable: Boolean(fieldSchema.nullable), required: required.has(name), schema: fieldSchema }
    }),
  }
}

const bodyOperations = (document: OpenApiDocument) =>
  operationsOf(document).filter(({ operation }) => isGeneratable(operation) && operation.requestBody?.content?.[jsonType]?.schema)

export function listNbaseBodyEndpoints(repositoryRoot: string): FormContractEndpoint[] {
  return bodyOperations(readNbaseContract(repositoryRoot))
    .map(({ contractPath, method, operation }) => ({
      dto: refName(operation.requestBody?.content?.[jsonType]?.schema),
      key: endpointKey(method, contractPath),
      summary: operation.summary ?? '',
    }))
    .sort((left, right) => left.key.localeCompare(right.key))
}

export function readNbaseBodies(repositoryRoot: string) {
  const document = readNbaseContract(repositoryRoot)
  return new Map(
    bodyOperations(document).flatMap(({ contractPath, method, operation }) => {
      const body = describeBody(document, operation)
      return body ? [[endpointKey(method, contractPath), body] as const] : []
    })
  )
}

export function readNbaseBody(repositoryRoot: string, key: string): NbaseBody {
  const document = readNbaseContract(repositoryRoot)
  const match = bodyOperations(document).find(({ contractPath, method }) => endpointKey(method, contractPath) === key)
  const body = match ? describeBody(document, match.operation) : null
  if (!body) throw new GeneratorError(`El endpoint "${key}" no tiene un cuerpo JSON en el contrato (${nbaseSnapshotFile}).`, 404)
  return body
}

function columnDisplay(schema: JsonSchema): NbaseCrudColumn['display'] | null {
  switch (schema.type) {
    case 'boolean':
      return 'boolean'
    case 'integer':
    case 'number':
      return 'number'
    case 'string':
      return schema.format === 'date' ? 'date' : schema.format === 'date-time' ? 'datetime' : 'text'
    case 'array':
      return ['integer', 'number', 'string'].includes(schema.items?.type ?? '') ? 'list' : null
    default:
      return null
  }
}

function crudColumns(document: OpenApiDocument, item: Record<string, JsonSchema>): NbaseCrudColumn[] {
  return Object.entries(item).flatMap(([name, property]) => {
    const schema = resolveDeep(document, property)
    const display = columnDisplay(schema)
    return display && name !== 'id' && name !== 'isActive' && identifierPattern.test(name)
      ? [{ display, label: toFieldLabel(name, schema), name, nullable: Boolean(schema.nullable) }]
      : []
  })
}

function listDetails(document: OpenApiDocument, list: Operation | undefined) {
  const itemSchema = listItemSchema(document, list)
  const item = itemSchema ? propertiesOf(document, itemSchema) : null
  // La tabla identifica cada fila por su `id`.
  if (!itemSchema || !item || item.id?.type !== 'string') return null

  const sortValues = queryParameter(list, 'sort')?.schema?.enum ?? []
  return {
    columns: crudColumns(document, item),
    item,
    itemSchema,
    sortFields: sortValues.filter((value): value is string => typeof value === 'string' && !value.startsWith('-')),
  }
}

/** Listado paginado de NBase que una tabla puede mostrar: `GET` con `{ items, meta }` e `id` en cada fila. */
export type NbaseListEndpoint = {
  columns: NbaseCrudColumn[]
  hasStatus: boolean
  isActiveFilter: boolean
  isSearchable: boolean
  key: string
  sortFields: string[]
}

export function describeListEndpoint(document: OpenApiDocument, key: string): NbaseListEndpoint | null {
  const [method, endpointPath] = key.split(' ')
  const list = method === 'GET' ? (document.paths[`${nbaseApiPrefix}${endpointPath}`]?.get as Operation | undefined) : undefined
  const details = listDetails(document, list)
  if (!details) return null

  return {
    columns: details.columns,
    hasStatus: details.item.isActive?.type === 'boolean',
    isActiveFilter: Boolean(queryParameter(list, 'isActive')),
    isSearchable: Boolean(queryParameter(list, 'search')),
    key,
    sortFields: details.sortFields,
  }
}

export function readListEndpoint(repositoryRoot: string, key: string) {
  return describeListEndpoint(readNbaseContract(repositoryRoot), key)
}

function crudResource(document: OpenApiDocument, resourcePath: string): NbaseCrudResource | null {
  const prefix = `${nbaseApiPrefix}${resourcePath}`
  const collection = document.paths[prefix]
  const list = collection?.get as Operation | undefined
  const details = listDetails(document, list)
  if (!details) return null
  const { item, itemSchema } = details

  const recordPath = Object.keys(document.paths).find(candidate => new RegExp(`^${escapeRegExp(prefix)}/\\{\\w+\\}$`).test(candidate))
  const record = recordPath ? document.paths[recordPath] : undefined
  const update = record?.patch as Operation | undefined
  const updateBody = describeBody(document, update)

  return {
    activation:
      item.isActive?.type === 'boolean'
        ? {
            filter: Boolean(queryParameter(list, 'isActive')),
            toggle: Boolean(updateBody?.fields.some(field => field.name === 'isActive')),
          }
        : null,
    columns: details.columns,
    create: Boolean(collection?.post),
    createBody: describeBody(document, collection?.post as Operation | undefined),
    item: { dto: refName(itemSchema), zod: toZodSource(document, itemSchema, 'output') },
    param: recordPath?.slice(prefix.length + 2, -1) ?? 'id',
    path: resourcePath,
    remove: Boolean(record?.delete),
    sortFields: details.sortFields,
    update: Boolean(update),
    updateBody,
  }
}

export function listCrudResources(document: OpenApiDocument): NbaseCrudResource[] {
  return Object.keys(document.paths)
    .filter(contractPath => contractPath.startsWith(nbaseApiPrefix) && !contractPath.endsWith('}'))
    .flatMap(contractPath => crudResource(document, contractPath.slice(nbaseApiPrefix.length)) ?? [])
}

export function describeCrudResource(document: OpenApiDocument, resourcePath: string): NbaseCrudResource {
  const normalized = resourcePath.replace(/\/$/, '')
  const resource = crudResource(document, normalized)

  if (!resource) {
    const available = listCrudResources(document).map(candidate => candidate.path)
    throw new GeneratorError(
      `El contrato no tiene un listado paginado en GET ${normalized}: la tabla del CRUD lo necesita. ` +
        (available.length > 0 ? `Recursos disponibles: ${available.join(', ')}.` : 'El contrato no tiene recursos con listado paginado.')
    )
  }

  return resource
}

export function readCrudResource(repositoryRoot: string, resourcePath: string) {
  return describeCrudResource(readNbaseContract(repositoryRoot), resourcePath)
}

export function crudBodyFields(body: NbaseBody | null) {
  return body?.fields.filter(field => field.name !== 'id' && field.name !== 'isActive') ?? []
}

export function bodyTargetSchema(body: NbaseBody): TargetSchema {
  return {
    properties: Object.fromEntries(body.fields.map(field => [field.name, field.schema])),
    required: body.fields.filter(field => field.required).map(field => field.name),
    type: 'object',
  }
}

export function crudFormCompatibility(form: { fields: FieldSpec[]; name: string }, resource: NbaseCrudResource): TargetCompatibility {
  const fieldNames = form.fields.map(field => field.name)
  const accepted = new Set([...crudBodyFields(resource.createBody), ...crudBodyFields(resource.updateBody)].map(field => field.name))
  const extra = fieldNames.filter(name => !accepted.has(name))
  const missing = resource.create
    ? crudBodyFields(resource.createBody)
        .filter(field => field.required && !fieldNames.includes(field.name))
        .map(field => field.name)
    : []
  const createDto = resource.createBody?.dto ? ` (${resource.createBody.dto})` : ''
  const notes: string[] = []

  if (extra.length > 0) {
    notes.push(
      `El formulario ${form.name} tiene campos que ${resource.path} no acepta: ${extra.join(', ')}. Llegan validados a la ` +
        'server action, pero el servicio no los envía al backend; usarlos para preparar los datos o quitarlos.'
    )
  }
  if (missing.length > 0) {
    notes.push(
      `POST ${resource.path}${createDto} exige ${missing.join(', ')}, que el formulario ${form.name} no incluye: completarlos ` +
        'en el servicio antes de enviar el alta, o el backend la rechazará.'
    )
  }

  const body = resource.createBody ?? resource.updateBody
  const subject = resource.createBody ? `POST ${resource.path}` : `PATCH ${resource.path}/{${resource.param}}`
  const rules = body ? compareFieldRules(form.fields, bodyTargetSchema({ ...body, fields: crudBodyFields(body) }), subject) : null
  notes.push(...(rules?.notes ?? []))

  const result: TargetCompatibility = { notes, status: notes.length > 0 ? 'warning' : 'compatible' }
  return rules?.fixes ? { ...result, fixes: rules.fixes } : result
}

/** El listado es el `GET` de la función que devuelve el `TableResult` de la tabla o, si no la hay, el primer `GET`. */
export function readCrudResourceOfService(repositoryRoot: string, serviceSource: string) {
  const get = /method: 'GET',\s*path: '([^']+)'/
  const listPath = (new RegExp(`TableResult<[\\s\\S]*?${get.source}`).exec(serviceSource) ?? get.exec(serviceSource))?.[1]
  if (!listPath) return null

  try {
    return readCrudResource(repositoryRoot, listPath)
  } catch {
    return null
  }
}
