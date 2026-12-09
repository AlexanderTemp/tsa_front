import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { CalendarDate, getLocalTimeZone, Time, today } from '@internationalized/date'
import type { z } from 'zod'
import { emitComponentFile, emitUsageSnippet } from '../src/dev/form-builder/core/emit-component'
import { emitSchemaFile } from '../src/dev/form-builder/core/emit-schema'
import { createFieldSpec } from '../src/dev/form-builder/core/field-catalog'
import { type FieldSpecOf, type FormSpec, formSpecSchema } from '../src/dev/form-builder/core/form-spec'
import { diffLines } from '../src/dev/form-builder/core/line-diff'
import { buildDefaultValues, buildRuntimeSchema } from '../src/dev/form-builder/core/runtime-schema'
import { regexLiteral } from '../src/dev/form-builder/core/source-literals'
import { sampleSpec } from './fixtures/form-builder-sample'

const validValues = {
  titulo: 'Hola',
  correo: 'ana@example.com',
  codigo: '',
  clave: 'secreta123',
  confirmacion: 'secreta123',
  cantidad: 3,
  tope: 5,
  prioridad: 'alta',
  canal: 'web',
  acepta: true,
  urgente: false,
  motivo: '',
  inicio: new CalendarDate(2026, 3, 1),
  fin: { year: 2026, month: 4, day: 1, calendar: { identifier: 'gregory' }, era: 'AD' },
  adjuntos: [],
  ciudad: 'sucre',
  temas: [],
  canales: ['correo'],
  avance: 50,
  meta: 80,
  vigencia: { start: new CalendarDate(2026, 2, 1), end: new CalendarDate(2026, 3, 1) },
  desde: new Time(9, 0),
  hasta: { hour: 17, minute: 0, second: 0, millisecond: 0 },
  verificacion: '123456',
  detalle: '**Corte** de servicio en la zona norte.',
}

const invalidCases: Array<[string, Record<string, unknown>]> = [
  ['vacío', {}],
  ['título corto y en minúscula', { titulo: 'ho' }],
  ['título largo', { titulo: 'A'.repeat(21) }],
  ['título con espacios', { titulo: '   ' }],
  ['correo inválido', { correo: 'no-es-correo' }],
  ['código corto', { codigo: '12' }],
  ['código con formato inválido', { codigo: '12345' }],
  ['código válido', { codigo: '12/34' }],
  ['clave corta', { clave: 'abc', confirmacion: 'abc' }],
  ['claves distintas', { confirmacion: 'otra-clave' }],
  ['cantidad decimal', { cantidad: 2.5 }],
  ['cantidad fuera de rango', { cantidad: 11 }],
  ['cantidad vacía', { cantidad: null }],
  ['cantidad sobre el tope', { cantidad: 9, tope: 5 }],
  ['prioridad vacía', { prioridad: null }],
  ['prioridad desconocida', { prioridad: 'media' }],
  ['casilla sin marcar', { acepta: false }],
  ['urgente sin motivo', { urgente: true }],
  ['urgente con motivo', { urgente: true, motivo: 'Corte de servicio' }],
  ['canal web sin correo', { correo: '' }],
  ['canal teléfono sin correo', { canal: 'telefono', correo: '' }],
  ['canal vacío', { canal: null }],
  ['canal desconocido', { canal: 'fax' }],
  ['inicio antes del mínimo', { inicio: new CalendarDate(2025, 12, 31) }],
  ['fin antes del inicio', { fin: new CalendarDate(2026, 2, 1) }],
  ['fin después del máximo', { fin: new CalendarDate(2027, 1, 1) }],
  ['sin fecha de inicio', { inicio: null }],
  ['demasiados adjuntos', { adjuntos: [new File(['%PDF-'], 'a.pdf'), new File(['%PDF-'], 'b.pdf'), new File(['%PDF-'], 'c.pdf')] }],
  ['ciudad vacía', { ciudad: null }],
  ['ciudad desconocida', { ciudad: 'cochabamba' }],
  ['un solo tema', { temas: ['red'] }],
  ['demasiados temas', { temas: ['red', 'datos', 'ui', 'api'] }],
  ['tema desconocido', { temas: ['red', 'otro'] }],
  ['temas sin tope', { temas: ['red', 'datos'], tope: null }],
  ['sin canales', { canales: [] }],
  ['tres canales', { canales: ['correo', 'sms', 'push'] }],
  ['avance fuera de rango', { avance: 120 }],
  ['avance sobre la meta', { avance: 90 }],
  ['vigencia vacía', { vigencia: null }],
  ['vigencia invertida', { vigencia: { start: new CalendarDate(2026, 5, 1), end: new CalendarDate(2026, 4, 1) } }],
  ['vigencia antes del mínimo', { vigencia: { start: new CalendarDate(2025, 12, 1), end: new CalendarDate(2026, 1, 10) } }],
  ['vigencia después del máximo', { vigencia: { start: new CalendarDate(2026, 12, 1), end: new CalendarDate(2027, 1, 5) } }],
  ['hora antes del mínimo', { desde: new Time(7, 30) }],
  ['hora final anterior a la inicial', { desde: new Time(10, 0), hasta: new Time(9, 0) }],
  ['hora final después del máximo', { hasta: new Time(19, 0) }],
  ['sin hora inicial', { desde: null }],
  ['código corto', { verificacion: '123' }],
  ['código con letras', { verificacion: '12a456' }],
  ['código vacío', { verificacion: '' }],
  ['detalle vacío', { detalle: '   ' }],
  ['detalle corto', { detalle: '**hola**' }],
  ['detalle largo', { detalle: 'a'.repeat(201) }],
]

function summarize(result: z.ZodSafeParseResult<unknown>) {
  return result.success ? 'ok' : result.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`)
}

const generatedDirectory = path.join(import.meta.dir, '../shared/schemas/__form-builder-test__')
let generatedSchema: z.ZodType

beforeAll(async () => {
  mkdirSync(generatedDirectory, { recursive: true })
  const schemaFile = path.join(generatedDirectory, 'solicitud-prueba-form.schema.ts')
  writeFileSync(schemaFile, emitSchemaFile(sampleSpec))
  const module = (await import(schemaFile)) as Record<string, z.ZodType>
  generatedSchema = module.solicitudPruebaFormSchema
})

afterAll(() => {
  rmSync(generatedDirectory, { force: true, recursive: true })
})

describe('form builder spec', () => {
  test('acepta el spec de ejemplo', () => {
    expect(formSpecSchema.safeParse(sampleSpec).success).toBe(true)
  })

  test('rechaza nombres duplicados, reglas inválidas y valores por defecto fuera de las opciones', () => {
    const [, first, second] = sampleSpec.items
    const invalid = {
      ...sampleSpec,
      items: [
        first,
        { ...second, name: (first as { name: string }).name },
        { ...createFieldSpec('radio', 'r', []), defaultValue: 'inexistente' },
      ],
      rules: [{ id: 'x', kind: 'compare', left: 'titulo', operator: 'lt', right: 'titulo', message: 'x' }],
    }
    const result = formSpecSchema.safeParse(invalid)
    const messages = result.success ? [] : result.error.issues.map(issue => issue.message)

    expect(messages).toContain('Ya existe un campo llamado "titulo".')
    expect(messages).toContain('El valor por defecto no está entre las opciones.')
    expect(messages).toContain('La regla compara un campo consigo mismo.')
    expect(messages).toContain('Solo se ordenan números, fechas u horas.')
  })

  test('rechaza comparar campos de distinta categoría y regex inválidas', () => {
    const invalid = {
      ...sampleSpec,
      items: [...sampleSpec.items.slice(0, 2), { ...sampleSpec.items[3], pattern: { source: '(', message: 'x' } }],
      rules: [{ id: 'x', kind: 'compare', left: 'titulo', operator: 'equals', right: 'cantidad', message: 'x' }],
    }
    const messages = formSpecSchema.safeParse(invalid).error?.issues.map(issue => issue.message) ?? []

    expect(messages).toContain('La expresión regular no es válida.')
    expect(messages).toContain('La regla compara un campo que no existe.')
  })
})

describe('form builder schemas', () => {
  test('los valores por defecto coinciden con el schema generado', async () => {
    const module = await import(path.join(generatedDirectory, 'solicitud-prueba-form.schema.ts'))
    expect(module.solicitudPruebaFormDefaults).toEqual(buildDefaultValues(sampleSpec))
  })

  test('el schema generado y el de la vista previa validan igual', async () => {
    const runtimeSchema = buildRuntimeSchema(sampleSpec)

    expect(summarize(await runtimeSchema.safeParseAsync(validValues))).toBe('ok')
    expect(summarize(await generatedSchema.safeParseAsync(validValues))).toBe('ok')

    for (const [label, overrides] of invalidCases) {
      const input = label === 'vacío' ? {} : { ...validValues, ...overrides }
      const runtime = summarize(await runtimeSchema.safeParseAsync(input))
      const generated = summarize(await generatedSchema.safeParseAsync(input))

      expect({ label, result: generated }).toEqual({ label, result: runtime })
    }
  })

  test('un grupo de radio puede quedar vacío salvo que sea obligatorio', async () => {
    const radio = (required: boolean) =>
      buildRuntimeSchema({
        ...sampleSpec,
        items: [{ ...(createFieldSpec('radio', 'canal', []) as FieldSpecOf<'radio'>), defaultValue: null, name: 'canal', required }],
        rules: [],
      })

    expect(summarize(await radio(false).safeParseAsync({ canal: null }))).toBe('ok')
    expect(summarize(await radio(true).safeParseAsync({ canal: null }))).toEqual(['canal: Selecciona una opción.'])
    expect(summarize(await radio(true).safeParseAsync({ canal: 'opcion-1' }))).toBe('ok')
  })

  test('detecta los errores esperados', async () => {
    const runtimeSchema = buildRuntimeSchema(sampleSpec)
    const result = await runtimeSchema.safeParseAsync({
      ...validValues,
      confirmacion: 'otra',
      urgente: true,
      fin: new CalendarDate(2026, 1, 1),
    })

    expect(summarize(result)).toEqual([
      'confirmacion: Las claves no coinciden.',
      'fin: El fin no puede ser anterior al inicio.',
      'motivo: Explica el motivo de la urgencia.',
    ])
  })
})

describe('form builder code', () => {
  test('el componente usa los wrappers, la rejilla y la action', () => {
    const source = emitComponentFile(sampleSpec)

    expect(source).toContain('export function DemoSolicitudPruebaForm(')
    expect(source).toContain("import { FormNumberField } from '@/shared/ui/form/form-number-field'")
    expect(source).toContain("import { submitSolicitudPruebaAction } from '../lib/demo.actions'")
    expect(source).toContain('<FormGrid>')
    expect(source).toContain('<FormGrid.Item md={8}>')
    expect(source).toContain('<FormGrid.Item md={6} lg={4}>')
    expect(source).toContain('<FormGrid.Item base={6} md={3}>')
    expect(source).toContain('<FormGrid.Section title="Datos generales" />')
    expect(source).toContain('textFieldProps={{ isRequired: true }}')
    expect(source).not.toContain('fullWidth')
    expect(source).not.toContain('Card')
    expect(source).not.toContain('variant')
    expect(source).toContain('minValue: parseDate("2026-01-01")')
    expect(source).toContain("import { parseDate, parseTime } from '@internationalized/date'")
    expect(source).toContain('maxValue: parseTime("18:30")')
    expect(source).toContain('<FormErrorAlert state={state} title="No se pudo enviar" />')
    expect(source).toContain('<FormActions onCancel={onCancel} submitLabel={submitLabel} />')
    expect(source).toContain('submitAction ?? withSuccessToast(values => submitSolicitudPruebaAction(values))')
    expect(source.match(/import \{ FormAutocomplete \}/g)).toHaveLength(1)
    expect(source).toContain('selectionMode="multiple"')
    expect(source).toContain('length={6}')
    expect(source).toContain('<FormRichTextEditor<SolicitudPruebaFormInput>')
    expect(source).toContain('minRows={6}')
  })

  test('una selección múltiple con chips pasa showChips al wrapper', () => {
    const withChips = {
      ...sampleSpec,
      items: sampleSpec.items.map(item => (item.kind === 'multiselect' ? { ...item, showChips: true } : item)),
    }
    expect(emitComponentFile(withChips)).toContain('showChips={true}')
    expect(emitComponentFile(sampleSpec)).not.toContain('showChips')
  })

  test('el aviso de error usa el título del spec o, sin él, el genérico', () => {
    expect(emitComponentFile(sampleSpec)).toContain('<FormErrorAlert state={state} title="No se pudo enviar" />')
    expect(emitComponentFile({ ...sampleSpec, errorTitle: 'No se pudo registrar la solicitud' })).toContain(
      '<FormErrorAlert state={state} title="No se pudo registrar la solicitud" />'
    )
  })

  test('una contraseña nueva sin campo de correo lleva un usuario oculto para el gestor de contraseñas', () => {
    const hiddenUsername = '<input autoComplete="username" hidden name="username" type="text" />'
    const withoutEmail = { ...sampleSpec, items: sampleSpec.items.filter(item => !(item.kind === 'text' && item.inputType === 'email')) }

    expect(emitComponentFile(sampleSpec)).not.toContain(hiddenUsername)
    expect(emitComponentFile(withoutEmail)).toContain(hiddenUsername)
  })

  test('el snippet de uso pone el formulario en el contenedor de la pantalla y se adapta a la action', () => {
    expect(emitUsageSnippet(sampleSpec)).toEqual({
      code:
        '<SectionCard description={"Formulario de ejemplo con \\"comillas\\" y barras \\\\."} title="Solicitud de prueba">\n' +
        '  <DemoSolicitudPruebaForm onSubmitted={() => {}} />\n' +
        '</SectionCard>',
      imports:
        "import { DemoSolicitudPruebaForm } from '@/features/demo/components/solicitud-prueba-form'\n" +
        "import { SectionCard } from '@/shared/ui/section-card'",
    })
    expect(emitUsageSnippet({ ...sampleSpec, action: { ...sampleSpec.action, enabled: false } }).code).toContain(
      "<DemoSolicitudPruebaForm submitAction={async () => ({ status: 'success', message: 'Formulario enviado.' })} />"
    )
  })

  test('convierte entre el registro del backend y los valores del formulario', async () => {
    const module = await import(path.join(generatedDirectory, 'solicitud-prueba-form.schema.ts'))
    const values = module.toSolicitudPruebaFormValues({
      titulo: 'Hola',
      inicio: '2026-03-01T00:00:00.000Z',
      vigencia: { start: '2026-02-01', end: '2026-03-01' },
      desde: '09:30',
      hasta: null,
    })

    expect(values.titulo).toBe('Hola')
    expect(String(values.inicio)).toBe('2026-03-01')
    expect(String(values.vigencia.start)).toBe('2026-02-01')
    expect(String(values.desde)).toBe('09:30:00')
    expect(values.hasta).toBeNull()
    expect(values.adjuntos).toEqual([])
    expect(values.canal).toBe('web')

    const payload = module.toSolicitudPruebaFormPayload(validValues)
    expect(payload).toMatchObject({
      inicio: '2026-03-01',
      fin: '2026-04-01',
      vigencia: { start: '2026-02-01', end: '2026-03-01' },
      desde: '09:00',
      hasta: '17:00',
    })
    expect(payload).not.toHaveProperty('adjuntos')
  })

  test('importa los helpers de fecha y hora del schema compartido', () => {
    expect(emitSchemaFile(sampleSpec)).toContain(
      "import { dateRangeValueSchema, dateValueSchema, timeValueSchema, toIsoDate, toIsoTime } from '../core/date.schema'"
    )
  })

  test('solo importa los helpers de fecha que usa', () => {
    const withDate = emitSchemaFile({ ...sampleSpec, items: [createFieldSpec('date', 'd1', [])], rules: [] })
    const withoutDate = emitSchemaFile({ ...sampleSpec, items: [createFieldSpec('text', 't1', [])], rules: [] })

    expect(withDate).toContain("import { dateValueSchema, toIsoDate } from '../core/date.schema'")
    expect(withDate).toContain("import { parseDate } from '@internationalized/date'")
    expect(withDate).not.toContain('whenFieldsValid')
    expect(withoutDate).not.toContain('date.schema')
    expect(withoutDate).not.toContain('@internationalized/date')
    expect(withoutDate).toContain('export type SolicitudPruebaFormRecord = SolicitudPruebaFormInput')
  })

  test('escapa barras en literales de regex', () => {
    expect(regexLiteral('^\\d+/\\d+$')).toBe('/^\\d+\\/\\d+$/')
    expect(regexLiteral('a\\/b')).toBe('/a\\/b/')
  })

  test('el diff por líneas marca altas y bajas', () => {
    expect(diffLines('a\nb\nc', 'a\nc\nd')).toEqual([
      { kind: 'unchanged', text: 'a' },
      { kind: 'removed', text: 'b' },
      { kind: 'unchanged', text: 'c' },
      { kind: 'added', text: 'd' },
    ])
  })
})

describe('formularios que completa la pantalla', () => {
  const field = { span: { base: 12 }, required: false }
  const screenSpec: FormSpec = {
    ...sampleSpec,
    name: 'pantalla-prueba',
    action: { ...sampleSpec.action, enabled: false },
    items: [
      {
        ...field,
        id: 'f1',
        kind: 'text',
        name: 'codigo',
        label: 'Código',
        required: true,
        screenControl: true,
        inputType: 'text',
        defaultValue: '',
        trim: true,
        uppercase: true,
        pattern: { source: '^[A-Z]{2,}$', message: 'Usa letras.' },
      },
      {
        ...field,
        id: 'f2',
        kind: 'text',
        name: 'correo',
        label: 'Correo',
        inputType: 'email',
        defaultValue: '',
        trim: true,
        autoComplete: 'off',
      },
      {
        ...field,
        id: 'f3',
        kind: 'text',
        name: 'telefono',
        label: 'Teléfono',
        inputType: 'tel',
        defaultValue: '',
        trim: true,
        pattern: { source: '^[0-9]{7,8}$', message: 'Usa 7 u 8 dígitos.' },
      },
      { ...field, id: 'f4', kind: 'password', name: 'clave', label: 'Clave', autoComplete: 'new-password', backendPolicy: true },
      {
        ...field,
        id: 'f5',
        kind: 'checkboxGroup',
        name: 'roles',
        label: 'Roles',
        required: true,
        screenOptions: { valueFormat: 'uuid' },
        options: [{ label: 'Ejemplo', value: '0b2f1d43-6d0c-4b1e-9d55-1f2a3b4c5d6e' }],
        defaultValue: [],
      },
      {
        ...field,
        id: 'f6',
        kind: 'select',
        name: 'tipo',
        label: 'Tipo',
        screenOptions: { maxLength: 5, valueFormat: 'text' },
        options: [{ label: 'Ejemplo', value: 'ejemplo' }],
        defaultValue: null,
        placeholder: 'Sin tipo',
      },
      { ...field, id: 'f7', kind: 'number', name: 'orden', label: 'Orden', required: true, defaultValue: 0, integer: true, min: 0 },
      { ...field, id: 'f8', kind: 'date', name: 'nacimiento', label: 'Nacimiento', maxDate: 'today' },
    ],
    rules: [],
  }
  const valid = {
    codigo: 'ab',
    correo: 'Ana@Example.com',
    telefono: '',
    clave: '',
    roles: ['0b2f1d43-6d0c-4b1e-9d55-1f2a3b4c5d6e'],
    tipo: null,
    orden: 0,
    nacimiento: new CalendarDate(1990, 2, 1),
  }
  const cases: Array<[string, Record<string, unknown>]> = [
    ['teléfono con el formato del tipo pero no el propio', { telefono: '(591) 71234567' }],
    ['clave sin la política del backend', { clave: 'abc' }],
    ['rol que no es un UUID', { roles: ['admin'] }],
    ['sin roles', { roles: [] }],
    ['tipo más largo que el máximo', { tipo: 'DEMASIADO' }],
    ['orden vacío', { orden: null }],
    ['nacimiento futuro', { nacimiento: today(getLocalTimeZone()).add({ days: 1 }) }],
  ]
  let schema: z.ZodType

  beforeAll(async () => {
    const schemaFile = path.join(generatedDirectory, 'pantalla-prueba-form.schema.ts')
    writeFileSync(schemaFile, emitSchemaFile(screenSpec))
    schema = ((await import(schemaFile)) as Record<string, z.ZodType>).pantallaPruebaFormSchema
  })

  test('el schema generado y el de la vista previa validan igual', async () => {
    const runtimeSchema = buildRuntimeSchema(screenSpec)
    const parsed = (await schema.parseAsync(valid)) as Record<string, unknown>

    expect(formSpecSchema.safeParse(screenSpec).success).toBe(true)
    expect(summarize(await runtimeSchema.safeParseAsync(valid))).toBe('ok')
    expect([parsed.codigo, parsed.correo]).toEqual(['AB', 'ana@example.com'])

    for (const [label, overrides] of cases) {
      const generated = summarize(await schema.safeParseAsync({ ...valid, ...overrides }))
      expect(generated).not.toBe('ok')
      expect({ label, result: generated }).toEqual({
        label,
        result: summarize(await runtimeSchema.safeParseAsync({ ...valid, ...overrides })),
      })
    }
  })

  test('un campo controlado por la pantalla puede faltar; si llega, conserva sus validaciones', async () => {
    const runtimeSchema = buildRuntimeSchema(screenSpec)
    const { codigo: _codigo, ...withoutCode } = valid

    expect(summarize(await schema.safeParseAsync(withoutCode))).toBe('ok')
    expect(summarize(await runtimeSchema.safeParseAsync(withoutCode))).toBe('ok')
    expect(summarize(await schema.safeParseAsync({ ...valid, codigo: '' }))).not.toBe('ok')
    expect(summarize(await runtimeSchema.safeParseAsync({ ...valid, codigo: '' }))).not.toBe('ok')
  })

  test('las reglas no se aplican a un campo controlado por la pantalla que falta, y el registro no lo incluye', async () => {
    const select = createFieldSpec('select', 'tipo', [])
    const rulesSpec = formSpecSchema.parse({
      ...sampleSpec,
      action: { ...sampleSpec.action, enabled: false },
      items: [
        { ...select, label: 'Tipo', name: 'tipo' },
        {
          ...createFieldSpec('text', 'detalle', []),
          condition: { effect: 'show', when: { field: 'tipo', operator: 'equals', value: 'opcion-1' } },
          label: 'Detalle',
          name: 'detalle',
          required: true,
          screenControl: true,
        },
        { ...createFieldSpec('date', 'inicio', []), label: 'Inicio', name: 'inicio', screenControl: true },
        { ...createFieldSpec('date', 'fin', []), label: 'Fin', name: 'fin' },
      ],
      name: 'pantalla-reglas',
      rules: [
        { id: 'r1', kind: 'compare', left: 'inicio', message: 'El inicio no puede ser posterior al fin.', operator: 'lte', right: 'fin' },
      ],
    })
    const schemaFile = path.join(generatedDirectory, 'pantalla-reglas-form.schema.ts')
    writeFileSync(schemaFile, emitSchemaFile(rulesSpec))
    const generated = (await import(schemaFile)) as Record<string, unknown>
    const schemas = [generated.pantallaReglasFormSchema as z.ZodType, buildRuntimeSchema(rulesSpec)]
    const base = { detalle: 'Listo', fin: new CalendarDate(2026, 1, 10), inicio: new CalendarDate(2026, 1, 1), tipo: 'opcion-1' }
    const results = async (values: Record<string, unknown>) =>
      Promise.all(schemas.map(async current => summarize(await current.safeParseAsync(values)) === 'ok'))

    expect(await results(base)).toEqual([true, true])
    expect(await results({ ...base, detalle: undefined })).toEqual([true, true])
    expect(await results({ ...base, detalle: '' })).toEqual([false, false])
    expect(await results({ ...base, inicio: undefined })).toEqual([true, true])
    expect(await results({ ...base, inicio: new CalendarDate(2026, 2, 1) })).toEqual([false, false])

    const toPayload = generated.toPantallaReglasFormPayload as (values: Record<string, unknown>) => Record<string, unknown>
    expect(JSON.parse(JSON.stringify(toPayload({ ...base, fin: null, inicio: undefined })))).toEqual({
      detalle: 'Listo',
      fin: null,
      tipo: 'opcion-1',
    })
  })

  test('el componente recibe opciones y estado de los campos desde la pantalla', () => {
    const source = emitComponentFile(screenSpec)

    expect(source).toContain('fields?: Partial<Record<"codigo", FormFieldState>>')
    expect(source).toContain('options: { roles: FormCheckboxGroupOption[]; tipo: FormSelectOption[] }')
    expect(source).toContain('fields={fields}')
    expect(source).toContain('{fields.codigo?.isHidden ? null : (')
    expect(source).toContain('textFieldProps={{ isDisabled: fields.codigo?.isDisabled, isRequired: true }}')
    expect(source).toContain('description={fields.codigo?.description}')
    expect(source).toContain('normalize={value => value.toUpperCase()}')
    expect(source).toContain('options={options.roles}')
    expect(source).toContain('emptyOption="Sin tipo"')
    expect(source).toContain('autoComplete: "off"')
    expect(source).toContain('maxValue: today(getLocalTimeZone())')
    expect(source).toContain("import { getLocalTimeZone, today } from '@internationalized/date'")
    expect(emitSchemaFile(screenSpec)).toContain("import { optionalPasswordField } from '../core/fields'")
  })
})
