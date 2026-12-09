import type { ZodType } from 'zod'
import { createFieldSpec } from './field-catalog'
import type { FormContractName } from './file-plan'
import { type FieldKind, type FieldSpec, fieldSpecSchema, hasOptions, type OptionFieldSpec } from './form-spec'

const kindShapes = new Map<string, Readonly<Record<string, ZodType>>>(
  fieldSpecSchema.options.map(option => [option.shape.kind.value, option.shape])
)
const ownKeys = new Set([
  'condition',
  'defaultValue',
  'dependsOn',
  'description',
  'id',
  'kind',
  'label',
  'name',
  'options',
  'parameterOptions',
  'placeholder',
  'required',
  'screenControl',
  'screenOptions',
  'span',
])
const textEntryKinds: ReadonlySet<FieldKind> = new Set(['password', 'richtext', 'text', 'textarea'])
// Una casilla obligatoria exige marcarla; un booleano obligatorio del contrato solo exige enviarlo.
const presenceOnlyKinds: ReadonlySet<FieldKind> = new Set(['checkbox', 'slider', 'switch'])

function withOptionSource(field: OptionFieldSpec, contract: FieldSpec): OptionFieldSpec {
  if (hasOptions(contract) && !contract.screenOptions) {
    const parents = new Map(field.options.map(option => [option.value, option.parent]))
    return {
      ...field,
      dependsOn: contract.parameterOptions ? undefined : field.dependsOn,
      options:
        field.dependsOn && !contract.parameterOptions
          ? contract.options.map(option => ({ ...option, parent: parents.get(option.value) }))
          : contract.options,
      parameterOptions: contract.parameterOptions,
      screenOptions: undefined,
    }
  }
  const isUuid = hasOptions(contract)
    ? contract.screenOptions?.valueFormat === 'uuid'
    : contract.kind === 'text' && contract.inputType === 'uuid'
  if (!isUuid) return field

  const options = field.options.length > 0 ? field.options : (createFieldSpec(field.kind, field.id, []) as OptionFieldSpec).options
  const search = field.screenOptions?.search ? { search: true } : {}
  return { ...field, options, parameterOptions: undefined, screenOptions: { ...search, valueFormat: 'uuid' } }
}

function keepDefaultValue(field: OptionFieldSpec): OptionFieldSpec['defaultValue'] {
  const values = field.parameterOptions ? [] : field.options.map(option => option.value)
  if (Array.isArray(field.defaultValue)) return field.defaultValue.filter(value => values.includes(value))
  return field.defaultValue !== null && values.includes(field.defaultValue) ? field.defaultValue : null
}

export function applyContractField(field: FieldSpec, { field: contract, label, name, required }: FormContractName): FieldSpec {
  const next: Record<string, unknown> = { ...field, name }
  if (field.label === createFieldSpec(field.kind, field.id, []).label) next.label = label
  if (!presenceOnlyKinds.has(field.kind)) next.required = required
  if (!contract) return next as FieldSpec

  const shape = kindShapes.get(field.kind)
  for (const [key, value] of Object.entries(contract)) {
    if (value === undefined || ownKeys.has(key)) continue
    const parsed = shape?.[key]?.safeParse(value)
    if (parsed?.success) next[key] = parsed.data
  }
  if ('placeholder' in contract && contract.placeholder && textEntryKinds.has(field.kind)) next.placeholder = contract.placeholder
  if (!hasOptions(field) && contract.kind === field.kind && 'defaultValue' in contract) next.defaultValue = contract.defaultValue

  const merged = next as FieldSpec
  if (!hasOptions(merged)) return merged
  const withSource = withOptionSource(merged, contract)
  return { ...withSource, defaultValue: keepDefaultValue(withSource) } as FieldSpec
}
