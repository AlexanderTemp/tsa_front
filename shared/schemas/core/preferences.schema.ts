import { z } from 'zod'

const preferencesMaxBytes = 16 * 1024

/** La estructura la valida el store del cliente al leerla; aquí solo se exige el límite de tamaño del backend. */
export const savePreferencesSchema = z.object({
  data: z
    .record(z.string(), z.unknown())
    .refine(value => new TextEncoder().encode(JSON.stringify(value)).length <= preferencesMaxBytes, 'Las preferencias superan 16 KB.'),
})

export const storedPreferencesDocumentSchema = z.object({
  data: z.record(z.string(), z.unknown()),
  updatedAt: z.string().nullable(),
})

export type StoredPreferencesDocument = z.infer<typeof storedPreferencesDocumentSchema>
