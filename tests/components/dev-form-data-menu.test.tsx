import { afterEach, describe, expect, test } from 'bun:test'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { z } from 'zod'
import { AppForm } from '@/shared/ui/form/app-form'
import { DevFormDataMenu } from '@/shared/ui/form/dev-form-data-menu'
import { FormSubmitButton } from '@/shared/ui/form/form-submit-button'
import { FormTextField } from '@/shared/ui/form/form-text-field'

const schema = z.object({ nombre: z.string().min(3), correo: z.email() })
type FormValues = z.infer<typeof schema>

function ExampleForm() {
  return (
    <AppForm<FormValues> defaultValues={{ correo: '', nombre: '' }} schema={schema} submitAction={() => ({ data: {}, status: 'success' })}>
      {() => (
        <>
          <DevFormDataMenu className="" file="src/features/personas/components/persona-form.tsx" />
          <FormTextField<FormValues> label="Nombre" name="nombre" />
          <FormTextField<FormValues> label="Correo" name="correo" />
          <FormSubmitButton requireChanges>Guardar persona</FormSubmitButton>
        </>
      )}
    </AppForm>
  )
}

describe('DevFormDataMenu', () => {
  afterEach(() => localStorage.clear())

  test('guarda los valores actuales y los vuelve a aplicar', async () => {
    const user = userEvent.setup()
    render(<ExampleForm />)

    await user.type(screen.getByLabelText('Nombre'), 'Ana Quispe')
    await user.type(screen.getByLabelText('Correo'), 'ana@example.com')
    await user.click(screen.getByRole('button', { name: 'Datos guardados del formulario' }))
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(screen.getByRole('button', { name: 'Aplicar Datos 1' })).toBeInTheDocument()
    await user.keyboard('{Escape}')

    await user.clear(screen.getByLabelText('Nombre'))
    await user.clear(screen.getByLabelText('Correo'))
    expect(screen.getByRole('button', { name: 'Guardar persona' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Datos guardados del formulario' }))
    await user.click(screen.getByRole('button', { name: 'Aplicar Datos 1' }))

    expect(screen.getByLabelText('Nombre')).toHaveValue('Ana Quispe')
    expect(screen.getByLabelText('Correo')).toHaveValue('ana@example.com')
    expect(await screen.findByRole('button', { name: 'Guardar persona' })).toBeEnabled()
  })

  test('al aplicar valida los valores y muestra el error de los que no cumplen sus reglas', async () => {
    const user = userEvent.setup()
    render(<ExampleForm />)

    await user.type(screen.getByLabelText('Nombre'), 'Ana Quispe')
    await user.type(screen.getByLabelText('Correo'), 'ana@')
    await user.click(screen.getByRole('button', { name: 'Datos guardados del formulario' }))
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    await user.keyboard('{Escape}')
    await user.clear(screen.getByLabelText('Correo'))
    await user.clear(screen.getByLabelText('Nombre'))

    await user.click(screen.getByRole('button', { name: 'Datos guardados del formulario' }))
    await user.click(screen.getByRole('button', { name: 'Aplicar Datos 1' }))

    await waitFor(() => expect(screen.getByLabelText('Correo')).toHaveAttribute('aria-invalid', 'true'))
    expect(screen.getByLabelText('Nombre')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByRole('button', { name: 'Guardar persona' })).toBeDisabled()
  })

  test('guarda con el nombre escrito al presionar Enter y elimina', async () => {
    const user = userEvent.setup()
    render(<ExampleForm />)

    await user.click(screen.getByRole('button', { name: 'Datos guardados del formulario' }))
    await user.type(screen.getByRole('textbox', { name: 'Nombre de los datos' }), 'Vacío{Enter}')
    expect(screen.getByRole('button', { name: 'Aplicar Vacío' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Nombre de los datos' })).toHaveValue('')

    await user.click(screen.getByRole('button', { name: 'Eliminar Vacío' }))
    expect(screen.queryByRole('button', { name: 'Aplicar Vacío' })).toBeNull()
  })
})
