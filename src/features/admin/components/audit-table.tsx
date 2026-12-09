import type { AuditEventRow, auditPeriods } from '@shared/schemas/admin/audit.schema'
import { useState } from 'react'
import { useDataTable } from '@/shared/hooks/use-data-table'
import { CellStack, DataTable } from '@/shared/ui/data-table'
import { SelectField } from '@/shared/ui/form/select-field'
import { appIcons } from '@/shared/ui/icon/catalog'
import { loadAuditEventsTableAction } from '../lib/admin.actions'
import { getAuditActionLabel, getAuditActorName, getAuditEntity } from '../lib/audit-format'
import { openAuditEventModal } from '../modals/audit-event.modal'

const allValue = 'all'

const actionGroups = [
  { id: allValue, label: 'Todas las acciones' },
  { id: 'auth.', label: 'Sesión' },
  { id: 'user.', label: 'Usuarios' },
  { id: 'role.', label: 'Roles' },
  { id: 'parameter.', label: 'Paramétricas' },
  { id: 'document_template.', label: 'Plantillas de documentos' },
]

const periods = [
  { id: allValue, label: 'Todo el historial' },
  { id: '1d', label: 'Últimas 24 horas' },
  { id: '7d', label: 'Últimos 7 días' },
  { id: '30d', label: 'Últimos 30 días' },
]

type AuditPeriod = (typeof auditPeriods)[number]
const periodDays: Record<AuditPeriod, number> = { '1d': 1, '7d': 7, '30d': 30 }
const dayMs = 24 * 60 * 60 * 1000

function fromForPeriod(period: string) {
  return period === allValue ? undefined : new Date(Date.now() - periodDays[period as AuditPeriod] * dayMs).toISOString()
}

export function AdminAuditTable() {
  const [filters, setFilters] = useState<{ action: string; period: string; from?: string }>({ action: allValue, period: allValue })

  const setAction = (action: string) => setFilters(current => ({ ...current, action, from: fromForPeriod(current.period) }))
  const setPeriod = (period: string) => setFilters(current => ({ ...current, period, from: fromForPeriod(period) }))

  const table = useDataTable({
    fetchAction: loadAuditEventsTableAction,
    fetchData: {
      action: filters.action === allValue ? undefined : filters.action,
      from: filters.from,
    },
    initialRowsPerPage: 20,
    pagination: 'infinite',
  })

  const refresh = () => {
    const from = fromForPeriod(filters.period)
    if (from === filters.from) {
      table.refresh()
      return
    }

    setFilters(current => ({ ...current, from }))
  }

  const openDetail = (event: AuditEventRow) => openAuditEventModal({ event })

  return (
    <DataTable
      ariaLabel="Historial de auditoría"
      columns={[
        { type: 'date', id: 'occurredAt', header: 'Fecha', value: event => event.occurredAt, withTime: true },
        {
          id: 'action',
          header: 'Acción',
          isRowHeader: true,
          minWidth: 220,
          cell: event => <CellStack isSecondaryMono primary={getAuditActionLabel(event.action)} secondary={event.action} />,
        },
        {
          id: 'actor',
          header: 'Usuario',
          minWidth: 200,
          cell: event => <CellStack primary={getAuditActorName(event)} secondary={event.actor?.email} />,
        },
        { id: 'entity', header: 'Entidad', minWidth: 160, cell: event => getAuditEntity(event) },
        { id: 'ip', header: 'IP', minWidth: 120, cell: event => event.ip && <span className="font-mono text-xs">{event.ip}</span> },
        {
          type: 'actions',
          actions: event => ({
            label: getAuditActionLabel(event.action),
            actions: [{ icon: appIcons.action.view, id: 'view', label: 'Ver detalle', onAction: () => openDetail(event) }],
          }),
        },
      ]}
      emptyContent="No hay eventos que coincidan con los filtros."
      filters={
        <>
          <SelectField ariaLabel="Filtrar por acción" onChange={setAction} options={actionGroups} value={filters.action} />
          <SelectField ariaLabel="Filtrar por período" onChange={setPeriod} options={periods} value={filters.period} />
        </>
      }
      isSearchable={false}
      table={{ ...table, refresh }}
    />
  )
}
