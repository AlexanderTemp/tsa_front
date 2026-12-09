import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { z } from 'zod'
import { emitComponentFile } from '../src/dev/form-builder/core/emit-component'
import { emitSchemaFile } from '../src/dev/form-builder/core/emit-schema'
import { type FieldSpec, type FormSpec, formSpecSchema } from '../src/dev/form-builder/core/form-spec'
import { buildDefaultValues, buildRuntimeSchema } from '../src/dev/form-builder/core/runtime-schema'

const span = { base: 12 }

const conditionsSpec: FormSpec = {
  version: 1,
  feature: 'demo',
  name: 'curso-condiciones',
  title: 'Curso',
  submitLabel: 'Guardar',
  action: { access: 'protected', enabled: false, name: 'submit-curso-condiciones', permissions: [], roles: [], source: 'example' },
  items: [
    {
      id: 'f1',
      kind: 'select',
      name: 'modalidad',
      label: 'Modalidad',
      span,
      required: true,
      defaultValue: null,
      options: [
        { label: 'Presencial', value: 'presencial' },
        { label: 'Virtual', value: 'virtual' },
      ],
    },
    {
      id: 'f2',
      kind: 'text',
      name: 'sede',
      label: 'Sede',
      span,
      required: true,
      inputType: 'text',
      defaultValue: '',
      trim: true,
      maxLength: 50,
      condition: { effect: 'show', when: { field: 'modalidad', operator: 'notEquals', value: 'virtual' } },
    },
    { id: 'f3', kind: 'switch', name: 'certificado', label: 'Certificado', span, required: false, defaultValue: false },
    {
      id: 'f4',
      kind: 'number',
      name: 'asistencia',
      label: 'Asistencia mínima',
      span,
      required: true,
      defaultValue: null,
      integer: true,
      min: 50,
      max: 100,
      condition: { effect: 'enable', when: { field: 'certificado', operator: 'isTrue' } },
    },
    {
      id: 'f5',
      kind: 'select',
      name: 'categoria',
      label: 'Categoría',
      span,
      required: true,
      defaultValue: null,
      options: [
        { label: 'Desarrollo', value: 'desarrollo' },
        { label: 'Datos', value: 'datos' },
      ],
    },
    {
      id: 'f6',
      kind: 'select',
      name: 'tema',
      label: 'Tema',
      span,
      required: true,
      defaultValue: null,
      dependsOn: 'categoria',
      options: [
        { label: 'Frontend', parent: 'desarrollo', value: 'frontend' },
        { label: 'Analítica', parent: 'datos', value: 'analitica' },
      ],
    },
    {
      id: 'f7',
      kind: 'autocomplete',
      name: 'instructor',
      label: 'Instructor',
      span,
      required: false,
      defaultValue: null,
      dependsOn: 'categoria',
      screenOptions: { search: true, valueFormat: 'uuid' },
      options: [{ label: 'Ana', parent: 'datos', value: '5f0c7a2e-3b1d-4e8a-9c6f-2d4b8e1a7c30' }],
    },
  ],
  rules: [],
}

const validValues = {
  modalidad: 'virtual',
  sede: '',
  certificado: false,
  asistencia: null,
  categoria: 'datos',
  tema: 'analitica',
  instructor: null,
}

const cases: Array<[string, Record<string, unknown>]> = [
  ['presencial sin sede', { modalidad: 'presencial' }],
  ['presencial con sede larga', { modalidad: 'presencial', sede: 'S'.repeat(51) }],
  ['certificado sin asistencia', { certificado: true }],
  ['asistencia bajo el mínimo', { asistencia: 40, certificado: true }],
  ['sin modalidad', { modalidad: null }],
]

function summarize(result: z.ZodSafeParseResult<unknown>) {
  return result.success ? 'ok' : result.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`)
}

function withField(name: string, changes: Partial<FieldSpec>): FormSpec {
  return {
    ...conditionsSpec,
    items: conditionsSpec.items.map(item =>
      item.kind !== 'section' && item.name === name ? ({ ...item, ...changes } as FieldSpec) : item
    ),
  }
}

function issuesOf(spec: FormSpec) {
  const result = formSpecSchema.safeParse(spec)
  return result.success ? [] : result.error.issues.map(issue => issue.message)
}

const generatedDirectory = path.join(import.meta.dir, '../shared/schemas/__form-builder-conditions-test__')
let generatedSchema: z.ZodType

beforeAll(async () => {
  mkdirSync(generatedDirectory, { recursive: true })
  const schemaFile = path.join(generatedDirectory, 'curso-condiciones-form.schema.ts')
  writeFileSync(schemaFile, emitSchemaFile(conditionsSpec))
  generatedSchema = ((await import(schemaFile)) as Record<string, z.ZodType>).cursoCondicionesFormSchema
})

afterAll(() => {
  rmSync(generatedDirectory, { force: true, recursive: true })
})

describe('condiciones y dependencias del spec', () => {
  test('acepta condiciones, opciones dependientes y búsqueda en el servidor', () => {
    expect(issuesOf(conditionsSpec)).toEqual([])
  })

  test('rechaza condiciones y dependencias inválidas', () => {
    expect(issuesOf(withField('sede', { condition: { effect: 'show', when: { field: 'sede', operator: 'filled' } } }))).toContain(
      'Un campo no puede depender de sí mismo.'
    )
    expect(issuesOf(withField('sede', { condition: { effect: 'show', when: { field: 'certificado', operator: 'filled' } } }))).toContain(
      'Usa "activado" o "desactivado".'
    )
    expect(issuesOf(withField('tema', { dependsOn: 'certificado' }))).toContain(
      'El campo padre debe ser una lista, una lista con búsqueda o un grupo de opciones.'
    )
    expect(issuesOf(withField('tema', { options: [{ label: 'Frontend', value: 'frontend' }] }))).toContain(
      'Elige a qué opción de "Categoría" pertenece.'
    )
    expect(
      issuesOf(withField('modalidad', { condition: { effect: 'show', when: { field: 'sede', operator: 'filled' } } } as Partial<FieldSpec>))
    ).toContain('Las condiciones y dependencias forman un ciclo: modalidad → sede → modalidad.')
    expect(issuesOf(withField('modalidad', { screenOptions: { search: true, valueFormat: 'uuid' } } as Partial<FieldSpec>))).toContain(
      'Solo una lista con búsqueda busca las opciones en el servidor.'
    )
  })
})

describe('schema de un formulario con condiciones', () => {
  test('el campo condicionado es obligatorio solo cuando se cumple la condición', async () => {
    const runtimeSchema = buildRuntimeSchema(conditionsSpec)

    expect(summarize(await runtimeSchema.safeParseAsync(validValues))).toBe('ok')
    expect(summarize(await generatedSchema.safeParseAsync(validValues))).toBe('ok')

    for (const [label, overrides] of cases) {
      const input = { ...validValues, ...overrides }
      const generated = summarize(await generatedSchema.safeParseAsync(input))
      expect(generated).not.toBe('ok')
      expect({ label, result: generated }).toEqual({ label, result: summarize(await runtimeSchema.safeParseAsync(input)) })
    }

    expect(summarize(await runtimeSchema.safeParseAsync({ ...validValues, modalidad: 'presencial' }))).toEqual([
      'sede: Completa este campo.',
    ])
    expect(summarize(await runtimeSchema.safeParseAsync({ ...validValues, certificado: true }))).toEqual(['asistencia: Ingresa un número.'])
  })

  test('los valores por defecto del campo condicionado admiten quedar vacíos', async () => {
    const module = await import(path.join(generatedDirectory, 'curso-condiciones-form.schema.ts'))
    expect(module.cursoCondicionesFormDefaults).toEqual(buildDefaultValues(conditionsSpec))
  })
})

describe('componente de un formulario con condiciones', () => {
  const source = emitComponentFile(conditionsSpec)

  test('muestra u habilita los campos con FormWhen', () => {
    expect(source).toContain("import { FormWhen } from '@/shared/ui/form/form-when'")
    expect(source).toContain(
      '<FormWhen<CursoCondicionesFormInput> name="sede" resetValue={cursoCondicionesFormDefaults.sede} when={values => values.modalidad !== "virtual"}>'
    )
    expect(source).toContain('effect="enable" name="asistencia"')
    expect(source).toContain('when={values => values.certificado === true}')
    expect(source).toContain('{isEnabled => (')
    expect(source).toContain('isDisabled: !isEnabled')
  })

  test('filtra las opciones por el campo padre y busca en el servidor', () => {
    expect(source).toContain('dependsOn="categoria"')
    expect(source).toContain('{ id: "analitica", label: "Analítica", parent: "datos" }')
    expect(source).toContain('search={options.instructor}')
    expect(source).toContain('options: { instructor: FormAutocompleteSearch }')
    expect(source).toContain("import { FormAutocomplete, type FormAutocompleteSearch } from '@/shared/ui/form/form-autocomplete'")
  })
})
