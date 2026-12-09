import { z } from 'zod'

/** Entrada de la action: parámetros de `GET /timestamp/subscriptions` en el contrato de NBase. */
export const loadSubscriptionsSchema = z.object({
  page: z.number().min(1).optional(),
  limit: z.number().min(1).max(100).optional(),
  status: z.enum(['PENDIENTE_FIRMA', 'ACTIVA', 'SUSPENDIDA', 'CANCELADA']).optional(),
})

/** Respuesta de `GET /timestamp/subscriptions` (`TimestampSubscriptionsListResponseDto`). */
export const loadSubscriptionsResultSchema = z.object({
  items: z.array(
    z.object({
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
  ),
  meta: z.object({ page: z.number(), limit: z.number(), total: z.number(), pageCount: z.number() }),
})

export type LoadSubscriptionsResult = z.infer<typeof loadSubscriptionsResultSchema>
