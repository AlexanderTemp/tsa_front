import { z } from 'zod'
import { createTableDescriptorSchema } from '../core/table.schema'

const auditActorSchema = z.object({
  id: z.string(),
  email: z.string(),
  givenNames: z.string().nullable(),
  firstSurname: z.string().nullable(),
})

export const auditEventSchema = z.object({
  id: z.string(),
  occurredAt: z.string(),
  action: z.string(),
  actorId: z.string().nullable(),
  actor: auditActorSchema.nullable(),
  entityType: z.string().nullable(),
  entityId: z.string().nullable(),
  requestId: z.string().nullable(),
  ip: z.string().nullable(),
  userAgent: z.string().nullable(),
  metadata: z.unknown(),
})

export type AuditEventRow = z.infer<typeof auditEventSchema>

export const auditPeriods = ['1d', '7d', '30d'] as const

export const loadAuditEventsSchema = createTableDescriptorSchema(
  z.object({
    /** Acción exacta o prefijo terminado en "." (`user.`), como lo filtra el backend. */
    action: z.string().max(100).optional(),
    from: z.iso.datetime().optional(),
  })
).extend({ cursor: z.string().min(1).max(80).optional() })

export type LoadAuditEventsInput = z.infer<typeof loadAuditEventsSchema>

export const auditActionLabels: Record<string, string> = {
  'auth.register': 'Registro de cuenta',
  'auth.login': 'Inicio de sesión',
  'auth.login_failed': 'Inicio de sesión fallido',
  'auth.account_locked': 'Cuenta bloqueada',
  'auth.ciudadania_login': 'Inicio de sesión con Ciudadanía',
  'auth.role_switched': 'Cambio de rol',
  'auth.logout': 'Cierre de sesión',
  'auth.logout_all': 'Cierre de todas las sesiones',
  'auth.refresh_token_reused': 'Reutilización de token de sesión',
  'user.created': 'Usuario creado',
  'user.updated': 'Usuario actualizado',
  'user.roles_changed': 'Roles de usuario cambiados',
  'user.unlocked': 'Usuario desbloqueado',
  'user.password_changed': 'Contraseña cambiada',
  'user.photo_changed': 'Foto de perfil cambiada',
  'user.cover_changed': 'Portada de perfil cambiada',
  'user.deleted': 'Usuario eliminado',
  'role.created': 'Rol creado',
  'role.updated': 'Rol actualizado',
  'role.deleted': 'Rol eliminado',
  'parameter.created': 'Paramétrica creada',
  'parameter.updated': 'Paramétrica actualizada',
  'document_template.created': 'Plantilla de documento creada',
  'document_template.updated': 'Plantilla de documento actualizada',
  'document_template.version_published': 'Versión de plantilla publicada',
}
