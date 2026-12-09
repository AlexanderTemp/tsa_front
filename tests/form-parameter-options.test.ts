import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { z } from 'zod'
import { emitComponentFile } from '../src/dev/form-builder/core/emit-component'
import { emitSchemaFile } from '../src/dev/form-builder/core/emit-schema'
import { createFieldSpec } from '../src/dev/form-builder/core/field-catalog'
import { type FieldKind, type FormSpec, formSpecSchema } from '../src/dev/form-builder/core/form-spec'
import { buildDefaultValues, buildRuntimeSchema } from '../src/dev/form-builder/core/runtime-schema'
import { sampleSpec } from './fixtures/form-builder-sample'

type ParameterKind = Extract<FieldKind, 'select' | 'autocomplete' | 'multiselect' | 'checkboxGroup' | 'radio'>

const group = 'ESTADO_CIVIL'

function parameterField(kind: ParameterKind, name: string, overrides: Record<string, unknown> = {}) {
  return {
    ...createFieldSpec(kind, `parameter-${name}`, []),
    id: `parameter-${name}`,
    label: name,
    name,
    options: [],
    parameterOptions: { group },
    ...overrides,
  } as Record<string, unknown>
}

const conditionSource = {
  ...createFieldSpec('checkbox', 'habilitado-source', []),
  id: 'habilitado-source',
  label: 'Habilitado',
  name: 'habilitado',
}

const parameterFields = [
  parameterField('select', 'singleOptional', { defaultValue: null, placeholder: 'Elige uno' }),
  parameterField('autocomplete', 'singleRequired', { defaultValue: null, placeholder: 'Busca uno', required: true }),
  parameterField('multiselect', 'manyOptional', { defaultValue: [], minSelected: 2, maxSelected: 3, placeholder: 'Elige varios' }),
  parameterField('checkboxGroup', 'manyRequired', { defaultValue: [], minSelected: 1, maxSelected: 2, required: true }),
  // `''` es el valor vacío de los specs anteriores: el spec lo normaliza a `null`.
  parameterField('radio', 'radioOptional', { defaultValue: '' }),
  parameterField('radio', 'radioRequired', { defaultValue: null, required: true }),
  parameterField('select', 'selectedDefault', { defaultValue: 'ACTIVO', required: true }),
  parameterField('select', 'boundedCode', {
    defaultValue: null,
    parameterOptions: { group, maxLength: 20 },
  }),
  parameterField('select', 'conditional', {
    condition: { effect: 'enable', when: { field: 'habilitado', operator: 'isTrue' } },
    defaultValue: null,
    required: true,
  }),
]

function specInput(items: unknown[]) {
  return {
    ...sampleSpec,
    action: { ...sampleSpec.action, enabled: false },
    items,
    name: 'parameter-options',
    rules: [],
  }
}

function makeSpec(items: unknown[]): FormSpec {
  return formSpecSchema.parse(specInput(items))
}

const parameterOnlySpec = makeSpec([conditionSource, ...parameterFields])
const manualSelect = {
  ...createFieldSpec('select', 'legacy-choice', []),
  defaultValue: 'LEGACY',
  id: 'legacy-choice',
  label: 'Elección existente',
  name: 'legacyChoice',
  options: [{ label: 'Guardada', value: 'LEGACY' }],
}
const schemaSpec = makeSpec([conditionSource, ...parameterFields, manualSelect])
const runtimeSchema = buildRuntimeSchema(schemaSpec)

const generatedDirectory = path.join(import.meta.dir, '../shared/schemas/__form-parameter-options-test__')
const generatedSchemaPath = path.join(generatedDirectory, 'parameter-options-form.schema.ts')

type GeneratedModule = {
  parameterOptionsFormDefaults: Record<string, unknown>
  parameterOptionsFormSchema: z.ZodType
  toParameterOptionsFormValues: (record: Record<string, unknown>) => Record<string, unknown>
}

let generatedModule: GeneratedModule

beforeAll(async () => {
  mkdirSync(generatedDirectory, { recursive: true })
  writeFileSync(generatedSchemaPath, emitSchemaFile(schemaSpec))
  generatedModule = (await import(generatedSchemaPath)) as GeneratedModule
})

afterAll(() => {
  rmSync(generatedDirectory, { force: true, recursive: true })
})

function validValues(overrides: Record<string, unknown> = {}) {
  return {
    ...buildDefaultValues(schemaSpec),
    singleRequired: 'DYNAMIC_REQUIRED',
    manyRequired: ['DYNAMIC_CHECK'],
    radioRequired: 'DYNAMIC_RADIO',
    ...overrides,
  }
}

async function expectBothSchemas(values: Record<string, unknown>, isValid: boolean) {
  const [runtime, emitted] = await Promise.all([
    runtimeSchema.safeParseAsync(values),
    generatedModule.parameterOptionsFormSchema.safeParseAsync(values),
  ])

  expect(runtime.success).toBe(isValid)
  expect(emitted.success).toBe(isValid)
}

describe('form parameter options', () => {
  test('accepts all five parameter field kinds with empty option arrays and keeps their defaults', () => {
    expect(parameterFields.map(field => field.kind)).toEqual([
      'select',
      'autocomplete',
      'multiselect',
      'checkboxGroup',
      'radio',
      'radio',
      'select',
      'select',
      'select',
    ])
    expect(buildDefaultValues(schemaSpec)).toMatchObject({
      singleOptional: null,
      singleRequired: null,
      manyOptional: [],
      manyRequired: [],
      radioOptional: null,
      radioRequired: null,
      selectedDefault: 'ACTIVO',
      boundedCode: null,
    })
    expect(generatedModule.parameterOptionsFormDefaults).toMatchObject({
      singleOptional: null,
      singleRequired: null,
      manyOptional: [],
      manyRequired: [],
      radioOptional: null,
      radioRequired: null,
      selectedDefault: 'ACTIVO',
      boundedCode: null,
    })
  })

  test('parameter options enforce the configured code length in runtime and generated schemas', async () => {
    const codeAtLimit = 'A'.repeat(20)
    const codeOverLimit = `${codeAtLimit}A`

    await expectBothSchemas(validValues({ boundedCode: codeAtLimit }), true)
    await expectBothSchemas(validValues({ boundedCode: codeOverLimit }), false)

    const invalidDefault = parameterField('select', 'invalidDefault', {
      defaultValue: codeOverLimit,
      parameterOptions: { group, maxLength: 20 },
    })
    expect(formSpecSchema.safeParse(specInput([invalidDefault])).success).toBe(false)
  })

  test('parameter options exclude screen options and dependsOn while allowing field conditions', () => {
    const fieldWithScreenOptions = parameterField('select', 'conflictingSource', {
      screenOptions: { valueFormat: 'text', maxLength: 30 },
    })
    const screenConflict = formSpecSchema.safeParse(specInput([conditionSource, fieldWithScreenOptions]))

    const parent = {
      ...createFieldSpec('select', 'parent', []),
      id: 'parent',
      label: 'Lista padre',
      name: 'parent',
    }
    const fieldWithDependency = parameterField('autocomplete', 'dependent', { dependsOn: 'parent' })
    const dependencyConflict = formSpecSchema.safeParse(specInput([parent, fieldWithDependency]))

    expect(screenConflict.success).toBe(false)
    expect(dependencyConflict.success).toBe(false)
    expect(formSpecSchema.safeParse(parameterOnlySpec).success).toBe(true)
  })

  test('runtime and generated schemas validate dynamic codes and selection counts without freezing the option list', async () => {
    await expectBothSchemas(
      validValues({
        singleOptional: 'NEW_CODE_17',
        singleRequired: 'BACKEND_ONLY',
        manyOptional: ['DYNAMIC_A', 'DYNAMIC-B'],
        manyRequired: ['CHECKBOX_FROM_BACKEND'],
        radioOptional: null,
        radioRequired: 'RADIO_FROM_BACKEND',
        selectedDefault: 'REPLACED_DEFAULT',
        conditional: null,
        legacyChoice: 'LEGACY',
      }),
      true
    )

    await expectBothSchemas(validValues({ singleOptional: null, manyOptional: [], radioOptional: null }), true)
    await expectBothSchemas(validValues({ singleRequired: null }), false)
    await expectBothSchemas(validValues({ radioRequired: null }), false)
    await expectBothSchemas(validValues({ manyRequired: [] }), false)
    await expectBothSchemas(validValues({ singleOptional: 'lowercase-code' }), false)
    await expectBothSchemas(validValues({ manyOptional: ['VALID_CODE', 'lowercase-code'] }), false)
    await expectBothSchemas(validValues({ manyOptional: ['ONLY_ONE'] }), false)
    await expectBothSchemas(validValues({ manyOptional: ['ONE', 'TWO', 'THREE', 'FOUR'] }), false)
    await expectBothSchemas(validValues({ manyRequired: ['ONE', 'TWO', 'THREE'] }), false)
    await expectBothSchemas(validValues({ legacyChoice: 'DYNAMIC_BUT_NOT_CONFIGURED' }), false)
  })

  test('generated edit values retain codes returned by the backend', () => {
    const existingRecord = {
      singleOptional: 'RETIRED_CODE',
      singleRequired: 'BACKEND_CODE_91',
      manyOptional: ['OLD_CODE_A', 'OLD_CODE_B'],
      radioRequired: 'OLD_RADIO_CODE',
      legacyChoice: 'LEGACY',
    }

    expect(generatedModule.toParameterOptionsFormValues(existingRecord)).toMatchObject(existingRecord)
  })

  test('emits the parameter wrapper with field state and does not request a screen-options prop', () => {
    const source = emitComponentFile(parameterOnlySpec)

    expect(source).toContain("import { FormParameterField } from '@/shared/ui/form/form-parameter-field'")
    expect(source.match(/<FormParameterField/g)?.length).toBe(parameterFields.length)
    expect(source).toContain('kind="select"')
    expect(source).toContain(`group="${group}"`)
    expect(source).toContain('name="singleRequired"')
    expect(source).toContain('label="singleRequired"')
    expect(source).toContain('isRequired={true}')
    expect(source).toContain('isDisabled={!isEnabled}')
    expect(source).toContain('placeholder="Busca uno"')
    expect(source).not.toContain('options: {')
    expect(source).not.toContain('options={')
  })
})
