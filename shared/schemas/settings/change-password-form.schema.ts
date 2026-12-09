// Generado por el editor de formularios a partir de src/features/settings/forms/change-password.form.json.
// Para modificarlo, editar el spec y regenerar; las ediciones manuales se sobrescriben.

import { z } from 'zod'
import { passwordField } from '../core/fields'
import { whenFieldsValid } from '../core/form-rules'

export const changePasswordFormSchema = z
  .object({
    oldPassword: z.string().min(1, 'Ingresa tu contraseña actual.'),
    newPassword: passwordField,
    confirmPassword: z.string().min(1, 'Repite la nueva contraseña.'),
  })
  .refine(values => values.newPassword === values.confirmPassword, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirmPassword'],
    when: whenFieldsValid('newPassword', 'confirmPassword'),
  })

export type ChangePasswordFormInput = z.infer<typeof changePasswordFormSchema>

export const changePasswordFormDefaults: ChangePasswordFormInput = {
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
}

/** Representación JSON del formulario para el backend. */
export type ChangePasswordFormRecord = ChangePasswordFormInput

/** Convierte un registro del backend en valores del formulario. */
export function toChangePasswordFormValues(record: Partial<ChangePasswordFormRecord>): ChangePasswordFormInput {
  return {
    ...changePasswordFormDefaults,
    ...record,
  }
}

/** Convierte los valores del formulario en un registro para el backend. */
export function toChangePasswordFormPayload(values: ChangePasswordFormInput): ChangePasswordFormRecord {
  return values
}
