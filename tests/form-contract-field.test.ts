import { describe, expect, test } from 'bun:test'
import { applyContractField as applyContract } from '../src/dev/form-builder/core/contract-field'
import { emitComponentFile } from '../src/dev/form-builder/core/emit-component'
import { createFieldSpec } from '../src/dev/form-builder/core/field-catalog'
import {
  type FieldKind,
  type FieldSpec,
  type FormSpec,
  fieldSpecSchema,
  formSpecSchema,
  type OptionFieldSpec,
} from '../src/dev/form-builder/core/form-spec'
import { applyContractName } from '../src/dev/form-builder/state/spec-operations'

const fresh = (kind: FieldKind, overrides: Partial<FieldSpec> = {}) =>
  ({ ...createFieldSpec(kind, 'nuevo', []), ...overrides }) as FieldSpec
const contract = (kind: FieldKind, name: string, overrides: Record<string, unknown>) =>
  ({ ...createFieldSpec(kind, name, []), name, ...overrides }) as FieldSpec
const suggestion = (field: FieldSpec) => ({ field, label: field.label, name: field.name, required: field.required })
const applyContractField = (field: FieldSpec, contractField: FieldSpec) => applyContract(field, suggestion(contractField))
const form = (items: FieldSpec[]): FormSpec => ({
  action: { access: 'protected', enabled: false, name: 'submit-contract-test', permissions: [], roles: [], source: 'example' },
  feature: 'contract-test',
  items,
  name: 'contract-test',
  rules: [],
  submitLabel: 'Guardar',
  title: 'Prueba de contrato',
  version: 1,
})

describe('datos del contrato al elegir el nombre de un campo', () => {
  test('un campo de texto toma la etiqueta, la obligatoriedad, las longitudes, el patrón y el ejemplo', () => {
    const venue = contract('text', 'venue', {
      label: 'Sede',
      maxLength: 200,
      minLength: 3,
      pattern: { message: 'Revisa el formato.', source: '^[A-Z]' },
      placeholder: 'Auditorio AGETIC, La Paz',
      required: true,
    })

    expect(applyContractField(fresh('text'), venue)).toMatchObject({
      id: 'nuevo',
      label: 'Sede',
      maxLength: 200,
      minLength: 3,
      name: 'venue',
      pattern: { source: '^[A-Z]' },
      placeholder: 'Auditorio AGETIC, La Paz',
      required: true,
      span: { base: 12 },
    })
    expect(applyContractField(fresh('textarea'), venue)).toMatchObject({ maxLength: 200, placeholder: 'Auditorio AGETIC, La Paz' })
  })

  test('conserva una etiqueta propia y lo que el componente no admite queda fuera', () => {
    const duration = contract('number', 'durationHours', { integer: true, label: 'Duración (horas)', max: 200, min: 1 })
    const slider = applyContractField(fresh('slider', { label: 'Horas del curso' }), duration)

    expect(slider).toMatchObject({ defaultValue: 50, label: 'Horas del curso', max: 200, min: 1, name: 'durationHours' })
    expect('integer' in slider).toBe(false)
  })

  test('un UUID llega por props con valores UUID, sin el ejemplo como placeholder', () => {
    const instructor = contract('text', 'instructorId', { inputType: 'uuid', label: 'Instructor', placeholder: '8f14e45f-ceea' })
    const field = applyContractField(fresh('autocomplete'), instructor)

    expect(field).toMatchObject({ label: 'Instructor', name: 'instructorId', screenOptions: { valueFormat: 'uuid' } })
    expect('placeholder' in field && field.placeholder).toBeFalsy()
  })

  test('un enum reemplaza las opciones, quita el origen anterior y el valor por defecto que ya no existe', () => {
    const level = contract('select', 'level', {
      label: 'Nivel',
      options: [
        { label: 'BASICO', value: 'BASICO' },
        { label: 'AVANZADO', value: 'AVANZADO' },
      ],
      required: true,
    })
    const radio = applyContractField(fresh('radio', { screenOptions: { maxLength: 100, valueFormat: 'text' } }), level)

    expect(radio).toMatchObject({
      defaultValue: null,
      label: 'Nivel',
      options: [{ value: 'BASICO' }, { value: 'AVANZADO' }],
      required: true,
    })
    expect('screenOptions' in radio && radio.screenOptions).toBeFalsy()
  })

  test('una contraseña del contrato no cambia el autocompletado compatible de un campo de texto', () => {
    const text = fresh('text', { autoComplete: 'off', maxLength: 120, minLength: 1 })
    const password = contract('password', 'newPassword', { autoComplete: 'new-password', maxLength: 64, minLength: 8 })
    const updated = applyContractField(text, password)

    expect(updated).toMatchObject({ autoComplete: 'off', kind: 'text', maxLength: 64, minLength: 8 })
    expect(fieldSpecSchema.safeParse(updated).success).toBe(true)
  })

  test('un campo de contraseña conserva su autocompletado al elegir metadata de texto', () => {
    const password = fresh('password', { autoComplete: 'current-password' })
    const text = contract('text', 'password', { autoComplete: 'off', maxLength: 40, minLength: 4 })
    const updated = applyContractField(password, text)

    expect(updated).toMatchObject({ autoComplete: 'current-password', kind: 'password', maxLength: 40, minLength: 4 })
    expect(fieldSpecSchema.safeParse(updated).success).toBe(true)
  })

  test('los enums conservan los defaults que siguen entre las opciones y filtran los demás', () => {
    const options = [
      { label: 'FEMENINO', value: 'FEMENINO' },
      { label: 'MASCULINO', value: 'MASCULINO' },
      { label: 'OTRO', value: 'OTRO' },
    ]
    const select = fresh('select', {
      defaultValue: 'FEMENINO',
      id: 'gender',
      name: 'gender',
      options,
    })
    const multiselect = fresh('multiselect', {
      defaultValue: ['FEMENINO', 'OTRO'],
      id: 'genders',
      name: 'genders',
      options,
    })
    const enumOptions = options.slice(0, 2)
    const updatedSelect = applyContractField(select, contract('select', 'gender', { options: enumOptions }))
    const updatedMultiselect = applyContractField(
      multiselect,
      contract('multiselect', 'genders', { defaultValue: [], options: enumOptions })
    )

    expect(updatedSelect).toMatchObject({ defaultValue: 'FEMENINO', options: enumOptions })
    expect(updatedMultiselect).toMatchObject({ defaultValue: ['FEMENINO'], options: enumOptions })
    expect(fieldSpecSchema.safeParse(updatedSelect).success).toBe(true)
    expect(fieldSpecSchema.safeParse(updatedMultiselect).success).toBe(true)
    expect(formSpecSchema.safeParse(form([updatedSelect, updatedMultiselect])).success).toBe(true)
  })

  test('las opciones paramétricas mantienen la política de limpiar defaults', () => {
    const field = fresh('multiselect', {
      defaultValue: ['FORMACION'],
      name: 'audiences',
      options: [],
      parameterOptions: { group: 'TRAINING_AUDIENCE' },
    })
    const parameterField = contract('multiselect', 'audiences', {
      defaultValue: [],
      options: [],
      parameterOptions: { group: 'TRAINING_AUDIENCE' },
    })
    const updated = applyContractField(field, parameterField)

    expect(updated).toMatchObject({ defaultValue: [], parameterOptions: { group: 'TRAINING_AUDIENCE' } })
    expect(fieldSpecSchema.safeParse(updated).success).toBe(true)
  })

  test('un enum conserva la dependencia y asocia las opciones por valor', () => {
    const category = fresh('select', {
      defaultValue: 'development',
      id: 'category',
      name: 'category',
      options: [
        { label: 'Desarrollo', value: 'development' },
        { label: 'Datos', value: 'data' },
      ],
    })
    const topic = fresh('select', {
      defaultValue: 'analytics',
      dependsOn: 'category',
      id: 'topic',
      name: 'topic',
      options: [
        { label: 'Frontend', parent: 'development', value: 'frontend' },
        { label: 'Analítica', parent: 'data', value: 'analytics' },
      ],
    })
    const reordered = applyContractField(
      topic,
      contract('select', 'topic', {
        options: [
          { label: 'Analítica de datos', value: 'analytics' },
          { label: 'Desarrollo web', value: 'frontend' },
        ],
      })
    ) as OptionFieldSpec
    const reorderedSpec = form([category, reordered])

    expect(reordered).toMatchObject({
      dependsOn: 'category',
      options: [
        { label: 'Analítica de datos', parent: 'data', value: 'analytics' },
        { label: 'Desarrollo web', parent: 'development', value: 'frontend' },
      ],
    })
    expect(formSpecSchema.safeParse(reorderedSpec).success).toBe(true)
    expect(emitComponentFile(reorderedSpec)).toContain('dependsOn="category"')

    const subset = applyContractField(
      topic,
      contract('select', 'topic', { options: [{ label: 'Analítica', value: 'analytics' }] })
    ) as OptionFieldSpec
    expect(subset).toMatchObject({ dependsOn: 'category', options: [{ parent: 'data', value: 'analytics' }] })
    expect(formSpecSchema.safeParse(form([category, subset])).success).toBe(true)
  })

  test('un enum con una opción nueva conserva la dependencia para reportar la asociación faltante', () => {
    const category = fresh('select', {
      id: 'category',
      name: 'category',
      options: [
        { label: 'Desarrollo', value: 'development' },
        { label: 'Datos', value: 'data' },
      ],
    })
    const topic = fresh('select', {
      dependsOn: 'category',
      id: 'topic',
      name: 'topic',
      options: [{ label: 'Frontend', parent: 'development', value: 'frontend' }],
    })
    const updated = applyContractField(
      topic,
      contract('select', 'topic', {
        options: [
          { label: 'Frontend', value: 'frontend' },
          { label: 'Nuevo tema', value: 'new-topic' },
        ],
      })
    ) as OptionFieldSpec
    const result = formSpecSchema.safeParse(form([category, updated]))

    expect(updated).toMatchObject({
      dependsOn: 'category',
      options: [{ parent: 'development', value: 'frontend' }, { value: 'new-topic' }],
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some(issue => issue.path.join('.') === 'items.1.options.1.parent')).toBe(true)
    }
  })

  test('al cambiar una lista dependiente a paramétricas se elimina la dependencia fija', () => {
    const category = fresh('select', {
      id: 'category',
      name: 'category',
      options: [{ label: 'Desarrollo', value: 'development' }],
    })
    const topic = fresh('select', {
      dependsOn: 'category',
      id: 'topic',
      name: 'topic',
      options: [{ label: 'Frontend', parent: 'development', value: 'frontend' }],
    })
    const parameterField = contract('select', 'topic', {
      options: [],
      parameterOptions: { group: 'TRAINING_AUDIENCE' },
    })
    const updated = applyContractField(topic, parameterField) as OptionFieldSpec

    expect(updated.dependsOn).toBeUndefined()
    expect(updated.parameterOptions).toEqual({ group: 'TRAINING_AUDIENCE' })
    expect(formSpecSchema.safeParse(form([category, updated])).success).toBe(true)
  })

  test('una paramétrica pasa con su grupo y los límites de selección', () => {
    const audiences = contract('multiselect', 'audiences', {
      label: 'Público objetivo',
      maxSelected: 3,
      minSelected: 1,
      options: [],
      parameterOptions: { group: 'TRAINING_AUDIENCE' },
    })

    expect(applyContractField(fresh('checkboxGroup', { defaultValue: ['opcion-1'] }), audiences)).toMatchObject({
      defaultValue: [],
      maxSelected: 3,
      minSelected: 1,
      options: [],
      parameterOptions: { group: 'TRAINING_AUDIENCE' },
    })
  })

  test('sin un campo del editor para la propiedad, toma el nombre y la etiqueta', () => {
    const permissions = { field: null, label: 'Permisos', name: 'permissions', required: true }

    expect(applyContract(fresh('checkboxGroup'), permissions)).toMatchObject({ label: 'Permisos', name: 'permissions', required: true })
    expect(applyContract(fresh('checkbox'), { ...permissions, field: null })).toMatchObject({ required: false })
  })

  test('en el formulario, un UUID recibe valores UUID y el spec queda válido', () => {
    const spec = form([fresh('radio', { id: 'field', name: 'instructorField' })])
    const instructor = contract('text', 'instructorId', { inputType: 'uuid', label: 'Instructor' })
    const next = applyContractName(spec, 'field', suggestion(instructor))
    const [field] = next.items as OptionFieldSpec[]

    expect(field).toMatchObject({ label: 'Instructor', name: 'instructorId', screenOptions: { valueFormat: 'uuid' } })
    expect(field?.defaultValue).toBe(field?.options[0]?.value ?? 'sin opciones')
    expect(formSpecSchema.safeParse(next).success).toBe(true)
  })
})
