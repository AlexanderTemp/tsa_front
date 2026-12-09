import { Description, FieldError, Label, TextArea, TextField } from '@heroui/react'
import type { ChangeEvent, ComponentProps, FocusEvent, ReactNode } from 'react'
import { type FieldPath, type FieldPathValue, type FieldValues, useFormContext, useWatch } from 'react-hook-form'
import type { FormFieldHelpers, FormFieldNormalizeMode } from './form.types'
import { assertUnsafeProps } from './form-guards'

type TextFieldProps = ComponentProps<typeof TextField>
type TextAreaProps = ComponentProps<typeof TextArea>

type FormTextAreaProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  description?: ReactNode
  hideErrorMessage?: boolean
  normalize?: (value: string, helpers: FormFieldHelpers<TValues, TName>) => string
  normalizeOn?: FormFieldNormalizeMode
  onValueChange?: (value: string, helpers: FormFieldHelpers<TValues, TName>) => void
  textAreaProps?: Omit<TextAreaProps, 'defaultValue' | 'name' | 'onBlur' | 'onChange' | 'onInput' | 'value'>
  textFieldProps?: Omit<TextFieldProps, 'children' | 'defaultValue' | 'isInvalid' | 'name' | 'value'>
}

export function FormTextArea<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  description,
  hideErrorMessage = false,
  label,
  name,
  normalize,
  normalizeOn = 'blur',
  onValueChange,
  textAreaProps,
  textFieldProps,
}: FormTextAreaProps<TValues, TName>) {
  const form = useFormContext<TValues>()
  const { control, formState, getFieldState, register, setValue } = form
  const field = register(name)
  // Controlado con el valor del formulario: el TextField de React Aria fija `value` y, sin él, ignora los valores iniciales y `reset`.
  const value = useWatch({ control, name })
  const { error } = getFieldState(name, formState)
  const helpers: FormFieldHelpers<TValues, TName> = {
    form,
    name,
  }

  const applyNormalize = (value: string) => {
    if (!normalize) {
      return value
    }

    return normalize(value, helpers)
  }

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = normalizeOn === 'change' ? applyNormalize(event.target.value) : event.target.value

    if (nextValue !== event.target.value) {
      event.target.value = nextValue
    }

    field.onChange(event)
    onValueChange?.(nextValue, helpers)
  }

  const handleBlur = (event: FocusEvent<HTMLTextAreaElement>) => {
    field.onBlur(event)

    if (normalizeOn !== 'blur') {
      return
    }

    const nextValue = applyNormalize(event.target.value)

    if (nextValue === event.target.value) {
      return
    }

    event.target.value = nextValue
    setValue(name, nextValue as FieldPathValue<TValues, TName>, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    })
    onValueChange?.(nextValue, helpers)
  }

  assertUnsafeProps('FormTextArea.textFieldProps', textFieldProps, ['children', 'defaultValue', 'isInvalid', 'name', 'value'])
  assertUnsafeProps('FormTextArea.textAreaProps', textAreaProps, ['defaultValue', 'name', 'onBlur', 'onChange', 'onInput', 'value'])

  return (
    <TextField fullWidth {...textFieldProps} isInvalid={Boolean(error)} name={field.name} value={value ?? ''}>
      <Label>{label}</Label>
      <TextArea {...textAreaProps} name={field.name} onBlur={handleBlur} onChange={handleChange} ref={field.ref} />
      {description ? <Description>{description}</Description> : null}
      {!hideErrorMessage && error ? <FieldError>{error.message}</FieldError> : null}
    </TextField>
  )
}

export type { FormTextAreaProps }
