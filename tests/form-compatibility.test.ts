import { describe, expect, test } from 'bun:test'
import path from 'node:path'
import { readFormSpec } from '../scripts/_shared/form-builder-files'
import { formContractNames, formTargetCompatibility } from '../scripts/_shared/form-compatibility'
import { createFieldSpec } from '../src/dev/form-builder/core/field-catalog'
import { compareFieldRules, compareWithTarget, formRecordValues, type TargetSchema } from '../src/dev/form-builder/core/form-compatibility'
import type { FieldSpec, OptionFieldSpec } from '../src/dev/form-builder/core/form-spec'
import { sampleSpec } from './fixtures/form-builder-sample'

const projectRoot = path.join(import.meta.dir, '..')
const values = [
  { canBeEmpty: false, name: 'code', type: 'string' as const },
  { canBeEmpty: true, name: 'notes', type: 'string' as const },
  { canBeEmpty: false, name: 'amount', type: 'number' as const },
  { canBeEmpty: true, name: 'kind', options: ['A', 'B'], type: 'string' as const },
]
const object = (properties: TargetSchema['properties'], required: string[], extra: Partial<TargetSchema> = {}): TargetSchema => ({
  properties,
  required,
  type: 'object',
  ...extra,
})

describe('compatibilidad de un formulario con su destino', () => {
  test('un destino que recibe todos sus campos con el mismo tipo es compatible', () => {
    const target = object({ amount: { type: 'number' }, code: { type: 'string' }, kind: { type: 'string' }, notes: { type: 'string' } }, [
      'code',
      'amount',
    ])
    expect(compareWithTarget(values, target, 'action')).toEqual({ notes: [], status: 'compatible' })
  })

  test('le faltan campos obligatorios o un tipo no coincide: incompatible', () => {
    expect(compareWithTarget(values, object({ id: { type: 'string' } }, ['id']), 'action')).toEqual({
      notes: ['Le faltan campos que la action exige: id.'],
      status: 'incompatible',
    })
    expect(compareWithTarget(values, object({ amount: { type: 'string' } }, []), 'action').notes).toContain(
      'amount: el formulario envía un número y la action espera string.'
    )
    expect(compareWithTarget(values, object({ code: { type: 'string' } }, [], { additionalProperties: false }), 'action').status).toBe(
      'incompatible'
    )
  })

  test('campos descartados, opcionales exigidos, decimales, tipos propios y opciones ajenas: avisos', () => {
    const target = object(
      {
        amount: { type: 'integer' },
        code: { anyOf: [{ 'x-custom': true } as TargetSchema, { type: 'null' }] } as TargetSchema,
        kind: { enum: ['A'], type: 'string' },
        notes: { minLength: 1, type: 'string' },
      },
      ['notes']
    )
    const result = compareWithTarget([...values, { canBeEmpty: false, name: 'extra', type: 'boolean' }], target, 'action')

    expect(result.status).toBe('warning')
    expect(result.notes).toEqual([
      'La action descarta extra.',
      'amount: el formulario admite decimales y la action espera un entero.',
      'code: la action valida un tipo propio; bun run check:types confirma si coincide.',
      'kind: la action no acepta las opciones B.',
      'notes es opcional en el formulario y la action lo exige.',
    ])
  })

  test('reglas que el formulario no cumple: avisos con los cambios que lo alinean', () => {
    const field = <Kind extends FieldSpec['kind']>(kind: Kind, name: string, changes: Partial<Extract<FieldSpec, { kind: Kind }>>) =>
      ({ ...createFieldSpec(kind, name, []), name, required: true, ...changes }) as FieldSpec
    const fields = [
      field('text', 'fullName', { maxLength: 150 }),
      field('text', 'email', { inputType: 'text', maxLength: 254 }),
      field('text', 'phone', { minLength: 3 }),
      field('number', 'age', { integer: false, min: 0 }),
      field('multiselect', 'tags', {
        maxSelected: undefined,
        options: ['a', 'b', 'c', 'd'].map(value => ({ label: value, value })),
      }),
      field('textarea', 'bio', { maxLength: 500, required: false }),
    ]
    const target = object(
      {
        age: { maximum: 120, minimum: 18, type: 'integer' },
        bio: { maxLength: 1000, type: 'string' },
        email: { format: 'email', maxLength: 254, type: 'string' },
        fullName: { maxLength: 64, minLength: 3, type: 'string' },
        phone: { 'x-pattern-message': 'phone solo admite números', maxLength: 20, pattern: '^[0-9]+$', type: 'string' },
        tags: { items: { enum: ['a', 'b', 'c', 'd'], type: 'string' }, maxItems: 2, type: 'array' },
      },
      ['fullName', 'bio']
    )
    const result = compareWithTarget(formRecordValues({ items: fields }), target, 'endpoint')

    expect(result.status).toBe('warning')
    expect(result.notes).toEqual([
      'age: el formulario admite decimales y el endpoint espera un entero.',
      'age: el formulario no limita el máximo y el endpoint admite hasta 120.',
      'age: el formulario admite desde 0 y el endpoint exige al menos 18.',
      'bio es opcional en el formulario y el endpoint lo exige.',
      'email: el endpoint exige el formato Correo electrónico y el formulario no lo valida.',
      'fullName: el formulario admite hasta 150 caracteres y el endpoint hasta 64.',
      'fullName: el formulario admite desde 1 carácter y el endpoint exige al menos 3.',
      'phone: el formulario admite hasta 120 caracteres y el endpoint hasta 20.',
      'phone: el endpoint valida un formato que el formulario no revisa.',
      'tags: el formulario permite elegir hasta 4 opciones y el endpoint hasta 2.',
    ])
    expect(result.fixes).toEqual([
      { changes: { integer: true, max: 120, min: 18 }, name: 'age' },
      { changes: { required: true }, name: 'bio' },
      { changes: { inputType: 'email' }, name: 'email' },
      { changes: { maxLength: 64, minLength: 3 }, name: 'fullName' },
      { changes: { maxLength: 20, pattern: { message: 'Solo admite números.', source: '^[0-9]+$' } }, name: 'phone' },
      { changes: { maxSelected: 2 }, name: 'tags' },
    ])

    const strict = [field('text', 'fullName', { maxLength: 40, minLength: 5 }), field('text', 'phone', { maxLength: 10 })]
    expect(compareWithTarget(formRecordValues({ items: strict }), object(target.properties, []), 'action')).toEqual({
      notes: [],
      status: 'compatible',
    })
  })

  test('compara el largo de códigos paramétricos predeterminado y explícito en actions y endpoints', () => {
    const parameter = (kind: 'select' | 'multiselect' | 'checkboxGroup', name: string, maxLength?: number) =>
      ({
        ...createFieldSpec(kind, name, []),
        id: name,
        label: name,
        name,
        options: [],
        parameterOptions: { group: 'DOCUMENT_TYPE', ...(maxLength === undefined ? {} : { maxLength }) },
      }) as OptionFieldSpec

    const implicitLimit = parameter('select', 'documentType')
    const action = compareWithTarget(
      formRecordValues({ items: [implicitLimit] }),
      object({ documentType: { maxLength: 10, type: 'string' } }, []),
      'action'
    )
    expect(action).toEqual({
      fixes: [{ changes: { parameterOptions: { group: 'DOCUMENT_TYPE', maxLength: 10 } }, name: 'documentType' }],
      notes: ['documentType: el formulario admite códigos de hasta 50 caracteres y la action hasta 10.'],
      status: 'warning',
    })

    const explicitLimit = parameter('select', 'alternateType', 20)
    const endpoint = compareWithTarget(
      formRecordValues({ items: [explicitLimit] }),
      object({ alternateType: { anyOf: [{ type: 'null' }, { maxLength: 10, type: 'string' }] } as TargetSchema }, []),
      'endpoint'
    )
    expect(endpoint).toEqual({
      fixes: [{ changes: { parameterOptions: { group: 'DOCUMENT_TYPE', maxLength: 10 } }, name: 'alternateType' }],
      notes: ['alternateType: el formulario admite códigos de hasta 20 caracteres y el endpoint hasta 10.'],
      status: 'warning',
    })

    for (const [maxLength, target] of [
      [10, { maxLength: 10, type: 'string' }],
      [8, { maxLength: 10, type: 'string' }],
      [8, { type: 'string' }],
    ] as const) {
      expect(
        compareWithTarget(
          formRecordValues({ items: [parameter('select', 'boundedType', maxLength)] }),
          object({ boundedType: target }, []),
          'endpoint'
        ).status
      ).toBe('compatible')
    }

    const unrepresentable = compareWithTarget(
      formRecordValues({ items: [implicitLimit] }),
      object({ documentType: { maxLength: 0, type: 'string' } }, []),
      'endpoint'
    )
    expect(unrepresentable.status).toBe('warning')
    expect(unrepresentable.notes).toEqual(['documentType: el formulario admite códigos de hasta 50 caracteres y el endpoint hasta 0.'])
    expect(unrepresentable.fixes).toBeUndefined()
  })

  test('compara items.maxLength en multiselect y checkboxGroup y combina sus fixes', () => {
    const parameter = (kind: 'multiselect' | 'checkboxGroup', name: string, maxLength?: number) =>
      ({
        ...createFieldSpec(kind, name, []),
        id: name,
        label: name,
        maxSelected: kind === 'multiselect' ? 4 : undefined,
        name,
        options: [],
        parameterOptions: { group: 'DOCUMENT_TYPE', ...(maxLength === undefined ? {} : { maxLength }) },
      }) as OptionFieldSpec
    const result = compareFieldRules(
      [parameter('multiselect', 'documentTypes', 20), parameter('checkboxGroup', 'otherTypes')],
      object(
        {
          documentTypes: { items: { maxLength: 10, type: 'string' }, maxItems: 2, type: 'array' },
          otherTypes: { items: { maxLength: 10, type: 'string' }, type: 'array' },
        },
        ['documentTypes']
      ),
      'el endpoint'
    )

    expect(result.notes).toEqual([
      'documentTypes es opcional en el formulario y el endpoint lo exige.',
      'documentTypes: el formulario admite códigos de hasta 20 caracteres y el endpoint hasta 10.',
      'documentTypes: el formulario permite elegir hasta 4 opciones y el endpoint hasta 2.',
      'otherTypes: el formulario admite códigos de hasta 50 caracteres y el endpoint hasta 10.',
    ])
    expect(result.fixes).toEqual([
      {
        changes: {
          maxSelected: 2,
          parameterOptions: { group: 'DOCUMENT_TYPE', maxLength: 10 },
          required: true,
        },
        name: 'documentTypes',
      },
      { changes: { parameterOptions: { group: 'DOCUMENT_TYPE', maxLength: 10 } }, name: 'otherTypes' },
    ])
  })

  test('el registro del formulario no incluye archivos y envía las fechas como texto', () => {
    const record = formRecordValues(sampleSpec)
    expect(record.some(value => value.name === 'adjuntos')).toBe(false)
    expect(record.find(value => value.name === 'inicio')).toMatchObject({ type: 'string' })
  })

  test('los formularios de administración frente a las actions y endpoints de su feature', async () => {
    const load = (file: string) => import(path.join(projectRoot, file))
    const role = await formTargetCompatibility(projectRoot, readFormSpec(projectRoot, 'admin', 'role'), load)
    const user = await formTargetCompatibility(projectRoot, readFormSpec(projectRoot, 'admin', 'user'), load)

    expect(role.actions['admin.saveRole']?.status).toBe('compatible')
    expect(role.actions['admin.setRoleActive']).toEqual({
      notes: ['Le faltan campos que la action exige: id y isActive.'],
      status: 'incompatible',
    })
    expect(role.endpoints['POST /roles']?.status).toBe('warning')
    expect(user.actions['admin.saveUser']?.notes).toEqual([
      'birthDate: la action valida un tipo propio; bun run check:types confirma si coincide.',
    ])
    expect(user.endpoints['POST /users']?.status).toBe('compatible')
  })

  test('ofrece los nombres del cuerpo del endpoint al que envía el formulario', () => {
    const names = formContractNames(projectRoot, { endpoint: 'POST /roles', feature: 'admin', name: 'role' })
    expect(names.map(({ field, ...name }) => ({ ...name, kind: field?.kind ?? null }))).toEqual([
      { kind: 'text', label: 'Código', name: 'code', required: true },
      { kind: 'text', label: 'Nombre', name: 'name', required: true },
      { kind: 'text', label: 'Descripción', name: 'description', required: false },
      { kind: null, label: 'Permisos', name: 'permissions', required: true },
    ])
    expect(names[0]?.field).toMatchObject({ label: 'Código', name: 'code', required: true })
    expect(formContractNames(projectRoot, { feature: 'admin', name: 'user' })).toEqual([])
    expect(formContractNames(projectRoot, { endpoint: 'POST /no-existe', feature: 'admin', name: 'user' })).toEqual([])
  })
})
