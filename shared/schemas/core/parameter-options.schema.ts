import { z } from 'zod'

export const parameterCodeSchema = z.string().regex(/^[A-Z0-9][A-Z0-9_-]{0,49}$/, 'Selecciona un código válido de paramétricas.')
export const parameterGroupSchema = z.string().trim().toUpperCase().pipe(parameterCodeSchema)
export const loadParameterOptionsSchema = z.object({ group: parameterGroupSchema })
export const parameterGroupOptionSchema = z.object({ group: parameterCodeSchema })

export const parameterOptionSchema = z.object({
  code: parameterCodeSchema,
  name: z.string(),
  description: z.string().nullable(),
})

export type ParameterOption = z.infer<typeof parameterOptionSchema>
export type ParameterGroupOption = z.infer<typeof parameterGroupOptionSchema>
