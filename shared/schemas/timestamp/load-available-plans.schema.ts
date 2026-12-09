import { z } from 'zod'

/** Entrada de la action: parámetros de `GET /timestamp/plans/available` en el contrato de NBase. */
export const loadAvailablePlansSchema = z.object({})

/** Elemento de la respuesta de `GET /timestamp/plans/available` (`TimestampPlanResponseDto[]`). */
export const loadAvailablePlansResultItemSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  monthlyQuota: z.number(),
  ratePerMinute: z.number(),
  durationMonths: z.number(),
  isActive: z.boolean(),
})

const loadAvailablePlansResultSchema = z.array(loadAvailablePlansResultItemSchema)

export type LoadAvailablePlansResult = z.infer<typeof loadAvailablePlansResultSchema>
