// Generado por el editor de formularios a partir de src/features/settings/forms/change-password.form.json.
// Para modificarlo, editar el spec y regenerar; las ediciones manuales se sobrescriben.

import type { ChangePasswordFormInput } from '@shared/schemas/settings/change-password-form.schema'
import { changePasswordFormDefaults, changePasswordFormSchema } from '@shared/schemas/settings/change-password-form.schema'
import type { AppFormProps } from '@/shared/ui/form/app-form'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormActions, FormErrorAlert } from '@/shared/ui/form/form-feedback'
import { FormGrid } from '@/shared/ui/form/form-grid'
import { FormPasswordField } from '@/shared/ui/form/form-password-field'

type SettingsChangePasswordFormProps = {
  defaultValues?: Partial<ChangePasswordFormInput>
  onCancel?: () => void
  onSubmitted?: () => void
  submitAction: AppFormProps<ChangePasswordFormInput>['submitAction']
  submitLabel?: string
}

export function SettingsChangePasswordForm({
  defaultValues,
  onCancel,
  onSubmitted,
  submitAction,
  submitLabel = 'Cambiar contraseña',
}: SettingsChangePasswordFormProps) {
  const resolvedDefaultValues: ChangePasswordFormInput = {
    ...changePasswordFormDefaults,
    ...defaultValues,
  }

  return (
    <AppForm<ChangePasswordFormInput>
      defaultValues={resolvedDefaultValues}
      onSuccess={() => {
        onSubmitted?.()
      }}
      schema={changePasswordFormSchema}
      submitAction={submitAction}
    >
      {({ state }) => (
        <>
          <input autoComplete="username" hidden name="username" type="text" />
          <FormErrorAlert state={state} title="No se pudo cambiar la contraseña" />

          <FormGrid>
            <FormGrid.Item>
              <FormPasswordField<ChangePasswordFormInput>
                autoComplete="current-password"
                label="Contraseña actual"
                name="oldPassword"
                placeholder="Ingresa tu contraseña actual"
                textFieldProps={{ isRequired: true }}
              />
            </FormGrid.Item>

            <FormGrid.Item>
              <FormPasswordField<ChangePasswordFormInput>
                autoComplete="new-password"
                label="Nueva contraseña"
                name="newPassword"
                placeholder="Ingresa tu nueva contraseña"
                textFieldProps={{ isRequired: true }}
              />
            </FormGrid.Item>

            <FormGrid.Item>
              <FormPasswordField<ChangePasswordFormInput>
                autoComplete="new-password"
                label="Confirmar contraseña"
                name="confirmPassword"
                placeholder="Repite la nueva contraseña"
                textFieldProps={{ isRequired: true }}
              />
            </FormGrid.Item>
          </FormGrid>

          <FormActions onCancel={onCancel} submitLabel={submitLabel} />
        </>
      )}
    </AppForm>
  )
}

export type { SettingsChangePasswordFormProps }
