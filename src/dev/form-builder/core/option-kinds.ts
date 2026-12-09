import type { z } from 'zod'
import { type FieldSpecOf, type FormSpec, formSpecSchema, type OptionFieldSpec } from './form-spec'

export const optionFieldKinds = ['select', 'autocomplete', 'multiselect', 'radio', 'checkboxGroup'] as const satisfies ReadonlyArray<
  OptionFieldSpec['kind']
>

export type OptionFieldKind = (typeof optionFieldKinds)[number]

export type OptionKindChoice = { kind: OptionFieldKind; notes: string[] }

const searchKinds: ReadonlySet<OptionFieldKind> = new Set(['autocomplete', 'multiselect'])

type AnyOptionField = OptionFieldSpec &
  Partial<Pick<FieldSpecOf<'multiselect'>, 'maxSelected' | 'minSelected' | 'placeholder' | 'showChips'>>

function convertOptionField(field: OptionFieldSpec, kind: OptionFieldKind): OptionFieldSpec {
  const { defaultValue, kind: _previousKind, maxSelected, minSelected, placeholder, showChips, ...rest } = field as AnyOptionField
  const base = {
    ...rest,
    screenOptions: rest.screenOptions && !searchKinds.has(kind) ? { ...rest.screenOptions, search: undefined } : rest.screenOptions,
  }
  const values = Array.isArray(defaultValue) ? defaultValue : defaultValue ? [defaultValue] : []

  switch (kind) {
    case 'select':
      return { ...base, defaultValue: values[0] ?? null, kind, placeholder }
    case 'autocomplete':
      return { ...base, defaultValue: values[0] ?? null, kind, placeholder }
    case 'multiselect':
      return { ...base, defaultValue: values, kind, maxSelected, minSelected, placeholder, showChips }
    case 'checkboxGroup':
      return { ...base, defaultValue: values, kind, maxSelected, minSelected }
    case 'radio':
      return { ...base, defaultValue: values[0] ?? null, kind }
  }
}

export function changeOptionFieldKind(spec: FormSpec, id: string, kind: OptionFieldKind): FormSpec {
  return {
    ...spec,
    items: spec.items.map(item => (item.id === id && 'options' in item ? convertOptionField(item, kind) : item)),
  }
}

const issueKey = (issue: z.core.$ZodIssue) => `${issue.path.join('.')}|${issue.message}`

function issuesOf(spec: FormSpec) {
  const result = formSpecSchema.safeParse(spec)
  return result.success ? [] : result.error.issues
}

function describeIssue(issue: z.core.$ZodIssue, spec: FormSpec, field: OptionFieldSpec) {
  if (issue.path[0] === 'rules') return 'Habrá que revisar la regla que compara su valor.'

  const index = spec.items.findIndex(item => item.id === field.id)
  const other = issue.path[0] === 'items' && issue.path[1] !== index ? spec.items[Number(issue.path[1])] : undefined
  if (!other) return issue.message
  const label = 'label' in other ? other.label : other.title
  if (issue.path[2] === 'dependsOn' || issue.path[2] === 'options') return `«${label}» ya no podrá tomar sus opciones de este campo.`
  return issue.path[2] === 'condition'
    ? `Habrá que revisar la condición de «${label}», que compara su valor.`
    : `Habrá que revisar «${label}».`
}

export function getOptionKindChoices(spec: FormSpec, field: OptionFieldSpec): OptionKindChoice[] {
  const known = new Set(issuesOf(spec).map(issueKey))

  return optionFieldKinds.map(kind => {
    if (kind === field.kind) return { kind, notes: [] }

    const adjusted =
      field.screenOptions?.search && !searchKinds.has(kind) ? ['La pantalla pasa todas las opciones en lugar de buscarlas.'] : []
    const next = changeOptionFieldKind(spec, field.id, kind)
    const pending = issuesOf(next)
      .filter(issue => !known.has(issueKey(issue)))
      .map(issue => describeIssue(issue, next, field))
    return { kind, notes: [...new Set([...adjusted, ...pending])] }
  })
}
