import type { ActionResult } from '@shared/core/types/action.types'
import type { LoadSubscriptionsResult } from '@shared/schemas/timestamp/load-subscriptions.schema'
import { useDataTable } from '@/shared/hooks/use-data-table'
import { DataTable } from '@/shared/ui/data-table'
import { appIcons } from '@/shared/ui/icon/catalog'
import { appToast } from '@/shared/ui/toast/app-toast'
import { subscriptionStatusLabel } from '../lib/subscription-status'
import { cancelSubscriptionTableAction, changeSubscriptionStatusTableAction, loadSubscriptionsTableAction } from '../lib/timestamp.actions'

type SubscriptionRow = LoadSubscriptionsResult['items'][number]

function confirm(message: string, description: string, action: () => Promise<ActionResult>) {
  appToast.confirmAction(message, { action, description })
}

function actionsFor(item: SubscriptionRow) {
  return [
    ...(item.status === 'ACTIVA' || item.status === 'SUSPENDIDA'
      ? [
          {
            icon: item.status === 'ACTIVA' ? appIcons.action.deactivate : appIcons.action.activate,
            id: 'status',
            label: item.status === 'ACTIVA' ? 'Suspender' : 'Reactivar',
            onAction: () =>
              confirm(
                `${item.status === 'ACTIVA' ? 'Suspender' : 'Reactivar'} la suscripción de ${item.userEmail}`,
                item.status === 'ACTIVA' ? 'La credencial deja de sellar hasta que se reactive.' : 'La credencial vuelve a sellar.',
                () => changeSubscriptionStatusTableAction({ id: item.id, status: item.status === 'ACTIVA' ? 'SUSPENDIDA' : 'ACTIVA' })
              ),
          },
        ]
      : []),
    ...(item.status === 'CANCELADA'
      ? []
      : [
          {
            icon: appIcons.action.remove,
            id: 'cancel',
            label: 'Cancelar',
            onAction: () =>
              confirm(`Cancelar la suscripción de ${item.userEmail}`, 'La cancelación no se puede deshacer.', () =>
                cancelSubscriptionTableAction({ id: item.id })
              ),
          },
        ]),
  ]
}

export function TimestampSubscriptionsTable() {
  const table = useDataTable({ fetchAction: loadSubscriptionsTableAction })

  return (
    <DataTable
      ariaLabel="Suscripciones de sellado"
      columns={[
        { id: 'userEmail', header: 'Correo del titular', isRowHeader: true, cell: item => item.userEmail },
        { id: 'plan', header: 'Plan', cell: item => item.plan.name },
        { id: 'status', header: 'Estado', cell: item => subscriptionStatusLabel(item.status) },
        { type: 'date', id: 'signedAt', header: 'Firmado', value: item => item.signedAt, withTime: true },
        { type: 'date', id: 'endsAt', header: 'Fin', value: item => item.endsAt, withTime: true },
        { id: 'usedThisMonth', header: 'Sellos del mes', cell: item => item.usedThisMonth.toLocaleString('es') },
        { type: 'actions', actions: item => ({ label: item.userEmail, actions: actionsFor(item) }) },
      ]}
      isSearchable={false}
      table={table}
    />
  )
}
