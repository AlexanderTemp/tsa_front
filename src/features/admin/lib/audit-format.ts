import { type AuditEventRow, auditActionLabels } from '@shared/schemas/admin/audit.schema'
import { formatPersonName } from '@/shared/lib/person-name'

export function getAuditActionLabel(action: string) {
  return auditActionLabels[action] ?? action
}

export function getAuditActorName(event: AuditEventRow) {
  if (!event.actor) return event.actorId ? 'Cuenta eliminada' : 'Sin sesión'
  return formatPersonName([event.actor.givenNames, event.actor.firstSurname].filter(Boolean).join(' ')) || event.actor.email
}

export function getAuditEntity(event: AuditEventRow) {
  return event.entityType ? [event.entityType, event.entityId].filter(Boolean).join(' · ') : null
}
