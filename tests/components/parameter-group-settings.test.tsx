import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { SWRConfig } from 'swr'
import { createEmptyFormSpec, createFieldSpec } from '@/dev/form-builder/core/field-catalog'
import type { OptionFieldSpec } from '@/dev/form-builder/core/form-spec'
import { builderActions, useBuilderSelector } from '@/dev/form-builder/state/form-builder.store'

// El módulo virtual solo está disponible durante el build de Vite.
mock.module('virtual:form-builder-icons', () => ({ default: { icons: {}, prefix: 'solar' } }))
const { FieldSettings } = await import('@/dev/form-builder/ui/field-settings')

type ActionResponse = { data?: unknown; message?: string; status: 'error' | 'success' }
type RecordedRequest = { body?: string; method?: string; url: string }

const originalFetch = globalThis.fetch
const requests: RecordedRequest[] = []
let groupsResult: (attempt: number) => ActionResponse
let optionsResult: (group: string, attempt: number) => ActionResponse
let groupAttempts = 0
let optionAttempts = new Map<string, number>()

function response(body: unknown) {
  return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' }, status: 200 })
}

function createSWRWrapper() {
  const cache = new Map()

  return function IsolatedSWRWrapper({ children }: { children: ReactNode }) {
    return (
      <SWRConfig
        value={{
          dedupingInterval: 0,
          provider: () => cache,
          revalidateOnFocus: false,
          revalidateOnReconnect: false,
          shouldRetryOnError: false,
        }}
      >
        {children}
      </SWRConfig>
    )
  }
}

type ParameterKind = 'multiselect' | 'radio' | 'select'

function parameterField(kind: ParameterKind, group: string, defaultValue: string | string[] | null) {
  return {
    ...createFieldSpec(kind, `parameter-${kind}`, []),
    defaultValue,
    id: `parameter-${kind}`,
    kind,
    label: 'Estado',
    name: 'estado',
    options: [],
    parameterOptions: { group },
  } as OptionFieldSpec
}

function SettingsHarness({ fieldId }: { fieldId: string }) {
  const item = useBuilderSelector(context => context.spec.items.find(candidate => candidate.id === fieldId))

  if (!item || item.kind === 'section') return null

  return (
    <>
      <FieldSettings issue={() => undefined} item={item} />
      <output data-testid="field-state">{JSON.stringify(item)}</output>
    </>
  )
}

function renderSettings(field: OptionFieldSpec) {
  builderActions.load({ ...createEmptyFormSpec('prueba'), items: [field] }, null)

  return render(<SettingsHarness fieldId={field.id} />, { wrapper: createSWRWrapper() })
}

function currentField() {
  return JSON.parse(screen.getByTestId('field-state').textContent ?? '{}') as {
    defaultValue: unknown
    parameterOptions: { group: string }
  }
}

function actionRequests(name: 'loadGroups' | 'loadOptions') {
  return requests.filter(request => request.url.endsWith(`/parameters.${name}`))
}

function requestGroup(request: RecordedRequest) {
  return (JSON.parse(request.body ?? '{}') as { group?: string }).group
}

beforeEach(() => {
  requests.length = 0
  groupAttempts = 0
  optionAttempts = new Map()
  groupsResult = () => ({
    status: 'success',
    data: [{ group: 'ESTADO-CIVIL' }, { group: 'TIPO-DOCUMENTO' }],
  })
  optionsResult = () => ({
    status: 'success',
    data: [{ code: 'CASADO', description: null, name: 'Casado' }],
  })
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input), 'http://localhost')
    const request = { body: init?.body === undefined ? undefined : String(init.body), method: init?.method, url: url.pathname }
    requests.push(request)

    if (url.pathname.endsWith('/parameters.loadGroups')) {
      groupAttempts += 1
      return response(groupsResult(groupAttempts))
    }

    if (url.pathname.endsWith('/parameters.loadOptions')) {
      const group = requestGroup(request) ?? ''
      const attempt = (optionAttempts.get(group) ?? 0) + 1
      optionAttempts.set(group, attempt)
      return response(optionsResult(group, attempt))
    }

    if (url.pathname === '/__form-builder/contract-names') return response([])

    return response({ message: `Acción inesperada: ${url.pathname}`, status: 'error' })
  }) as typeof fetch
})

afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  builderActions.load(createEmptyFormSpec('demo'), null)
})

async function selectKnownGroup(user: ReturnType<typeof userEvent.setup>, group: string) {
  await user.click(screen.getByText('Selecciona un grupo'))
  await user.click(await screen.findByRole('option', { name: group }))
}

describe('FieldSettings parameter groups', () => {
  test('offers only known groups and typing a new name does not change the field', async () => {
    const user = userEvent.setup()
    renderSettings(parameterField('select', '', 'ACTIVO'))

    await screen.findByText('Selecciona un grupo')
    await waitFor(() => expect(actionRequests('loadGroups')).toHaveLength(1))
    expect(JSON.parse(actionRequests('loadGroups')[0]?.body ?? '{}')).toEqual({})

    await user.click(screen.getByText('Selecciona un grupo'))
    const search = await screen.findByRole('searchbox', { name: 'Buscar: Grupo de paramétricas' })
    await user.type(search, 'GRUPO-NUEVO')

    expect(currentField().parameterOptions.group).toBe('')
    expect(actionRequests('loadOptions')).toHaveLength(0)
    expect(screen.queryByRole('option', { name: 'GRUPO-NUEVO' })).toBeNull()
  })

  const resetCases: Array<[ParameterKind, string | string[] | null, string | string[] | null]> = [
    ['select', 'ACTIVO', null],
    ['radio', 'ACTIVO', null],
    ['multiselect', ['ACTIVO', 'INACTIVO'], []],
  ]

  for (const [kind, defaultValue, expected] of resetCases) {
    test(`resets the ${kind} default when a known group is selected`, async () => {
      const user = userEvent.setup()
      renderSettings(parameterField(kind, '', defaultValue))

      await waitFor(() => expect(actionRequests('loadGroups')).toHaveLength(1))
      await selectKnownGroup(user, 'ESTADO-CIVIL')

      await waitFor(() => {
        expect(currentField().parameterOptions.group).toBe('ESTADO-CIVIL')
        expect(currentField().defaultValue).toEqual(expected)
      })
      await waitFor(() => expect(actionRequests('loadOptions').map(requestGroup)).toEqual(['ESTADO-CIVIL']))

      expect(actionRequests('loadGroups')).toHaveLength(1)
      expect(JSON.parse(actionRequests('loadGroups')[0]?.body ?? '{}')).toEqual({})
    })
  }

  test('keeps an unavailable saved group visible as a disabled option', async () => {
    const user = userEvent.setup()
    renderSettings(parameterField('select', 'ARCHIVED-GROUP', 'LEGACY'))

    await waitFor(() => expect(actionRequests('loadGroups')).toHaveLength(1))
    await waitFor(() => expect(actionRequests('loadOptions')).toHaveLength(1))
    await user.click(screen.getByText('ARCHIVED-GROUP (no disponible)', { selector: '[data-slot="autocomplete-value"]' }))

    const unavailable = await screen.findByRole('option', { name: 'ARCHIVED-GROUP (no disponible)' })
    expect(unavailable).toHaveAttribute('aria-disabled', 'true')
    expect(currentField().parameterOptions.group).toBe('ARCHIVED-GROUP')
  })

  test('retries a group load error, then reports an empty catalog without requesting options', async () => {
    const user = userEvent.setup()
    groupsResult = attempt =>
      attempt === 1 ? { status: 'error', message: 'No se pudo cargar el catálogo.' } : { status: 'success', data: [] }
    renderSettings(parameterField('select', '', null))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar los grupos de paramétricas.')
    await user.click(screen.getByRole('button', { name: 'Reintentar grupos' }))

    expect(await screen.findByText('No hay grupos de paramétricas.')).toBeInTheDocument()
    expect(actionRequests('loadGroups')).toHaveLength(2)
    expect(actionRequests('loadOptions')).toHaveLength(0)
  })

  test('retries an option load error and reports an empty group', async () => {
    const user = userEvent.setup()
    optionsResult = (_group, attempt) =>
      attempt === 1 ? { status: 'error', message: 'No se pudieron consultar las opciones.' } : { status: 'success', data: [] }
    renderSettings(parameterField('select', 'ESTADO-CIVIL', null))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron consultar las opciones.')
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('El grupo no tiene opciones activas.')).toBeInTheDocument()
    expect(actionRequests('loadOptions').map(requestGroup)).toEqual(['ESTADO-CIVIL', 'ESTADO-CIVIL'])
  })
})
