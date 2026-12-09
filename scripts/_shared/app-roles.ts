import { type AppRoleKey, appRoles } from '../../shared/core/roles'
import { type NbasePermission, nbasePermissions } from '../../shared/generated/nbase-permissions'

export type { AppRoleKey } from '../../shared/core/roles'

const appRoleEntries = Object.entries(appRoles) as [AppRoleKey, string][]

export function parseAppRoleKeys(rawValue: string | true | undefined) {
  if (typeof rawValue !== 'string') {
    return []
  }

  const keys = rawValue
    .split(',')
    .map(value => value.trim())
    .filter(Boolean)
    .map(value => {
      const entry = appRoleEntries.find(([key, role]) => key === value || role === value)
      if (!entry) {
        const availableRoles = appRoleEntries.map(([key, role]) => `${key} (${role})`).join(', ')
        throw new Error(`Rol desconocido: ${value}. Roles disponibles: ${availableRoles}`)
      }

      return entry[0]
    })

  return [...new Set(keys)]
}

export function formatAppRoleReferences(keys: readonly AppRoleKey[]) {
  return `[${keys.map(key => `appRoles.${key}`).join(', ')}]`
}

export function parsePermissions(rawValue: string | true | undefined): NbasePermission[] {
  if (typeof rawValue !== 'string') {
    return []
  }

  const values = rawValue
    .split(',')
    .map(value => value.trim())
    .filter(Boolean)
  const unknown = values.filter(value => !(nbasePermissions as readonly string[]).includes(value))
  if (unknown.length > 0) {
    throw new Error(`Permiso desconocido: ${unknown.join(', ')}. Permisos disponibles: ${nbasePermissions.join(', ')}`)
  }

  return [...new Set(values)] as NbasePermission[]
}

export function formatAccessRuleLines(
  { permissions, roles }: { permissions: readonly NbasePermission[]; roles: readonly AppRoleKey[] },
  indent: string
) {
  const lines = [
    roles.length > 0 ? `${indent}allowedRoles: ${formatAppRoleReferences(roles)},` : '',
    permissions.length > 0 ? `${indent}permissions: [${permissions.map(permission => `'${permission}'`).join(', ')}],` : '',
  ].filter(Boolean)
  return lines.length > 0 ? `${lines.join('\n')}\n` : ''
}
