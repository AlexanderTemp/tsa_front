// Generado por el editor de formularios a partir de src/features/timestamp/forms/plan.form.json.
// Para modificarlo, editar el spec y regenerar; las ediciones manuales se sobrescriben.

import type { PlanFormInput } from '@shared/schemas/timestamp/plan-form.schema'
import { planFormDefaults, planFormSchema } from '@shared/schemas/timestamp/plan-form.schema'
import type { AppFormProps } from '@/shared/ui/form/app-form'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormActions, FormErrorAlert } from '@/shared/ui/form/form-feedback'
import { FormGrid } from '@/shared/ui/form/form-grid'
import { FormNumberField } from '@/shared/ui/form/form-number-field'
import { FormTextField } from '@/shared/ui/form/form-text-field'

/** @public */
export type TimestampPlanFormProps = {
  defaultValues?: Partial<PlanFormInput>
  onCancel?: () => void
  onSubmitted?: () => void
  submitAction: AppFormProps<PlanFormInput>['submitAction']
  submitLabel?: string
}

export function TimestampPlanForm({ defaultValues, onCancel, onSubmitted, submitAction, submitLabel = 'Guardar' }: TimestampPlanFormProps) {
  const resolvedDefaultValues: PlanFormInput = {
    ...planFormDefaults,
    ...defaultValues,
  }

  return (
    <AppForm<PlanFormInput>
      defaultValues={resolvedDefaultValues}
      onSuccess={() => {
        onSubmitted?.()
      }}
      schema={planFormSchema}
      submitAction={submitAction}
    >
      {({ state }) => (
        <>
          <FormErrorAlert state={state} title="No se pudo enviar" />

          <FormGrid>
            <FormGrid.Item>
              <FormTextField<PlanFormInput>
                inputProps={{ placeholder: 'BASICO' }}
                label="Código"
                name="code"
                textFieldProps={{ isRequired: true }}
              />
            </FormGrid.Item>

            <FormGrid.Item>
              <FormTextField<PlanFormInput>
                inputProps={{ placeholder: 'Plan básico' }}
                label="Nombre"
                name="name"
                textFieldProps={{ isRequired: true }}
              />
            </FormGrid.Item>

            <FormGrid.Item>
              <FormTextField<PlanFormInput> label="Descripción" name="description" />
            </FormGrid.Item>

            <FormGrid.Item md={6}>
              <FormNumberField<PlanFormInput>
                label="Cuota mensual"
                name="monthlyQuota"
                numberFieldProps={{ isRequired: true, minValue: 0 }}
              />
            </FormGrid.Item>

            <FormGrid.Item md={6}>
              <FormNumberField<PlanFormInput>
                label="Solicitudes por minuto"
                name="ratePerMinute"
                numberFieldProps={{ isRequired: true, minValue: 0 }}
              />
            </FormGrid.Item>

            <FormGrid.Item md={6}>
              <FormNumberField<PlanFormInput>
                label="Duración en meses"
                name="durationMonths"
                numberFieldProps={{ isRequired: true, maxValue: 60, minValue: 1 }}
              />
            </FormGrid.Item>
          </FormGrid>

          <FormActions onCancel={onCancel} submitLabel={submitLabel} />
        </>
      )}
    </AppForm>
  )
}
