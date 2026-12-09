import { z } from 'zod'

/** Entrada de la action: parámetros y cuerpo de `PATCH /timestamp/subscriptions/{id}/status` en el contrato de NBase. */
export const changeSubscriptionStatusSchema = z.object({
  id: z.uuid(),
  status: z.enum(['ACTIVA', 'SUSPENDIDA']),
})

/** Respuesta de `PATCH /timestamp/subscriptions/{id}/status` (`TimestampSubscriptionResponseDto`). */
export const changeSubscriptionStatusResultSchema = z.object({
  id: z.uuid(),
  userId: z.uuid(),
  userEmail: z.string(),
  plan: z.object({
    id: z.uuid(),
    code: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    monthlyQuota: z.number(),
    ratePerMinute: z.number(),
    durationMonths: z.number(),
    isActive: z.boolean(),
  }),
  status: z.enum(['PENDIENTE_FIRMA', 'ACTIVA', 'SUSPENDIDA', 'CANCELADA']),
  signedAt: z.iso.datetime({ offset: true }).nullable(),
  startsAt: z.iso.datetime({ offset: true }).nullable(),
  endsAt: z.iso.datetime({ offset: true }).nullable(),
  apiKeyPrefix: z.string().nullable(),
  usedThisMonth: z.number(),
  createdAt: z.iso.datetime({ offset: true }),
})

export type ChangeSubscriptionStatusResult = z.infer<typeof changeSubscriptionStatusResultSchema>
