import { describe, expect, test } from 'bun:test'
import { type ZodType, z } from 'zod'
import nbaseOpenApi from '../server/generated/nbase-openapi.json'
import { parameterFormSchema } from '../shared/schemas/admin/parameter-form.schema'
import { roleFormSchema } from '../shared/schemas/admin/role-form.schema'
import { userFormSchema } from '../shared/schemas/admin/user-form.schema'

type JsonProperty = { maxLength?: number; anyOf?: JsonProperty[] }
type JsonObject = { properties?: Record<string, JsonProperty> }

const dtos = nbaseOpenApi.components.schemas as unknown as Record<string, JsonObject>

function maxLengthOf(property: JsonProperty | undefined): number | undefined {
  return property?.maxLength ?? property?.anyOf?.map(maxLengthOf).find(value => value !== undefined)
}

function findLongerThanBackend(formSchema: ZodType, dtoName: string) {
  const form = z.toJSONSchema(formSchema, { io: 'input', unrepresentable: 'any' }) as JsonObject
  const dto = dtos[dtoName]?.properties ?? {}

  return Object.entries(dto).flatMap(([field, property]) => {
    const backendMax = maxLengthOf(property)
    const formProperty = form.properties?.[field]
    if (backendMax === undefined || !formProperty) return []

    const formMax = maxLengthOf(formProperty)
    return formMax === undefined || formMax > backendMax ? [`${field}: formulario ${formMax ?? 'sin límite'}, backend ${backendMax}`] : []
  })
}

describe('formularios de administración frente al contrato del backend', () => {
  test.each([
    ['usuarios', userFormSchema, 'CreateUserDto'],
    ['roles', roleFormSchema, 'CreateRoleDto'],
    ['paramétricas', parameterFormSchema, 'CreateParameterDto'],
  ] as const)('el formulario de %s no permite textos más largos que el backend', (_name, schema, dto) => {
    expect(dtos[dto]).toBeDefined()
    expect(findLongerThanBackend(schema, dto)).toEqual([])
  })

  test('detecta un campo más largo que el del backend o sin límite', () => {
    const form = z.object({ givenNames: z.string().max(150), firstSurname: z.string(), email: z.string() })

    expect(findLongerThanBackend(form, 'CreateUserDto')).toEqual([
      'givenNames: formulario 150, backend 100',
      'firstSurname: formulario sin límite, backend 100',
    ])
  })
})
