import { Button, Description, FieldError, InputGroup, Label, TextField } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import { useState } from 'react'
import { type FieldPath, type FieldValues, useFormContext, useWatch } from 'react-hook-form'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { assertUnsafeProps } from './form-guards'

type TextFieldProps = ComponentProps<typeof TextField>

type FormPasswordFieldProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  autoComplete?: 'current-password' | 'new-password'
  description?: ReactNode
  hideErrorMessage?: boolean
  placeholder?: string
  textFieldProps?: Omit<TextFieldProps, 'children' | 'defaultValue' | 'isInvalid' | 'name' | 'value'>
}

export function FormPasswordField<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  autoComplete = 'current-password',
  description,
  hideErrorMessage = false,
  label,
  name,
  placeholder,
  textFieldProps,
}: FormPasswordFieldProps<TValues, TName>) {
  const { control, formState, getFieldState, register } = useFormContext<TValues>()
  const [isVisible, setIsVisible] = useState(false)
  const field = register(name)
  // Controlado con el valor del formulario: el TextField de React Aria fija `value` y, sin él, ignora los valores iniciales y `reset`.
  const value = useWatch({ control, name })
  const { error } = getFieldState(name, formState)

  assertUnsafeProps('FormPasswordField.textFieldProps', textFieldProps, ['children', 'defaultValue', 'isInvalid', 'name', 'value'])

  return (
    <TextField fullWidth {...textFieldProps} isInvalid={Boolean(error)} name={field.name} value={value ?? ''}>
      <Label>{label}</Label>
      <InputGroup fullWidth>
        <InputGroup.Input
          autoComplete={autoComplete}
          name={field.name}
          onBlur={field.onBlur}
          onChange={field.onChange}
          placeholder={placeholder}
          ref={field.ref}
          type={isVisible ? 'text' : 'password'}
        />
        <InputGroup.Suffix className="pe-1">
          <Button
            aria-label={isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={isVisible}
            isIconOnly
            onPress={() => setIsVisible(current => !current)}
            size="sm"
            variant="ghost"
          >
            <AppIcon icon={isVisible ? appIcons.action.passwordHidden : appIcons.action.passwordVisible} size={17} />
          </Button>
        </InputGroup.Suffix>
      </InputGroup>
      {description ? <Description>{description}</Description> : null}
      {!hideErrorMessage && error ? <FieldError>{error.message}</FieldError> : null}
    </TextField>
  )
}

export type { FormPasswordFieldProps }
