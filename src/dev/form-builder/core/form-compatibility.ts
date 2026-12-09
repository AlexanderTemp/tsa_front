import type { JsonSchema } from '../../contract-checker/core/openapi-contract'
import { type FieldSpec, type FormSpec, getFields, hasOptions, type OptionFieldSpec } from './form-spec'
import { contractTextFormat, type TextFormatId, textFormats } from './text-formats'

export type CompatibilityStatus = 'compatible' | 'warning' | 'incompatible'

type FieldRuleChanges = {
  inputType?: TextFormatId
  integer?: true
  max?: number
  maxLength?: number
  maxSelected?: number
  min?: number
  minLength?: number
  minSelected?: number
  parameterOptions?: OptionFieldSpec['parameterOptions']
  pattern?: { message: string; source: string }
  required?: true
}

export type FieldFix = { changes: FieldRuleChanges; name: string }

export type TargetCompatibility = { fixes?: FieldFix[]; notes: string[]; status: CompatibilityStatus }

export type FormCompatibility = {
  actions: Record<string, TargetCompatibility>
  /** CRUD que usan el formulario, comparados con el cuerpo del alta (o de la edición, si no hay alta). */
  crud: Array<{ path: string; result: TargetCompatibility }>
  endpoints: Record<string, TargetCompatibility>
}

type ValueType = 'array' | 'boolean' | 'integer' | 'number' | 'object' | 'string'

type FormValue = { canBeEmpty: boolean; field?: FieldSpec; name: string; options?: string[]; type: ValueType }

export type TargetSchema = JsonSchema & { anyOf?: JsonSchema[]; oneOf?: JsonSchema[]; 'x-custom'?: boolean }

export type TargetKind = 'action' | 'endpoint'

const typeLabels: Record<ValueType, string> = {
  array: 'una lista',
  boolean: 'un sí o no',
  integer: 'un número entero',
  number: 'un número',
  object: 'un objeto',
  string: 'un texto',
}

function recordValue(field: FieldSpec): FormValue | null {
  const canBeEmpty = !field.required
  const options =
    hasOptions(field) && !field.screenOptions && !field.parameterOptions ? field.options.map(option => option.value) : undefined
  const base = { field, name: field.name }

  switch (field.kind) {
    case 'file':
      return null
    case 'number':
      return { ...base, canBeEmpty, type: field.integer ? 'integer' : 'number' }
    case 'slider':
      return { ...base, canBeEmpty: false, type: 'number' }
    case 'checkbox':
    case 'switch':
      return { ...base, canBeEmpty: false, type: 'boolean' }
    case 'multiselect':
    case 'checkboxGroup':
      return { ...base, canBeEmpty, options, type: 'array' }
    case 'dateRange':
      return { ...base, canBeEmpty, type: 'object' }
    default:
      return { ...base, canBeEmpty, options, type: 'string' }
  }
}

export function formRecordValues(spec: Pick<FormSpec, 'items'>) {
  return getFields(spec).flatMap(field => recordValue(field) ?? [])
}

function variantsOf(schema: TargetSchema): TargetSchema[] {
  const variants = schema.anyOf ?? schema.oneOf
  return variants ? variants.flatMap(variant => variantsOf(variant)) : [schema]
}

function typesOf(schema: TargetSchema) {
  const variants = variantsOf(schema)
  return {
    isCustom: variants.some(variant => variant['x-custom']),
    isNullable: Boolean(schema.nullable) || variants.some(variant => variant.type === 'null' || variant.nullable),
    types: new Set(variants.flatMap(variant => (variant.type && variant.type !== 'null' ? [variant.type] : []))),
  }
}

function mergeObject(schema: TargetSchema): { properties: Record<string, TargetSchema>; required: Set<string>; strict: boolean } {
  const parts = schema.allOf ? schema.allOf.map(part => mergeObject(part)) : []
  return {
    properties: Object.assign({}, schema.properties, ...parts.map(part => part.properties)),
    required: new Set([...(schema.required ?? []), ...parts.flatMap(part => [...part.required])]),
    strict: schema.additionalProperties === false || parts.some(part => part.strict),
  }
}

function acceptsType(value: FormValue, types: Set<string>) {
  if (types.has(value.type)) return 'yes'
  if (value.type === 'integer' && types.has('number')) return 'yes'
  if (value.type === 'number' && types.has('integer')) return 'decimals'
  return 'no'
}

function list(names: string[]) {
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`
}

const defaultPatternMessage = 'Revisa el formato.'

/**
 * Mensaje del backend para el formato (`x-pattern-message`). NBase lo escribe con el nombre de la propiedad delante
 * («phone solo puede…») porque la API lista los errores sin el campo; el formulario lo muestra junto al campo, sin él.
 */
export function contractPatternMessage(name: string, schema: JsonSchema) {
  const message = schema['x-pattern-message']?.trim() ?? ''
  const text = message.startsWith(`${name} `) ? message.slice(name.length + 1).trim() : message
  if (!text) return defaultPatternMessage

  const sentence = `${text.charAt(0).toUpperCase()}${text.slice(1)}${/[.!?]$/.test(text) ? '' : '.'}`
  return sentence.length <= 200 ? sentence : defaultPatternMessage
}

const characters = (count: number) => `${count} ${count === 1 ? 'carácter' : 'caracteres'}`
const choices = (count: number) => `${count} ${count === 1 ? 'opción' : 'opciones'}`

type FieldRule = { changes?: FieldRuleChanges; note: string }

/**
 * Reglas del destino que el campo no cumple: el formulario acepta valores que el destino rechaza. Un campo más estricto
 * que el destino no se marca. El formato (patrón, correo, URL) solo se compara con endpoints, porque el schema de una
 * action convertido a JSON Schema expresa el correo como un patrón propio de Zod; y un patrón propio del formulario no
 * se compara, porque no se puede saber si es más estricto que el del destino.
 */
function fieldRules(field: FieldSpec, property: TargetSchema, subject: string, kind: TargetKind): FieldRule[] {
  // La contraseña con la política del backend valida con las reglas que el backend publica.
  if (field.kind === 'password' && field.backendPolicy) return []

  const schema = variantsOf(property).find(variant => variant.type && variant.type !== 'null') ?? property
  const rules: FieldRule[] = []
  const { name } = field

  if (hasOptions(field) && field.parameterOptions) {
    const codeProperty = field.kind === 'multiselect' || field.kind === 'checkboxGroup' ? schema.items : schema
    const valueSchema = codeProperty ? (variantsOf(codeProperty).find(variant => variant.type === 'string') ?? codeProperty) : undefined
    const maxLength = valueSchema?.maxLength
    const formMaxLength = field.parameterOptions.maxLength ?? 50
    if (maxLength !== undefined && maxLength < formMaxLength) {
      rules.push({
        changes: Number.isInteger(maxLength) && maxLength >= 1 ? { parameterOptions: { ...field.parameterOptions, maxLength } } : undefined,
        note: `${name}: el formulario admite códigos de hasta ${characters(formMaxLength)} y ${subject} hasta ${maxLength}.`,
      })
    }
  }

  switch (field.kind) {
    case 'text':
    case 'password':
    case 'textarea':
    case 'richtext': {
      const { maxLength, minLength } = schema
      if (maxLength !== undefined && (field.maxLength === undefined || field.maxLength > maxLength)) {
        rules.push({
          changes: { maxLength },
          note:
            field.maxLength === undefined
              ? `${name}: el formulario no limita el largo y ${subject} admite hasta ${characters(maxLength)}.`
              : `${name}: el formulario admite hasta ${characters(field.maxLength)} y ${subject} hasta ${maxLength}.`,
        })
      }
      const formMinLength = Math.max(field.minLength ?? 1, 1)
      if (minLength !== undefined && minLength > formMinLength) {
        rules.push({
          changes: { minLength },
          note: `${name}: el formulario admite desde ${characters(formMinLength)} y ${subject} exige al menos ${minLength}.`,
        })
      }
      if (kind === 'endpoint' && (field.kind === 'text' || field.kind === 'password') && schema.pattern && !field.pattern) {
        rules.push({
          changes: { pattern: { message: contractPatternMessage(name, schema), source: schema.pattern } },
          note: `${name}: ${subject} valida un formato que el formulario no revisa.`,
        })
      }
      const inputType = contractTextFormat(schema.format)
      if (kind === 'endpoint' && field.kind === 'text' && inputType && field.inputType !== inputType) {
        rules.push({
          changes: { inputType },
          note: `${name}: ${subject} exige el formato ${textFormats[inputType].label} y el formulario no lo valida.`,
        })
      }
      break
    }
    case 'number':
    case 'slider': {
      const { maximum, minimum } = schema
      if (maximum !== undefined && (field.max === undefined || field.max > maximum)) {
        rules.push({
          changes: { max: maximum },
          note:
            field.max === undefined
              ? `${name}: el formulario no limita el máximo y ${subject} admite hasta ${maximum}.`
              : `${name}: el formulario admite hasta ${field.max} y ${subject} hasta ${maximum}.`,
        })
      }
      if (minimum !== undefined && (field.min === undefined || field.min < minimum)) {
        rules.push({
          changes: { min: minimum },
          note:
            field.min === undefined
              ? `${name}: el formulario no limita el mínimo y ${subject} exige al menos ${minimum}.`
              : `${name}: el formulario admite desde ${field.min} y ${subject} exige al menos ${minimum}.`,
        })
      }
      break
    }
    case 'multiselect':
    case 'checkboxGroup': {
      const { maxItems, minItems } = schema
      const formMaxSelected = field.maxSelected ?? (field.screenOptions || field.parameterOptions ? undefined : field.options.length)
      if (maxItems !== undefined && (formMaxSelected === undefined || formMaxSelected > maxItems)) {
        rules.push({
          changes: maxItems >= 1 && maxItems <= 50 ? { maxSelected: maxItems } : undefined,
          note:
            formMaxSelected === undefined
              ? `${name}: el formulario no limita cuántas opciones se eligen y ${subject} admite hasta ${choices(maxItems)}.`
              : `${name}: el formulario permite elegir hasta ${choices(formMaxSelected)} y ${subject} hasta ${maxItems}.`,
        })
      }
      const formMinSelected = Math.max(field.minSelected ?? 1, 1)
      if (minItems !== undefined && minItems > formMinSelected) {
        rules.push({
          changes: minItems <= 50 ? { minSelected: minItems } : undefined,
          note: `${name}: el formulario permite elegir desde ${choices(formMinSelected)} y ${subject} exige al menos ${minItems}.`,
        })
      }
      break
    }
  }

  return rules
}

function collectFixes() {
  const fixes = new Map<string, FieldRuleChanges>()
  return {
    add: (name: string, changes: FieldRuleChanges | undefined) => {
      if (changes) fixes.set(name, { ...fixes.get(name), ...changes })
    },
    list: (): FieldFix[] => [...fixes].map(([name, changes]) => ({ changes, name })),
  }
}

const withFixes = (result: TargetCompatibility, fixes: FieldFix[]): TargetCompatibility =>
  fixes.length > 0 ? { fixes, ...result } : result

/** Obligatoriedad y reglas de cada campo frente al cuerpo de un endpoint; no revisa campos faltantes ni tipos. */
export function compareFieldRules(
  fields: FieldSpec[],
  schema: TargetSchema,
  subject: string
): Pick<TargetCompatibility, 'fixes' | 'notes'> {
  const target = mergeObject(schema)
  const fixes = collectFixes()
  const notes: string[] = []

  for (const value of fields.flatMap(field => recordValue(field) ?? [])) {
    const property = target.properties[value.name]
    if (!property || !value.field) continue

    if (target.required.has(value.name) && value.canBeEmpty) {
      notes.push(`${value.name} es opcional en el formulario y ${subject} lo exige.`)
      fixes.add(value.name, { required: true })
    }
    for (const rule of fieldRules(value.field, property, subject, 'endpoint')) {
      notes.push(rule.note)
      fixes.add(value.name, rule.changes)
    }
  }

  const fixList = fixes.list()
  return fixList.length > 0 ? { fixes: fixList, notes } : { notes }
}

export function compareWithTarget(values: FormValue[], schema: TargetSchema, kind: TargetKind): TargetCompatibility {
  const target = mergeObject(schema)
  const byName = new Map(values.map(value => [value.name, value]))
  const subject = kind === 'action' ? 'la action' : 'el endpoint'
  const Subject = kind === 'action' ? 'La action' : 'El endpoint'
  const errors: string[] = []
  const warnings: string[] = []
  const fixes = collectFixes()

  const missing = [...target.required].filter(name => !byName.has(name))
  if (missing.length > 0) errors.push(`Le faltan campos que ${subject} exige: ${list(missing)}.`)

  const ignored = values.filter(value => !(value.name in target.properties)).map(value => value.name)
  if (ignored.length > 0) {
    if (target.strict) errors.push(`${Subject} rechaza campos que no conoce: ${list(ignored)}.`)
    else warnings.push(`${kind === 'action' ? 'La action descarta' : 'El endpoint no recibe'} ${list(ignored)}.`)
  }

  for (const [name, property] of Object.entries(target.properties)) {
    const value = byName.get(name)
    if (!value) continue

    const { isCustom, isNullable, types } = typesOf(property)
    if (isCustom) {
      warnings.push(`${name}: ${subject} valida un tipo propio; bun run check:types confirma si coincide.`)
      continue
    }
    if (types.size === 0) continue

    const accepts = acceptsType(value, types)
    if (accepts === 'no') {
      errors.push(`${name}: el formulario envía ${typeLabels[value.type]} y ${subject} espera ${[...types].join(' o ')}.`)
      continue
    }
    if (accepts === 'decimals') {
      warnings.push(`${name}: el formulario admite decimales y ${subject} espera un entero.`)
      if (value.field?.kind === 'number') fixes.add(name, { integer: true })
    }

    const requiresValue =
      target.required.has(name) &&
      (kind === 'endpoint' ||
        (value.type === 'string' && (property.minLength ?? 0) > 0) ||
        (value.type === 'array' && (property.minItems ?? 0) > 0) ||
        (value.type !== 'string' && value.type !== 'array' && !isNullable))
    if (value.canBeEmpty && requiresValue) {
      warnings.push(`${name} es opcional en el formulario y ${subject} lo exige.`)
      fixes.add(name, { required: true })
    }

    const allowed = variantsOf(property).flatMap(variant => variant.enum ?? variant.items?.enum ?? [])
    const unknownOptions = allowed.length > 0 ? (value.options ?? []).filter(option => !allowed.includes(option)) : []
    if (unknownOptions.length > 0) warnings.push(`${name}: ${subject} no acepta las opciones ${list(unknownOptions)}.`)

    for (const rule of value.field ? fieldRules(value.field, property, subject, kind) : []) {
      warnings.push(rule.note)
      fixes.add(name, rule.changes)
    }
  }

  if (errors.length > 0) return { notes: errors, status: 'incompatible' }
  return withFixes({ notes: warnings, status: warnings.length > 0 ? 'warning' : 'compatible' }, fixes.list())
}
