import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Dialog } from 'react-aria-components'
import { z } from 'zod'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormInputOTP } from '@/shared/ui/form/form-input-otp'
import { FormSlider } from '@/shared/ui/form/form-slider'
import { FormSubmitButton } from '@/shared/ui/form/form-submit-button'

const schema = z.object({ value: z.union([z.string(), z.number()]) })
type Values = z.infer<typeof schema>

function CustomFieldDialog({ field }: { field: 'otp' | 'slider' }) {
  const isOtp = field === 'otp'
  const label = isOtp ? 'Código' : 'Intensidad'
  const description = isOtp ? 'Código de cuatro dígitos.' : 'Nivel entre cero y cien.'

  return (
    <Dialog aria-label={`Editar ${label.toLowerCase()}`}>
      <AppForm<Values> defaultValues={{ value: isOtp ? '1234' : 50 }} schema={schema} submitAction={() => ({ status: 'success' })}>
        {({ form }) => (
          <>
            {isOtp ? (
              <FormInputOTP<Values> description={description} label={label} length={4} name="value" />
            ) : (
              <FormSlider<Values> description={description} label={label} name="value" />
            )}
            <button onClick={() => form.setError('value', { type: 'server', message: 'El valor requiere revisión.' })} type="button">
              Mostrar error de servidor
            </button>
            <FormSubmitButton>Guardar</FormSubmitButton>
          </>
        )}
      </AppForm>
    </Dialog>
  )
}

describe('errores de campos personalizados dentro de un diálogo', () => {
  for (const field of ['otp', 'slider'] as const) {
    test(`muestra el error de ${field} sin reemplazar la descripción del diálogo`, async () => {
      const user = userEvent.setup()
      const description = field === 'otp' ? 'Código de cuatro dígitos.' : 'Nivel entre cero y cien.'
      const label = field === 'otp' ? 'código' : 'intensidad'
      render(<CustomFieldDialog field={field} />)
      const dialog = screen.getByRole('dialog', { name: `Editar ${label}` })

      await user.click(screen.getByRole('button', { name: 'Mostrar error de servidor' }))

      expect(await screen.findByText('El valor requiere revisión.')).toBeInTheDocument()
      expect(dialog).toBeInTheDocument()
      expect(dialog).not.toHaveAccessibleDescription(description)
    })
  }
})
