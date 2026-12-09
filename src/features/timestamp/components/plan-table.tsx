import type { PlanRow } from '@shared/schemas/timestamp/plan-crud.schema'
import { useState } from 'react'
import { useDataTable } from '@/shared/hooks/use-data-table'
import { type StatusFilter, toIsActiveFilter } from '@/shared/lib/status-filter'
import { DataTable } from '@/shared/ui/data-table'
import { StatusFilterSelect } from '@/shared/ui/data-table-filters'
import { appIcons } from '@/shared/ui/icon/catalog'
import { appToast } from '@/shared/ui/toast/app-toast'
import { loadPlanTableAction, setPlanActiveAction } from '../lib/timestamp.actions'
import { openTimestampPlanFormModal } from '../modals/plan-form.modal'

function confirmToggleActive(item: PlanRow) {
  appToast.confirmAction(`${item.isActive ? 'Inactivar' : 'Activar'} ${String(item.code)}`, {
    action: () => setPlanActiveAction({ id: item.id, isActive: !item.isActive }),
    confirmLabel: item.isActive ? 'Inactivar' : 'Activar',
    description: item.isActive
      ? 'El registro deja de estar disponible hasta que se active de nuevo.'
      : 'El registro vuelve a estar disponible.',
    variant: item.isActive ? 'warning' : 'accent',
  })
}

export function PlanTable() {
  const [status, setStatus] = useState<StatusFilter>('all')
  const table = useDataTable({ fetchAction: loadPlanTableAction, fetchData: { isActive: toIsActiveFilter(status) } })

  return (
    <DataTable
      ariaLabel="Planes de sellado"
      columns={[
        { id: 'code', header: 'Código', isRowHeader: true, cell: item => item.code },
        { id: 'name', header: 'Nombre', cell: item => item.name },
        { id: 'monthlyQuota', header: 'Cuota mensual', cell: item => item.monthlyQuota.toLocaleString('es') },
        { id: 'ratePerMinute', header: 'Solicitudes por minuto', cell: item => item.ratePerMinute.toLocaleString('es') },
        { id: 'durationMonths', header: 'Duración en meses', cell: item => item.durationMonths.toLocaleString('es') },
        { type: 'status', isActive: item => item.isActive },
        {
          type: 'actions',
          actions: item => ({
            label: String(item.code),
            onEdit: () => openTimestampPlanFormModal({ record: item }),
            actions: [
              {
                icon: item.isActive ? appIcons.action.deactivate : appIcons.action.activate,
                id: 'toggle',
                label: item.isActive ? 'Inactivar' : 'Activar',
                onAction: () => confirmToggleActive(item),
              },
            ],
          }),
        },
      ]}
      createAction={{ label: 'Agregar plan', onPress: () => openTimestampPlanFormModal() }}
      filters={<StatusFilterSelect onChange={setStatus} value={status} />}
      searchPlaceholder="Buscar en planes de sellado…"
      table={table}
    />
  )
}
