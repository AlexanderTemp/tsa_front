import { defineProtectedActionContract } from '../core/action-contract'
import type { TableResult } from '../core/types/table.types'
import type { AuditEventRow } from '../schemas/admin/audit.schema'
import { loadAuditEventsSchema } from '../schemas/admin/audit.schema'
import type { AdminParameterRow } from '../schemas/admin/parameters.schema'
import { loadParametersSchema, saveParameterSchema, setParameterActiveSchema } from '../schemas/admin/parameters.schema'
import type { AdminRoleRow, Permission, PermissionMatrix, RoleIdInput } from '../schemas/admin/roles.schema'
import { loadRolesSchema, roleIdSchema, saveRoleSchema, setRoleActiveSchema, setRolePermissionsSchema } from '../schemas/admin/roles.schema'
import type { AdminUserRow, UserIdInput, UserOptions } from '../schemas/admin/users.schema'
import { loadUsersSchema, saveUserSchema, setUserActiveSchema, userIdSchema } from '../schemas/admin/users.schema'

type Payload<Data> = { data: Data }

const adminActionContracts = {
  loadUsers: defineProtectedActionContract<Payload<TableResult<AdminUserRow>>>()({
    name: 'admin.loadUsers',
    inputSchema: loadUsersSchema,
    permissions: ['users:read'],
  }),
  loadUserOptions: defineProtectedActionContract<Payload<UserOptions>>()({ name: 'admin.loadUserOptions', permissions: ['users:read'] }),
  // Al editar, el servicio lee el usuario antes de actualizarlo, y el backend exige `users:read` para esa lectura.
  saveUser: defineProtectedActionContract<Payload<AdminUserRow>>()({
    name: 'admin.saveUser',
    inputSchema: saveUserSchema,
    permissions: ['users:read', 'users:manage'],
  }),
  setUserActive: defineProtectedActionContract<Payload<AdminUserRow>>()({
    name: 'admin.setUserActive',
    inputSchema: setUserActiveSchema,
    permissions: ['users:manage'],
  }),
  unlockUser: defineProtectedActionContract<Payload<AdminUserRow>>()({
    name: 'admin.unlockUser',
    inputSchema: userIdSchema,
    permissions: ['users:manage'],
  }),
  deleteUser: defineProtectedActionContract<Payload<UserIdInput>>()({
    name: 'admin.deleteUser',
    inputSchema: userIdSchema,
    permissions: ['users:manage'],
  }),
  loadRoles: defineProtectedActionContract<Payload<TableResult<AdminRoleRow>>>()({
    name: 'admin.loadRoles',
    inputSchema: loadRolesSchema,
    permissions: ['roles:read'],
  }),
  loadPermissions: defineProtectedActionContract<Payload<Permission[]>>()({ name: 'admin.loadPermissions', permissions: ['roles:read'] }),
  loadPermissionMatrix: defineProtectedActionContract<Payload<PermissionMatrix>>()({
    name: 'admin.loadPermissionMatrix',
    permissions: ['roles:read'],
  }),
  saveRole: defineProtectedActionContract<Payload<AdminRoleRow>>()({
    name: 'admin.saveRole',
    inputSchema: saveRoleSchema,
    permissions: ['roles:manage'],
  }),
  setRoleActive: defineProtectedActionContract<Payload<AdminRoleRow>>()({
    name: 'admin.setRoleActive',
    inputSchema: setRoleActiveSchema,
    permissions: ['roles:manage'],
  }),
  setRolePermissions: defineProtectedActionContract<Payload<AdminRoleRow>>()({
    name: 'admin.setRolePermissions',
    inputSchema: setRolePermissionsSchema,
    permissions: ['roles:manage'],
  }),
  deleteRole: defineProtectedActionContract<Payload<RoleIdInput>>()({
    name: 'admin.deleteRole',
    inputSchema: roleIdSchema,
    permissions: ['roles:manage'],
  }),
  loadParameters: defineProtectedActionContract<Payload<TableResult<AdminParameterRow>>>()({
    name: 'admin.loadParameters',
    inputSchema: loadParametersSchema,
    permissions: ['parameters:manage'],
  }),
  saveParameter: defineProtectedActionContract<Payload<AdminParameterRow>>()({
    name: 'admin.saveParameter',
    inputSchema: saveParameterSchema,
    permissions: ['parameters:manage'],
  }),
  setParameterActive: defineProtectedActionContract<Payload<AdminParameterRow>>()({
    name: 'admin.setParameterActive',
    inputSchema: setParameterActiveSchema,
    permissions: ['parameters:manage'],
  }),
  loadAuditEvents: defineProtectedActionContract<Payload<TableResult<AuditEventRow>>>()({
    name: 'admin.loadAuditEvents',
    inputSchema: loadAuditEventsSchema,
    permissions: ['audit:read'],
  }),
} as const

export { adminActionContracts }
export default adminActionContracts
