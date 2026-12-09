import { Button } from '@heroui/react'
import { type ReactNode, useEffect } from 'react'
import {
  type CompareRuleSpec,
  equatableFieldKinds,
  type FieldSpec,
  type FormRuleSpec,
  getComparisonCategory,
  getFields,
  orderedFieldKinds,
  type RequiredWhenRuleSpec,
} from '../core/form-spec'
import { builderActions, createItemId, useBuilderSelector } from '../state/form-builder.store'
import { ConditionEditor, defaultCondition, fieldOptions } from './condition-editor'
import { DevIcon } from './dev-icon'
import { SelectSetting, TextSetting } from './inspector-controls'

type IssueLookup = (property: string) => string | undefined

const compareOperators: Array<{ id: CompareRuleSpec['operator']; label: string; isOrdering: boolean }> = [
  { id: 'equals', isOrdering: false, label: 'es igual a' },
  { id: 'notEquals', isOrdering: false, label: 'es distinto de' },
  { id: 'lt', isOrdering: true, label: 'es menor que' },
  { id: 'lte', isOrdering: true, label: 'es menor o igual que' },
  { id: 'gt', isOrdering: true, label: 'es mayor que' },
  { id: 'gte', isOrdering: true, label: 'es mayor o igual que' },
]

function updateRule(id: string, changes: Partial<FormRuleSpec>, property: string) {
  builderActions.edit(
    spec => ({ ...spec, rules: spec.rules.map(rule => (rule.id === id ? ({ ...rule, ...changes } as FormRuleSpec) : rule)) }),
    { coalesceKey: `rule:${id}:${property}` }
  )
}

function CompareRuleEditor({ fields, issue, rule }: { fields: FieldSpec[]; issue: IssueLookup; rule: CompareRuleSpec }) {
  const left = fields.find(field => field.name === rule.left)
  const isOrdering = compareOperators.find(operator => operator.id === rule.operator)?.isOrdering ?? false
  const allowedKinds = isOrdering ? orderedFieldKinds : equatableFieldKinds
  const leftOptions = fields.filter(field => allowedKinds.has(field.kind))
  const rightOptions = leftOptions.filter(
    field => field.name !== rule.left && (!left || getComparisonCategory(field.kind) === getComparisonCategory(left.kind))
  )
  const operators = left && !orderedFieldKinds.has(left.kind) ? compareOperators.filter(operator => !operator.isOrdering) : compareOperators

  return (
    <>
      <SelectSetting
        isSearchable
        label="El campo"
        onChange={value => value && updateRule(rule.id, { left: value }, 'left')}
        options={fieldOptions(leftOptions)}
        value={rule.left}
      />
      <SelectSetting
        label="Condición"
        onChange={value => value && updateRule(rule.id, { operator: value as CompareRuleSpec['operator'] }, 'operator')}
        options={operators}
        value={rule.operator}
      />
      <SelectSetting
        isSearchable
        description="El error se muestra en este campo."
        label="Comparado con"
        onChange={value => value && updateRule(rule.id, { right: value }, 'right')}
        options={fieldOptions(rightOptions)}
        value={rule.right}
      />
      <TextSetting
        error={issue('message')}
        label="Mensaje de error"
        onChange={message => updateRule(rule.id, { message }, 'message')}
        value={rule.message}
      />
    </>
  )
}

function RequiredWhenEditor({ fields, issue, rule }: { fields: FieldSpec[]; issue: IssueLookup; rule: RequiredWhenRuleSpec }) {
  return (
    <>
      <SelectSetting
        isSearchable
        label="Hacer obligatorio"
        onChange={value => value && updateRule(rule.id, { field: value }, 'field')}
        options={fieldOptions(fields.filter(field => field.name !== rule.when.field))}
        value={rule.field}
      />
      <ConditionEditor
        fields={fields}
        issue={property => issue(`when.${property}`)}
        onChange={(when, property) => updateRule(rule.id, { when }, `when.${property}`)}
        target={rule.field}
        when={rule.when}
      />
      <TextSetting
        error={issue('message')}
        label="Mensaje de error"
        onChange={message => updateRule(rule.id, { message }, 'message')}
        value={rule.message}
      />
    </>
  )
}

function findComparablePair(fields: FieldSpec[]): [FieldSpec?, FieldSpec?] {
  for (const matches of [
    (a: FieldSpec, b: FieldSpec) => a.kind === b.kind,
    (a: FieldSpec, b: FieldSpec) => getComparisonCategory(a.kind) === getComparisonCategory(b.kind),
  ]) {
    for (const [index, left] of fields.entries()) {
      const right = fields.slice(index + 1).find(candidate => matches(left, candidate))
      if (right) return [left, right]
    }
  }

  return []
}

function ruleTitle(rule: FormRuleSpec, index: number) {
  return rule.kind === 'compare' ? `Regla ${index + 1} · comparación` : `Regla ${index + 1} · obligatorio si`
}

function RuleGroup({ children, isSelected, rule, title }: { children: ReactNode; isSelected: boolean; rule: FormRuleSpec; title: string }) {
  return (
    <section
      aria-label={title}
      className={`flex flex-col gap-4 border-t border-separator px-3 py-4 transition-colors first:border-t-0 ${
        isSelected ? 'bg-secondary/8 shadow-[inset_0_0_0_1.5px_var(--secondary)]' : ''
      }`}
      onFocusCapture={() => builderActions.selectRule(rule.id)}
    >
      <button
        aria-pressed={isSelected}
        className="-mx-1 flex items-center justify-between gap-2 rounded-md px-1 py-0.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        onClick={() => builderActions.selectRule(rule.id)}
        type="button"
      >
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">{title}</span>
        <span className={`text-[11.5px] font-medium ${isSelected ? 'text-secondary' : 'text-muted'}`}>
          {isSelected ? 'Campos resaltados' : 'Resaltar campos'}
        </span>
      </button>
      {children}
    </section>
  )
}

export function RulesPanel({ issueFor }: { issueFor: (path: string) => string | undefined }) {
  const spec = useBuilderSelector(context => context.spec)
  const selectedRuleId = useBuilderSelector(context => context.selectedRuleId)
  const fields = getFields(spec)
  const comparable = fields.filter(field => equatableFieldKinds.has(field.kind))

  useEffect(() => () => builderActions.selectRule(null), [])

  const addCompareRule = () => {
    const [left, right] = findComparablePair(comparable)
    if (!left || !right) return
    const id = createItemId()
    builderActions.edit(current => ({
      ...current,
      rules: [
        ...current.rules,
        {
          id,
          kind: 'compare',
          left: left.name,
          message: 'Los valores no coinciden.',
          operator: 'equals',
          right: right.name,
        },
      ],
    }))
    builderActions.selectRule(id)
  }

  const addRequiredWhenRule = () => {
    const [target, source] = fields
    if (!target || !source) return
    const id = createItemId()
    builderActions.edit(current => ({
      ...current,
      rules: [
        ...current.rules,
        { field: target.name, id, kind: 'requiredWhen', message: 'Completa este campo.', when: defaultCondition(source) },
      ],
    }))
    builderActions.selectRule(id)
  }

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-3 px-3 py-4">
        <p className="text-[13px] leading-5 text-muted">
          Validaciones que dependen de más de un campo. Se generan como <code className="font-mono text-[12px]">refine</code> del schema y
          se evalúan aunque otros campos tengan errores. Al elegir una regla, el lienzo resalta los campos que usa.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button isDisabled={findComparablePair(comparable).length < 2} onPress={addCompareRule} size="sm" variant="secondary">
            <DevIcon name="add" size={15} />
            Comparar campos
          </Button>
          <Button isDisabled={fields.length < 2} onPress={addRequiredWhenRule} size="sm" variant="secondary">
            <DevIcon name="add" size={15} />
            Obligatorio si…
          </Button>
        </div>
      </div>

      {spec.rules.map((rule, index) => {
        const issue: IssueLookup = property =>
          issueFor(`rules.${index}.${property}`) ?? (property === 'message' ? issueFor(`rules.${index}`) : undefined)

        return (
          <RuleGroup isSelected={rule.id === selectedRuleId} key={rule.id} rule={rule} title={ruleTitle(rule, index)}>
            {rule.kind === 'compare' ? (
              <CompareRuleEditor fields={fields} issue={issue} rule={rule} />
            ) : (
              <RequiredWhenEditor fields={fields} issue={issue} rule={rule} />
            )}
            <Button
              className="self-start text-danger"
              onPress={() => builderActions.edit(current => ({ ...current, rules: current.rules.filter(other => other.id !== rule.id) }))}
              size="sm"
              variant="ghost"
            >
              <DevIcon name="remove" size={15} />
              Quitar regla
            </Button>
          </RuleGroup>
        )
      })}
    </div>
  )
}
