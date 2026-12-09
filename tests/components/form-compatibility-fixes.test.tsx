import { afterEach, describe, expect, mock, test } from 'bun:test'
import { createEmptyFormSpec, createFieldSpec } from '@/dev/form-builder/core/field-catalog'
import { compareWithTarget, formRecordValues, type TargetSchema } from '@/dev/form-builder/core/form-compatibility'
import { formSpecSchema } from '@/dev/form-builder/core/form-spec'
import { buildRuntimeSchema } from '@/dev/form-builder/core/runtime-schema'
import { builderActions, formBuilderStore } from '@/dev/form-builder/state/form-builder.store'

mock.module('virtual:form-builder-icons', () => ({ default: { icons: {}, prefix: 'solar' } }))
const { applyFieldFixes } = await import('@/dev/form-builder/ui/compatibility-note')

afterEach(() => {
  builderActions.load(createEmptyFormSpec('demo'), null)
})

describe('aplicar ajustes de compatibilidad', () => {
  test('conserva el grupo y actualiza el límite del schema del formulario', async () => {
    const field = {
      ...createFieldSpec('select', 'documentType', []),
      id: 'documentType',
      label: 'Tipo de documento',
      name: 'documentType',
      options: [],
      parameterOptions: { group: 'DOCUMENT_TYPE' },
    }
    const spec = formSpecSchema.parse({ ...createEmptyFormSpec('admin'), items: [field] })
    builderActions.load(spec, null)
    const result = compareWithTarget(
      formRecordValues(spec),
      {
        properties: { documentType: { maxLength: 10, type: 'string' } },
        required: [],
        type: 'object',
      } satisfies TargetSchema,
      'endpoint'
    )
    expect(result.status).toBe('warning')
    applyFieldFixes(result.fixes ?? [])

    const updated = formBuilderStore.getSnapshot().context.spec
    expect(updated.items[0]).toMatchObject({ parameterOptions: { group: 'DOCUMENT_TYPE', maxLength: 10 } })
    expect((await buildRuntimeSchema(updated).safeParseAsync({ documentType: 'A'.repeat(10) })).success).toBe(true)
    expect((await buildRuntimeSchema(updated).safeParseAsync({ documentType: 'A'.repeat(11) })).success).toBe(false)
  })
})
