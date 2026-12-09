// Generado por el editor de formularios a partir de src/features/admin/forms/role.form.json.
// Para modificarlo, editar el spec y regenerar; las ediciones manuales se sobrescriben.

import type { RoleFormInput } from '@shared/schemas/admin/role-form.schema'
import { roleFormDefaults, roleFormSchema } from '@shared/schemas/admin/role-form.schema'
import type { AppFormProps } from '@/shared/ui/form/app-form'
import { AppForm } from '@/shared/ui/form/app-form'
import type { FormFieldState } from '@/shared/ui/form/form.types'
import { FormCheckboxGroup, type FormCheckboxGroupOption } from '@/shared/ui/form/form-checkbox-group'
import { FormActions, FormErrorAlert } from '@/shared/ui/form/form-feedback'
import { FormGrid } from '@/shared/ui/form/form-grid'
import { FormTextArea } from '@/shared/ui/form/form-text-area'
import { FormTextField } from '@/shared/ui/form/form-text-field'

type AdminRoleFormProps = {
  defaultValues?: Partial<RoleFormInput>
  fields?: Partial<Record<'code' | 'permissions', FormFieldState>>
  onCancel?: () => void
  onSubmitted?: () => void
  options: { permissions: FormCheckboxGroupOption[] }
  submitAction: AppFormProps<RoleFormInput>['submitAction']
  submitLabel?: string
}

export function AdminRoleForm({
  defaultValues,
  fields = {},
  onCancel,
  onSubmitted,
  options,
  submitAction,
  submitLabel = 'Crear rol',
}: AdminRoleFormProps) {
  const resolvedDefaultValues: RoleFormInput = {
    ...roleFormDefaults,
    ...defaultValues,
  }

  return (
    <AppForm<RoleFormInput>
      defaultValues={resolvedDefaultValues}
      fields={fields}
      onSuccess={() => {
        onSubmitted?.()
      }}
      schema={roleFormSchema}
      submitAction={submitAction}
    >
      {({ state }) => (
        <>
          <FormErrorAlert state={state} title="No se pudo enviar" />

          <FormGrid>
            {fields.code?.isHidden ? null : (
              <FormGrid.Item md={5}>
                <FormTextField<RoleFormInput>
                  description={fields.code?.description ?? 'Ejemplo: SUPERVISOR. No se puede cambiar después.'}
                  label="Código"
                  name="code"
                  normalize={value => value.toUpperCase()}
                  normalizeOn="change"
                  textFieldProps={{ isDisabled: fields.code?.isDisabled, isRequired: true }}
                />
              </FormGrid.Item>
            )}

            <FormGrid.Item md={7}>
              <FormTextField<RoleFormInput> label="Nombre" name="name" textFieldProps={{ isRequired: true }} />
            </FormGrid.Item>

            <FormGrid.Item>
              <FormTextArea<RoleFormInput> label="Descripción" name="description" textAreaProps={{ rows: 2 }} />
            </FormGrid.Item>

            {fields.permissions?.isHidden ? null : (
              <FormGrid.Item>
                <FormCheckboxGroup<RoleFormInput>
                  description={fields.permissions?.description}
                  groupProps={{ isDisabled: fields.permissions?.isDisabled }}
                  label="Permisos"
                  name="permissions"
                  options={options.permissions}
                />
              </FormGrid.Item>
            )}
          </FormGrid>

          <FormActions onCancel={onCancel} submitLabel={submitLabel} />
        </>
      )}
    </AppForm>
  )
}

export type { AdminRoleFormProps }
