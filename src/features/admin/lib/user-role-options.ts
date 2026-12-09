import type { AdminUserRow, UserOptions } from '@shared/schemas/admin/users.schema'
import { loadUserOptionsAction } from './admin.actions'

export async function loadUserOptions() {
  const result = await loadUserOptionsAction()
  if (result.status === 'error') throw new Error(result.message ?? 'No se pudieron cargar los roles.')
  return result.data
}

export function toUserFormOptions({ roles }: UserOptions) {
  return { roleIds: roles.map(role => ({ id: role.id, value: role.id, label: role.name, description: role.code })) }
}

export function mapRecord({ roles }: Pick<AdminUserRow, 'roles'>) {
  return { roleIds: roles.map(role => role.id) }
}

/** @public */
export default async function loadUserFormOptions() {
  return toUserFormOptions(await loadUserOptions())
}
