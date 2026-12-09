import { isValidUuid } from '../../../../shared/schemas/core/string-formats'
import { applyContractField } from '../core/contract-field'
import { type CatalogKind, createFieldSpec, createSectionSpec, uniqueFieldName } from '../core/field-catalog'
import type { FormContractName } from '../core/file-plan'
import {
  type ConditionSpec,
  type FieldSpec,
  type FormItemSpec,
  type FormRuleSpec,
  type FormSpec,
  getFields,
  hasOptions,
  isFieldSpec,
} from '../core/form-spec'
import { type FieldSpan, type LayoutTier, resolveSpan } from '../core/layout'
import { getFormNames } from '../core/naming'

// Operaciones puras sobre el spec; el store las combina con el historial de deshacer.

export type DropPosition = 'before' | 'after'

export function createItem(kind: CatalogKind, id: string, spec: FormSpec): FormItemSpec {
  const takenNames = getFields(spec).map(field => field.name)
  return kind === 'section' ? createSectionSpec(id) : createFieldSpec(kind, id, takenNames)
}

export function insertItem(spec: FormSpec, item: FormItemSpec, index = spec.items.length): FormSpec {
  const items = [...spec.items]
  items.splice(Math.max(0, Math.min(index, items.length)), 0, item)
  return { ...spec, items }
}

function copyField(field: FieldSpec, id: string, name: string): FieldSpec {
  if (name !== field.name && hasOptions(field) && field.screenOptions) {
    return { ...field, id, name, screenOptions: { ...field.screenOptions, key: field.screenOptions.key ?? field.name } }
  }
  return { ...field, id, name }
}

/** Inserta campos armados fuera del editor (por ejemplo, desde el contrato) con ids nuevos y nombres que no se repiten. */
export function insertFields(spec: FormSpec, fields: FieldSpec[], ids: string[], index = spec.items.length): FormSpec {
  const takenNames = getFields(spec).map(field => field.name)
  const items = fields.map((field, position) => {
    const name = uniqueFieldName(field.name, takenNames)
    takenNames.push(name)
    return copyField(field, ids[position], name)
  })
  const nextItems = [...spec.items]
  nextItems.splice(Math.max(0, Math.min(index, nextItems.length)), 0, ...items)
  return { ...spec, items: nextItems }
}

export function getDropIndex(spec: FormSpec, targetId: string, position: DropPosition) {
  const targetIndex = spec.items.findIndex(item => item.id === targetId)
  return targetIndex === -1 ? spec.items.length : targetIndex + (position === 'after' ? 1 : 0)
}

export function moveItems(spec: FormSpec, ids: string[], targetId: string, position: DropPosition): FormSpec {
  if (ids.includes(targetId)) {
    return spec
  }

  const moving = spec.items.filter(item => ids.includes(item.id))
  const remaining = spec.items.filter(item => !ids.includes(item.id))
  const targetIndex = remaining.findIndex(item => item.id === targetId)

  if (targetIndex === -1 || moving.length === 0) {
    return spec
  }

  const index = targetIndex + (position === 'after' ? 1 : 0)
  return { ...spec, items: [...remaining.slice(0, index), ...moving, ...remaining.slice(index)] }
}

export function updateItem(spec: FormSpec, id: string, patch: Partial<FormItemSpec>): FormSpec {
  const current = spec.items.find(item => item.id === id)

  if (!current) {
    return spec
  }

  const next = { ...current, ...patch } as FormItemSpec
  const items = spec.items.map(item => (item.id === id ? next : item))
  const previousName = isFieldSpec(current) ? current.name : null
  const nextName = isFieldSpec(next) ? next.name : null

  if (!previousName || !nextName || previousName === nextName) {
    return { ...spec, items }
  }

  const rename = (name: string) => (name === previousName ? nextName : name)
  const rules = spec.rules.map(
    (rule): FormRuleSpec =>
      rule.kind === 'compare'
        ? { ...rule, left: rename(rule.left), right: rename(rule.right) }
        : { ...rule, field: rename(rule.field), when: { ...rule.when, field: rename(rule.when.field) } }
  )

  return { ...spec, items, rules }
}

export function assignUuidOptionValues(spec: FormSpec, id: string): FormSpec {
  const field = spec.items.find(item => item.id === id)
  if (!field || !isFieldSpec(field) || !hasOptions(field)) return spec

  const replaced = new Map(field.options.filter(option => !isValidUuid(option.value)).map(option => [option.value, crypto.randomUUID()]))
  if (replaced.size === 0) return spec

  const rename = (value: string) => replaced.get(value) ?? value
  const renameCondition = (when: ConditionSpec): ConditionSpec =>
    when.field === field.name &&
    (when.operator === 'equals' || when.operator === 'notEquals') &&
    when.value !== undefined &&
    replaced.has(when.value)
      ? { ...when, value: rename(when.value) }
      : when
  const defaultValue = Array.isArray(field.defaultValue)
    ? field.defaultValue.map(rename)
    : field.defaultValue === null
      ? null
      : rename(field.defaultValue)
  const items = spec.items.map((item): FormItemSpec => {
    if (item.id === id) {
      return { ...field, defaultValue, options: field.options.map(option => ({ ...option, value: rename(option.value) })) } as FormItemSpec
    }
    if (!isFieldSpec(item)) return item

    let next = item
    if (item.condition) {
      const when = renameCondition(item.condition.when)
      if (when !== item.condition.when) next = { ...item, condition: { ...item.condition, when } }
    }
    return hasOptions(next) && next.dependsOn === field.name
      ? { ...next, options: next.options.map(option => (option.parent ? { ...option, parent: rename(option.parent) } : option)) }
      : next
  })
  const rules = spec.rules.map((rule): FormRuleSpec => {
    if (rule.kind !== 'requiredWhen') return rule
    const when = renameCondition(rule.when)
    return when === rule.when ? rule : { ...rule, when }
  })

  return { ...spec, items, rules }
}

export function applyContractName(spec: FormSpec, id: string, contractName: FormContractName): FormSpec {
  const field = spec.items.find(item => item.id === id)
  if (!field || !isFieldSpec(field)) return spec

  const next = applyContractField(field, contractName)
  const updated = updateItem(spec, id, next)
  return hasOptions(next) && next.screenOptions?.valueFormat === 'uuid' ? assignUuidOptionValues(updated, id) : updated
}

function ruleUsesField(rule: FormRuleSpec, name: string) {
  return rule.kind === 'compare' ? rule.left === name || rule.right === name : rule.field === name || rule.when.field === name
}

export function removeItem(spec: FormSpec, id: string): FormSpec {
  const removed = spec.items.find(item => item.id === id)

  if (!removed) {
    return spec
  }

  const rules = isFieldSpec(removed) ? spec.rules.filter(rule => !ruleUsesField(rule, removed.name)) : spec.rules
  return { ...spec, items: spec.items.filter(item => item.id !== id), rules }
}

export function duplicateItem(spec: FormSpec, id: string, newId: string): FormSpec {
  const index = spec.items.findIndex(item => item.id === id)
  const original = spec.items[index]

  if (!original) {
    return spec
  }

  const copy: FormItemSpec = isFieldSpec(original)
    ? copyField(
        original,
        newId,
        uniqueFieldName(
          original.name,
          getFields(spec).map(field => field.name)
        )
      )
    : { ...original, id: newId }

  return insertItem(spec, copy, index + 1)
}

/** Quita los anchos que coinciden con el heredado, para que cambiar un tamaño menor siga propagándose. */
function normalizeSpan(span: FieldSpan): FieldSpan {
  const normalized: FieldSpan = { base: span.base }
  const md = resolveSpan(span, 'md')
  const lg = resolveSpan(span, 'lg')

  if (md !== span.base) normalized.md = md
  if (lg !== md) normalized.lg = lg

  return normalized
}

/** Con `null`, `md` o `lg` vuelven a heredar el ancho del tamaño anterior. */
export function setFieldSpan(spec: FormSpec, id: string, tier: LayoutTier, value: number | null): FormSpec {
  const item = spec.items.find(current => current.id === id)

  if (!item || !isFieldSpec(item) || (tier === 'base' && value === null)) {
    return spec
  }

  const span: FieldSpan = { ...item.span }

  if (tier === 'base') {
    // Los tamaños mayores que heredaban conservan su ancho efectivo.
    span.md = resolveSpan(item.span, 'md')
    span.lg = resolveSpan(item.span, 'lg')
    span.base = value as number
  } else if (value === null) {
    delete span[tier]
    if (tier === 'md' && item.span.lg === undefined) span.lg = resolveSpan(item.span, 'lg')
  } else {
    if (tier === 'md' && item.span.lg === undefined) span.lg = resolveSpan(item.span, 'lg')
    span[tier] = value
  }

  return updateItem(spec, id, { span: normalizeSpan(span) })
}

export function moveItemBy(spec: FormSpec, id: string, delta: -1 | 1): FormSpec {
  const index = spec.items.findIndex(item => item.id === id)
  const target = spec.items[index + delta]

  return index === -1 || !target ? spec : moveItems(spec, [id], target.id, delta === -1 ? 'before' : 'after')
}

export function cloneFormSpec(spec: FormSpec, takenNames: ReadonlySet<string>): FormSpec {
  const { formName } = getFormNames(spec)
  let name = `${formName}-copia`
  for (let suffix = 2; takenNames.has(name); suffix += 1) {
    name = `${formName}-copia-${suffix}`
  }

  return { ...spec, action: { ...spec.action, name: `submit-${name}` }, name, title: `${spec.title} (copia)` }
}
