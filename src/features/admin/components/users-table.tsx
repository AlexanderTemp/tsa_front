import { Chip } from '@heroui/react'
import type { AdminUserRow } from '@shared/schemas/admin/users.schema'
import { useState } from 'react'
import useSWR from 'swr'
import { useDataTable } from '@/shared/hooks/use-data-table'
import { useCanAccess } from '@/shared/lib/access-control'
import { formatPersonName } from '@/shared/lib/person-name'
import { type StatusFilter, toIsActiveFilter } from '@/shared/lib/status-filter'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { CellStack, DataTable } from '@/shared/ui/data-table'
import { StatusFilterSelect } from '@/shared/ui/data-table-filters'
import { SelectField } from '@/shared/ui/form/select-field'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import type { RowAction } from '@/shared/ui/row-actions'
import { appToast } from '@/shared/ui/toast/app-toast'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'
import { deleteUserAction, loadUsersTableAction, setUserActiveAction, unlockUserAction } from '../lib/admin.actions'
import { loadUserOptions } from '../lib/user-role-options'
import { openUserFormModal } from '../modals/user-form.modal'

const allRoles = 'all'
const timeFormat = new Intl.DateTimeFormat('es-BO', { timeStyle: 'short' })

function getFullName(user: AdminUserRow) {
  return formatPersonName([user.givenNames, user.firstSurname, user.secondSurname].filter(Boolean).join(' '))
}

function getRowActions(user: AdminUserRow, currentUserId: string | undefined): RowAction[] {
  const name = getFullName(user) || user.email
  const actions: RowAction[] = []

  if (user.lockedUntil) {
    actions.push({
      icon: appIcons.action.unlock,
      id: 'unlock',
      label: 'Desbloquear',
      onAction: async () => appToast.fromActionResult(await unlockUserAction({ id: user.id })),
    })
  }

  if (user.id !== currentUserId) {
    actions.push({
      icon: user.isActive ? appIcons.action.deactivate : appIcons.action.activate,
      id: 'toggle',
      label: user.isActive ? 'Inactivar' : 'Activar',
      onAction: () =>
        appToast.confirmAction(`${user.isActive ? 'Inactivar' : 'Activar'} a ${name}`, {
          action: () => setUserActiveAction({ id: user.id, isActive: !user.isActive }),
          confirmLabel: user.isActive ? 'Inactivar' : 'Activar',
          description: user.isActive
            ? 'La cuenta pierde el acceso de inmediato, incluso en las sesiones abiertas.'
            : 'La cuenta vuelve a tener acceso con sus roles asignados.',
          variant: user.isActive ? 'warning' : 'accent',
        }),
    })
    actions.push({
      icon: appIcons.action.remove,
      id: 'delete',
      isDanger: true,
      label: 'Eliminar',
      onAction: () =>
        appToast.confirmAction(`Eliminar a ${name}`, {
          action: () => deleteUserAction({ id: user.id }),
          confirmLabel: 'Eliminar',
          description: 'La cuenta deja de existir y no se puede restaurar. Para suspender el acceso de forma temporal, inactívala.',
          variant: 'danger',
        }),
    })
  }

  return actions
}

export function AdminUsersTable() {
  const currentUserId = useAuthSelector(snapshot => snapshot.user?.id)
  const canManage = useCanAccess({ permissions: ['users:manage'] })
  const [role, setRole] = useState(allRoles)
  const [status, setStatus] = useState<StatusFilter>('all')
  const { data: options } = useSWR('admin.userOptions', loadUserOptions)

  const table = useDataTable({
    fetchAction: loadUsersTableAction,
    fetchData: { isActive: toIsActiveFilter(status), role: role === allRoles ? undefined : role },
  })

  const openForm = (record?: AdminUserRow) => {
    if (options) openUserFormModal({ options, record })
  }

  return (
    <DataTable
      ariaLabel="Usuarios"
      columns={[
        {
          id: 'name',
          header: 'Usuario',
          isRowHeader: true,
          allowsSorting: true,
          minWidth: 240,
          cell: user => <CellStack primary={getFullName(user) || 'Sin nombre registrado'} secondary={user.email} />,
        },
        {
          id: 'document',
          header: 'Documento',
          allowsSorting: true,
          minWidth: 150,
          cell: user => user.documentNumber && `${user.documentType} ${user.documentNumber}`,
        },
        {
          id: 'roles',
          header: 'Roles',
          minWidth: 180,
          cell: user =>
            user.roles.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {user.roles.map(item => (
                  <Chip key={item.id} size="sm" variant="secondary">
                    {item.name}
                  </Chip>
                ))}
              </div>
            ) : (
              <span className="text-muted">Sin roles activos</span>
            ),
        },
        {
          type: 'status',
          allowsSorting: true,
          isActive: user => user.isActive,
          extra: user =>
            user.lockedUntil ? (
              <AppTooltip content={`Por intentos fallidos, hasta las ${timeFormat.format(new Date(user.lockedUntil))}`} placement="top">
                <Chip className="gap-1" color="warning" size="sm" variant="soft">
                  <AppIcon icon={appIcons.statusPage.forbidden} size={12} />
                  Bloqueado
                </Chip>
              </AppTooltip>
            ) : null,
        },
        ...(canManage
          ? [
              {
                type: 'actions' as const,
                actions: (user: AdminUserRow) => ({
                  actions: getRowActions(user, currentUserId),
                  label: getFullName(user) || user.email,
                  onEdit: () => openForm(user),
                }),
              },
            ]
          : []),
      ]}
      createAction={canManage ? { isDisabled: !options, label: 'Nuevo usuario', onPress: () => openForm() } : undefined}
      emptyContent="No hay usuarios que coincidan con los filtros."
      filters={
        <>
          {options?.roles.length ? (
            <SelectField
              ariaLabel="Filtrar por rol"
              onChange={setRole}
              options={[
                { id: allRoles, label: 'Todos los roles' },
                ...(options?.roles ?? []).map(item => ({ id: item.code, label: item.name })),
              ]}
              value={role}
            />
          ) : null}
          <StatusFilterSelect onChange={setStatus} value={status} />
        </>
      }
      searchPlaceholder="Buscar por nombre, correo o documento…"
      table={table}
    />
  )
}
