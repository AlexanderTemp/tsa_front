import { describe, expect, test } from 'bun:test'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { z } from 'zod'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormCheckboxGroup } from '@/shared/ui/form/form-checkbox-group'
import { FormRadioGroup } from '@/shared/ui/form/form-radio-group'
import { FormSelect } from '@/shared/ui/form/form-select'
import { FormSwitch } from '@/shared/ui/form/form-switch'
import { FormTextField } from '@/shared/ui/form/form-text-field'
import { FormWhen } from '@/shared/ui/form/form-when'

const schema = z.object({
  categoria: z.string().nullable(),
  certificado: z.boolean(),
  sede: z.string(),
  tema: z.string().nullable(),
})

type Values = z.infer<typeof schema>

const temas = [
  { id: 'frontend', label: 'Frontend', parent: 'desarrollo' },
  { id: 'analitica', label: 'Analítica', parent: 'datos' },
]

function ConditionsForm({ defaultValues }: { defaultValues: Values }) {
  return (
    <AppForm<Values> defaultValues={defaultValues} schema={schema} submitAction={async () => ({ status: 'success', data: {} })}>
      {({ form }) => (
        <>
          <FormSwitch<Values> label="Certificado" name="certificado" />
          <FormWhen<Values> name="sede" resetValue="" when={values => values.certificado}>
            <FormTextField<Values> label="Sede" name="sede" />
          </FormWhen>
          <FormSelect<Values> dependsOn="categoria" label="Tema" name="tema" options={temas} />
          <button onClick={() => form.setValue('categoria', 'desarrollo')} type="button">
            Cambiar categoría
          </button>
          <button onClick={() => form.setValue('categoria', null)} type="button">
            Quitar categoría
          </button>
          <output data-testid="valores">{JSON.stringify(form.watch())}</output>
        </>
      )}
    </AppForm>
  )
}

const values = () => JSON.parse(screen.getByTestId('valores').textContent ?? '{}') as Values

describe('FormWhen', () => {
  test('muestra el campo solo mientras se cumple la condición y lo vacía al ocultarlo', async () => {
    const user = userEvent.setup()
    render(<ConditionsForm defaultValues={{ categoria: null, certificado: false, sede: '', tema: null }} />)

    expect(screen.queryByLabelText('Sede')).toBeNull()

    await user.click(screen.getByRole('switch', { name: 'Certificado' }))
    await user.type(await screen.findByLabelText('Sede'), 'Sucre')
    await waitFor(() => expect(values().sede).toBe('Sucre'))

    await user.click(screen.getByRole('switch', { name: 'Certificado' }))
    await waitFor(() => expect(screen.queryByLabelText('Sede')).toBeNull())
    expect(values().sede).toBe('')
  })

  test('vacía al montar un valor que no corresponde a la condición', async () => {
    render(<ConditionsForm defaultValues={{ categoria: null, certificado: false, sede: 'Sucre', tema: null }} />)

    await waitFor(() => expect(values().sede).toBe(''))
  })
})

describe('FormSelect con dependsOn', () => {
  test('conserva el valor al editar y lo vacía cuando el padre cambia a otra opción', async () => {
    const user = userEvent.setup()
    render(<ConditionsForm defaultValues={{ categoria: 'datos', certificado: false, sede: '', tema: 'analitica' }} />)

    expect(values().tema).toBe('analitica')

    await user.click(screen.getByRole('button', { name: 'Cambiar categoría' }))
    await waitFor(() => expect(values().tema).toBeNull())
  })

  test('se deshabilita mientras el padre está vacío', async () => {
    const user = userEvent.setup()
    render(<ConditionsForm defaultValues={{ categoria: 'datos', certificado: false, sede: '', tema: null }} />)

    const trigger = () => screen.getByRole('button', { name: /Tema/ })
    expect(trigger()).not.toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Quitar categoría' }))
    await waitFor(() => expect(trigger()).toBeDisabled())
  })
})

const groupSchema = z.object({ categoria: z.string().nullable(), tema: z.string().nullable(), temas: z.array(z.string()) })
type GroupValues = z.infer<typeof groupSchema>

const groupOptions = [
  { label: 'Frontend', parent: 'desarrollo', value: 'frontend' },
  { label: 'Backend', parent: 'desarrollo', value: 'backend' },
  { label: 'Analítica', parent: 'datos', value: 'analitica' },
]

function DependentGroupsForm({ defaultValues }: { defaultValues: GroupValues }) {
  return (
    <AppForm<GroupValues> defaultValues={defaultValues} schema={groupSchema} submitAction={async () => ({ status: 'success', data: {} })}>
      {({ form }) => (
        <>
          <FormRadioGroup<GroupValues> dependsOn="categoria" label="Tema" name="tema" options={groupOptions} />
          <FormCheckboxGroup<GroupValues> dependsOn="categoria" label="Temas" name="temas" options={groupOptions} />
          <button onClick={() => form.setValue('categoria', 'desarrollo')} type="button">
            Cambiar categoría
          </button>
          <button onClick={() => form.setValue('categoria', null)} type="button">
            Quitar categoría
          </button>
          <output data-testid="grupos">{JSON.stringify(form.watch())}</output>
        </>
      )}
    </AppForm>
  )
}

const groupValues = () => JSON.parse(screen.getByTestId('grupos').textContent ?? '{}') as GroupValues

describe('FormRadioGroup y FormCheckboxGroup con dependsOn', () => {
  test('ofrecen las opciones del padre, conservan el valor al editar y lo vacían cuando el padre cambia', async () => {
    const user = userEvent.setup()
    render(<DependentGroupsForm defaultValues={{ categoria: 'datos', tema: 'analitica', temas: ['analitica'] }} />)

    expect(screen.getAllByRole('radio').map(radio => radio.getAttribute('value'))).toEqual(['analitica'])
    expect(groupValues()).toMatchObject({ tema: 'analitica', temas: ['analitica'] })

    await user.click(screen.getByRole('button', { name: 'Cambiar categoría' }))
    await waitFor(() => expect(groupValues()).toMatchObject({ tema: null, temas: [] }))
    expect(screen.getAllByRole('radio').map(radio => radio.getAttribute('value'))).toEqual(['frontend', 'backend'])
    expect(screen.getAllByRole('checkbox')).toHaveLength(2)
  })

  test('se deshabilitan mientras el padre está vacío', async () => {
    const user = userEvent.setup()
    render(<DependentGroupsForm defaultValues={{ categoria: 'datos', tema: null, temas: [] }} />)

    await user.click(screen.getByRole('button', { name: 'Quitar categoría' }))
    await waitFor(() => expect(screen.getByRole('radiogroup', { name: 'Tema' })).toHaveAttribute('aria-disabled', 'true'))
    expect(screen.getAllByText('Elige primero una opción en el campo del que depende.')).toHaveLength(2)
    expect(screen.queryAllByRole('radio')).toHaveLength(0)
  })
})
