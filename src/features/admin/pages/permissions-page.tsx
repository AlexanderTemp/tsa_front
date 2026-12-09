import { Button, Spinner } from '@heroui/react'
import { type AdminRoleRow, administratorRoleCode } from '@shared/schemas/admin/roles.schema'
import { useState } from 'react'
import useSWR from 'swr'
import { uiText } from '@/shared/config/ui-text'
import { useCanAccess } from '@/shared/lib/access-control'
import { CheckboxMatrix } from '@/shared/ui/checkbox-matrix'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { appToast } from '@/shared/ui/toast/app-toast'
import { loadPermissionMatrixAction, setRolePermissionsAction } from '../lib/admin.actions'
import { countChanges, type PermissionDraft, togglePermission } from '../lib/permission-matrix'

function usePermissionMatrix() {
  return useSWR('admin.permissionMatrix', async () => {
    const result = await loadPermissionMatrixAction()
    if (result.status === 'error') throw new Error(result.message)
    return result.data
  })
}

function plural(count: number, singular: string, pluralForm: string) {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

function RoleHeader({ role }: { role: AdminRoleRow }) {
  return (
    <span className="flex flex-col items-center gap-0.5">
      {role.name}
      <span className="font-normal text-xs normal-case tracking-normal">
        {role.isActive ? (role.userCount === 0 ? 'Sin cuentas' : plural(role.userCount, 'cuenta', 'cuentas')) : 'Inactivo'}
      </span>
    </span>
  )
}

export function AdminPermissionsPage() {
  const canManage = useCanAccess({ permissions: ['roles:manage'] })
  const { data, error, mutate } = usePermissionMatrix()
  const [draft, setDraft] = useState<PermissionDraft>({})
  const [isSaving, setIsSaving] = useState(false)

  if (!data) {
    return (
      <div className="flex min-h-36 items-center justify-center px-4 py-8 text-center text-muted text-sm">
        {error ? (
          <div className="flex flex-col items-center gap-3" role="alert">
            <span className="text-danger">{error.message}</span>
            <Button onPress={() => mutate()} size="sm" variant="secondary">
              <AppIcon icon={appIcons.action.refresh} size={16} />
              Reintentar
            </Button>
          </div>
        ) : (
          <span className="inline-flex items-center gap-2">
            <Spinner color="current" size="sm" />
            {uiText.dataTable.loading}
          </span>
        )}
      </div>
    )
  }

  const { permissions, roles } = data
  const rolesById = new Map(roles.map(role => [role.id, role]))
  const changedRoles = roles.filter(role => draft[role.id])
  const changeCount = countChanges(draft, roles)
  const isAdministrator = (roleId: string) => rolesById.get(roleId)?.code === administratorRoleCode
  const isGranted = (code: string, roleId: string) => (draft[roleId] ?? rolesById.get(roleId)?.permissions ?? []).includes(code)

  const save = async () => {
    setIsSaving(true)
    const results = await Promise.all(
      changedRoles.map(async role => ({ result: await setRolePermissionsAction({ id: role.id, permissions: draft[role.id] }), role }))
    )
    setIsSaving(false)

    const saved = results.flatMap(({ result }) => (result.status === 'success' ? [result.data] : []))
    await mutate(current => current && { ...current, roles: current.roles.map(role => saved.find(item => item.id === role.id) ?? role) }, {
      revalidate: false,
    })
    setDraft(current => Object.fromEntries(Object.entries(current).filter(([id]) => !saved.some(role => role.id === id))))

    if (saved.length > 0) {
      appToast.success(saved.length === 1 ? 'Permisos actualizados.' : `Permisos actualizados en ${saved.length} roles.`)
    }
    for (const { result, role } of results) {
      if (result.status === 'error') appToast.error(`No se guardaron los permisos de ${role.name}`, { description: result.message })
    }
  }

  return (
    <CheckboxMatrix
      ariaLabel="Permisos de cada rol"
      columns={roles.map(role => ({ header: <RoleHeader role={role} />, id: role.id, label: role.name }))}
      isChanged={(code, roleId) => isGranted(code, roleId) !== Boolean(rolesById.get(roleId)?.permissions.includes(code))}
      isDisabled={(_code, roleId) => isSaving || isAdministrator(roleId)}
      isSelected={(code, roleId) => isAdministrator(roleId) || isGranted(code, roleId)}
      onToggle={
        canManage
          ? (code, roleId) => {
              const role = rolesById.get(roleId)
              if (role) setDraft(current => togglePermission(current, role, code))
            }
          : undefined
      }
      rowHeader="Permiso"
      rows={permissions.map(permission => ({
        header: (
          <span className="flex flex-col">
            <span className="text-foreground">{permission.description}</span>
            <span className="font-mono text-muted text-xs">{permission.code}</span>
          </span>
        ),
        id: permission.code,
        label: permission.description,
      }))}
      toolbar={
        canManage ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p aria-live="polite" className={`text-sm ${changeCount ? 'text-foreground' : 'text-muted'}`}>
              {changeCount
                ? `${plural(changeCount, 'cambio', 'cambios')} sin guardar en ${plural(changedRoles.length, 'rol', 'roles')}.`
                : 'Sin cambios pendientes.'}
            </p>
            <div className="flex gap-2">
              <Button isDisabled={!changeCount || isSaving} onPress={() => setDraft({})} variant="secondary">
                Descartar
              </Button>
              <Button isDisabled={!changeCount} isPending={isSaving} onPress={save}>
                {isSaving ? <Spinner color="current" size="sm" /> : null}
                Guardar cambios
              </Button>
            </div>
          </div>
        ) : undefined
      }
    />
  )
}
