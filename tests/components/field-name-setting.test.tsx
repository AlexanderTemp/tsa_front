import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createEmptyFormSpec, createFieldSpec } from '@/dev/form-builder/core/field-catalog'
import type { FieldSpec } from '@/dev/form-builder/core/form-spec'
import { builderActions, useBuilderSelector } from '@/dev/form-builder/state/form-builder.store'

// El módulo virtual solo está disponible durante el build de Vite.
mock.module('virtual:form-builder-icons', () => ({ default: { icons: {}, prefix: 'solar' } }))
const { FieldSettings } = await import('@/dev/form-builder/ui/field-settings')

const originalFetch = globalThis.fetch
const queries: URLSearchParams[] = []
const instructorField = { ...createFieldSpec('text', 'instructorId', []), inputType: 'uuid', label: 'Instructor', name: 'instructorId' }
const courseNames = [
  { field: null, label: 'Código', name: 'code', required: true },
  { field: null, label: 'Título', name: 'title', required: true },
  { field: instructorField, label: 'Instructor', name: 'instructorId', required: true },
]
let contractNames = courseNames

const textField = (id: string, name: string) => ({ ...createFieldSpec('text', id, []), id, label: name, name }) as FieldSpec

function SettingsHarness() {
  const item = useBuilderSelector(context => context.spec.items.find(candidate => candidate.id === 'nuevo'))
  if (!item || item.kind === 'section') return null

  return (
    <>
      <FieldSettings issue={() => undefined} item={item} />
      <output data-testid="field-name">{item.name}</output>
      <output data-testid="field-state">{JSON.stringify(item)}</output>
    </>
  )
}

beforeEach(() => {
  queries.length = 0
  contractNames = courseNames
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : String(input), 'http://localhost')
    if (url.pathname !== '/__form-builder/contract-names') return new Response('{}', { status: 404 })
    queries.push(url.searchParams)
    return new Response(JSON.stringify(contractNames), { headers: { 'content-type': 'application/json' } })
  }) as typeof fetch
})

afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  builderActions.load(createEmptyFormSpec('demo'), null)
})

describe('nombre de un campo', () => {
  test('ofrece los nombres del contrato que el formulario aún no usa y admite otro', async () => {
    const user = userEvent.setup()
    const spec = createEmptyFormSpec('capacitaciones')
    builderActions.load(
      {
        ...spec,
        action: { ...spec.action, enabled: true, endpoint: 'POST /courses', source: 'endpoint' },
        items: [textField('titulo', 'title'), { ...createFieldSpec('text', 'nuevo', ['title']), id: 'nuevo' }],
      },
      null
    )
    render(<SettingsHarness />)

    const input = await screen.findByRole('combobox', { name: 'Nombre' })
    expect(Object.fromEntries(queries[0] ?? [])).toEqual({ endpoint: 'POST /courses', feature: 'capacitaciones', name: spec.name })

    await user.click(screen.getByRole('button', { name: /Nombre/ }))
    expect((await screen.findAllByRole('option')).map(option => option.textContent)).toEqual([
      'codeCódigo · obligatorio',
      'instructorIdInstructor · obligatorio',
    ])

    await user.click(screen.getByRole('option', { name: /instructorId/ }))
    await waitFor(() => expect(screen.getByTestId('field-name').textContent).toBe('instructorId'))
    expect(JSON.parse(screen.getByTestId('field-state').textContent ?? '{}')).toMatchObject({
      inputType: 'uuid',
      label: 'Instructor',
      required: true,
    })
    builderActions.undo()
    await waitFor(() => expect(screen.getByTestId('field-name').textContent).toBe('texto'))

    await user.clear(input)
    await user.type(input, 'sede')
    expect(screen.getByTestId('field-name').textContent).toBe('sede')
  })

  test('sin nombres del contrato el campo es un texto', async () => {
    contractNames = []
    builderActions.load({ ...createEmptyFormSpec('demo'), items: [textField('nuevo', 'texto')] }, null)
    render(<SettingsHarness />)

    await waitFor(() => expect(queries).toHaveLength(1))
    expect(screen.getByRole('textbox', { name: 'Nombre' })).toHaveValue('texto')
    expect(screen.queryByRole('combobox', { name: 'Nombre' })).toBeNull()
  })
})
