import { describe, expect, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { z } from 'zod'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormSubmitButton } from '@/shared/ui/form/form-submit-button'
import { FormTextField } from '@/shared/ui/form/form-text-field'

const schema = z.object({
  nombre: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
})

type FormValues = z.infer<typeof schema>

type ExampleFormProps = {
  defaultName?: string
  onSubmitted: (values: FormValues) => unknown
  requireChanges?: boolean
}

function ExampleForm({ defaultName = '', onSubmitted, requireChanges }: ExampleFormProps) {
  return (
    <AppForm<FormValues>
      defaultValues={{ nombre: defaultName }}
      schema={schema}
      submitAction={async values => {
        await onSubmitted(values)
        return { status: 'success', data: {} }
      }}
    >
      {() => (
        <>
          <FormTextField<FormValues> label="Nombre" name="nombre" />
          <FormSubmitButton requireChanges={requireChanges}>Guardar</FormSubmitButton>
        </>
      )}
    </AppForm>
  )
}

describe('AppForm + FormTextField', () => {
  test('muestra en su campo el error que devuelve la server action al rechazar la entrada', async () => {
    const user = userEvent.setup()

    render(
      <AppForm<FormValues>
        defaultValues={{ nombre: '' }}
        schema={schema}
        submitAction={() => ({
          status: 'error',
          code: 400,
          message: 'Datos inválidos',
          errors: [{ path: 'nombre', message: 'Usa como máximo 10 caracteres.' }],
        })}
      >
        {({ state }) => (
          <>
            {state?.status === 'error' ? <p role="alert">{state.message}</p> : null}
            <FormTextField<FormValues> label="Nombre" name="nombre" />
            <FormSubmitButton>Guardar</FormSubmitButton>
          </>
        )}
      </AppForm>
    )

    await user.type(screen.getByLabelText('Nombre'), 'Ana Quispe')
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Guardar' })).not.toBeDisabled()
    })
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Usa como máximo 10 caracteres.')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Datos inválidos')
    expect(screen.getByLabelText('Nombre')).toHaveAttribute('aria-invalid', 'true')
  })

  test('una regla entre dos campos actualiza el error del otro campo al cambiar uno', async () => {
    const user = userEvent.setup()
    const message = 'Completa el tipo y el número, o deja ambos vacíos.'
    const documentSchema = z
      .object({ numero: z.string(), tipo: z.string() })
      .refine(values => values.tipo === '' || values.numero !== '', { message, path: ['numero'] })
      .refine(values => values.numero === '' || values.tipo !== '', { message, path: ['tipo'] })
    type DocumentValues = z.infer<typeof documentSchema>

    render(
      <AppForm<DocumentValues>
        defaultValues={{ numero: '', tipo: '' }}
        schema={documentSchema}
        submitAction={() => ({ status: 'success' })}
      >
        {() => (
          <>
            <FormTextField<DocumentValues> label="Tipo" name="tipo" />
            <FormTextField<DocumentValues> label="Número" name="numero" />
          </>
        )}
      </AppForm>
    )
    const tipo = screen.getByLabelText('Tipo')
    const numero = screen.getByLabelText('Número')

    await user.type(tipo, 'CI')
    await user.type(numero, 'x')
    await user.clear(numero)
    await waitFor(() => expect(numero).toHaveAttribute('aria-invalid', 'true'))

    await user.clear(tipo)
    await waitFor(() => expect(numero).not.toHaveAttribute('aria-invalid', 'true'))
    expect(screen.queryByText(message)).toBeNull()

    await user.type(numero, 'TEST')
    await waitFor(() => expect(tipo).toHaveAttribute('aria-invalid', 'true'))
    expect(screen.getAllByText(message)).toHaveLength(1)
  })

  test('no valida ni envía los campos que la pantalla oculta', async () => {
    const user = userEvent.setup()
    const withCode = schema.extend({ codigo: z.string().min(1, 'Completa el código.').optional() })
    let submitted: unknown = null

    render(
      <AppForm<z.infer<typeof withCode>>
        defaultValues={{ codigo: '', nombre: '' }}
        fields={{ codigo: { isHidden: true } }}
        schema={withCode}
        submitAction={values => {
          submitted = values
          return { status: 'success', data: {} }
        }}
      >
        {() => (
          <>
            <FormTextField<z.infer<typeof withCode>> label="Nombre" name="nombre" />
            <FormSubmitButton>Guardar</FormSubmitButton>
          </>
        )}
      </AppForm>
    )

    await user.type(screen.getByLabelText('Nombre'), 'Ana Quispe')
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Guardar' })).not.toBeDisabled()
    })
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => {
      expect(submitted).toEqual({ nombre: 'Ana Quispe' })
    })
  })

  test('revalida al cambiar los campos ocultos y conserva su valor al volver a mostrarlos', async () => {
    const user = userEvent.setup()
    let resolverCalls = 0
    let submitted: unknown = null
    const dynamicSchema = z
      .object({
        codigo: z.string().min(1, 'Completa el código.').optional(),
        nombre: z.string().min(1, 'Completa el nombre.'),
      })
      .superRefine(() => {
        resolverCalls += 1
      })
    type DynamicFormValues = z.infer<typeof dynamicSchema>

    const renderForm = (isCodeHidden: boolean) => (
      <AppForm<DynamicFormValues>
        defaultValues={{ codigo: '', nombre: 'Ana' }}
        fields={{ codigo: { isHidden: isCodeHidden } }}
        schema={dynamicSchema}
        submitAction={values => {
          submitted = values
          return { status: 'success', data: {} }
        }}
      >
        {({ canSubmit, errors, form }) => (
          <>
            <FormTextField<DynamicFormValues> label="Nombre" name="nombre" />
            {isCodeHidden ? null : <FormTextField<DynamicFormValues> label="Código" name="codigo" />}
            <output data-testid="can-submit">{String(canSubmit)}</output>
            <output data-testid="codigo-error">{errors.codigo?.message}</output>
            <button onClick={() => void form.trigger('codigo')} type="button">
              Validar código
            </button>
            <FormSubmitButton>Guardar</FormSubmitButton>
          </>
        )}
      </AppForm>
    )

    const { rerender } = render(renderForm(false))
    const codeInput = screen.getByLabelText('Código')
    await user.click(screen.getByRole('button', { name: 'Validar código' }))
    await waitFor(() => {
      expect(codeInput).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByTestId('codigo-error')).toHaveTextContent('Completa el código.')
    })

    const callsBeforeUnchangedFields = resolverCalls
    rerender(renderForm(false))
    expect(resolverCalls).toBe(callsBeforeUnchangedFields)

    const callsBeforeHidingCode = resolverCalls
    rerender(renderForm(true))
    await waitFor(() => {
      expect(screen.getByTestId('can-submit')).toHaveTextContent('true')
      expect(screen.getByRole('button', { name: 'Guardar' })).not.toBeDisabled()
      expect(screen.getByTestId('codigo-error')).toBeEmptyDOMElement()
    })
    expect(resolverCalls).toBeGreaterThan(callsBeforeHidingCode)
    expect(screen.queryByLabelText('Código')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => {
      expect(submitted).toEqual({ nombre: 'Ana' })
    })

    rerender(renderForm(false))
    const restoredCodeInput = await screen.findByLabelText('Código')
    expect(restoredCodeInput).toHaveValue('')
    await waitFor(() => {
      expect(screen.getByTestId('can-submit')).toHaveTextContent('false')
      expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
      expect(restoredCodeInput).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByTestId('codigo-error')).toHaveTextContent('Completa el código.')
    })

    await user.type(restoredCodeInput, 'A-123')
    await waitFor(() => {
      expect(screen.getByTestId('can-submit')).toHaveTextContent('true')
      expect(screen.getByRole('button', { name: 'Guardar' })).not.toBeDisabled()
    })
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => {
      expect(submitted).toEqual({ codigo: 'A-123', nombre: 'Ana' })
    })
  })

  test('valida con zod y deshabilita el submit mientras es inválido', async () => {
    const user = userEvent.setup()
    render(<ExampleForm onSubmitted={() => {}} />)

    const submitButton = screen.getByRole('button', { name: 'Guardar' })
    expect(submitButton).toBeDisabled()

    await user.type(screen.getByLabelText('Nombre'), 'Ana')

    await waitFor(() => {
      expect(submitButton).not.toBeDisabled()
    })
  })

  test('muestra el valor inicial y lo conserva al editar', async () => {
    const user = userEvent.setup()
    render(<ExampleForm defaultName="Ana" onSubmitted={() => {}} />)

    const input = screen.getByLabelText('Nombre') as HTMLInputElement
    expect(input.value).toBe('Ana')

    await user.type(input, ' Quispe')
    expect(input.value).toBe('Ana Quispe')
  })

  test('envía los valores cuando el formulario es válido', async () => {
    const user = userEvent.setup()
    let submitted: FormValues | null = null

    render(<ExampleForm onSubmitted={values => (submitted = values)} />)

    await user.type(screen.getByLabelText('Nombre'), 'Ana Quispe')
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Guardar' })).not.toBeDisabled()
    })
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => {
      expect(submitted).toEqual({ nombre: 'Ana Quispe' })
    })
  })

  test('descarta los envíos que llegan mientras otro sigue en curso', async () => {
    let calls = 0
    let finishSubmit = () => {}
    const { container } = render(
      <ExampleForm
        defaultName="Ana"
        onSubmitted={() => {
          calls += 1
          return new Promise<void>(resolve => {
            finishSubmit = resolve
          })
        }}
      />
    )
    const form = container.querySelector('form') as HTMLFormElement

    fireEvent.submit(form)
    fireEvent.submit(form)
    await waitFor(() => expect(calls).toBe(1))
    fireEvent.submit(form)

    finishSubmit()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Guardar' })).not.toHaveAttribute('data-pending'))
    expect(calls).toBe(1)
  })

  test('con requireChanges espera a que cambie algún valor', async () => {
    const user = userEvent.setup()
    render(<ExampleForm defaultName="Ana" onSubmitted={() => {}} requireChanges />)

    const submitButton = screen.getByRole('button', { name: 'Guardar' })
    expect(submitButton).toBeDisabled()

    await user.type(screen.getByLabelText('Nombre'), ' Quispe')

    await waitFor(() => {
      expect(submitButton).not.toBeDisabled()
    })
  })
})
