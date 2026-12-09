import { toUserFormValues } from '@shared/schemas/admin/user-form.schema'
import type { AdminUserRow, UserOptions } from '@shared/schemas/admin/users.schema'
import { defineFeatureModal, type FeatureModalRenderProps, formModalOptions } from '@/app/modal/feature-modal'
import { withoutNulls } from '@/shared/lib/form-record'
import { modalActions } from '@/shared/stores/modal.store'
import { withSuccessToast } from '@/shared/ui/toast/app-toast'
import { AdminUserForm } from '../components/user-form'
import { saveUserAction } from '../lib/admin.actions'
import { mapRecord, toUserFormOptions } from '../lib/user-role-options'

export type UserFormModalProps = {
  options: UserOptions
  record?: AdminUserRow
}

const syncedByCiudadania = { description: 'Se actualiza desde Ciudadanía Digital.', isDisabled: true }

function UserFormModalBody({ close, props }: FeatureModalRenderProps<UserFormModalProps>) {
  const { options, record } = props

  return (
    <AdminUserForm
      defaultValues={record ? toUserFormValues({ ...withoutNulls(record), ...mapRecord(record) }) : undefined}
      fields={{
        ...(record ? { password: { isHidden: true } } : {}),
        ...(record?.ciudadaniaLinked
          ? {
              birthDate: syncedByCiudadania,
              firstSurname: syncedByCiudadania,
              givenNames: syncedByCiudadania,
              phone: syncedByCiudadania,
              secondSurname: syncedByCiudadania,
            }
          : {}),
      }}
      onCancel={close}
      onSubmitted={close}
      options={toUserFormOptions(options)}
      submitAction={withSuccessToast(values => saveUserAction({ ...values, id: record?.id }))}
      submitLabel={record ? 'Guardar cambios' : undefined}
    />
  )
}

const userFormModal = defineFeatureModal<UserFormModalProps>({
  key: 'admin.userForm',
  title: props => (props.record ? 'Editar usuario' : 'Nuevo usuario'),
  description: props => props.record?.email ?? 'Los roles definen las pantallas y acciones disponibles para la cuenta.',
  body: UserFormModalBody,
  footer: null,
  options: { ...formModalOptions, size: 'lg' },
})

export function openUserFormModal(props: UserFormModalProps) {
  return modalActions.open(userFormModal.key, props)
}

export default userFormModal
