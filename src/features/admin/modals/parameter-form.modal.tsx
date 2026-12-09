import { toParameterFormValues } from '@shared/schemas/admin/parameter-form.schema'
import type { AdminParameterRow } from '@shared/schemas/admin/parameters.schema'
import { defineFeatureModal, type FeatureModalRenderProps, formModalOptions } from '@/app/modal/feature-modal'
import { withoutNulls } from '@/shared/lib/form-record'
import { modalActions } from '@/shared/stores/modal.store'
import { withSuccessToast } from '@/shared/ui/toast/app-toast'
import { AdminParameterForm } from '../components/parameter-form'
import { saveParameterAction } from '../lib/admin.actions'

export type ParameterFormModalProps = {
  defaultGroup?: string
  record?: AdminParameterRow
}

const fixedOnEdit = { description: 'No se puede cambiar.', isDisabled: true }

function ParameterFormModalBody({ close, props }: FeatureModalRenderProps<ParameterFormModalProps>) {
  const { defaultGroup, record } = props

  return (
    <AdminParameterForm
      defaultValues={record ? toParameterFormValues(withoutNulls(record)) : { group: defaultGroup ?? '' }}
      fields={record ? { code: fixedOnEdit, group: fixedOnEdit } : {}}
      onCancel={close}
      onSubmitted={close}
      submitAction={withSuccessToast(values => saveParameterAction({ ...values, id: record?.id }))}
      submitLabel={record ? 'Guardar cambios' : undefined}
    />
  )
}

const parameterFormModal = defineFeatureModal<ParameterFormModalProps>({
  key: 'admin.parameterForm',
  title: props => (props.record ? 'Editar paramétrica' : 'Nueva paramétrica'),
  description: props =>
    props.record ? `${props.record.group} · ${props.record.code}` : 'Valor de un catálogo que usan los formularios y procesos del sistema.',
  body: ParameterFormModalBody,
  footer: null,
  options: { ...formModalOptions, size: 'md' },
})

export function openParameterFormModal(props: ParameterFormModalProps = {}) {
  return modalActions.open(parameterFormModal.key, props)
}

export default parameterFormModal
