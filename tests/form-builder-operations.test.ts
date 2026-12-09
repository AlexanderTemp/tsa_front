import { describe, expect, test } from 'bun:test'
import { createFieldSpec } from '../src/dev/form-builder/core/field-catalog'
import { type FieldSpec, type FormSpec, formSpecSchema, getFields, type OptionFieldSpec } from '../src/dev/form-builder/core/form-spec'
import { getSpanClassName, resolveSpan } from '../src/dev/form-builder/core/layout'
import { isConditionMet } from '../src/dev/form-builder/core/runtime-schema'
import { planCondition, planRules } from '../src/dev/form-builder/core/validation-plan'
import {
  assignUuidOptionValues,
  cloneFormSpec,
  createItem,
  duplicateItem,
  getDropIndex,
  insertFields,
  insertItem,
  moveItemBy,
  moveItems,
  removeItem,
  setFieldSpan,
  updateItem,
} from '../src/dev/form-builder/state/spec-operations'
import { sampleSpec } from './fixtures/form-builder-sample'

const ids = (spec: FormSpec) => spec.items.map(item => item.id)

describe('form builder operations', () => {
  test('renombrar un campo actualiza las reglas que lo usan', () => {
    const next = updateItem(sampleSpec, 'f4', { name: 'password' })

    expect(next.rules[0]).toMatchObject({ left: 'password', right: 'confirmacion' })
    expect(next.rules).toHaveLength(sampleSpec.rules.length)
  })

  test('eliminar un campo quita sus reglas', () => {
    const next = removeItem(sampleSpec, 'f11')

    expect(ids(next)).not.toContain('f11')
    expect(next.rules.some(rule => rule.id === 'r4')).toBe(false)
    expect(next.rules).toHaveLength(sampleSpec.rules.length - 1)
  })

  test('mover coloca los items antes o después del destino', () => {
    expect(ids(moveItems(sampleSpec, ['f3'], 'f1', 'before')).slice(0, 4)).toEqual(['s1', 'f3', 'f1', 'f2'])
    expect(ids(moveItems(sampleSpec, ['s1'], 'f2', 'after')).slice(0, 3)).toEqual(['f1', 'f2', 's1'])
    expect(moveItems(sampleSpec, ['f1'], 'f1', 'after')).toBe(sampleSpec)
  })

  test('duplicar genera un nombre libre junto al original', () => {
    const next = duplicateItem(sampleSpec, 'f1', 'copia')
    const index = ids(next).indexOf('copia')

    expect(ids(next)[index - 1]).toBe('f1')
    expect(next.items[index]).toMatchObject({ name: 'titulo2' })
  })

  test('los campos nuevos reciben nombres únicos y se insertan en la posición indicada', () => {
    const item = createItem('text', 'nuevo', sampleSpec)
    const next = insertItem(sampleSpec, item, getDropIndex(sampleSpec, 'f2', 'after'))

    expect(item).toMatchObject({ kind: 'text', name: 'texto' })
    expect(ids(next).indexOf('nuevo')).toBe(ids(next).indexOf('f2') + 1)
  })

  test('los campos del contrato reciben ids nuevos y no repiten nombres del formulario', () => {
    const existing = {
      ...createFieldSpec('multiselect', 'sedes', []),
      name: 'sedes',
      options: [],
      screenOptions: { valueFormat: 'uuid' },
    } as FieldSpec
    const spec = insertItem(sampleSpec, existing)
    const incoming = [
      { ...existing, id: existing.name },
      { ...existing, id: 'otro', name: 'campoNuevo' },
    ]
    const next = insertFields(spec, incoming, ['c1', 'c2'], 1)

    expect(next.items.slice(1, 3).map(item => item.id)).toEqual(['c1', 'c2'])
    expect(next.items[1]).toMatchObject({ name: 'sedes2', screenOptions: { key: 'sedes' } })
    expect(next.items[2]).toMatchObject({ name: 'campoNuevo' })
    expect(next.items).toHaveLength(spec.items.length + 2)
  })

  test('clonar usa un nombre libre y una action propia', () => {
    const clone = cloneFormSpec(sampleSpec, new Set(['solicitud-prueba-copia']))

    expect(clone).toMatchObject({
      action: { name: 'submit-solicitud-prueba-copia-2' },
      name: 'solicitud-prueba-copia-2',
      title: 'Solicitud de prueba (copia)',
    })
    expect(clone.items).toBe(sampleSpec.items)
  })

  test('subir y bajar mueve una posición y no sale de los extremos', () => {
    expect(ids(moveItemBy(sampleSpec, 'f2', -1)).slice(0, 3)).toEqual(['s1', 'f2', 'f1'])
    expect(moveItemBy(sampleSpec, 's1', -1)).toBe(sampleSpec)
  })
})

describe('form builder layout', () => {
  const spanOf = (spec: FormSpec, id: string) => (spec.items.find(item => item.id === id) as FieldSpec).span

  test('cada tamaño hereda del anterior y las clases omiten los tamaños sin cambio', () => {
    expect(resolveSpan({ base: 12, md: 6 }, 'lg')).toBe(6)
    expect(getSpanClassName({ base: 12 })).toBe('col-span-12')
    expect(getSpanClassName({ base: 12, md: 6 })).toBe('col-span-12 @xl:col-span-6')
    expect(getSpanClassName({ base: 12, md: 6, lg: 6 })).toBe('col-span-12 @xl:col-span-6')
    expect(getSpanClassName({ base: 6, lg: 4 })).toBe('col-span-6 @4xl:col-span-4')
  })

  test('cambiar un tamaño no altera el ancho efectivo de los mayores', () => {
    const next = setFieldSpan(sampleSpec, 'f1', 'base', 6)

    expect(spanOf(next, 'f1')).toEqual({ base: 6, md: 8 })
    expect(spanOf(setFieldSpan(sampleSpec, 'f2', 'md', 12), 'f2')).toEqual({ base: 12, lg: 4 })
  })

  test('un ancho igual al heredado vuelve a heredar', () => {
    expect(spanOf(setFieldSpan(sampleSpec, 'f2', 'lg', 6), 'f2')).toEqual({ base: 12, md: 6 })
    expect(spanOf(setFieldSpan(sampleSpec, 'f1', 'md', null), 'f1')).toEqual({ base: 12, lg: 8 })
  })

  test('al pasar a UUID, las opciones de vista previa reciben uno y los campos que dependen siguen agrupados', () => {
    const existing = '8f14e45f-ceea-467f-a9b5-2c5b3a1f0e11'
    const option = (kind: FieldSpec['kind'], name: string, overrides: Partial<OptionFieldSpec>) =>
      ({ ...createFieldSpec(kind, name, []), label: name, name, ...overrides }) as OptionFieldSpec
    const conditions = [
      { effect: 'show', field: 'area', operator: 'equals', value: 'opcion-1' },
      { effect: 'enable', field: 'area', operator: 'notEquals', value: 'opcion-1' },
      { effect: 'show', field: 'otherField', operator: 'equals', value: 'opcion-1' },
    ] as const
    const compareRule = {
      id: 'compare-required-fields',
      kind: 'compare' as const,
      left: 'condition0',
      operator: 'equals' as const,
      right: 'condition1',
      message: 'Los valores deben coincidir.',
    }
    const spec = formSpecSchema.parse({
      ...sampleSpec,
      action: { ...sampleSpec.action, enabled: false },
      items: [
        option('select', 'area', {
          defaultValue: 'opcion-1',
          options: [
            { label: 'Opción 1', value: 'opcion-1' },
            { label: 'Opción 2', value: existing },
          ],
          screenOptions: { maxLength: 100, valueFormat: 'text' },
        }),
        option('multiselect', 'temas', {
          defaultValue: [],
          dependsOn: 'area',
          options: [
            { label: 'Tema 1', parent: 'opcion-1', value: 'tema-1' },
            { label: 'Tema 2', parent: existing, value: 'tema-2' },
          ],
          screenOptions: { maxLength: 100, valueFormat: 'text' },
        }),
        ...conditions.map((condition, index) => ({
          ...createFieldSpec('text', `condition${index}`, []),
          name: `condition${index}`,
          condition: { effect: condition.effect, when: { field: condition.field, operator: condition.operator, value: condition.value } },
        })),
        { ...createFieldSpec('text', 'otherField', []), name: 'otherField' },
      ],
      rules: [
        ...conditions.map((condition, index) => ({
          id: `required-${index}`,
          kind: 'requiredWhen' as const,
          field: `condition${index}`,
          when: { field: condition.field, operator: condition.operator, value: condition.value },
          message: 'El campo es obligatorio.',
        })),
        compareRule,
      ],
    })

    const switched = updateItem(spec, 'area', { screenOptions: { valueFormat: 'uuid' } } as Partial<FieldSpec>)
    expect(formSpecSchema.safeParse(switched).error?.issues).toEqual([
      expect.objectContaining({ message: 'Usa un UUID.', path: ['items', 0, 'options', 0, 'value'] }),
    ])

    const next = assignUuidOptionValues(switched, 'area')
    const [area, temas] = next.items as OptionFieldSpec[]
    const [replaced, kept] = area.options.map(current => current.value)

    expect(replaced).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(kept).toBe(existing)
    expect(area.defaultValue).toBe(replaced)
    expect(temas.options.map(current => [current.parent, current.value])).toEqual([
      [replaced, 'tema-1'],
      [existing, 'tema-2'],
    ])

    const fields = getFields(next)
    const values = { area: replaced, otherField: 'opcion-1' }
    const itemConditions = fields
      .flatMap(field => (field.condition ? [planCondition(field.condition.when, fields)] : []))
      .filter(condition => condition !== null)
    const requiredConditions = planRules(next).flatMap(rule => (rule.kind === 'requiredWhen' ? [rule.when] : []))
    expect(itemConditions.map(condition => isConditionMet(values, condition))).toEqual([true, false, true])
    expect(requiredConditions.map(condition => isConditionMet(values, condition))).toEqual([true, false, true])
    expect(next.rules.find(rule => rule.id === compareRule.id)).toEqual(compareRule)

    expect(formSpecSchema.safeParse(next).success).toBe(true)
    expect(assignUuidOptionValues(next, 'area')).toBe(next)
  })
})
