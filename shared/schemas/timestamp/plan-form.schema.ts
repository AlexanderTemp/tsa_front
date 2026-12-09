// Generado por el editor de formularios a partir de src/features/timestamp/forms/plan.form.json.
// Para modificarlo, editar el spec y regenerar; las ediciones manuales se sobrescriben.

import { z } from 'zod'

export const planFormSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Completa este campo.')
    .refine(value => /^[A-Z0-9][A-Z0-9_-]{0,49}$/.test(value), 'Debe contener solo mayúsculas, dígitos, "_" o "-".'),
  name: z.string().trim().min(1, 'Completa este campo.').max(100, 'Usa como máximo 100 caracteres.'),
  description: z.string().trim().max(255, 'Usa como máximo 255 caracteres.'),
  monthlyQuota: z
    .number()
    .min(0, 'El valor mínimo es 0.')
    .nullable()
    .refine((value): boolean => value !== null, 'Ingresa un número.'),
  ratePerMinute: z
    .number()
    .min(0, 'El valor mínimo es 0.')
    .nullable()
    .refine((value): boolean => value !== null, 'Ingresa un número.'),
  durationMonths: z
    .number()
    .min(1, 'El valor mínimo es 1.')
    .max(60, 'El valor máximo es 60.')
    .nullable()
    .refine((value): boolean => value !== null, 'Ingresa un número.'),
})

export type PlanFormInput = z.infer<typeof planFormSchema>

export const planFormDefaults: PlanFormInput = {
  code: '',
  name: '',
  description: '',
  monthlyQuota: null,
  ratePerMinute: null,
  durationMonths: null,
}

/**
 * Representación JSON del formulario para el backend.
 * @public
 */
export type PlanFormRecord = PlanFormInput

/**
 * Convierte un registro del backend en valores del formulario.
 * @public
 */
export function toPlanFormValues(record: Partial<PlanFormRecord>): PlanFormInput {
  return {
    ...planFormDefaults,
    ...record,
  }
}

/**
 * Convierte los valores del formulario en un registro para el backend.
 * @public
 */
export function toPlanFormPayload(values: PlanFormInput): PlanFormRecord {
  return values
}
