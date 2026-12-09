import { z } from 'zod'

const maxStructuredFieldLength = 12_000

const structuredLogFieldSchema = z.record(z.string().max(100), z.unknown()).refine(value => {
  return JSON.stringify(value).length <= maxStructuredFieldLength
}, 'El campo estructurado del log es demasiado grande.')

const logEntrySchema = z.object({
  count: z.number().int().min(1).max(100_000),
  firstSeenAt: z.string().max(40),
  lastSeenAt: z.string().max(40),
  level: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']),
  message: z.union([z.string().max(8_000), structuredLogFieldSchema]),
  context: structuredLogFieldSchema.optional(),
})

export const logBatchSchema = z.object({
  entries: z.array(logEntrySchema).min(1).max(25),
})
