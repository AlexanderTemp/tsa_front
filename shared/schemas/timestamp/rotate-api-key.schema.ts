import { z } from 'zod'

/** Entrada de la action: parámetros de `POST /timestamp/subscriptions/{id}/api-key` en el contrato de NBase. */
export const rotateApiKeySchema = z.object({
  id: z.uuid(),
})

/** Respuesta de `POST /timestamp/subscriptions/{id}/api-key` (`TimestampApiKeyResponseDto`). */
export const rotateApiKeyResultSchema = z.object({
  subscription: z.object({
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
  }),
  apiKey: z.string(),
})

export type RotateApiKeyResult = z.infer<typeof rotateApiKeyResultSchema>
