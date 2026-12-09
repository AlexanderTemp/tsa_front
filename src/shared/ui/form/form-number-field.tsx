import { Description, FieldError, Label, NumberField } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import { type FieldPath, type FieldPathValue, type FieldValues, useController, useFormContext } from 'react-hook-form'
import type { FormFieldHelpers } from './form.types'
import { assertUnsafeProps } from './form-guards'

type NumberFieldProps = ComponentProps<typeof NumberField>
type NumberFieldInputProps = ComponentProps<typeof NumberField.Input>

type FormNumberFieldProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  description?: ReactNode
  hideErrorMessage?: boolean
  showStepper?: boolean
  normalize?: (value: number | null, helpers: FormFieldHelpers<TValues, TName>) => number | null
  onValueChange?: (value: number | null, helpers: FormFieldHelpers<TValues, TName>) => void
  inputProps?: Omit<NumberFieldInputProps, 'defaultValue' | 'name' | 'onBlur' | 'onChange' | 'onInput' | 'value'>
  numberFieldProps?: Omit<NumberFieldProps, 'children' | 'defaultValue' | 'isInvalid' | 'name' | 'onBlur' | 'onChange' | 'value'>
}

export function FormNumberField<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  description,
  hideErrorMessage = false,
  inputProps,
  label,
  name,
  normalize,
  numberFieldProps,
  onValueChange,
  showStepper = true,
}: FormNumberFieldProps<TValues, TName>) {
  const form = useFormContext<TValues>()
  const { control, formState, getFieldState } = form
  const { field } = useController<TValues, TName>({
    control,
    name,
  })
  const { error } = getFieldState(name, formState)
  const helpers: FormFieldHelpers<TValues, TName> = {
    form,
    name,
  }
  const value = typeof field.value === 'number' ? field.value : Number.NaN

  assertUnsafeProps('FormNumberField.numberFieldProps', numberFieldProps, [
    'children',
    'defaultValue',
    'isInvalid',
    'name',
    'onBlur',
    'onChange',
    'value',
  ])
  assertUnsafeProps('FormNumberField.inputProps', inputProps, ['defaultValue', 'name', 'onBlur', 'onChange', 'onInput', 'value'])

  return (
    <NumberField
      fullWidth
      {...numberFieldProps}
      isInvalid={Boolean(error)}
      name={field.name}
      onBlur={field.onBlur}
      onChange={nextNumber => {
        const parsedValue = Number.isNaN(nextNumber) ? null : nextNumber
        const nextValue = normalize ? normalize(parsedValue, helpers) : parsedValue
        field.onChange(nextValue as FieldPathValue<TValues, TName>)
        onValueChange?.(nextValue, helpers)
      }}
      value={value}
    >
      <Label>{label}</Label>
      <NumberField.Group>
        {showStepper ? <NumberField.DecrementButton>-</NumberField.DecrementButton> : null}
        <NumberField.Input {...inputProps} ref={field.ref} />
        {showStepper ? <NumberField.IncrementButton>+</NumberField.IncrementButton> : null}
      </NumberField.Group>
      {description ? <Description>{description}</Description> : null}
      {!hideErrorMessage && error ? <FieldError>{error.message}</FieldError> : null}
    </NumberField>
  )
}

export type { FormNumberFieldProps }
