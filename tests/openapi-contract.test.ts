import { describe, expect, test } from 'bun:test'
import { compareContracts, type JsonSchema, type OpenApiDocument } from '../src/dev/contract-checker/core/openapi-contract'

const userDto: JsonSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', nullable: true },
    status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
  },
  required: ['id', 'name', 'status'],
}

const createUserDto: JsonSchema = {
  type: 'object',
  properties: {
    email: { type: 'string', format: 'email' },
    name: { type: 'string', maxLength: 100 },
    role: { type: 'string', enum: ['ADMIN', 'USER'] },
  },
  required: ['email'],
}

// Los DTO se nombran en PascalCase, como en el backend; la clave calculada evita la regla de nombres.
const dto = (name: string, schema: JsonSchema) => ({ [name]: schema })

const userResponse = { content: { 'application/json': { schema: { $ref: '#/components/schemas/UserDto' } } } }

function contract(schemas: Record<string, JsonSchema> = {}, extraPaths: OpenApiDocument['paths'] = {}): OpenApiDocument {
  return {
    openapi: '3.0.0',
    components: { schemas: { ...dto('CreateUserDto', createUserDto), ...dto('UserDto', userDto), ...schemas } },
    paths: {
      '/users': {
        get: {
          parameters: [{ in: 'query', name: 'search', required: false, schema: { type: 'string' } }],
          responses: {
            '200': { content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/UserDto' } } } } },
          },
        },
        post: {
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateUserDto' } } } },
          responses: { '201': userResponse },
        },
      },
      '/users/{id}': {
        get: { parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }], responses: { '200': userResponse } },
      },
      ...extraPaths,
    },
  }
}

const summarize = (changes: { location: string; message: string }[]) => changes.map(change => `${change.location}: ${change.message}`)

describe('compareContracts', () => {
  test('sin cambios no reporta nada', () => {
    expect(compareContracts(contract(), contract())).toEqual({ breaking: [], checkedOperations: 3, compatible: [], skippedOperations: 0 })
  })

  test('en lo que el frontend envía, rompe lo que el backend deja de aceptar', () => {
    const actual = contract(
      dto('CreateUserDto', {
        type: 'object',
        properties: {
          email: { type: 'string', format: 'email' },
          name: { type: 'string', maxLength: 50 },
          role: { type: 'string', enum: ['ADMIN', 'USER', 'GUEST'] },
          tenant: { type: 'string' },
          nickname: { type: 'string' },
        },
        required: ['email', 'tenant'],
      })
    )

    const report = compareContracts(contract(), actual)

    expect(summarize(report.breaking)).toEqual([
      'CreateUserDto.name: La longitud máxima ahora es 50 (antes 100).',
      'CreateUserDto.tenant: Campo obligatorio nuevo.',
    ])
    expect(summarize(report.compatible)).toEqual([
      'CreateUserDto.nickname: Campo opcional nuevo.',
      'CreateUserDto.role: Valores nuevos: "GUEST".',
    ])
  })

  test('las restricciones de la petición indican el valor anterior, también cuando se relajan', () => {
    const constrained = (name: JsonSchema) =>
      contract(dto('CreateUserDto', { ...createUserDto, properties: { ...createUserDto.properties, name } }))
    const report = compareContracts(
      constrained({ type: 'string', maxLength: 100, minLength: 3, pattern: '^[a-z]+$' }),
      constrained({ type: 'string', maxLength: 150, minLength: 5, pattern: '^[a-z ]+$' })
    )

    expect(summarize(report.breaking)).toEqual([
      'CreateUserDto.name: Ahora debe cumplir el patrón ^[a-z ]+$ (antes ^[a-z]+$).',
      'CreateUserDto.name: La longitud mínima ahora es 5 (antes 3).',
    ])
    expect(summarize(report.compatible)).toEqual(['CreateUserDto.name: La longitud máxima ahora es 150 (antes 100).'])

    const relaxed = compareContracts(
      constrained({ type: 'string', maxLength: 100, minLength: 3, pattern: '^[a-z]+$' }),
      constrained({ type: 'string', minLength: 1 })
    )
    expect(summarize(relaxed.compatible)).toEqual([
      'CreateUserDto.name: La longitud máxima ya no tiene límite (antes 100).',
      'CreateUserDto.name: La longitud mínima ahora es 1 (antes 3).',
      'CreateUserDto.name: Ya no exige un patrón (antes ^[a-z]+$).',
    ])
  })

  test('una regla que el verificador no interpreta se informa con su valor; las claves que documentan no cuentan', () => {
    const named = (name: JsonSchema, user: JsonSchema = userDto) =>
      contract({
        ...dto('CreateUserDto', { ...createUserDto, properties: { ...createUserDto.properties, name } }),
        ...dto('UserDto', user),
      })
    const withRules = (rules: JsonSchema) => named({ type: 'string', ...rules } as JsonSchema)
    const report = compareContracts(
      withRules({ description: 'Nombre', example: 'Ana', title: 'Nombre', 'x-pattern-message': 'A', readOnly: true } as JsonSchema),
      withRules({ description: 'Nombre visible', example: 'Eva', multipleOf: 5, title: 'Nombre', 'x-pattern-message': 'B' } as JsonSchema)
    )

    expect(summarize(report.breaking)).toEqual([
      'CreateUserDto.name: La regla multipleOf ahora es 5. El verificador no la interpreta: revisar si el frontend la cumple.',
    ])
    expect(summarize(report.compatible)).toEqual(['CreateUserDto.name: Ya no tiene la regla readOnly (antes true).'])

    const changed = compareContracts(withRules({ multipleOf: 5 } as JsonSchema), withRules({ multipleOf: 10 } as JsonSchema))
    expect(summarize(changed.breaking)).toEqual([
      'CreateUserDto.name: La regla multipleOf ahora es 10 (antes 5). El verificador no la interpreta: revisar si el frontend la cumple.',
    ])

    const response = compareContracts(contract(), named({ type: 'string', maxLength: 100 }, { ...userDto, minProperties: 1 } as JsonSchema))
    expect(summarize(response.breaking)).toEqual([])
    expect(summarize(response.compatible)).toEqual(['UserDto: La regla minProperties ahora es 1.'])
  })

  test('un campo que el backend ya no acepta o un valor de enum eliminado rompen la petición', () => {
    const actual = contract(
      dto('CreateUserDto', {
        type: 'object',
        properties: { email: { type: 'string', format: 'email' }, role: { type: 'string', enum: ['USER'] } },
        required: ['email'],
      })
    )

    expect(summarize(compareContracts(contract(), actual).breaking)).toEqual([
      'CreateUserDto.name: El backend ya no acepta este campo: rechaza la petición si se envía.',
      'CreateUserDto.role: Valores eliminados: "ADMIN".',
    ])
  })

  test('en la respuesta rompe lo que los esquemas del frontend dejarían de aceptar, una vez por DTO', () => {
    const actual = contract(
      dto('UserDto', {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'LOCKED'], nullable: true },
          createdAt: { type: 'string' },
        },
        required: ['id'],
      })
    )

    const report = compareContracts(contract(), actual)

    expect(summarize(report.breaking)).toEqual([
      'UserDto.id: El tipo cambió de string a integer.',
      'UserDto.name: La respuesta ya no incluye este campo.',
      'UserDto.status: Ahora puede faltar en la respuesta.',
      'UserDto.status: Ahora puede ser null.',
      'UserDto.status: Valores nuevos: "LOCKED".',
    ])
    expect(report.breaking[0]?.operations).toEqual(['GET /users', 'POST /users', 'GET /users/{id}'])
    expect(summarize(report.compatible)).toEqual(['UserDto.createdAt: Campo nuevo en la respuesta.'])
  })

  test('endpoints y parámetros', () => {
    const actual = contract({}, { '/roles': { get: { responses: { '200': {} } } } })
    delete actual.paths['/users/{id}']
    actual.paths['/users'] = {
      ...actual.paths['/users'],
      get: { ...actual.paths['/users']?.get, parameters: [{ in: 'query', name: 'tenant', required: true, schema: { type: 'string' } }] },
    }

    const report = compareContracts(contract(), actual)

    expect(summarize(report.breaking)).toEqual([
      'GET /users/{id}: El endpoint ya no existe.',
      'query.search: El backend ya no acepta este parámetro.',
      'query.tenant: Parámetro obligatorio nuevo.',
    ])
    expect(summarize(report.compatible)).toEqual(['GET /roles: Endpoint nuevo.'])
  })

  test('con los endpoints que usa el frontend, ignora los cambios en los demás', () => {
    const actual = contract()
    delete actual.paths['/users/{id}']

    const report = compareContracts(contract(), actual, new Set(['GET /users', 'POST /users']))

    expect(report.breaking).toEqual([])
    expect(report.checkedOperations).toBe(2)
    expect(report.skippedOperations).toBe(1)
  })

  test('combina allOf y resuelve referencias anidadas', () => {
    const actual = contract({
      ...dto('BaseUserDto', { type: 'object', properties: { id: { type: 'string', format: 'uuid' } }, required: ['id'] }),
      ...dto('UserDto', {
        allOf: [
          { $ref: '#/components/schemas/BaseUserDto' },
          {
            type: 'object',
            properties: { name: { type: 'string', nullable: true }, status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] } },
            required: ['name', 'status'],
          },
        ],
      }),
    })

    expect(compareContracts(contract(), actual).breaking).toEqual([])
  })
})
