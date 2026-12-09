import { Chip } from '@heroui/react'
import type { AdminRoleRow } from '@shared/schemas/admin/roles.schema'
import { administratorRoleCode } from '@shared/schemas/admin/roles.schema'
import useSWR from 'swr'
import { useDataTable } from '@/shared/hooks/use-data-table'
import { useCanAccess } from '@/shared/lib/access-control'
import { CellStack, DataTable } from '@/shared/ui/data-table'
import { appIcons } from '@/shared/ui/icon/catalog'
import type { RowAction } from '@/shared/ui/row-actions'
import { appToast } from '@/shared/ui/toast/app-toast'
import { deleteRoleAction, loadPermissionsAction, loadRolesTableAction, setRoleActiveAction } from '../lib/admin.actions'
import { openRoleFormModal } from '../modals/role-form.modal'

function usePermissions() {
  return useSWR('admin.permissions', async () => {
    const result = await loadPermissionsAction()
    if (result.status === 'error') throw new Error(result.message)
    return result.data
  })
}

function describePermissions(role: AdminRoleRow) {
  if (role.code === administratorRoleCode) return 'Todos'
  if (role.permissions.length === 0) return 'Ninguno'
  return role.permissions.length === 1 ? '1 permiso' : `${role.permissions.length} permisos`
}

function getRowActions(role: AdminRoleRow): RowAction[] {
  if (role.isSystem) return []

  return [
    {
      icon: role.isActive ? appIcons.action.deactivate : appIcons.action.activate,
      id: 'toggle',
      label: role.isActive ? 'Inactivar' : 'Activar',
      onAction: () =>
        appToast.confirmAction(`${role.isActive ? 'Inactivar' : 'Activar'} el rol ${role.name}`, {
          action: () => setRoleActiveAction({ id: role.id, isActive: !role.isActive }),
          confirmLabel: role.isActive ? 'Inactivar' : 'Activar',
          description: role.isActive
            ? 'Las cuentas con este rol dejan de poder usarlo; las sesiones abiertas con él deben elegir otro rol.'
            : 'El rol vuelve a estar disponible para las cuentas que lo tienen asignado.',
          variant: role.isActive ? 'warning' : 'accent',
        }),
    },
    {
      icon: appIcons.action.remove,
      id: 'delete',
      isDanger: true,
      label: 'Eliminar',
      onAction: () =>
        appToast.confirmAction(`Eliminar el rol ${role.name}`, {
          action: () => deleteRoleAction({ id: role.id }),
          confirmLabel: 'Eliminar',
          description:
            role.userCount > 0
              ? 'El rol está asignado a cuentas: reasígnalas o inactiva el rol en su lugar.'
              : 'El rol deja de existir y no se puede restaurar.',
          variant: 'danger',
        }),
    },
  ]
}

export function AdminRolesTable() {
  const canManage = useCanAccess({ permissions: ['roles:manage'] })
  const { data: permissions } = usePermissions()
  const table = useDataTable({
    fetchAction: loadRolesTableAction,
    initialSortDescriptor: { column: 'name', direction: 'ascending' },
  })

  const openForm = (record?: AdminRoleRow) => {
    if (permissions) openRoleFormModal({ permissions, record })
  }

  return (
    <DataTable
      ariaLabel="Roles"
      columns={[
        {
          id: 'name',
          header: 'Rol',
          isRowHeader: true,
          allowsSorting: true,
          minWidth: 200,
          cell: role => <CellStack isSecondaryMono primary={role.name} secondary={role.code} />,
        },
        { id: 'description', header: 'Descripción', minWidth: 240, cell: role => role.description },
        { id: 'permissions', header: 'Permisos', minWidth: 110, cell: describePermissions },
        {
          id: 'userCount',
          header: 'Cuentas',
          allowsSorting: true,
          minWidth: 100,
          cell: role => <span className="tabular-nums">{role.userCount}</span>,
        },
        {
          type: 'status',
          isActive: role => role.isActive,
          extra: role =>
            role.isSystem ? (
              <Chip size="sm" variant="secondary">
                Sistema
              </Chip>
            ) : null,
        },
        ...(canManage
          ? [
              {
                type: 'actions' as const,
                actions: (role: AdminRoleRow) => ({
                  actions: getRowActions(role),
                  label: `el rol ${role.name}`,
                  onEdit: () => openForm(role),
                }),
              },
            ]
          : []),
      ]}
      createAction={canManage ? { isDisabled: !permissions, label: 'Nuevo rol', onPress: () => openForm() } : undefined}
      emptyContent="No hay roles que coincidan con la búsqueda."
      searchPlaceholder="Buscar por código, nombre o descripción…"
      table={table}
    />
  )
}
