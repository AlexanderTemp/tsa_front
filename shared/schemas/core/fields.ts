import { z } from 'zod'
import {
  EMAIL_INVALID_MESSAGE,
  FORM_REQUIRED_MESSAGE,
  maxLengthMessage,
  PASSWORD_MIN_LENGTH_MESSAGE,
  PASSWORD_MUST_HAVE_LOWER_MESSAGE,
  PASSWORD_MUST_HAVE_NUMBER_MESSAGE,
  PASSWORD_MUST_HAVE_SPECIAL_MESSAGE,
  PASSWORD_MUST_HAVE_UPPER_MESSAGE,
} from '../../messages/common'

export const requiredText = (max: number) => z.string().trim().min(1, FORM_REQUIRED_MESSAGE).max(max, maxLengthMessage(max))

/** @public */
export const optionalText = (max: number) => z.string().trim().max(max, maxLengthMessage(max))

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, FORM_REQUIRED_MESSAGE)
  .max(255, maxLengthMessage(255))
  .pipe(z.email(EMAIL_INVALID_MESSAGE))

// Las reglas replican las del backend.
const passwordRules: Array<[(value: string) => boolean, string]> = [
  [value => value.length >= 8, PASSWORD_MIN_LENGTH_MESSAGE],
  [value => /[A-Z]/.test(value), PASSWORD_MUST_HAVE_UPPER_MESSAGE],
  [value => /[a-z]/.test(value), PASSWORD_MUST_HAVE_LOWER_MESSAGE],
  [value => /\d/.test(value), PASSWORD_MUST_HAVE_NUMBER_MESSAGE],
  [value => /[^A-Za-z0-9]/.test(value), PASSWORD_MUST_HAVE_SPECIAL_MESSAGE],
]

function password({ isOptional }: { isOptional: boolean }) {
  const base = isOptional ? z.string() : z.string().min(1, FORM_REQUIRED_MESSAGE)

  // Una contraseña vacía no recibe los mensajes de las reglas: la obligatoriedad la resuelve `min(1)`.
  return passwordRules.reduce(
    (schema, [isValid, message]) => schema.refine(value => value === '' || isValid(value), message),
    base.max(128, maxLengthMessage(128))
  )
}

export const passwordField = password({ isOptional: false })

export const optionalPasswordField = password({ isOptional: true })
