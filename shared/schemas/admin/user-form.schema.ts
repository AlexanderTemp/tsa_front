// Generado por el editor de formularios a partir de src/features/admin/forms/user.form.json.
// Para modificarlo, editar el spec y regenerar; las ediciones manuales se sobrescriben.

import { getLocalTimeZone, parseDate, today } from '@internationalized/date'
import { z } from 'zod'
import { dateValueSchema, toIsoDate } from '../core/date.schema'
import { optionalPasswordField } from '../core/fields'
import { whenFieldsValid } from '../core/form-rules'
import { parameterCodeSchema } from '../core/parameter-options.schema'
import { isValidEmail } from '../core/string-formats'

export const userFormSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Completa este campo.')
      .max(255, 'Usa como máximo 255 caracteres.')
      .refine(value => isValidEmail(value), 'Ingresa un correo válido.'),
    password: optionalPasswordField.optional(),
    roleIds: z.array(z.uuid({ error: 'Selecciona una opción válida.' })).min(1, 'Selecciona al menos un rol.'),
    givenNames: z.string().trim().max(100, 'Usa como máximo 100 caracteres.').optional(),
    firstSurname: z.string().trim().max(100, 'Usa como máximo 100 caracteres.').optional(),
    secondSurname: z.string().trim().max(100, 'Usa como máximo 100 caracteres.').optional(),
    documentType: parameterCodeSchema.max(20, 'Usa como máximo 20 caracteres.').nullable(),
    documentNumber: z
      .string()
      .trim()
      .toUpperCase()
      .max(30, 'Usa como máximo 30 caracteres.')
      .refine(value => value === '' || /^[0-9A-Z]+(-[0-9A-Z]+)?$/.test(value), 'Usa el formato 1234567 o 1234567-1A.'),
    birthDate: dateValueSchema
      .nullable()
      .refine(value => value === null || toIsoDate(value) <= toIsoDate(today(getLocalTimeZone())), 'La fecha no puede ser posterior a hoy.')
      .optional(),
    phone: z
      .string()
      .trim()
      .max(20, 'Usa como máximo 20 caracteres.')
      .refine(value => value === '' || /^\+?[0-9 ]{6,19}$/.test(value), 'Usa solo dígitos, espacios y un + inicial (mínimo 6).')
      .optional(),
    gender: z.enum(['FEMENINO', 'MASCULINO', 'OTRO'], { error: 'Selecciona una opción válida.' }).nullable(),
  })
  .refine(values => values.documentType === null || values.documentNumber !== '', {
    message: 'Completa el tipo y el número de documento, o deja ambos vacíos.',
    path: ['documentNumber'],
    when: whenFieldsValid('documentNumber', 'documentType'),
  })
  .refine(values => values.documentNumber === '' || values.documentType !== null, {
    message: 'Completa el tipo y el número de documento, o deja ambos vacíos.',
    path: ['documentType'],
    when: whenFieldsValid('documentType', 'documentNumber'),
  })

export type UserFormInput = z.infer<typeof userFormSchema>

export const userFormDefaults: UserFormInput = {
  email: '',
  password: '',
  roleIds: [],
  givenNames: '',
  firstSurname: '',
  secondSurname: '',
  documentType: null,
  documentNumber: '',
  birthDate: null,
  phone: '',
  gender: null,
}

/** Representación JSON del formulario para el backend. */
export type UserFormRecord = Omit<UserFormInput, 'birthDate'> & {
  birthDate?: string | null
}

/** Convierte un registro del backend en valores del formulario. */
export function toUserFormValues(record: Partial<UserFormRecord>): UserFormInput {
  return {
    ...userFormDefaults,
    ...record,
    birthDate: record.birthDate ? parseDate(record.birthDate.slice(0, 10)) : null,
  }
}

/** Convierte los valores del formulario en un registro para el backend. */
export function toUserFormPayload(values: UserFormInput): UserFormRecord {
  return {
    ...values,
    birthDate: values.birthDate === undefined ? undefined : values.birthDate ? toIsoDate(values.birthDate) : null,
  }
}
