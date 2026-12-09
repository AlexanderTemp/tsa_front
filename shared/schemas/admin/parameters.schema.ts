import { z } from 'zod'
import { createTableDescriptorSchema } from '../core/table.schema'
import { parameterFormSchema } from './parameter-form.schema'

export const adminParameterSchema = z.object({
  id: z.string(),
  group: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  sortOrder: z.number(),
  isActive: z.boolean(),
  createdAt: z.string(),
})

export type AdminParameterRow = z.infer<typeof adminParameterSchema>

export const loadParametersSchema = createTableDescriptorSchema(
  z.object({
    group: z.string().max(50).optional(),
    isActive: z.boolean().optional(),
  })
)

export const saveParameterSchema = parameterFormSchema.and(z.object({ id: z.uuid().optional() }))
export const setParameterActiveSchema = z.object({ id: z.uuid(), isActive: z.boolean() })

export type LoadParametersInput = z.infer<typeof loadParametersSchema>
export type SaveParameterInput = z.infer<typeof saveParameterSchema>
