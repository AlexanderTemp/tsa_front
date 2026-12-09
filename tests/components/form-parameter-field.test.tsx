import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { SWRConfig } from 'swr'
import { z } from 'zod'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormParameterField } from '@/shared/ui/form/form-parameter-field'

const schema = z.object({
  group: z.string(),
  many: z.array(z.string()),
  single: z.string().nullable(),
})
const oneManySchema = schema.extend({ many: z.array(z.string()).min(1).max(1) })

type Values = z.infer<typeof schema>
type Kind = 'select' | 'autocomplete' | 'multiselect' | 'radio' | 'checkboxGroup'

type RecordedRequest = {
  group: string
  url: string
}

const originalFetch = globalThis.fetch
const requests: RecordedRequest[] = []
const submissions: Values[] = []
let respondForGroup: (group: string) => Promise<Response>

function actionResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json' },
    status: 200,
  })
}

function success(options: { code: string; description: string | null; name: string }[]) {
  return actionResponse({ status: 'success', data: options })
}

function createDeferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(resolvePromise => {
    resolve = resolvePromise
  })

  return { promise, resolve }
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

function renderParameterField({
  group = 'ESTADO',
  isDisabled = false,
  kind = 'select',
  many = [],
  maxOneMany = false,
  single = null,
}: {
  group?: string
  isDisabled?: boolean
  kind?: Kind
  many?: string[]
  maxOneMany?: boolean
  single?: string | null
} = {}) {
  const name = kind === 'checkboxGroup' || kind === 'multiselect' ? 'many' : 'single'

  return render(
    <AppForm<Values>
      defaultValues={{ group, many, single }}
      schema={maxOneMany ? oneManySchema : schema}
      submitAction={async values => {
        submissions.push(values)
        return { status: 'success', data: {} }
      }}
    >
      {({ form }) => (
        <>
          <FormParameterField<Values> group={form.watch('group')} isDisabled={isDisabled} kind={kind} label="Parámetro" name={name} />
          <button onClick={() => form.setValue('group', 'TIPO')} type="button">
            Cambiar grupo a tipo
          </button>
          <button type="submit">Enviar</button>
          <output data-testid="valores">{JSON.stringify(form.watch())}</output>
        </>
      )}
    </AppForm>,
    { wrapper: createSWRWrapper() }
  )
}

const values = () => JSON.parse(screen.getByTestId('valores').textContent ?? '{}') as Values

beforeEach(() => {
  requests.length = 0
  submissions.length = 0
  respondForGroup = async () => success([{ code: 'ACTIVO', description: null, name: 'Activo' }])
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? '{}')) as { group?: string }
    const request = { group: body.group ?? '', url: String(input) }
    requests.push(request)
    return respondForGroup(request.group)
  }) as unknown as typeof fetch
})

afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

describe('FormParameterField', () => {
  test('muestra el nombre de la opción y guarda su código en el formulario', async () => {
    const user = userEvent.setup()
    renderParameterField()

    const trigger = screen.getByRole('button', { name: /Parámetro/ })
    await user.click(trigger)

    await user.click(await screen.findByRole('option', { name: 'Activo' }))

    await waitFor(() => expect(values().single).toBe('ACTIVO'))
    expect(screen.getByRole('button', { name: /Activo/ })).toBeInTheDocument()
    expect(requests).toEqual([{ group: 'ESTADO', url: '/call/parameters.loadOptions' }])
  })

  test('guarda códigos múltiples como un arreglo de strings con checkboxGroup', async () => {
    const user = userEvent.setup()
    respondForGroup = async () =>
      success([
        { code: 'ACTIVO', description: null, name: 'Activo' },
        { code: 'INACTIVO', description: null, name: 'Inactivo' },
      ])
    renderParameterField({ kind: 'checkboxGroup' })

    await user.click(await screen.findByRole('checkbox', { name: 'Activo' }))
    await waitFor(() => expect(values().many).toEqual(['ACTIVO']))
  })

  test('conserva el valor guardado durante la carga y presenta códigos retirados como no disponibles', async () => {
    const user = userEvent.setup()
    const pending = createDeferred<Response>()
    respondForGroup = () => pending.promise
    renderParameterField({ single: 'LEGADO' })

    await waitFor(() => expect(requests).toHaveLength(1))
    expect(values().single).toBe('LEGADO')
    expect(screen.getByText('Cargando opciones…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Parámetro/ })).toBeDisabled()

    await act(async () => {
      pending.resolve(success([{ code: 'ACTIVO', description: null, name: 'Activo' }]))
    })

    await waitFor(() => expect(screen.queryByText('Cargando opciones…')).toBeNull())
    expect(values().single).toBe('LEGADO')

    await user.click(screen.getByRole('button', { name: /Parámetro/ }))
    expect((await screen.findByRole('option', { name: 'LEGADO (no disponible)' })).getAttribute('aria-disabled')).toBe('true')
  })

  test('muestra el error y permite reintentar la carga', async () => {
    const user = userEvent.setup()
    let attempts = 0
    respondForGroup = async () => {
      attempts += 1
      return attempts === 1
        ? actionResponse({ status: 'error', message: 'No disponible' })
        : success([{ code: 'ACTIVO', description: null, name: 'Activo' }])
    }
    renderParameterField({ kind: 'checkboxGroup', many: ['LEGADO'] })

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar las opciones de ESTADO.')
    expect(screen.getByRole('checkbox', { name: 'LEGADO' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    await waitFor(() => expect(requests).toHaveLength(2))
    expect(await screen.findByRole('checkbox', { name: 'Activo' })).toBeInTheDocument()
  })

  test('pide iniciar sesión cuando la carga no tiene sesión', async () => {
    respondForGroup = async () =>
      new Response(JSON.stringify({ code: 401, message: 'Autenticación requerida', status: 'error' }), {
        headers: { 'content-type': 'application/json' },
        status: 401,
      })
    renderParameterField({ kind: 'select' })

    expect(await screen.findByRole('alert')).toHaveTextContent('Inicia sesión para cargar las opciones de ESTADO.')
  })

  test('carga solo las opciones del grupo actual', async () => {
    const user = userEvent.setup()
    respondForGroup = async group =>
      success(
        group === 'ESTADO'
          ? [{ code: 'ACTIVO', description: null, name: 'Activo' }]
          : [{ code: 'FISICO', description: null, name: 'Físico' }]
      )
    renderParameterField({ kind: 'checkboxGroup' })

    expect(await screen.findByRole('checkbox', { name: 'Activo' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cambiar grupo a tipo' }))

    expect(await screen.findByRole('checkbox', { name: 'Físico' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('checkbox', { name: 'Activo' })).toBeNull())
    expect(requests.map(request => request.group)).toEqual(['ESTADO', 'TIPO'])
  })

  test('muestra el estado vacío cuando el grupo no tiene opciones activas', async () => {
    respondForGroup = async () => success([])
    renderParameterField()

    expect(await screen.findByText('El grupo ESTADO no tiene opciones activas.')).toBeInTheDocument()
  })

  test('no solicita opciones para un grupo inválido', async () => {
    renderParameterField({ group: 'GRUPO INVÁLIDO' })
    await act(async () => {})

    expect(screen.getByText('Indica un grupo de paramétricas válido.')).toBeInTheDocument()
    expect(requests).toHaveLength(0)
  })

  test('respeta isDisabled en las opciones', async () => {
    renderParameterField({ isDisabled: true, kind: 'checkboxGroup' })

    expect(await screen.findByRole('checkbox', { name: 'Activo' })).toBeDisabled()
  })

  test('permite retirar un código guardado sin perder las opciones activas ni volver a añadirlo', async () => {
    const user = userEvent.setup()
    respondForGroup = async () =>
      success([
        { code: 'ACTIVO', description: null, name: 'Activo' },
        { code: 'OTRO', description: null, name: 'Otro' },
      ])
    renderParameterField({ kind: 'checkboxGroup', many: ['LEGADO', 'ACTIVO'] })

    const retired = await screen.findByRole('checkbox', { name: 'LEGADO (no disponible)' })
    expect(retired).toBeChecked()
    await user.click(retired)

    await waitFor(() => expect(values().many).toEqual(['ACTIVO']))
    expect(screen.queryByRole('checkbox', { name: 'LEGADO (no disponible)' })).toBeNull()
    expect(screen.getByRole('checkbox', { name: 'Activo' })).toBeChecked()
  })

  test('reemplaza el código retirado y envía un valor válido con máximo de una selección', async () => {
    const user = userEvent.setup()
    renderParameterField({ kind: 'checkboxGroup', many: ['LEGADO'], maxOneMany: true })

    await user.click(await screen.findByRole('checkbox', { name: 'LEGADO (no disponible)' }))
    await waitFor(() => expect(values().many).toEqual([]))
    await user.click(await screen.findByRole('checkbox', { name: 'Activo' }))
    await waitFor(() => expect(values().many).toEqual(['ACTIVO']))
    await user.click(screen.getByRole('button', { name: 'Enviar' }))

    await waitFor(() => expect(submissions).toHaveLength(1))
    expect(submissions[0]?.many).toEqual(['ACTIVO'])
  })
})
