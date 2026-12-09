import { z } from 'zod'

/** Entrada de la action: parámetros y cuerpo de `POST /timestamp/subscriptions/{id}/signature` en el contrato de NBase. */
export const registerSignedContractSchema = z.object({
  id: z.uuid(),
  pdfBase64: z.string(),
})

/** Respuesta de `POST /timestamp/subscriptions/{id}/signature` (`TimestampApiKeyResponseDto`). */
export const registerSignedContractResultSchema = z.object({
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

export type RegisterSignedContractResult = z.infer<typeof registerSignedContractResultSchema>
