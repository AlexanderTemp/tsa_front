import { describe, expect, test } from 'bun:test'
import { emitComponentFile } from '../src/dev/form-builder/core/emit-component'
import { createFieldSpec } from '../src/dev/form-builder/core/field-catalog'
import { type FieldSpec, type FormSpec, formSpecSchema, type OptionFieldSpec } from '../src/dev/form-builder/core/form-spec'
import {
  changeOptionFieldKind,
  getOptionKindChoices,
  type OptionFieldKind,
  optionFieldKinds,
} from '../src/dev/form-builder/core/option-kinds'
import { sampleSpec } from './fixtures/form-builder-sample'

function specWith(items: FieldSpec[]): FormSpec {
  return formSpecSchema.parse({ ...sampleSpec, action: { ...sampleSpec.action, enabled: false }, items, rules: [] })
}

function field<T extends FieldSpec>(kind: T['kind'], name: string, overrides: Partial<T> = {}) {
  return { ...createFieldSpec(kind, name, []), label: name, name, ...overrides } as T
}

function notes(spec: FormSpec, name: string) {
  const target = spec.items.find(item => 'name' in item && item.name === name) as OptionFieldSpec
  return Object.fromEntries(getOptionKindChoices(spec, target).map(choice => [choice.kind, choice.notes]))
}

function converted(spec: FormSpec, name: string, kind: OptionFieldKind) {
  const next = changeOptionFieldKind(spec, name, kind)
  return {
    field: next.items.find(item => item.id === name) as OptionFieldSpec,
    isValid: formSpecSchema.safeParse(next).success,
    spec: next,
  }
}

const many = Array.from({ length: 60 }, (_, index) => ({ label: `Opción ${index + 1}`, value: `opcion-${index + 1}` }))

describe('cambiar el componente de un campo de opciones', () => {
  test('un campo de paramétricas pasa a cualquier componente y conserva el grupo y el valor', () => {
    const spec = specWith([
      field<OptionFieldSpec>('select', 'documentType', {
        defaultValue: 'CI',
        options: [],
        parameterOptions: { group: 'DOCUMENT_TYPE' },
        placeholder: 'Selecciona',
        required: true,
      }),
    ])
    expect(Object.values(notes(spec, 'documentType'))).toEqual([[], [], [], [], []])

    const radio = converted(spec, 'documentType', 'radio')
    expect(radio.field).toMatchObject({ defaultValue: 'CI', kind: 'radio', parameterOptions: { group: 'DOCUMENT_TYPE' }, required: true })
    expect(radio.isValid).toBe(true)
    expect(emitComponentFile(radio.spec)).toContain('kind="radio"')

    const multiple = converted(spec, 'documentType', 'multiselect')
    expect(multiple.field).toMatchObject({ defaultValue: ['CI'], kind: 'multiselect', placeholder: 'Selecciona' })
    expect(converted(multiple.spec, 'documentType', 'select').field).toMatchObject({ defaultValue: 'CI', kind: 'select' })
  })

  test('entre componentes del mismo tipo de valor no pierde nada, con opciones manuales o dependientes', () => {
    const spec = specWith([
      field<OptionFieldSpec>('autocomplete', 'pais', { defaultValue: null, options: many }),
      field<OptionFieldSpec>('select', 'categoria', { defaultValue: null }),
      field<OptionFieldSpec>('select', 'tema', {
        defaultValue: null,
        dependsOn: 'categoria',
        options: [
          { label: 'Tema 1', parent: 'opcion-1', value: 'tema-1' },
          { label: 'Tema 2', parent: 'opcion-2', value: 'tema-2' },
        ],
      }),
      field<OptionFieldSpec>('multiselect', 'temas', { dependsOn: 'categoria', options: [{ label: 'T', parent: 'opcion-1', value: 't' }] }),
    ])

    for (const name of ['pais', 'categoria', 'tema']) {
      expect([name, notes(spec, name).select, notes(spec, name).autocomplete, notes(spec, name).radio]).toEqual([name, [], [], []])
    }
    expect(notes(spec, 'temas').checkboxGroup).toEqual([])

    const radio = converted(spec, 'tema', 'radio')
    expect(radio.field).toMatchObject({ defaultValue: null, dependsOn: 'categoria', kind: 'radio' })
    expect(radio.isValid).toBe(true)
    expect(emitComponentFile(radio.spec)).toContain('dependsOn="categoria"')
    expect(converted(spec, 'temas', 'checkboxGroup').field).toMatchObject({ dependsOn: 'categoria', kind: 'checkboxGroup' })
    expect(converted(spec, 'pais', 'radio').isValid).toBe(true)
  })

  test('checkboxGroup conserva 21 defaults al convertir y admite hasta 200', () => {
    const defaults = Array.from({ length: 21 }, (_, index) => `opcion-${index + 1}`)
    const options = defaults.map(value => ({ label: value, value }))
    const spec = specWith([field<OptionFieldSpec>('multiselect', 'temas', { defaultValue: defaults, options })])

    expect(notes(spec, 'temas').checkboxGroup).toEqual([])

    const checkboxGroup = converted(spec, 'temas', 'checkboxGroup')
    expect(checkboxGroup.field).toMatchObject({ defaultValue: defaults, kind: 'checkboxGroup' })
    expect(checkboxGroup.isValid).toBe(true)

    const boundaryOptions = Array.from({ length: 200 }, (_, index) => ({ label: `Opción ${index + 1}`, value: `valor-${index + 1}` }))
    const boundarySpec = (defaultValue: string[]) => ({
      ...sampleSpec,
      action: { ...sampleSpec.action, enabled: false },
      items: [field<OptionFieldSpec>('checkboxGroup', 'seleccion', { defaultValue, options: boundaryOptions })],
      rules: [],
    })
    const accepted = formSpecSchema.safeParse(boundarySpec(boundaryOptions.map(option => option.value)))
    const rejected = formSpecSchema.safeParse(boundarySpec([...boundaryOptions.map(option => option.value), 'valor-1']))

    expect(accepted.success).toBe(true)
    expect(rejected.success).toBe(false)
  })

  test('quita la búsqueda en el servidor si el nuevo componente no la admite', () => {
    const spec = specWith([
      field<OptionFieldSpec>('autocomplete', 'instructor', {
        options: [{ label: 'Ana', value: '5f0c7a2e-3b1d-4e8a-9c6f-2d4b8e1a7c30' }],
        screenOptions: { search: true, valueFormat: 'uuid' },
      }),
    ])

    expect(notes(spec, 'instructor').select).toEqual(['La pantalla pasa todas las opciones en lugar de buscarlas.'])
    expect(notes(spec, 'instructor').multiselect).toEqual([])
    const select = converted(spec, 'instructor', 'select')
    expect(select.field.screenOptions).toMatchObject({ valueFormat: 'uuid' })
    expect(select.field.screenOptions?.search).toBeUndefined()
    expect(select.isValid).toBe(true)
  })

  test('al pasar de un valor a varios avisa qué compara su valor, sin impedir el cambio', () => {
    const spec = specWith([
      field<OptionFieldSpec>('select', 'categoria', { defaultValue: null }),
      field<OptionFieldSpec>('radio', 'tema', {
        defaultValue: null,
        dependsOn: 'categoria',
        options: [{ label: 'Tema', parent: 'opcion-1', value: 'tema' }],
      }),
      field<OptionFieldSpec>('select', 'estado', { defaultValue: null }),
      field<FieldSpec>('text', 'detalle', {
        condition: { effect: 'show', when: { field: 'estado', operator: 'equals', value: 'opcion-1' } },
      }),
    ])

    expect(notes(spec, 'categoria').multiselect).toEqual(['«tema» ya no podrá tomar sus opciones de este campo.'])
    expect(notes(spec, 'estado').checkboxGroup).toEqual(['Habrá que revisar la condición de «detalle», que compara su valor.'])
    expect(optionFieldKinds.every(kind => converted(spec, 'estado', kind).field.kind === kind)).toBe(true)
  })
})
