import type { AdminRoleRow } from '@shared/schemas/admin/roles.schema'

/** Permisos que tendrá cada rol al guardar. Solo incluye los roles que difieren de lo guardado. */
export type PermissionDraft = Record<string, string[]>

function isSameSet(a: string[], b: string[]) {
  return a.length === b.length && a.every(code => b.includes(code))
}

export function togglePermission(draft: PermissionDraft, role: AdminRoleRow, code: string): PermissionDraft {
  const current = draft[role.id] ?? role.permissions
  const next = current.includes(code) ? current.filter(item => item !== code) : [...current, code]
  const { [role.id]: _previous, ...rest } = draft
  return isSameSet(next, role.permissions) ? rest : { ...rest, [role.id]: next }
}

export function countChanges(draft: PermissionDraft, roles: AdminRoleRow[]) {
  return roles.reduce((total, role) => {
    const next = draft[role.id]
    if (!next) return total
    return (
      total + next.filter(code => !role.permissions.includes(code)).length + role.permissions.filter(code => !next.includes(code)).length
    )
  }, 0)
}
