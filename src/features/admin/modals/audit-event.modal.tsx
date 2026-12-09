import type { AuditEventRow } from '@shared/schemas/admin/audit.schema'
import { defineFeatureModal, type FeatureModalRenderProps } from '@/app/modal/feature-modal'
import { formatDate } from '@/shared/lib/format-date'
import { modalActions } from '@/shared/stores/modal.store'
import { DescriptionList } from '@/shared/ui/description-list'
import { getAuditActionLabel, getAuditActorName, getAuditEntity } from '../lib/audit-format'

export type AuditEventModalProps = {
  event: AuditEventRow
}

function AuditEventModalBody({ props }: FeatureModalRenderProps<AuditEventModalProps>) {
  const { event } = props

  return (
    <div className="flex flex-col gap-4">
      <DescriptionList
        items={[
          { label: 'Fecha', value: formatDate(event.occurredAt, { withTime: true }) },
          { label: 'Usuario', value: event.actor ? `${getAuditActorName(event)} (${event.actor.email})` : getAuditActorName(event) },
          { label: 'Entidad', value: getAuditEntity(event) ?? '—' },
          { label: 'IP', value: event.ip ?? '—' },
          { label: 'Navegador', value: event.userAgent ?? '—' },
          { label: 'Solicitud', value: event.requestId ? <span className="font-mono text-xs">{event.requestId}</span> : '—' },
        ]}
      />
      {event.metadata ? (
        <pre className="max-h-64 overflow-auto rounded-(--radius) bg-content2 p-3 font-mono text-xs text-foreground">
          {JSON.stringify(event.metadata, null, 2)}
        </pre>
      ) : null}
    </div>
  )
}

const auditEventModal = defineFeatureModal<AuditEventModalProps>({
  key: 'admin.auditEvent',
  title: props => getAuditActionLabel(props.event.action),
  description: props => props.event.action,
  body: AuditEventModalBody,
})

export function openAuditEventModal(props: AuditEventModalProps) {
  return modalActions.open(auditEventModal.key, props)
}

export default auditEventModal
