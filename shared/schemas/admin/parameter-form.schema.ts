// Generado por el editor de formularios a partir de src/features/admin/forms/parameter.form.json.
// Para modificarlo, editar el spec y regenerar; las ediciones manuales se sobrescriben.

import { z } from 'zod'

export const parameterFormSchema = z.object({
  group: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, 'Completa este campo.')
    .max(50, 'Usa como máximo 50 caracteres.')
    .refine(value => /^[A-Z0-9][A-Z0-9_-]{0,49}$/.test(value), 'Usa hasta 50 mayúsculas, dígitos, "_" o "-".')
    .optional(),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, 'Completa este campo.')
    .max(50, 'Usa como máximo 50 caracteres.')
    .refine(value => /^[A-Z0-9][A-Z0-9_-]{0,49}$/.test(value), 'Usa hasta 50 mayúsculas, dígitos, "_" o "-".')
    .optional(),
  name: z.string().trim().min(1, 'Completa este campo.').max(150, 'Usa como máximo 150 caracteres.'),
  description: z.string().trim().max(255, 'Usa como máximo 255 caracteres.'),
  sortOrder: z.number({ error: 'Ingresa un número.' }).int('Ingresa un número entero.').min(0, 'El valor mínimo es 0.'),
})

export type ParameterFormInput = z.infer<typeof parameterFormSchema>

export const parameterFormDefaults: ParameterFormInput = {
  group: '',
  code: '',
  name: '',
  description: '',
  sortOrder: 0,
}

/** Representación JSON del formulario para el backend. */
export type ParameterFormRecord = ParameterFormInput

/** Convierte un registro del backend en valores del formulario. */
export function toParameterFormValues(record: Partial<ParameterFormRecord>): ParameterFormInput {
  return {
    ...parameterFormDefaults,
    ...record,
  }
}

/** Convierte los valores del formulario en un registro para el backend. */
export function toParameterFormPayload(values: ParameterFormInput): ParameterFormRecord {
  return values
}
