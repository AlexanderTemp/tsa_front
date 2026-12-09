import type { ZodType } from 'zod'

export async function validateSchema<Input>(value: unknown, schema: ZodType<Input>) {
  return schema.parseAsync(value)
}
