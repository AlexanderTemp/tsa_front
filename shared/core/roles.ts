/**
 * Roles de sistema que la migración inicial de NBase crea en todos los ambientes. Los roles creados desde la
 * administración no se listan aquí: su acceso se controla con permisos.
 */
export const appRoles = {
  administrator: 'ADMINISTRADOR',
  user: 'USUARIO',
} as const

export type AppRoleKey = keyof typeof appRoles
