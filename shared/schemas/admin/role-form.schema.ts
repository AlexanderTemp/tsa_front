// Generado por el editor de formularios a partir de src/features/admin/forms/role.form.json.
// Para modificarlo, editar el spec y regenerar; las ediciones manuales se sobrescriben.

import { z } from 'zod'

export const roleFormSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, 'Completa este campo.')
    .max(50, 'Usa como máximo 50 caracteres.')
    .refine(value => /^[A-Z][A-Z0-9_]{1,49}$/.test(value), 'Usa de 2 a 50 mayúsculas, dígitos o guiones bajos, empezando por una letra.')
    .optional(),
  name: z.string().trim().min(1, 'Completa este campo.').max(100, 'Usa como máximo 100 caracteres.'),
  description: z.string().trim().max(255, 'Usa como máximo 255 caracteres.'),
  permissions: z.array(z.string().max(100, 'Usa como máximo 100 caracteres.')).optional(),
})

export type RoleFormInput = z.infer<typeof roleFormSchema>

export const roleFormDefaults: RoleFormInput = {
  code: '',
  name: '',
  description: '',
  permissions: [],
}

/** Representación JSON del formulario para el backend. */
export type RoleFormRecord = RoleFormInput

/** Convierte un registro del backend en valores del formulario. */
export function toRoleFormValues(record: Partial<RoleFormRecord>): RoleFormInput {
  return {
    ...roleFormDefaults,
    ...record,
  }
}

/** Convierte los valores del formulario en un registro para el backend. */
export function toRoleFormPayload(values: RoleFormInput): RoleFormRecord {
  return values
}
