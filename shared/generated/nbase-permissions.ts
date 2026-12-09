// Generado por `bun run generate:nbase-api` desde server/generated/nbase-openapi.json. No editar.

export const nbasePermissions = [
  'users:read',
  'users:manage',
  'roles:read',
  'roles:manage',
  'parameters:manage',
  'audit:read',
  'document-templates:manage',
  'timestamp:manage',
] as const

export type NbasePermission = (typeof nbasePermissions)[number]
