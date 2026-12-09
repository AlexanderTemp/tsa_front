import { createServerAction } from '@/shared/lib/client-action'
import { createTableFetchAction, createTableMutationAction } from '@/shared/lib/table-action'

export const loadUsersTableAction = createTableFetchAction('admin.loadUsers')
export const loadUserOptionsAction = createServerAction('admin.loadUserOptions', { retries: 1 })
export const saveUserAction = createTableMutationAction('admin.saveUser', loadUsersTableAction)
export const setUserActiveAction = createTableMutationAction('admin.setUserActive', loadUsersTableAction)
export const unlockUserAction = createTableMutationAction('admin.unlockUser', loadUsersTableAction)
export const deleteUserAction = createTableMutationAction('admin.deleteUser', loadUsersTableAction)

export const loadRolesTableAction = createTableFetchAction('admin.loadRoles')
export const loadPermissionsAction = createServerAction('admin.loadPermissions', { retries: 1 })
export const loadPermissionMatrixAction = createServerAction('admin.loadPermissionMatrix', { retries: 1 })
// Los cambios de roles afectan las opciones y la columna de roles de la tabla de usuarios.
export const saveRoleAction = createTableMutationAction('admin.saveRole', loadRolesTableAction, loadUsersTableAction)
export const setRoleActiveAction = createTableMutationAction('admin.setRoleActive', loadRolesTableAction, loadUsersTableAction)
export const setRolePermissionsAction = createTableMutationAction('admin.setRolePermissions', loadRolesTableAction)
export const deleteRoleAction = createTableMutationAction('admin.deleteRole', loadRolesTableAction)

export const loadParametersTableAction = createTableFetchAction('admin.loadParameters')
export const saveParameterAction = createTableMutationAction('admin.saveParameter', loadParametersTableAction)
export const setParameterActiveAction = createTableMutationAction('admin.setParameterActive', loadParametersTableAction)

export const loadAuditEventsTableAction = createTableFetchAction('admin.loadAuditEvents')
