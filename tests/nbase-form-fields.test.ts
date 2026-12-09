import { describe, expect, test } from 'bun:test'
import path from 'node:path'
import { listNbaseBodyEndpoints, type NbaseBodyField, readNbaseBody } from '../scripts/_shared/nbase-endpoints'
import { contractFormFields, toFormField } from '../scripts/_shared/nbase-form-fields'
import { fieldSpecSchema } from '../src/dev/form-builder/core/form-spec'

const projectRoot = path.join(import.meta.dir, '..')

const contractField = (name: string, schema: NbaseBodyField['schema'], required = false): NbaseBodyField => ({
  name,
  nullable: false,
  required,
  schema,
})

function expectValidField(field: ReturnType<typeof toFormField>) {
  expect(field).not.toBeNull()
  if (field) expect(fieldSpecSchema.safeParse(field).success).toBe(true)
}

describe('campos del formulario desde el contrato', () => {
  test('ofrece solo los endpoints con cuerpo JSON, con el DTO de cada uno', () => {
    const endpoints = new Map(listNbaseBodyEndpoints(projectRoot).map(endpoint => [endpoint.key, endpoint]))

    expect(endpoints.get('POST /users')).toMatchObject({ dto: 'CreateUserDto' })
    expect(endpoints.get('PATCH /roles/{id}')).toMatchObject({ dto: 'UpdateRoleDto' })
    expect([...endpoints.keys()].some(key => key.startsWith('GET ') || key.startsWith('DELETE '))).toBe(false)
  })

  test('convierte cada propiedad del cuerpo en el campo del editor que la representa', () => {
    const { fields, skipped } = contractFormFields(readNbaseBody(projectRoot, 'POST /users').fields)
    const byName = new Map(fields.map(field => [field.name, field]))

    expect(byName.get('email')).toMatchObject({
      inputType: 'email',
      kind: 'text',
      label: 'Correo electrónico',
      placeholder: 'nombre@agetic.gob.bo',
      required: true,
    })
    const gender = byName.get('gender')
    expect(gender?.kind).toBe('select')
    expect(gender && 'options' in gender ? gender.options : []).toContainEqual({ label: 'MASCULINO', value: 'MASCULINO' })
    expect(byName.get('birthDate')).toMatchObject({ kind: 'date', required: false })
    expect(byName.get('password')).toMatchObject({ kind: 'password', maxLength: 128 })
    expect(byName.get('phone')).toMatchObject({ pattern: { message: 'Solo puede contener dígitos, espacios y un + inicial.' } })
    expect(byName.get('roleIds')).toMatchObject({
      kind: 'multiselect',
      label: 'Roles',
      minSelected: 1,
      options: [],
      required: true,
      screenOptions: { valueFormat: 'uuid' },
    })
    expect(skipped).toEqual([])
    for (const field of fields) expect(fieldSpecSchema.safeParse(field), field.name).toMatchObject({ success: true })
  })

  test('POST /users usa la metadata paramétrica real de documentType', () => {
    const { fields, skipped } = contractFormFields(readNbaseBody(projectRoot, 'POST /users').fields)
    const documentType = fields.find(field => field.name === 'documentType')

    expect(documentType).toMatchObject({
      kind: 'select',
      name: 'documentType',
      options: [],
      parameterOptions: { group: 'DOCUMENT_TYPE', maxLength: 20 },
      required: false,
    })
    expect(skipped.some(field => field.name === 'documentType')).toBe(false)
    expectValidField(documentType ?? null)
  })

  test('convierte strings paramétricos requeridos y opcionales en selects válidos', () => {
    const requiredField = toFormField(
      contractField(
        'documentType',
        {
          maxLength: 20,
          type: 'string',
          'x-parameter-group': ' document_type ',
        },
        true
      )
    )
    const optionalField = toFormField(contractField('alternateType', { type: 'string', 'x-parameter-group': 'DOCUMENT_TYPE' }))

    expect(requiredField).toMatchObject({
      kind: 'select',
      options: [],
      parameterOptions: { group: 'DOCUMENT_TYPE', maxLength: 20 },
      required: true,
    })
    expect(optionalField).toMatchObject({
      kind: 'select',
      options: [],
      parameterOptions: { group: 'DOCUMENT_TYPE' },
      required: false,
    })
    expectValidField(requiredField)
    expectValidField(optionalField)
  })

  test('convierte arrays paramétricos desde la propiedad o los items y limita la selección a 50', () => {
    const propertyMarker = toFormField(
      contractField(
        'documentTypes',
        {
          type: 'array',
          minItems: 2,
          maxItems: 4,
          items: { type: 'string', maxLength: 20 },
          'x-parameter-group': 'DOCUMENT_TYPE',
        },
        true
      )
    )
    const itemMarker = toFormField(
      contractField('otherTypes', {
        type: 'array',
        minItems: 1,
        maxItems: 80,
        items: { type: 'string', 'x-parameter-group': 'DOCUMENT_TYPE' },
      })
    )

    expect(propertyMarker).toMatchObject({
      kind: 'multiselect',
      minSelected: 2,
      maxSelected: 4,
      options: [],
      parameterOptions: { group: 'DOCUMENT_TYPE', maxLength: 20 },
      required: true,
    })
    expect(itemMarker).toMatchObject({
      kind: 'multiselect',
      minSelected: 1,
      maxSelected: 50,
      options: [],
      parameterOptions: { group: 'DOCUMENT_TYPE' },
      required: false,
    })
    expectValidField(propertyMarker)
    expectValidField(itemMarker)
  })

  test('mantiene como texto las cadenas sin metadata paramétrica', () => {
    const field = toFormField(contractField('comment', { type: 'string' }))

    expect(field).toMatchObject({ kind: 'text', inputType: 'text', required: false })
    expectValidField(field)
  })

  test('mantiene estáticos los enums válidos aunque tengan metadata paramétrica', () => {
    const single = toFormField(
      contractField('status', { type: 'string', enum: ['ACTIVE', 'INACTIVE'], 'x-parameter-group': 'STATUS' }, true)
    )
    const multiple = toFormField(
      contractField('statuses', {
        type: 'array',
        items: { type: 'string', enum: ['ACTIVE', 'INACTIVE'], 'x-parameter-group': 'STATUS' },
        'x-parameter-group': 'STATUS',
      })
    )

    expect(single).toMatchObject({
      kind: 'select',
      options: [
        { label: 'ACTIVE', value: 'ACTIVE' },
        { label: 'INACTIVE', value: 'INACTIVE' },
      ],
      required: true,
    })
    expect(single).not.toHaveProperty('parameterOptions')
    expect(multiple).toMatchObject({
      kind: 'multiselect',
      options: [
        { label: 'ACTIVE', value: 'ACTIVE' },
        { label: 'INACTIVE', value: 'INACTIVE' },
      ],
    })
    expect(multiple).not.toHaveProperty('parameterOptions')
    expectValidField(single)
    expectValidField(multiple)
  })

  test('omite metadata inválida y reglas que el selector paramétrico no puede representar', () => {
    const invalidFields: NbaseBodyField[] = [
      contractField('badGroup', { type: 'string', 'x-parameter-group': 'DOCUMENT TYPE' }),
      contractField('wrongType', { type: 'number', 'x-parameter-group': 'DOCUMENT_TYPE' }),
      contractField('formatted', { type: 'string', format: 'uuid', 'x-parameter-group': 'DOCUMENT_TYPE' }),
      contractField('patterned', { type: 'string', pattern: '^[A-Z]+$', 'x-parameter-group': 'DOCUMENT_TYPE' }),
      contractField('minimumLength', { type: 'string', minLength: 2, 'x-parameter-group': 'DOCUMENT_TYPE' }),
      contractField('zeroMaximum', { type: 'string', maxLength: 0, 'x-parameter-group': 'DOCUMENT_TYPE' }),
      contractField('tooManyRequired', {
        type: 'array',
        minItems: 51,
        items: { type: 'string' },
        'x-parameter-group': 'DOCUMENT_TYPE',
      }),
    ]

    const { fields, skipped } = contractFormFields(invalidFields)

    expect(fields).toEqual([])
    expect(skipped.map(field => field.name)).toEqual(invalidFields.map(field => field.name))
    for (const field of skipped) expect(field.reason).toContain('La paramétrica necesita un grupo válido')
  })

  test('un UUID del contrato se valida como UUID', () => {
    expect(
      toFormField({ name: 'instructorId', nullable: false, required: true, schema: { format: 'uuid', type: 'string' } })
    ).toMatchObject({ inputType: 'uuid', kind: 'text' })
  })

  test('el mensaje de formato es el que publica el backend, sin el nombre de la propiedad', () => {
    const messageFor = (message: string | undefined) => {
      const field = toFormField({
        name: 'code',
        nullable: false,
        required: true,
        schema: { pattern: '^[A-Z]+$', type: 'string', 'x-pattern-message': message },
      })
      return field && 'pattern' in field ? field.pattern?.message : undefined
    }

    expect(messageFor('code debe contener solo mayúsculas')).toBe('Debe contener solo mayúsculas.')
    expect(messageFor('Usa solo mayúsculas, por ejemplo ABC.')).toBe('Usa solo mayúsculas, por ejemplo ABC.')
    expect(messageFor(undefined)).toBe('Revisa el formato.')
    expect(messageFor(`code ${'x'.repeat(200)}`)).toBe('Revisa el formato.')
  })

  test('rechaza un endpoint sin cuerpo', () => {
    expect(() => readNbaseBody(projectRoot, 'GET /users')).toThrow('no tiene un cuerpo JSON')
  })
})
