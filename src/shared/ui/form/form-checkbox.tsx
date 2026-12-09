import { Checkbox, Description, FieldError, Label } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import { type FieldPath, type FieldValues, useController, useFormContext } from 'react-hook-form'
import type { FormFieldHelpers } from './form.types'
import { assertUnsafeProps } from './form-guards'

type CheckboxProps = ComponentProps<typeof Checkbox>
type CheckboxControlProps = ComponentProps<typeof Checkbox.Control>
type CheckboxIndicatorProps = ComponentProps<typeof Checkbox.Indicator>
type CheckboxContentProps = ComponentProps<typeof Checkbox.Content>
type DescriptionProps = ComponentProps<typeof Description>
type LabelProps = ComponentProps<typeof Label>

type FormCheckboxProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  description?: ReactNode
  hideErrorMessage?: boolean
  normalize?: (value: boolean, helpers: FormFieldHelpers<TValues, TName>) => boolean
  onValueChange?: (value: boolean, helpers: FormFieldHelpers<TValues, TName>) => void
  checkboxProps?: Omit<CheckboxProps, 'children' | 'defaultSelected' | 'isInvalid' | 'isSelected' | 'name' | 'onChange' | 'value'>
  controlProps?: Omit<CheckboxControlProps, 'children'>
  indicatorProps?: Omit<CheckboxIndicatorProps, 'children'>
  contentProps?: Omit<CheckboxContentProps, 'children'>
  descriptionProps?: Omit<DescriptionProps, 'children'>
  labelProps?: Omit<LabelProps, 'children'>
}

export function FormCheckbox<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  checkboxProps,
  contentProps,
  controlProps,
  description,
  descriptionProps,
  hideErrorMessage = false,
  indicatorProps,
  label,
  labelProps,
  name,
  normalize,
  onValueChange,
}: FormCheckboxProps<TValues, TName>) {
  const form = useFormContext<TValues>()
  const { control, formState, getFieldState } = form
  const { field } = useController<TValues>({
    control,
    name,
  })
  const { error } = getFieldState(name, formState)
  const helpers: FormFieldHelpers<TValues, TName> = {
    form,
    name,
  }

  assertUnsafeProps('FormCheckbox.checkboxProps', checkboxProps, [
    'children',
    'defaultSelected',
    'isInvalid',
    'isSelected',
    'name',
    'onChange',
    'value',
  ])
  assertUnsafeProps('FormCheckbox.controlProps', controlProps, ['children'])
  assertUnsafeProps('FormCheckbox.indicatorProps', indicatorProps, ['children'])
  assertUnsafeProps('FormCheckbox.contentProps', contentProps, ['children'])
  assertUnsafeProps('FormCheckbox.descriptionProps', descriptionProps, ['children'])
  assertUnsafeProps('FormCheckbox.labelProps', labelProps, ['children'])

  return (
    <Checkbox
      {...checkboxProps}
      isInvalid={Boolean(error)}
      isSelected={Boolean(field.value)}
      name={field.name}
      onBlur={field.onBlur}
      onChange={isSelected => {
        const nextValue = normalize ? normalize(isSelected, helpers) : isSelected
        field.onChange(nextValue)
        onValueChange?.(nextValue, helpers)
      }}
    >
      <Checkbox.Content {...contentProps}>
        <Checkbox.Control {...controlProps}>
          <Checkbox.Indicator {...indicatorProps} />
        </Checkbox.Control>
        <Label {...labelProps}>{label}</Label>
      </Checkbox.Content>
      {description ? <Description {...descriptionProps}>{description}</Description> : null}
      {!hideErrorMessage && error ? <FieldError>{error.message}</FieldError> : null}
    </Checkbox>
  )
}

export type { FormCheckboxProps }
