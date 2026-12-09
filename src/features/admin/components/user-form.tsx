// Generado por el editor de formularios a partir de src/features/admin/forms/user.form.json.
// Para modificarlo, editar el spec y regenerar; las ediciones manuales se sobrescriben.

import { getLocalTimeZone, today } from '@internationalized/date'
import type { UserFormInput } from '@shared/schemas/admin/user-form.schema'
import { userFormDefaults, userFormSchema } from '@shared/schemas/admin/user-form.schema'
import type { AppFormProps } from '@/shared/ui/form/app-form'
import { AppForm } from '@/shared/ui/form/app-form'
import type { FormFieldState } from '@/shared/ui/form/form.types'
import { FormCheckboxGroup, type FormCheckboxGroupOption } from '@/shared/ui/form/form-checkbox-group'
import { FormDatePicker } from '@/shared/ui/form/form-date-picker'
import { FormActions, FormErrorAlert } from '@/shared/ui/form/form-feedback'
import { FormGrid } from '@/shared/ui/form/form-grid'
import { FormParameterField } from '@/shared/ui/form/form-parameter-field'
import { FormPasswordField } from '@/shared/ui/form/form-password-field'
import { FormSelect } from '@/shared/ui/form/form-select'
import { FormTextField } from '@/shared/ui/form/form-text-field'

type AdminUserFormProps = {
  defaultValues?: Partial<UserFormInput>
  fields?: Partial<Record<'password' | 'givenNames' | 'firstSurname' | 'secondSurname' | 'birthDate' | 'phone', FormFieldState>>
  onCancel?: () => void
  onSubmitted?: () => void
  options: { roleIds: FormCheckboxGroupOption[] }
  submitAction: AppFormProps<UserFormInput>['submitAction']
  submitLabel?: string
}

export function AdminUserForm({
  defaultValues,
  fields = {},
  onCancel,
  onSubmitted,
  options,
  submitAction,
  submitLabel = 'Crear usuario',
}: AdminUserFormProps) {
  const resolvedDefaultValues: UserFormInput = {
    ...userFormDefaults,
    ...defaultValues,
  }

  return (
    <AppForm<UserFormInput>
      defaultValues={resolvedDefaultValues}
      fields={fields}
      onSuccess={() => {
        onSubmitted?.()
      }}
      schema={userFormSchema}
      submitAction={submitAction}
    >
      {({ state }) => (
        <>
          <FormErrorAlert state={state} title="No se pudo enviar" />

          <FormGrid>
            <FormGrid.Section title="Cuenta" />

            <FormGrid.Item md={6}>
              <FormTextField<UserFormInput>
                inputProps={{ autoComplete: 'off', type: 'email' }}
                label="Correo electrónico"
                name="email"
                textFieldProps={{ isRequired: true }}
              />
            </FormGrid.Item>

            {fields.password?.isHidden ? null : (
              <FormGrid.Item md={6}>
                <FormPasswordField<UserFormInput>
                  autoComplete="new-password"
                  description={fields.password?.description ?? 'Opcional. Sin contraseña, la cuenta ingresa solo con Ciudadanía Digital.'}
                  label="Contraseña"
                  name="password"
                  textFieldProps={{ isDisabled: fields.password?.isDisabled }}
                />
              </FormGrid.Item>
            )}

            <FormGrid.Item>
              <FormCheckboxGroup<UserFormInput> groupProps={{ isRequired: true }} label="Roles" name="roleIds" options={options.roleIds} />
            </FormGrid.Item>

            <FormGrid.Section title="Datos personales" />

            {fields.givenNames?.isHidden ? null : (
              <FormGrid.Item md={4}>
                <FormTextField<UserFormInput>
                  description={fields.givenNames?.description}
                  label="Nombres"
                  name="givenNames"
                  textFieldProps={{ isDisabled: fields.givenNames?.isDisabled }}
                />
              </FormGrid.Item>
            )}

            {fields.firstSurname?.isHidden ? null : (
              <FormGrid.Item md={4}>
                <FormTextField<UserFormInput>
                  description={fields.firstSurname?.description}
                  label="Primer apellido"
                  name="firstSurname"
                  textFieldProps={{ isDisabled: fields.firstSurname?.isDisabled }}
                />
              </FormGrid.Item>
            )}

            {fields.secondSurname?.isHidden ? null : (
              <FormGrid.Item md={4}>
                <FormTextField<UserFormInput>
                  description={fields.secondSurname?.description}
                  label="Segundo apellido"
                  name="secondSurname"
                  textFieldProps={{ isDisabled: fields.secondSurname?.isDisabled }}
                />
              </FormGrid.Item>
            )}

            <FormGrid.Item md={4}>
              <FormParameterField<UserFormInput>
                group="DOCUMENT_TYPE"
                kind="select"
                label="Tipo de documento"
                name="documentType"
                placeholder="Sin documento"
              />
            </FormGrid.Item>

            <FormGrid.Item md={4}>
              <FormTextField<UserFormInput>
                label="Número de documento"
                name="documentNumber"
                normalize={value => value.toUpperCase()}
                normalizeOn="change"
              />
            </FormGrid.Item>

            {fields.birthDate?.isHidden ? null : (
              <FormGrid.Item md={4}>
                <FormDatePicker<UserFormInput>
                  datePickerProps={{ isDisabled: fields.birthDate?.isDisabled, maxValue: today(getLocalTimeZone()) }}
                  description={fields.birthDate?.description}
                  label="Fecha de nacimiento"
                  name="birthDate"
                />
              </FormGrid.Item>
            )}

            {fields.phone?.isHidden ? null : (
              <FormGrid.Item md={6}>
                <FormTextField<UserFormInput>
                  description={fields.phone?.description}
                  inputProps={{ autoComplete: 'off', type: 'tel' }}
                  label="Teléfono"
                  name="phone"
                  textFieldProps={{ isDisabled: fields.phone?.isDisabled }}
                />
              </FormGrid.Item>
            )}

            <FormGrid.Item md={6}>
              <FormSelect<UserFormInput>
                emptyOption="Sin especificar"
                label="Género"
                name="gender"
                options={[
                  { id: 'FEMENINO', label: 'Femenino' },
                  { id: 'MASCULINO', label: 'Masculino' },
                  { id: 'OTRO', label: 'Otro' },
                ]}
              />
            </FormGrid.Item>
          </FormGrid>

          <FormActions onCancel={onCancel} submitLabel={submitLabel} />
        </>
      )}
    </AppForm>
  )
}

export type { AdminUserFormProps }
