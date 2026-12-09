import { Button } from '@heroui/react'
import type { AdminParameterRow } from '@shared/schemas/admin/parameters.schema'
import { useState } from 'react'
import { useDataTable } from '@/shared/hooks/use-data-table'
import { type StatusFilter, toIsActiveFilter } from '@/shared/lib/status-filter'
import { CellStack, DataTable } from '@/shared/ui/data-table'
import { StatusFilterSelect } from '@/shared/ui/data-table-filters'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import type { RowAction } from '@/shared/ui/row-actions'
import { appToast } from '@/shared/ui/toast/app-toast'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'
import { loadParametersTableAction, setParameterActiveAction } from '../lib/admin.actions'
import { openParameterFormModal } from '../modals/parameter-form.modal'

function getRowActions(parameter: AdminParameterRow): RowAction[] {
  return [
    {
      icon: parameter.isActive ? appIcons.action.deactivate : appIcons.action.activate,
      id: 'toggle',
      label: parameter.isActive ? 'Inactivar' : 'Activar',
      onAction: () =>
        appToast.confirmAction(`${parameter.isActive ? 'Inactivar' : 'Activar'} ${parameter.name}`, {
          action: () => setParameterActiveAction({ id: parameter.id, isActive: !parameter.isActive }),
          confirmLabel: parameter.isActive ? 'Inactivar' : 'Activar',
          description: parameter.isActive
            ? 'El valor deja de ofrecerse en los formularios; los registros que ya lo usan lo conservan.'
            : 'El valor vuelve a ofrecerse en los formularios.',
          variant: parameter.isActive ? 'warning' : 'accent',
        }),
    },
  ]
}

export function AdminParametersTable() {
  const [group, setGroup] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')

  const table = useDataTable({
    fetchAction: loadParametersTableAction,
    fetchData: { group: group || undefined, isActive: toIsActiveFilter(status) },
  })

  return (
    <DataTable
      ariaLabel="Paramétricas"
      columns={[
        {
          id: 'name',
          header: 'Nombre',
          isRowHeader: true,
          allowsSorting: true,
          minWidth: 220,
          cell: parameter => <CellStack primary={parameter.name} secondary={parameter.description} />,
        },
        {
          id: 'group',
          header: 'Grupo',
          allowsSorting: true,
          minWidth: 170,
          cell: parameter => (
            <AppTooltip content="Ver solo este grupo" delay={300} placement="top">
              <Button
                aria-label={`Filtrar por el grupo ${parameter.group}`}
                className="h-7 px-2 font-mono text-xs"
                onPress={() => setGroup(parameter.group)}
                size="sm"
                variant="ghost"
              >
                {parameter.group}
              </Button>
            </AppTooltip>
          ),
        },
        {
          id: 'code',
          header: 'Código',
          allowsSorting: true,
          minWidth: 130,
          cell: parameter => <span className="font-mono text-xs">{parameter.code}</span>,
        },
        {
          id: 'sortOrder',
          header: 'Orden',
          allowsSorting: true,
          minWidth: 80,
          cell: parameter => <span className="tabular-nums">{parameter.sortOrder}</span>,
        },
        { type: 'status', allowsSorting: true, isActive: parameter => parameter.isActive },
        {
          type: 'actions',
          actions: parameter => ({
            actions: getRowActions(parameter),
            label: parameter.name,
            onEdit: () => openParameterFormModal({ record: parameter }),
          }),
        },
      ]}
      createAction={{ label: 'Nueva paramétrica', onPress: () => openParameterFormModal({ defaultGroup: group }) }}
      emptyContent="No hay paramétricas que coincidan con los filtros."
      filters={
        <>
          {group ? (
            <Button aria-label={`Quitar el filtro del grupo ${group}`} onPress={() => setGroup('')} variant="secondary">
              <span className="text-muted">Grupo</span>
              <span className="font-mono text-xs">{group}</span>
              <AppIcon icon={appIcons.action.close} size={16} />
            </Button>
          ) : null}
          <StatusFilterSelect onChange={setStatus} value={status} />
        </>
      }
      searchPlaceholder="Buscar por código o nombre…"
      table={table}
    />
  )
}
