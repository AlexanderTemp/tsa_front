import { adminActionContracts as contracts } from '../../../shared/contracts/admin.contracts'
import { fetchAuditEvents } from '../../services/admin/audit.service'
import { fetchParameters, saveParameter, setParameterActive } from '../../services/admin/parameters.service'
import {
  deleteRole,
  fetchPermissionMatrix,
  fetchPermissions,
  fetchRoles,
  saveRole,
  setRoleActive,
  setRolePermissions,
} from '../../services/admin/roles.service'
import { deleteUser, fetchUserOptions, fetchUsers, saveUser, setUserActive, unlockUser } from '../../services/admin/users.service'
import { toActionResult } from '../../utils/nbase-client'
import { protectedAction } from '../../utils/server-action.utils'

const loadUsers = protectedAction(contracts.loadUsers, async (input, token) =>
  toActionResult(await fetchUsers(token, input), 'Usuarios cargados.')
)

const loadUserOptions = protectedAction(contracts.loadUserOptions, async (_input, token) =>
  toActionResult(await fetchUserOptions(token), 'Opciones cargadas.')
)

const saveUserAction = protectedAction(contracts.saveUser, async (input, token) =>
  toActionResult(await saveUser(token, input), input.id ? 'Usuario actualizado.' : 'Usuario creado.')
)

const setUserActiveAction = protectedAction(contracts.setUserActive, async (input, token) =>
  toActionResult(await setUserActive(token, input.id, input.isActive), input.isActive ? 'Usuario activado.' : 'Usuario inactivado.')
)

const unlockUserAction = protectedAction(contracts.unlockUser, async (input, token) =>
  toActionResult(await unlockUser(token, input.id), 'Usuario desbloqueado.')
)

const deleteUserAction = protectedAction(contracts.deleteUser, async (input, token) => {
  const result = await deleteUser(token, input.id)
  return toActionResult(result.ok ? { ok: true, value: { id: input.id } } : result, 'Usuario eliminado.')
})

const loadRoles = protectedAction(contracts.loadRoles, async (input, token) =>
  toActionResult(await fetchRoles(token, input), 'Roles cargados.')
)

const loadPermissions = protectedAction(contracts.loadPermissions, async (_input, token) =>
  toActionResult(await fetchPermissions(token), 'Permisos cargados.')
)

const loadPermissionMatrix = protectedAction(contracts.loadPermissionMatrix, async (_input, token) =>
  toActionResult(await fetchPermissionMatrix(token), 'Permisos cargados.')
)

const saveRoleAction = protectedAction(contracts.saveRole, async (input, token) =>
  toActionResult(await saveRole(token, input), input.id ? 'Rol actualizado.' : 'Rol creado.')
)

const setRoleActiveAction = protectedAction(contracts.setRoleActive, async (input, token) =>
  toActionResult(await setRoleActive(token, input.id, input.isActive), input.isActive ? 'Rol activado.' : 'Rol inactivado.')
)

const setRolePermissionsAction = protectedAction(contracts.setRolePermissions, async (input, token) =>
  toActionResult(await setRolePermissions(token, input.id, input.permissions), 'Permisos actualizados.')
)

const deleteRoleAction = protectedAction(contracts.deleteRole, async (input, token) => {
  const result = await deleteRole(token, input.id)
  return toActionResult(result.ok ? { ok: true, value: { id: input.id } } : result, 'Rol eliminado.')
})

const loadParameters = protectedAction(contracts.loadParameters, async (input, token) =>
  toActionResult(await fetchParameters(token, input), 'Paramétricas cargadas.')
)

const saveParameterAction = protectedAction(contracts.saveParameter, async (input, token) =>
  toActionResult(await saveParameter(token, input), input.id ? 'Paramétrica actualizada.' : 'Paramétrica creada.')
)

const setParameterActiveAction = protectedAction(contracts.setParameterActive, async (input, token) =>
  toActionResult(
    await setParameterActive(token, input.id, input.isActive),
    input.isActive ? 'Paramétrica activada.' : 'Paramétrica inactivada.'
  )
)

const loadAuditEvents = protectedAction(contracts.loadAuditEvents, async (input, token) =>
  toActionResult(await fetchAuditEvents(token, input), 'Historial cargado.')
)

const adminServerActions = {
  [contracts.loadUsers.name]: loadUsers,
  [contracts.loadUserOptions.name]: loadUserOptions,
  [contracts.saveUser.name]: saveUserAction,
  [contracts.setUserActive.name]: setUserActiveAction,
  [contracts.unlockUser.name]: unlockUserAction,
  [contracts.deleteUser.name]: deleteUserAction,
  [contracts.loadRoles.name]: loadRoles,
  [contracts.loadPermissions.name]: loadPermissions,
  [contracts.loadPermissionMatrix.name]: loadPermissionMatrix,
  [contracts.saveRole.name]: saveRoleAction,
  [contracts.setRoleActive.name]: setRoleActiveAction,
  [contracts.setRolePermissions.name]: setRolePermissionsAction,
  [contracts.deleteRole.name]: deleteRoleAction,
  [contracts.loadParameters.name]: loadParameters,
  [contracts.saveParameter.name]: saveParameterAction,
  [contracts.setParameterActive.name]: setParameterActiveAction,
  [contracts.loadAuditEvents.name]: loadAuditEvents,
} as const

export default adminServerActions
