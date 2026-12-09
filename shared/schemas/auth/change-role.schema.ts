import { z } from 'zod'

export const changeRoleSchema = z.object({
  roleId: z.uuid('El rol es requerido'),
})
