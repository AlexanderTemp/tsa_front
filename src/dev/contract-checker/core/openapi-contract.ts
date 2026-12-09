/**
 * La comparación cubre lo que genera @nestjs/swagger (OpenAPI 3.0): objetos, arreglos, `nullable`, enums, formatos,
 * restricciones de class-validator y referencias a `components.schemas`. Cualquier otra regla se informa de forma
 * genérica con su valor anterior y nuevo.
 */

export type JsonSchema = {
  $ref?: string
  additionalProperties?: boolean | JsonSchema
  allOf?: JsonSchema[]
  default?: unknown
  enum?: unknown[]
  example?: unknown
  format?: string
  items?: JsonSchema
  maxItems?: number
  maxLength?: number
  maximum?: number
  minItems?: number
  minLength?: number
  minimum?: number
  nullable?: boolean
  pattern?: string
  properties?: Record<string, JsonSchema>
  required?: string[]
  title?: string
  type?: string
  uniqueItems?: boolean
  'x-parameter-group'?: string
  'x-pattern-message'?: string
}

type MediaContent = Record<string, { schema?: JsonSchema }>

type OpenApiParameter = { in: string; name: string; required?: boolean; schema?: JsonSchema }

type OpenApiOperation = {
  parameters?: OpenApiParameter[]
  requestBody?: { content?: MediaContent; required?: boolean }
  responses?: Record<string, { content?: MediaContent }>
}

export type OpenApiDocument = {
  components?: { schemas?: Record<string, JsonSchema> }
  info?: { title?: string; version?: string }
  openapi: string
  paths: Record<string, Partial<Record<HttpMethod, OpenApiOperation>>>
}

type ContractSeverity = 'breaking' | 'compatible'

export type ContractChange = {
  location: string
  message: string
  operations: string[]
  severity: ContractSeverity
}

export type ContractReport = {
  breaking: ContractChange[]
  checkedOperations: number
  compatible: ContractChange[]
  skippedOperations: number
}

type HttpMethod = 'delete' | 'get' | 'patch' | 'post' | 'put'

const httpMethods: HttpMethod[] = ['get', 'post', 'put', 'patch', 'delete']

/**
 * - `request`: el frontend envía datos con la forma del snapshot; el backend debe seguir aceptándolos.
 * - `response`: el backend responde; los esquemas del frontend deben seguir aceptando la respuesta.
 */
type Direction = 'request' | 'response'

type Context = {
  actual: OpenApiDocument
  add: (severity: ContractSeverity, location: string, message: string) => void
  direction: Direction
  expected: OpenApiDocument
  visited: Set<string>
}

const upperBounds = [
  ['maxLength', 'La longitud máxima'],
  ['maxItems', 'La cantidad máxima de elementos'],
  ['maximum', 'El valor máximo'],
] as const

const lowerBounds = [
  ['minLength', 'La longitud mínima'],
  ['minItems', 'La cantidad mínima de elementos'],
  ['minimum', 'El valor mínimo'],
] as const

function refName(schema: JsonSchema | undefined) {
  return schema?.$ref?.split('/').pop()
}

function resolve(document: OpenApiDocument, schema: JsonSchema, depth = 0): JsonSchema {
  if (depth > 20) return schema

  const name = refName(schema)
  const target = name ? (document.components?.schemas?.[name] ?? {}) : schema

  if (target.$ref) return resolve(document, target, depth + 1)
  if (!target.allOf) return target

  const { allOf, ...rest } = target
  const parts = allOf.map(part => resolve(document, part, depth + 1))
  return {
    ...Object.assign({}, ...parts),
    ...rest,
    properties: Object.assign({}, ...parts.map(part => part.properties), rest.properties),
    required: [...parts.flatMap(part => part.required ?? []), ...(rest.required ?? [])],
  }
}

const normalizeType = (type: string | undefined) => (type === 'integer' ? 'number' : type)

const formatValues = (values: unknown[]) => values.map(value => JSON.stringify(value)).join(', ')

function compareNullable(context: Context, expected: JsonSchema, actual: JsonSchema, location: string) {
  if (Boolean(expected.nullable) === Boolean(actual.nullable)) return

  if (context.direction === 'response') {
    if (actual.nullable) context.add('breaking', location, 'Ahora puede ser null.')
    else context.add('compatible', location, 'Ya no puede ser null.')
  } else if (expected.nullable) {
    context.add('breaking', location, 'Ya no acepta null.')
  } else {
    context.add('compatible', location, 'Ahora acepta null.')
  }
}

function compareEnum(context: Context, expected: JsonSchema, actual: JsonSchema, location: string) {
  const { direction } = context

  if (expected.enum && actual.enum) {
    const added = actual.enum.filter(value => !expected.enum?.includes(value))
    const removed = expected.enum.filter(value => !actual.enum?.includes(value))

    if (added.length > 0) {
      context.add(direction === 'response' ? 'breaking' : 'compatible', location, `Valores nuevos: ${formatValues(added)}.`)
    }
    if (removed.length > 0) {
      context.add(direction === 'request' ? 'breaking' : 'compatible', location, `Valores eliminados: ${formatValues(removed)}.`)
    }
  } else if (actual.enum) {
    context.add(direction === 'request' ? 'breaking' : 'compatible', location, `Ahora solo admite: ${formatValues(actual.enum)}.`)
  } else if (expected.enum) {
    context.add(direction === 'response' ? 'breaking' : 'compatible', location, 'Ya no está limitado a una lista de valores.')
  }
}

function compareFormat(context: Context, expected: JsonSchema, actual: JsonSchema, location: string) {
  if (expected.format === actual.format) return

  // Solo rompe si el lado que valida pasa a exigir algo distinto: el backend en peticiones, el frontend en respuestas.
  const stricterSide = context.direction === 'request' ? actual.format : expected.format
  const message = actual.format ? `El formato cambió a "${actual.format}".` : `Ya no tiene formato "${expected.format}".`
  context.add(stricterSide ? 'breaking' : 'compatible', location, message)
}

const boundMessage = (label: string, before: number | undefined, after: number | undefined) =>
  after === undefined
    ? `${label} ya no tiene límite (antes ${before}).`
    : `${label} ahora es ${after}${before === undefined ? '' : ` (antes ${before})`}.`

/** Restricciones de class-validator: solo importan en lo que el frontend envía. */
function compareConstraints(expected: JsonSchema, actual: JsonSchema, location: string, context: Context) {
  for (const [key, label] of upperBounds) {
    const before = expected[key]
    const after = actual[key]
    if (after !== undefined && (before === undefined || after < before)) {
      context.add('breaking', location, boundMessage(label, before, after))
    } else if (before !== undefined && (after === undefined || after > before)) {
      context.add('compatible', location, boundMessage(label, before, after))
    }
  }

  for (const [key, label] of lowerBounds) {
    const before = expected[key]
    const after = actual[key]
    if (after !== undefined && (before === undefined || after > before)) {
      context.add('breaking', location, boundMessage(label, before, after))
    } else if (before !== undefined && (after === undefined || after < before)) {
      context.add('compatible', location, boundMessage(label, before, after))
    }
  }

  if (actual.pattern && actual.pattern !== expected.pattern) {
    const previous = expected.pattern ? ` (antes ${expected.pattern})` : ''
    context.add('breaking', location, `Ahora debe cumplir el patrón ${actual.pattern}${previous}.`)
  } else if (expected.pattern && !actual.pattern) {
    context.add('compatible', location, `Ya no exige un patrón (antes ${expected.pattern}).`)
  }

  if (actual.uniqueItems && !expected.uniqueItems) {
    context.add('breaking', location, 'Ahora no admite elementos repetidos.')
  }
}

function compareProperties(context: Context, expected: JsonSchema, actual: JsonSchema, location: string) {
  const expectedProperties = expected.properties ?? {}
  const actualProperties = actual.properties ?? {}
  const expectedRequired = new Set(expected.required)
  const actualRequired = new Set(actual.required)
  const isRequest = context.direction === 'request'

  for (const [name, expectedProperty] of Object.entries(expectedProperties)) {
    const propertyLocation = `${location}.${name}`
    const actualProperty = actualProperties[name]

    if (!actualProperty) {
      if (isRequest) context.add('breaking', propertyLocation, 'El backend ya no acepta este campo: rechaza la petición si se envía.')
      else if (expectedRequired.has(name)) context.add('breaking', propertyLocation, 'La respuesta ya no incluye este campo.')
      else context.add('compatible', propertyLocation, 'Campo opcional eliminado de la respuesta.')
      continue
    }

    const wasRequired = expectedRequired.has(name)
    const isRequired = actualRequired.has(name)
    if (isRequest && isRequired && !wasRequired) context.add('breaking', propertyLocation, 'Ahora es obligatorio.')
    if (isRequest && !isRequired && wasRequired) context.add('compatible', propertyLocation, 'Ahora es opcional.')
    if (!isRequest && wasRequired && !isRequired) context.add('breaking', propertyLocation, 'Ahora puede faltar en la respuesta.')
    if (!isRequest && !wasRequired && isRequired) context.add('compatible', propertyLocation, 'Ahora siempre viene en la respuesta.')

    compareSchemas(context, expectedProperty, actualProperty, propertyLocation)
  }

  for (const name of Object.keys(actualProperties)) {
    if (name in expectedProperties) continue

    const propertyLocation = `${location}.${name}`
    if (!isRequest) context.add('compatible', propertyLocation, 'Campo nuevo en la respuesta.')
    else if (actualRequired.has(name)) context.add('breaking', propertyLocation, 'Campo obligatorio nuevo.')
    else context.add('compatible', propertyLocation, 'Campo opcional nuevo.')
  }
}

/** Claves que se comparan con una regla propia o que solo documentan el campo; las extensiones `x-` también documentan. */
const knownKeys = new Set([
  '$ref',
  'allOf',
  'enum',
  'format',
  'items',
  'maxItems',
  'maxLength',
  'maximum',
  'minItems',
  'minLength',
  'minimum',
  'nullable',
  'pattern',
  'properties',
  'required',
  'type',
  'uniqueItems',
  'default',
  'deprecated',
  'description',
  'example',
  'examples',
  'externalDocs',
  'title',
])

const formatRuleValue = (value: unknown) => {
  const text = JSON.stringify(value)
  return text.length > 80 ? `${text.slice(0, 77)}...` : text
}

/**
 * Una regla que el comparador no interpreta, como `multipleOf`. En la petición, una regla nueva o distinta cuenta como
 * incompatible por precaución y una que desaparece, como compatible; en la respuesta solo se informa.
 */
function compareUnknownRules(context: Context, expected: JsonSchema, actual: JsonSchema, location: string) {
  const before = expected as Record<string, unknown>
  const after = actual as Record<string, unknown>

  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (knownKeys.has(key) || key.startsWith('x-') || JSON.stringify(before[key]) === JSON.stringify(after[key])) continue

    if (after[key] === undefined) {
      context.add('compatible', location, `Ya no tiene la regla ${key} (antes ${formatRuleValue(before[key])}).`)
      continue
    }
    const previous = before[key] === undefined ? '' : ` (antes ${formatRuleValue(before[key])})`
    const message = `La regla ${key} ahora es ${formatRuleValue(after[key])}${previous}.`
    if (context.direction === 'request') {
      context.add('breaking', location, `${message} El verificador no la interpreta: revisar si el frontend la cumple.`)
    } else {
      context.add('compatible', location, message)
    }
  }
}

function compareSchemas(context: Context, expectedSchema: JsonSchema, actualSchema: JsonSchema, fallbackLocation: string) {
  // Dentro de un DTO la ubicación se nombra por el DTO: un cambio en `UserResponseDto` aparece una sola vez.
  const location = refName(expectedSchema) ?? fallbackLocation
  const visitKey = `${location}|${refName(actualSchema) ?? ''}`
  if (context.visited.has(visitKey)) return
  context.visited.add(visitKey)

  const expected = resolve(context.expected, expectedSchema)
  const actual = resolve(context.actual, actualSchema)
  const expectedType = normalizeType(expected.type)
  const actualType = normalizeType(actual.type)

  if (expectedType && actualType && expectedType !== actualType) {
    context.add('breaking', location, `El tipo cambió de ${expected.type} a ${actual.type}.`)
    return
  }

  compareNullable(context, expected, actual, location)
  compareEnum(context, expected, actual, location)
  compareFormat(context, expected, actual, location)
  if (context.direction === 'request') compareConstraints(expected, actual, location, context)
  compareUnknownRules(context, expected, actual, location)

  if (expected.properties || actual.properties) compareProperties(context, expected, actual, location)
  if (expected.items && actual.items) compareSchemas(context, expected.items, actual.items, `${location}[]`)
}

const jsonSchemaOf = (content: MediaContent | undefined) => content?.['application/json']?.schema

function successResponse(operation: OpenApiOperation) {
  const status = Object.keys(operation.responses ?? {})
    .filter(code => code.startsWith('2'))
    .sort()[0]
  return status ? { schema: jsonSchemaOf(operation.responses?.[status]?.content), status } : undefined
}

function compareOperation(base: Omit<Context, 'direction' | 'visited'>, expected: OpenApiOperation, actual: OpenApiOperation) {
  const request: Context = { ...base, direction: 'request', visited: new Set() }
  const actualParameters = new Map((actual.parameters ?? []).map(parameter => [`${parameter.in}.${parameter.name}`, parameter]))
  const expectedParameters = new Map((expected.parameters ?? []).map(parameter => [`${parameter.in}.${parameter.name}`, parameter]))

  for (const [key, parameter] of expectedParameters) {
    const actualParameter = actualParameters.get(key)
    if (!actualParameter) {
      request.add('breaking', key, 'El backend ya no acepta este parámetro.')
      continue
    }
    if (actualParameter.required && !parameter.required) request.add('breaking', key, 'Ahora es obligatorio.')
    if (parameter.schema && actualParameter.schema) compareSchemas(request, parameter.schema, actualParameter.schema, key)
  }

  for (const [key, parameter] of actualParameters) {
    if (expectedParameters.has(key)) continue
    request.add(
      parameter.required ? 'breaking' : 'compatible',
      key,
      parameter.required ? 'Parámetro obligatorio nuevo.' : 'Parámetro opcional nuevo.'
    )
  }

  const expectedBody = jsonSchemaOf(expected.requestBody?.content)
  const actualBody = jsonSchemaOf(actual.requestBody?.content)
  if (expectedBody && actualBody) compareSchemas(request, expectedBody, actualBody, 'cuerpo')
  else if (expectedBody) request.add('breaking', 'cuerpo', 'El endpoint ya no recibe un cuerpo JSON.')
  else if (actualBody && actual.requestBody?.required) request.add('breaking', 'cuerpo', 'El endpoint ahora exige un cuerpo JSON.')

  const response: Context = { ...base, direction: 'response', visited: new Set() }
  const expectedSuccess = successResponse(expected)
  const actualSuccess = successResponse(actual)
  if (!expectedSuccess) return

  if (!actualSuccess) {
    response.add('breaking', 'respuesta', 'El endpoint ya no declara una respuesta exitosa.')
    return
  }
  if (expectedSuccess.status !== actualSuccess.status) {
    response.add('compatible', 'respuesta', `El código de éxito cambió de ${expectedSuccess.status} a ${actualSuccess.status}.`)
  }
  if (expectedSuccess.schema && actualSuccess.schema) compareSchemas(response, expectedSuccess.schema, actualSuccess.schema, 'respuesta')
  else if (expectedSuccess.schema) response.add('breaking', 'respuesta', 'La respuesta ya no tiene cuerpo JSON.')
}

const byLocation = (left: ContractChange, right: ContractChange) =>
  left.location.localeCompare(right.location) || left.message.localeCompare(right.message)

/**
 * Compara el snapshot con el contrato actual. Con `usedOperations` (`GET /api/v1/users`) solo se comparan los
 * endpoints que llama el frontend: un cambio en otro endpoint no lo afecta.
 */
export function compareContracts(expected: OpenApiDocument, actual: OpenApiDocument, usedOperations?: ReadonlySet<string>): ContractReport {
  const changes = new Map<string, ContractChange>()
  let checkedOperations = 0
  let skippedOperations = 0

  const addFor = (operation: string) => (severity: ContractSeverity, location: string, message: string) => {
    const key = `${severity}|${location}|${message}`
    const change = changes.get(key)
    if (!change) changes.set(key, { location, message, operations: [operation], severity })
    else if (!change.operations.includes(operation)) change.operations.push(operation)
  }

  for (const [path, item] of Object.entries(expected.paths)) {
    for (const method of httpMethods) {
      const expectedOperation = item[method]
      if (!expectedOperation) continue

      const operation = `${method.toUpperCase()} ${path}`
      if (usedOperations && !usedOperations.has(operation)) {
        skippedOperations++
        continue
      }

      checkedOperations++
      const actualOperation = actual.paths[path]?.[method]

      if (!actualOperation) {
        addFor(operation)('breaking', operation, 'El endpoint ya no existe.')
        continue
      }

      compareOperation({ actual, add: addFor(operation), expected }, expectedOperation, actualOperation)
    }
  }

  for (const [path, item] of Object.entries(actual.paths)) {
    for (const method of httpMethods) {
      if (item[method] && !expected.paths[path]?.[method]) {
        const operation = `${method.toUpperCase()} ${path}`
        addFor(operation)('compatible', operation, 'Endpoint nuevo.')
      }
    }
  }

  const all = [...changes.values()].sort(byLocation)
  return {
    breaking: all.filter(change => change.severity === 'breaking'),
    checkedOperations,
    compatible: all.filter(change => change.severity === 'compatible'),
    skippedOperations,
  }
}

export type NbaseOperationUsage = { actions: string[]; entries: string[]; operation: string }

export type ContractCheckResult = {
  report: ContractReport
  snapshot: { title?: string; version?: string }
  source: string
  usages: NbaseOperationUsage[]
}
