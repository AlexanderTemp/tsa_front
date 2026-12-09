import { type ConditionSpec, type FieldSpec, hasDynamicOptions, hasOptions, isBooleanField, stringValueFieldKinds } from '../core/form-spec'
import { SelectSetting, TextSetting } from './inspector-controls'

type IssueLookup = (property: string) => string | undefined

export function fieldOptions(fields: FieldSpec[]) {
  return fields.map(field => ({ id: field.name, label: `${field.label} (${field.name})` }))
}

/** Condición inicial sobre `source`: activado para una casilla, con valor para el resto. */
export function defaultCondition(source: FieldSpec): ConditionSpec {
  return { field: source.name, operator: isBooleanField(source) ? 'isTrue' : 'filled' }
}

type ConditionEditorProps = {
  fields: FieldSpec[]
  issue: IssueLookup
  onChange: (when: ConditionSpec, property: string) => void
  /** Campo que depende de la condición: no puede ser su propio origen. */
  target: string
  when: ConditionSpec
}

/** "Cuando el campo… cumple…": la usan "Obligatorio si…" y la condición de un campo. */
export function ConditionEditor({ fields, issue, onChange, target, when }: ConditionEditorProps) {
  const source = fields.find(field => field.name === when.field)
  const operators =
    source && isBooleanField(source)
      ? [
          { id: 'isTrue', label: 'está activado' },
          { id: 'isFalse', label: 'está desactivado' },
        ]
      : [
          ...(source && stringValueFieldKinds.has(source.kind)
            ? [
                { id: 'equals', label: 'es igual a' },
                { id: 'notEquals', label: 'es distinto de' },
              ]
            : []),
          { id: 'filled', label: 'tiene valor' },
        ]
  const needsValue = when.operator === 'equals' || when.operator === 'notEquals'
  const sourceOptions = source && hasOptions(source) && !hasDynamicOptions(source) ? source.options : null

  return (
    <>
      <SelectSetting
        isSearchable
        error={issue('field')}
        label="Cuando el campo"
        onChange={value => {
          const next = fields.find(field => field.name === value)
          if (next) onChange(defaultCondition(next), 'field')
        }}
        options={fieldOptions(fields.filter(field => field.name !== target))}
        value={when.field}
      />
      <SelectSetting
        error={issue('operator')}
        label="Condición"
        onChange={value => value && onChange({ ...when, operator: value as ConditionSpec['operator'] }, 'operator')}
        options={operators}
        value={when.operator}
      />
      {needsValue ? (
        sourceOptions ? (
          <SelectSetting
            isSearchable
            error={issue('value')}
            label="Valor"
            onChange={value => onChange({ ...when, value: value ?? undefined }, 'value')}
            options={sourceOptions.map(option => ({ id: option.value, label: option.label }))}
            value={when.value}
          />
        ) : (
          <TextSetting
            error={issue('value')}
            label="Valor"
            onChange={value => onChange({ ...when, value }, 'value')}
            value={when.value ?? ''}
          />
        )
      ) : null}
    </>
  )
}
