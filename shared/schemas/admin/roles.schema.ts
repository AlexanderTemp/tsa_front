import { z } from 'zod'
import { appRoles } from '../../core/roles'
import { createTableDescriptorSchema } from '../core/table.schema'
import { roleFormSchema } from './role-form.schema'

/** Rol del backend NBase que siempre tiene todos los permisos y no admite cambios en ellos. */
export const administratorRoleCode = appRoles.administrator

export const adminRoleSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  isSystem: z.boolean(),
  isActive: z.boolean(),
  permissions: z.array(z.string()),
  userCount: z.number(),
  createdAt: z.string(),
})

export type AdminRoleRow = z.infer<typeof adminRoleSchema>

export const permissionSchema = z.object({ code: z.string(), description: z.string() })

export type Permission = z.infer<typeof permissionSchema>

export type PermissionMatrix = { permissions: Permission[]; roles: AdminRoleRow[] }

export const loadRolesSchema = createTableDescriptorSchema()

const permissionCodesSchema = z.array(z.string().max(100))

export const saveRoleSchema = roleFormSchema.and(z.object({ id: z.uuid().optional() }))
export const roleIdSchema = z.object({ id: z.uuid() })
export const setRoleActiveSchema = roleIdSchema.extend({ isActive: z.boolean() })
export const setRolePermissionsSchema = roleIdSchema.extend({ permissions: permissionCodesSchema })

export type LoadRolesInput = z.infer<typeof loadRolesSchema>
export type SaveRoleInput = z.infer<typeof saveRoleSchema>
export type RoleIdInput = z.infer<typeof roleIdSchema>
