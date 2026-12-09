import { Description, FieldError, Label, TimeField } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import type { TimeValue } from 'react-aria-components'
import { type FieldPath, type FieldPathValue, type FieldValues, useController, useFormContext } from 'react-hook-form'
import type { FormFieldHelpers } from './form.types'
import { assertUnsafeProps } from './form-guards'

type TimeFieldProps = ComponentProps<typeof TimeField>
type TimeFieldGroupProps = ComponentProps<typeof TimeField.Group>

type FormTimeFieldProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  description?: ReactNode
  hideErrorMessage?: boolean
  normalize?: (value: TimeValue | null, helpers: FormFieldHelpers<TValues, TName>) => TimeValue | null
  onValueChange?: (value: TimeValue | null, helpers: FormFieldHelpers<TValues, TName>) => void
  timeFieldProps?: Omit<TimeFieldProps, 'children' | 'defaultValue' | 'isInvalid' | 'name' | 'onBlur' | 'onChange' | 'value'>
  groupProps?: Omit<TimeFieldGroupProps, 'children'>
}

export function FormTimeField<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  description,
  groupProps,
  hideErrorMessage = false,
  label,
  name,
  normalize,
  onValueChange,
  timeFieldProps,
}: FormTimeFieldProps<TValues, TName>) {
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

  assertUnsafeProps('FormTimeField.timeFieldProps', timeFieldProps, [
    'children',
    'defaultValue',
    'isInvalid',
    'name',
    'onBlur',
    'onChange',
    'value',
  ])
  assertUnsafeProps('FormTimeField.groupProps', groupProps, ['children'])

  return (
    <TimeField
      {...timeFieldProps}
      isInvalid={Boolean(error)}
      name={field.name}
      onBlur={field.onBlur}
      onChange={value => {
        const nextValue = normalize ? normalize(value ?? null, helpers) : (value ?? null)
        field.onChange(nextValue as FieldPathValue<TValues, TName>)
        onValueChange?.(nextValue, helpers)
      }}
      value={(field.value as TimeValue | null | undefined) ?? null}
    >
      <Label>{label}</Label>
      <TimeField.Group {...groupProps} fullWidth={groupProps?.fullWidth ?? true}>
        <TimeField.Input>{segment => <TimeField.Segment segment={segment} />}</TimeField.Input>
      </TimeField.Group>
      {description ? <Description>{description}</Description> : null}
      {!hideErrorMessage && error ? <FieldError>{error.message}</FieldError> : null}
    </TimeField>
  )
}

export type { FormTimeFieldProps }
