import type { NbasePermission } from '../generated/nbase-permissions'

/**
 * Quién puede usar una ruta o una server action protegida. El rol activo debe estar en `allowedRoles` y tener
 * todos los `permissions`; un campo vacío u omitido no restringe.
 */
export type AccessRule = {
  allowedRoles?: readonly string[]
  permissions?: readonly NbasePermission[]
}

/** `role` es el código del rol activo. */
export type AccessSession = {
  role: string
  permissions: readonly string[]
}

export function isRestricted(rule: AccessRule) {
  return Boolean(rule.allowedRoles?.length || rule.permissions?.length)
}

/** La misma regla en el cliente (rutas, menú, búsqueda) y en el servidor (server actions). */
export function satisfiesAccessRule(session: AccessSession, rule: AccessRule) {
  const hasRole = !rule.allowedRoles?.length || rule.allowedRoles.includes(session.role)
  const hasPermissions = !rule.permissions?.length || rule.permissions.every(permission => session.permissions.includes(permission))
  return hasRole && hasPermissions
}
