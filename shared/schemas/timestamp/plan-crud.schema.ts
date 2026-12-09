import { z } from 'zod'

import { createTableDescriptorSchema } from '../core/table.schema'
import { planFormSchema } from './plan-form.schema'

/** Fila del listado de GET /timestamp/plans (`TimestampPlanResponseDto`): el BFF la valida con el contrato. */
export const planRowSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  monthlyQuota: z.number(),
  ratePerMinute: z.number(),
  durationMonths: z.number(),
  isActive: z.boolean(),
})

/** Valores del formulario más el id del registro cuando se edita. */
export const savePlanSchema = planFormSchema.and(z.object({ id: z.string().optional() }))
/** Descriptor de la tabla con el filtro de estado. */
export const loadPlanSchema = createTableDescriptorSchema(z.object({ isActive: z.boolean().optional() }))
export const setPlanActiveSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
})

export type PlanRow = z.infer<typeof planRowSchema>
export type SavePlanInput = z.infer<typeof savePlanSchema>
export type LoadPlanInput = z.infer<typeof loadPlanSchema>
