import { afterEach, describe, expect, test } from 'bun:test'
import { createEmptyFormSpec, createFieldSpec } from '../src/dev/form-builder/core/field-catalog'
import type { FieldSpecOf, FormSpec } from '../src/dev/form-builder/core/form-spec'
import { buildDefaultValues, buildRuntimeSchema, isConditionMet } from '../src/dev/form-builder/core/runtime-schema'
import { discardDraft, isDraftDirty, readDraft, writeDraft } from '../src/dev/form-builder/state/form-draft'
import { sampleSpec } from './fixtures/form-builder-sample'

const draftStorageKey = 'adas-form-builder-draft-v2'

function cloneSpec(spec: FormSpec): FormSpec {
  return JSON.parse(JSON.stringify(spec)) as FormSpec
}

function legacyParameterRadioSpec(): FormSpec {
  const base = createEmptyFormSpec('admin')
  const radio = createFieldSpec('radio', 'canal', []) as FieldSpecOf<'radio'>
  const detail = createFieldSpec('text', 'detalle', []) as FieldSpecOf<'text'>

  return {
    ...base,
    items: [
      { ...radio, name: 'canal', defaultValue: '', options: [], parameterOptions: { group: 'DOCUMENT_TYPE' } },
      { ...detail, name: 'detalle', defaultValue: '', required: false },
    ],
    rules: [
      {
        id: 'canal-requiere-detalle',
        kind: 'requiredWhen',
        field: 'detalle',
        when: { field: 'canal', operator: 'filled' },
        message: 'Explica el detalle.',
      },
    ],
  }
}

describe('borrador del editor de formularios', () => {
  afterEach(() => localStorage.clear())

  const saved = createEmptyFormSpec('admin')
  const edited = { ...saved, title: 'Otro título' }

  test('descartar un formulario existente vuelve a lo generado', () => {
    writeDraft({ savedSpec: saved, source: { feature: 'admin', name: saved.name }, spec: edited })
    const draft = readDraft()
    expect(draft && isDraftDirty(draft)).toBe(true)

    if (draft) discardDraft(draft)

    const restored = readDraft()
    expect(restored?.spec).toEqual(saved)
    expect(restored && isDraftDirty(restored)).toBe(false)
  })

  test('descartar un formulario nuevo borra el borrador', () => {
    writeDraft({ savedSpec: null, source: null, spec: edited })
    const draft = readDraft()

    if (draft) discardDraft(draft)

    expect(readDraft()).toBeNull()
  })

  test('readDraft normaliza solo radios vacíos y conserva otras partes de un spec incompleto', () => {
    const legacySpec = cloneSpec(sampleSpec)
    legacySpec.title = ''
    const legacyRadio = legacySpec.items.find(item => item.kind === 'radio')
    if (legacyRadio?.kind !== 'radio') throw new Error('Falta el radio del fixture')
    legacyRadio.defaultValue = ''

    const expected = cloneSpec(legacySpec)
    const expectedRadio = expected.items.find(item => item.kind === 'radio')
    if (expectedRadio?.kind !== 'radio') throw new Error('Falta el radio esperado')
    expectedRadio.defaultValue = null

    localStorage.setItem(
      draftStorageKey,
      JSON.stringify({ savedSpec: legacySpec, source: { feature: 'demo', name: legacySpec.name }, spec: legacySpec })
    )

    const draft = readDraft()
    if (!draft) throw new Error('No se pudo leer el borrador legado')

    expect(draft.spec).toEqual(expected)
    expect(draft.savedSpec).toEqual(expected)
    expect(draft.spec.title).toBe('')
    expect(draft.spec.items.find(item => item.kind === 'text' && item.name === 'titulo')).toMatchObject({ defaultValue: '' })
    expect(isDraftDirty(draft)).toBe(false)
  })

  test('restaura el radio paramétrico vacío como null para el schema y la condición filled', () => {
    const legacySpec = legacyParameterRadioSpec()
    localStorage.setItem(
      draftStorageKey,
      JSON.stringify({ savedSpec: legacySpec, source: { feature: 'admin', name: legacySpec.name }, spec: legacySpec })
    )

    const draft = readDraft()
    if (!draft) throw new Error('No se pudo leer el borrador legado')

    const values = buildDefaultValues(draft.spec)
    expect(values).toMatchObject({ canal: null, detalle: '' })
    expect(buildRuntimeSchema(draft.spec).safeParse(values).success).toBe(true)
    expect(isConditionMet(values, { field: 'canal', operator: 'filled', shape: 'nullable' })).toBe(false)
  })

  test('descartar tras leer un radio legado restaura los datos guardados ya normalizados', () => {
    const savedSpec = legacyParameterRadioSpec()
    savedSpec.title = 'Configuración guardada'
    const editedSpec = cloneSpec(savedSpec)
    editedSpec.title = ''
    localStorage.setItem(
      draftStorageKey,
      JSON.stringify({ savedSpec, source: { feature: 'admin', name: savedSpec.name }, spec: editedSpec })
    )

    const draft = readDraft()
    if (!draft) throw new Error('No se pudo leer el borrador legado')
    expect(isDraftDirty(draft)).toBe(true)

    discardDraft(draft)

    const restored = readDraft()
    expect(restored?.spec.title).toBe('Configuración guardada')
    expect(restored?.spec.items).toContainEqual(expect.objectContaining({ name: 'canal', defaultValue: null }))
    expect(restored?.spec.items).toContainEqual(expect.objectContaining({ name: 'detalle', defaultValue: '' }))
    expect(restored && isDraftDirty(restored)).toBe(false)
  })
})
