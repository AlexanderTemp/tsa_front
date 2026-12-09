// Generado por el editor de formularios a partir de src/features/admin/forms/parameter.form.json.
// Para modificarlo, editar el spec y regenerar; las ediciones manuales se sobrescriben.

import type { ParameterFormInput } from '@shared/schemas/admin/parameter-form.schema'
import { parameterFormDefaults, parameterFormSchema } from '@shared/schemas/admin/parameter-form.schema'
import type { AppFormProps } from '@/shared/ui/form/app-form'
import { AppForm } from '@/shared/ui/form/app-form'
import type { FormFieldState } from '@/shared/ui/form/form.types'
import { FormActions, FormErrorAlert } from '@/shared/ui/form/form-feedback'
import { FormGrid } from '@/shared/ui/form/form-grid'
import { FormNumberField } from '@/shared/ui/form/form-number-field'
import { FormTextArea } from '@/shared/ui/form/form-text-area'
import { FormTextField } from '@/shared/ui/form/form-text-field'

type AdminParameterFormProps = {
  defaultValues?: Partial<ParameterFormInput>
  fields?: Partial<Record<'group' | 'code', FormFieldState>>
  onCancel?: () => void
  onSubmitted?: () => void
  submitAction: AppFormProps<ParameterFormInput>['submitAction']
  submitLabel?: string
}

export function AdminParameterForm({
  defaultValues,
  fields = {},
  onCancel,
  onSubmitted,
  submitAction,
  submitLabel = 'Crear paramétrica',
}: AdminParameterFormProps) {
  const resolvedDefaultValues: ParameterFormInput = {
    ...parameterFormDefaults,
    ...defaultValues,
  }

  return (
    <AppForm<ParameterFormInput>
      defaultValues={resolvedDefaultValues}
      fields={fields}
      onSuccess={() => {
        onSubmitted?.()
      }}
      schema={parameterFormSchema}
      submitAction={submitAction}
    >
      {({ state }) => (
        <>
          <FormErrorAlert state={state} title="No se pudo enviar" />

          <FormGrid>
            {fields.group?.isHidden ? null : (
              <FormGrid.Item md={6}>
                <FormTextField<ParameterFormInput>
                  description={fields.group?.description ?? 'Ejemplo: DOCUMENT_TYPE.'}
                  label="Grupo"
                  name="group"
                  normalize={value => value.toUpperCase()}
                  normalizeOn="change"
                  textFieldProps={{ isDisabled: fields.group?.isDisabled, isRequired: true }}
                />
              </FormGrid.Item>
            )}

            {fields.code?.isHidden ? null : (
              <FormGrid.Item md={6}>
                <FormTextField<ParameterFormInput>
                  description={fields.code?.description ?? 'Único en el grupo. Ejemplo: CI.'}
                  label="Código"
                  name="code"
                  normalize={value => value.toUpperCase()}
                  normalizeOn="change"
                  textFieldProps={{ isDisabled: fields.code?.isDisabled, isRequired: true }}
                />
              </FormGrid.Item>
            )}

            <FormGrid.Item>
              <FormTextField<ParameterFormInput> label="Nombre" name="name" textFieldProps={{ isRequired: true }} />
            </FormGrid.Item>

            <FormGrid.Item>
              <FormTextArea<ParameterFormInput> label="Descripción" name="description" textAreaProps={{ rows: 2 }} />
            </FormGrid.Item>

            <FormGrid.Item md={6}>
              <FormNumberField<ParameterFormInput>
                description="Posición dentro del grupo; los valores menores se muestran primero."
                label="Orden"
                name="sortOrder"
                numberFieldProps={{ formatOptions: { maximumFractionDigits: 0 }, isRequired: true, minValue: 0, step: 1 }}
              />
            </FormGrid.Item>
          </FormGrid>

          <FormActions onCancel={onCancel} submitLabel={submitLabel} />
        </>
      )}
    </AppForm>
  )
}

export type { AdminParameterFormProps }
