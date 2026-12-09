import type { PlanRow } from '@shared/schemas/timestamp/plan-crud.schema'
import { toPlanFormValues } from '@shared/schemas/timestamp/plan-form.schema'
import { defineFeatureModal, type FeatureModalRenderProps, formModalOptions } from '@/app/modal/feature-modal'
import { withoutNulls } from '@/shared/lib/form-record'
import { type ModalOpenOptions, modalActions } from '@/shared/stores/modal.store'
import { withSuccessToast } from '@/shared/ui/toast/app-toast'
import { TimestampPlanForm } from '../components/plan-form'
import { savePlanAction } from '../lib/timestamp.actions'

export type TimestampPlanFormModalProps = {
  record?: PlanRow
}

function PlanFormModalBody({ close, props }: FeatureModalRenderProps<TimestampPlanFormModalProps>) {
  const { record } = props

  return (
    <TimestampPlanForm
      defaultValues={record ? toPlanFormValues(withoutNulls(record)) : undefined}
      onCancel={close}
      onSubmitted={close}
      submitAction={withSuccessToast(values => savePlanAction({ ...values, id: record?.id }))}
    />
  )
}

const timestampPlanFormModal = defineFeatureModal<TimestampPlanFormModalProps>({
  key: 'timestamp.planForm',
  title: props => (props.record ? 'Editar plan' : 'Agregar plan'),
  body: PlanFormModalBody,
  footer: null,
  options: { ...formModalOptions, size: 'lg' },
})

export function openTimestampPlanFormModal(props: TimestampPlanFormModalProps = {}, options?: ModalOpenOptions) {
  return modalActions.open(timestampPlanFormModal.key, props, options)
}

export default timestampPlanFormModal
