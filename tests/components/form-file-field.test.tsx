import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Dialog } from 'react-aria-components'
import { z } from 'zod'
import { AppForm } from '@/shared/ui/form/app-form'
import type { FileAttachment } from '@/shared/ui/form/file-attachment-list'
import { FormFileField } from '@/shared/ui/form/form-file-field'
import { FormSubmitButton } from '@/shared/ui/form/form-submit-button'
import { FormTextField } from '@/shared/ui/form/form-text-field'

const optionalSchema = z.object({
  archivos: z.array(z.instanceof(File)).optional(),
  titulo: z.string().min(1, 'Completa el título.'),
})
const requiredSchema = optionalSchema.superRefine((values, context) => {
  if (!values.archivos?.length) {
    context.addIssue({ code: 'custom', message: 'Adjunta al menos un archivo.', path: ['archivos'] })
  }
})
type Values = z.infer<typeof optionalSchema>

function FileForm({
  initialFiles,
  existingFiles,
  maxFiles,
  description,
  onSubmitted = () => {},
  required = false,
}: {
  initialFiles?: File[]
  existingFiles?: readonly FileAttachment[]
  maxFiles?: number
  description?: string
  onSubmitted?: (values: Values) => void
  required?: boolean
}) {
  return (
    <AppForm<Values>
      defaultValues={{ archivos: initialFiles, titulo: 'Informe' }}
      schema={required ? requiredSchema : optionalSchema}
      submitAction={values => {
        onSubmitted(values)
        return { status: 'success', data: {} }
      }}
    >
      {({ form }) => (
        <>
          <FormFileField<Values>
            accept={['text/plain']}
            description={description}
            existingFiles={existingFiles}
            label="Archivos"
            maxFiles={maxFiles}
            multiple
            name="archivos"
          />
          <FormTextField<Values> label="Título" name="titulo" />
          {required ? (
            <button onClick={() => void form.trigger('archivos')} type="button">
              Validar adjunto
            </button>
          ) : null}
          <FormSubmitButton>Guardar</FormSubmitButton>
        </>
      )}
    </AppForm>
  )
}

function selectFiles(container: HTMLElement, files: File[]) {
  const input = container.querySelector('input[type="file"]')
  expect(input).not.toBeNull()
  fireEvent.change(input as HTMLInputElement, { target: { files } })
}

const rejectedFileMessage = '«script.exe» no es de un tipo permitido.'

describe('FormFileField', () => {
  test('conserva los archivos permitidos, muestra el rechazo sin invalidar y mantiene el aviso al revalidar otro campo', async () => {
    const user = userEvent.setup()
    const allowed = new File(['texto'], 'nota.txt', { type: 'text/plain' })
    const rejected = new File(['binario'], 'script.exe', { type: 'application/octet-stream' })
    let submitted: Values | null = null
    const { container } = render(<FileForm onSubmitted={values => (submitted = values)} />)

    selectFiles(container, [allowed, rejected])

    expect(await screen.findByText(rejectedFileMessage)).toBeInTheDocument()
    expect(screen.getByRole('list').querySelectorAll('li')).toHaveLength(1)
    expect(screen.getByText('nota.txt')).toBeInTheDocument()
    expect(screen.queryByText('script.exe')).toBeNull()

    const title = screen.getByLabelText('Título')
    await user.clear(title)
    await user.type(title, 'Reporte')

    await waitFor(() => {
      expect(screen.getByText(rejectedFileMessage)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Guardar' })).not.toBeDisabled()
    })
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(submitted).toEqual({ archivos: [allowed], titulo: 'Reporte' }))
  })

  test('un rechazo en un adjunto opcional no bloquea Guardar ni se incluye en el envío', async () => {
    const rejected = new File(['binario'], 'script.exe', { type: 'application/octet-stream' })
    let submitted: Values | null = null
    const { container } = render(<FileForm onSubmitted={values => (submitted = values)} />)
    const submitButton = screen.getByRole('button', { name: 'Guardar' })

    await waitFor(() => expect(submitButton).not.toBeDisabled())
    selectFiles(container, [rejected])

    expect(await screen.findByText(rejectedFileMessage)).toBeInTheDocument()
    await waitFor(() => expect(submitButton).not.toBeDisabled())
    await userEvent.setup().click(submitButton)

    await waitFor(() => expect(submitted).toEqual({ archivos: undefined, titulo: 'Informe' }))
  })

  test('un rechazo no satisface el mínimo requerido y una carga válida posterior despeja el aviso', async () => {
    const rejected = new File(['binario'], 'script.exe', { type: 'application/octet-stream' })
    const allowed = new File(['texto'], 'nota.txt', { type: 'text/plain' })
    let submitted: Values | null = null
    const { container } = render(<FileForm onSubmitted={values => (submitted = values)} required />)
    const submitButton = screen.getByRole('button', { name: 'Guardar' })

    expect(submitButton).toBeDisabled()
    selectFiles(container, [rejected])

    expect(await screen.findByText(rejectedFileMessage)).toBeInTheDocument()
    expect(submitButton).toBeDisabled()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Validar adjunto' }))
    expect(await screen.findByText('Adjunta al menos un archivo.')).toBeInTheDocument()

    selectFiles(container, [allowed])

    await waitFor(() => {
      expect(screen.queryByText(rejectedFileMessage)).toBeNull()
      expect(submitButton).not.toBeDisabled()
    })
    await userEvent.setup().click(submitButton)
    await waitFor(() => expect(submitted).toEqual({ archivos: [allowed], titulo: 'Informe' }))
  })

  test('al quitar el último archivo requerido dentro de un diálogo muestra el error y permite corregirlo', async () => {
    const user = userEvent.setup()
    const initial = new File(['texto'], 'nota.txt', { type: 'text/plain' })
    const replacement = new File(['nuevo texto'], 'reemplazo.txt', { type: 'text/plain' })
    let submitted: Values | null = null
    const { container } = render(
      <Dialog aria-label="Adjuntar documentos">
        <FileForm
          description="Selecciona uno o más archivos de texto."
          initialFiles={[initial]}
          onSubmitted={values => (submitted = values)}
          required
        />
      </Dialog>
    )
    const dialog = screen.getByRole('dialog', { name: 'Adjuntar documentos' })
    const submitButton = screen.getByRole('button', { name: 'Guardar' })

    await waitFor(() => expect(submitButton).not.toBeDisabled())
    await user.click(screen.getByRole('button', { name: 'Quitar nota.txt' }))

    expect(await screen.findByText('Adjunta al menos un archivo.')).toBeInTheDocument()
    expect(submitButton).toBeDisabled()
    expect(dialog).toBeInTheDocument()

    selectFiles(container, [replacement])
    expect(await screen.findByText('reemplazo.txt')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.queryByText('Adjunta al menos un archivo.')).toBeNull()
      expect(submitButton).not.toBeDisabled()
    })
    expect(dialog).not.toHaveAccessibleDescription('Selecciona uno o más archivos de texto.')
    await user.click(submitButton)
    await waitFor(() => expect(submitted).toEqual({ archivos: [replacement], titulo: 'Informe' }))
  })

  test('limita el total cuando una selección nueva rebasa maxFiles y avisa del límite', async () => {
    const existing = new File(['existente'], 'existente.txt', { type: 'text/plain' })
    const firstNew = new File(['uno'], 'uno.txt', { type: 'text/plain' })
    const secondNew = new File(['dos'], 'dos.txt', { type: 'text/plain' })
    const { container } = render(<FileForm initialFiles={[existing]} maxFiles={2} />)

    selectFiles(container, [firstNew, secondNew])

    await waitFor(() => {
      expect(screen.getByRole('list').querySelectorAll('li')).toHaveLength(2)
      expect(screen.getByText('Solo se permiten 2 archivos.')).toBeInTheDocument()
    })
  })

  test('muestra archivos guardados fuera del valor del formulario y conserva el guardado al quitar una selección local', async () => {
    const user = userEvent.setup()
    const downloadSaved = mock(() => {})
    const removeSaved = mock(() => {})
    const savedFile: FileAttachment = {
      id: 'saved-report',
      name: 'informe-guardado.pdf',
      onDownload: downloadSaved,
      onRemove: removeSaved,
      type: 'application/pdf',
    }
    let submitted: Values | null = null
    const { container } = render(<FileForm existingFiles={[savedFile]} onSubmitted={values => (submitted = values)} />)
    const savedDownload = screen.getByRole('button', { name: 'Descargar informe-guardado.pdf' })
    const fileInput = container.querySelector('input[type="file"]')

    expect(screen.getByRole('list').querySelectorAll('li')).toHaveLength(1)
    expect(fileInput?.parentElement?.nextElementSibling).toBe(screen.getByRole('list'))
    expect(screen.getByText('informe-guardado.pdf')).toBeInTheDocument()
    expect(submitted).toBeNull()

    const replacement = new File(['nuevo'], 'reemplazo.txt', { type: 'text/plain' })
    selectFiles(container, [replacement])

    expect(await screen.findByText('reemplazo.txt')).toBeInTheDocument()
    expect(screen.getByRole('list').querySelectorAll('li')).toHaveLength(2)
    expect(screen.getByRole('list').querySelectorAll('li')[0]).toHaveTextContent('informe-guardado.pdf')
    expect(screen.getByRole('list').querySelectorAll('li')[1]).toHaveTextContent('reemplazo.txt')
    expect(submitted).toBeNull()
    await user.click(savedDownload)
    expect(downloadSaved).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Quitar reemplazo.txt' }))
    expect(screen.getByRole('list').querySelectorAll('li')).toHaveLength(1)
    expect(screen.getByText('informe-guardado.pdf')).toBeInTheDocument()
    expect(screen.queryByText('reemplazo.txt')).toBeNull()
    expect(removeSaved).not.toHaveBeenCalled()

    selectFiles(container, [replacement])
    expect(await screen.findByText('reemplazo.txt')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(submitted).toEqual({ archivos: [replacement], titulo: 'Informe' }))
    expect(removeSaved).not.toHaveBeenCalled()
  })
})
