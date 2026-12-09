import { z } from 'zod'

/** Entrada de la action: parámetros de `POST /timestamp/subscriptions/{id}/cancel` en el contrato de NBase. */
export const cancelSubscriptionSchema = z.object({
  id: z.uuid(),
})

/** Respuesta de `POST /timestamp/subscriptions/{id}/cancel` (`TimestampSubscriptionResponseDto`). */
export const cancelSubscriptionResultSchema = z.object({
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

export type CancelSubscriptionResult = z.infer<typeof cancelSubscriptionResultSchema>
