import { describe, expect, test } from 'bun:test'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Dialog } from 'react-aria-components'
import { z } from 'zod'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormRichTextEditor } from '@/shared/ui/form/form-rich-text-editor'
import { FormSubmitButton } from '@/shared/ui/form/form-submit-button'

const schema = z.object({ notas: z.string().trim().min(1, 'Escribe una nota.') })
type Values = z.infer<typeof schema>

function NotesForm({ defaultNotes, onSubmitted }: { defaultNotes: string; onSubmitted: (values: Values) => void }) {
  return (
    <AppForm<Values>
      defaultValues={{ notas: defaultNotes }}
      schema={schema}
      submitAction={values => {
        onSubmitted(values)
        return { status: 'success' }
      }}
    >
      {({ form }) => (
        <>
          <FormRichTextEditor<Values> label="Notas" name="notas" />
          <button onClick={() => form.setValue('notas', '## Resumen\n\n- uno', { shouldValidate: true })} type="button">
            Cargar plantilla
          </button>
          <FormSubmitButton>Guardar</FormSubmitButton>
        </>
      )}
    </AppForm>
  )
}

function NotesDialogForm({ onSubmitted }: { onSubmitted: (values: Values) => void }) {
  return (
    <Dialog aria-label="Editar notas">
      <AppForm<Values>
        defaultValues={{ notas: 'Nota inicial' }}
        schema={schema}
        submitAction={values => {
          onSubmitted(values)
          return { status: 'success' }
        }}
      >
        {({ form }) => (
          <>
            <FormRichTextEditor description="Describe las actividades del informe." label="Notas" name="notas" />
            <button onClick={() => form.setValue('notas', '', { shouldValidate: true })} type="button">
              Vaciar notas
            </button>
            <button onClick={() => form.setValue('notas', '## Resumen\n\n- uno', { shouldValidate: true })} type="button">
              Cargar plantilla
            </button>
            <FormSubmitButton>Guardar</FormSubmitButton>
          </>
        )}
      </AppForm>
    </Dialog>
  )
}

describe('FormRichTextEditor', () => {
  test('una imagen sola en su línea queda en un párrafo y el documento sigue siendo editable', async () => {
    const user = userEvent.setup()
    render(<NotesForm defaultNotes={'Antes\n\n![Portada](/og-image.png)\n\nDespués'} onSubmitted={() => {}} />)
    const editor = await screen.findByRole('textbox', { name: 'Notas' })

    expect(editor.querySelector('p > img[src]')?.getAttribute('src')).toBe('/og-image.png')

    await user.click(editor.querySelector('p') as HTMLElement)
    await user.click(screen.getByRole('button', { name: 'Lista con viñetas' }))
    expect(editor.querySelector('ul li')?.textContent).toBe('Antes')
  })

  test('muestra el Markdown del formulario con formato y asociado a su etiqueta', async () => {
    render(<NotesForm defaultNotes={'**Corte** programado'} onSubmitted={() => {}} />)
    const editor = await screen.findByRole('textbox', { name: 'Notas' })

    expect(editor.querySelector('strong')?.textContent).toBe('Corte')
    expect(editor).toHaveAttribute('aria-invalid', 'false')
  })

  test('refleja los cambios externos del valor y envía Markdown', async () => {
    const user = userEvent.setup()
    let submitted: Values | null = null
    render(<NotesForm defaultNotes="" onSubmitted={values => (submitted = values)} />)
    const editor = await screen.findByRole('textbox', { name: 'Notas' })

    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Cargar plantilla' }))
    await waitFor(() => expect(editor.querySelector('h2')?.textContent).toBe('Resumen'))
    expect(editor.querySelector('li')?.textContent).toBe('uno')

    await waitFor(() => expect(screen.getByRole('button', { name: 'Guardar' })).not.toBeDisabled())
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(submitted).toEqual({ notas: '## Resumen\n\n- uno' }))
  })

  test('muestra el error de validación en un diálogo y permite restaurar una plantilla', async () => {
    const user = userEvent.setup()
    let submitted: Values | null = null
    render(<NotesDialogForm onSubmitted={values => (submitted = values)} />)
    const dialog = screen.getByRole('dialog', { name: 'Editar notas' })
    const editor = await screen.findByRole('textbox', { name: 'Notas' })
    const submitButton = screen.getByRole('button', { name: 'Guardar' })

    await user.click(screen.getByRole('button', { name: 'Vaciar notas' }))

    expect(await screen.findByText('Escribe una nota.')).toBeInTheDocument()
    expect(submitButton).toBeDisabled()
    expect(dialog).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cargar plantilla' }))
    await waitFor(() => expect(editor.querySelector('h2')?.textContent).toBe('Resumen'))
    await waitFor(() => expect(submitButton).not.toBeDisabled())
    expect(dialog).not.toHaveAccessibleDescription('Describe las actividades del informe.')

    await user.click(submitButton)
    await waitFor(() => expect(submitted).toEqual({ notas: '## Resumen\n\n- uno' }))
  })

  test('conserva el valor al montar y muestra tablas, listas de tareas e imágenes', async () => {
    const user = userEvent.setup()
    const notes =
      '| Equipo | Estado |\n| --- | --- |\n| Bomba | Activa |\n\n- [x] Revisado\n- [ ] Pendiente\n\n![Plano](https://example.com/plano.png)'
    let submitted: Values | null = null
    render(<NotesForm defaultNotes={notes} onSubmitted={values => (submitted = values)} />)
    const editor = await screen.findByRole('textbox', { name: 'Notas' })

    expect(editor.querySelector('td')?.textContent).toBe('Bomba')
    expect(screen.getByRole('checkbox', { name: 'Tarea: Revisado' })).toBeChecked()
    expect(editor.querySelector('img[src]')?.getAttribute('src')).toBe('https://example.com/plano.png')

    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(submitted).toEqual({ notas: notes }))
  })

  test('la barra cambia el tipo de bloque e inserta tablas', async () => {
    const user = userEvent.setup()
    let submitted: Values | null = null
    render(<NotesForm defaultNotes="Revisar bomba" onSubmitted={values => (submitted = values)} />)
    await screen.findByRole('textbox', { name: 'Notas' })

    await user.click(screen.getByRole('button', { name: 'Tipo de bloque: Texto' }))
    await user.click(await screen.findByRole('menuitemradio', { name: 'Título 4' }))
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(submitted).toEqual({ notas: '#### Revisar bomba' }))

    await user.click(screen.getByRole('button', { name: 'Tabla' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Insertar tabla' }))
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(submitted?.notas).toContain('| --- | --- | --- |'))
  })
})
