import { parameterGroupSchema } from '../../shared/schemas/core/parameter-options.schema'
import type { JsonSchema } from '../../src/dev/contract-checker/core/openapi-contract'
import { createFieldSpec } from '../../src/dev/form-builder/core/field-catalog'
import { contractPatternMessage } from '../../src/dev/form-builder/core/form-compatibility'
import type { FieldSpec } from '../../src/dev/form-builder/core/form-spec'
import { contractTextFormat } from '../../src/dev/form-builder/core/text-formats'
import { type NbaseBodyField, toFieldLabel } from './nbase-endpoints'

const formFieldNamePattern = /^[a-z][a-zA-Z0-9]{0,47}$/
const optionValuePattern = /^[a-zA-Z0-9_-]{1,60}$/

type SkippedContractField = { name: string; reason: string; required: boolean }

function enumOptions(values: unknown[] | undefined) {
  if (!values || values.length === 0 || values.length > 50) return null
  if (!values.every((value): value is string => typeof value === 'string' && optionValuePattern.test(value))) return null
  return values.map(value => ({ label: value, value }))
}

const placeholderOf = (example: unknown) => (typeof example === 'string' && example.length <= 120 ? example : undefined)

const parameterGroupOf = (schema: JsonSchema) =>
  schema['x-parameter-group'] !== undefined ? schema['x-parameter-group'] : schema.items?.['x-parameter-group']

function selectionBounds({ minItems = 0, maxItems }: JsonSchema) {
  if (!Number.isInteger(minItems) || minItems < 0 || minItems > 50) return null
  if (maxItems !== undefined && (!Number.isInteger(maxItems) || maxItems < Math.max(1, minItems))) return null
  return { minSelected: minItems || undefined, maxSelected: maxItems === undefined ? undefined : Math.min(maxItems, 50) }
}

function parameterField({ name, required, schema }: Pick<NbaseBodyField, 'name' | 'required' | 'schema'>): FieldSpec | null {
  const group = parameterGroupSchema.safeParse(parameterGroupOf(schema))
  const multiple = schema.type === 'array'
  const valueSchema = multiple ? schema.items : schema
  if (!group.success || valueSchema?.type !== 'string') return null

  // No omitir reglas del contrato que el selector paramétrico no puede representar.
  const { maxLength, minLength, format, pattern } = valueSchema
  if (format || pattern || (minLength ?? 0) > 1) return null
  if (maxLength !== undefined && (!Number.isInteger(maxLength) || maxLength < 1)) return null
  const bounds = multiple ? selectionBounds(schema) : {}
  if (!bounds) return null

  return {
    ...createFieldSpec(multiple ? 'multiselect' : 'select', name, []),
    label: toFieldLabel(name, schema),
    name,
    required,
    options: [],
    parameterOptions: { group: group.data, ...(maxLength !== undefined && maxLength < 50 ? { maxLength } : {}) },
    ...bounds,
  } as FieldSpec
}

/** Campo del editor que representa una propiedad del cuerpo de un endpoint, o `null` si el editor no tiene uno adecuado. */
export function toFormField({ name, required, schema }: NbaseBodyField): FieldSpec | null {
  if (!formFieldNamePattern.test(name)) return null
  const base = { label: toFieldLabel(name, schema), name, required }
  const options = enumOptions(schema.enum)

  if (options) return { ...createFieldSpec('select', name, []), ...base, options } as FieldSpec
  if (parameterGroupOf(schema) !== undefined && !schema.enum && !schema.items?.enum) {
    return parameterField({ name, required, schema })
  }

  switch (schema.type) {
    case 'boolean':
      return { ...createFieldSpec('switch', name, []), ...base, defaultValue: schema.default === true } as FieldSpec
    case 'integer':
    case 'number':
      return {
        ...createFieldSpec('number', name, []),
        ...base,
        defaultValue: typeof schema.default === 'number' ? schema.default : null,
        integer: schema.type === 'integer',
        max: schema.maximum,
        min: schema.minimum,
      } as FieldSpec
    case 'array': {
      const item = schema.items
      if (item?.type === 'string' && item.format === 'uuid' && !item.enum && !schema.enum) {
        const bounds = selectionBounds(schema)
        if (!bounds || item.pattern || (item.minLength ?? 0) > 36 || (item.maxLength ?? 36) < 36) return null
        return {
          ...createFieldSpec('multiselect', name, []),
          ...base,
          ...bounds,
          options: [],
          screenOptions: { valueFormat: 'uuid' },
        } as FieldSpec
      }
      const itemOptions = enumOptions(schema.items?.enum)
      if (!itemOptions) return null
      return {
        ...createFieldSpec('multiselect', name, []),
        ...base,
        maxSelected: schema.maxItems && schema.maxItems <= 50 ? schema.maxItems : undefined,
        minSelected: schema.minItems && schema.minItems <= 50 ? schema.minItems : undefined,
        options: itemOptions,
      } as FieldSpec
    }
    case 'string':
      break
    default:
      return null
  }

  if (schema.format === 'date') return { ...createFieldSpec('date', name, []), ...base } as FieldSpec

  const lengths = { maxLength: schema.maxLength, minLength: schema.minLength }
  if (/password/i.test(name)) return { ...createFieldSpec('password', name, []), ...base, ...lengths } as FieldSpec
  const inputType = contractTextFormat(schema.format) ?? 'text'
  if (inputType === 'text' && (schema.maxLength ?? 0) > 255) {
    return { ...createFieldSpec('textarea', name, []), ...base, ...lengths } as FieldSpec
  }

  return {
    ...createFieldSpec('text', name, []),
    ...base,
    ...lengths,
    inputType,
    pattern: schema.pattern ? { message: contractPatternMessage(name, schema), source: schema.pattern } : undefined,
    placeholder: placeholderOf(schema.example),
  } as FieldSpec
}

function skipReason({ name, schema }: NbaseBodyField) {
  if (!formFieldNamePattern.test(name)) return 'El nombre no es válido para un campo del formulario.'
  if (schema.enum || schema.items?.enum) {
    return 'Sus valores no son válidos como opciones del editor (letras, números, guiones y guiones bajos, hasta 50 valores).'
  }
  if (parameterGroupOf(schema) !== undefined) {
    return 'La paramétrica necesita un grupo válido, códigos de texto y reglas que el selector pueda representar; revisar el contrato.'
  }
  if (schema.type === 'array' && schema.items?.format === 'uuid')
    return 'La lista de UUID tiene restricciones que el selector no puede representar.'
  if (schema.type === 'array') return 'Lista sin valores fijos en el contrato: necesita opciones cargadas desde el backend.'
  if (schema.type === 'object') return 'Objeto anidado: necesita un componente propio.'
  return 'El editor no tiene un campo para este tipo.'
}

export function contractFormFields(bodyFields: NbaseBodyField[]) {
  const fields: FieldSpec[] = []
  const skipped: SkippedContractField[] = []

  for (const field of bodyFields) {
    const spec = toFormField(field)
    if (spec) fields.push(spec)
    else skipped.push({ name: field.name, reason: skipReason(field), required: field.required })
  }

  return { fields, skipped }
}
