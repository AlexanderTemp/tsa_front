import { toRoleFormValues } from '@shared/schemas/admin/role-form.schema'
import { type AdminRoleRow, administratorRoleCode, type Permission } from '@shared/schemas/admin/roles.schema'
import { defineFeatureModal, type FeatureModalRenderProps, formModalOptions } from '@/app/modal/feature-modal'
import { withoutNulls } from '@/shared/lib/form-record'
import { modalActions } from '@/shared/stores/modal.store'
import { withSuccessToast } from '@/shared/ui/toast/app-toast'
import { AdminRoleForm } from '../components/role-form'
import { saveRoleAction } from '../lib/admin.actions'

export type RoleFormModalProps = {
  permissions: Permission[]
  record?: AdminRoleRow
}

function RoleFormModalBody({ close, props }: FeatureModalRenderProps<RoleFormModalProps>) {
  const { permissions, record } = props
  const isAdministrator = record?.code === administratorRoleCode

  return (
    <AdminRoleForm
      defaultValues={record ? toRoleFormValues(withoutNulls(record)) : undefined}
      fields={{
        ...(record ? { code: { description: 'El código no se puede cambiar.', isDisabled: true } } : {}),
        ...(isAdministrator
          ? { permissions: { description: 'El rol ADMINISTRADOR tiene siempre todos los permisos.', isDisabled: true } }
          : {}),
      }}
      onCancel={close}
      onSubmitted={close}
      options={{
        permissions: permissions.map(permission => ({
          description: <span className="font-mono text-xs">{permission.code}</span>,
          label: permission.description,
          value: permission.code,
        })),
      }}
      submitAction={withSuccessToast(values => saveRoleAction({ ...values, id: record?.id }))}
      submitLabel={record ? 'Guardar cambios' : undefined}
    />
  )
}

const roleFormModal = defineFeatureModal<RoleFormModalProps>({
  key: 'admin.roleForm',
  title: props => (props.record ? `Editar rol ${props.record.name}` : 'Nuevo rol'),
  description: 'Los permisos definen qué puede consultar y modificar una cuenta con este rol activo.',
  body: RoleFormModalBody,
  footer: null,
  options: { ...formModalOptions, size: 'md' },
})

export function openRoleFormModal(props: RoleFormModalProps) {
  return modalActions.open(roleFormModal.key, props)
}

export default roleFormModal
