import { z } from 'zod'
import { createTableDescriptorSchema } from '../core/table.schema'
import { userFormSchema } from './user-form.schema'

const roleSummarySchema = z.object({ id: z.string(), code: z.string(), name: z.string() })

const userGenders = ['FEMENINO', 'MASCULINO', 'OTRO'] as const

export const adminUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  givenNames: z.string().nullable(),
  firstSurname: z.string().nullable(),
  secondSurname: z.string().nullable(),
  documentType: z.string().nullable(),
  documentNumber: z.string().nullable(),
  birthDate: z.string().nullable(),
  phone: z.string().nullable(),
  gender: z.enum(userGenders).nullable(),
  ciudadaniaLinked: z.boolean(),
  hasPassword: z.boolean(),
  isActive: z.boolean(),
  lockedUntil: z.string().nullable(),
  roles: z.array(roleSummarySchema),
  createdAt: z.string(),
})

export type AdminUserRow = z.infer<typeof adminUserSchema>

const userOptionsSchema = z.object({
  roles: z.array(roleSummarySchema),
})

export type UserOptions = z.infer<typeof userOptionsSchema>

export const loadUsersSchema = createTableDescriptorSchema(
  z.object({
    isActive: z.boolean().optional(),
    role: z.string().max(50).optional(),
  })
)

export const saveUserSchema = userFormSchema.and(z.object({ id: z.uuid().optional() }))
export const userIdSchema = z.object({ id: z.uuid() })
export const setUserActiveSchema = userIdSchema.extend({ isActive: z.boolean() })

export type LoadUsersInput = z.infer<typeof loadUsersSchema>
export type SaveUserInput = z.infer<typeof saveUserSchema>
export type UserIdInput = z.infer<typeof userIdSchema>
