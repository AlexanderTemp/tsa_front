import { Description, FieldError, Label, Switch } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import { type FieldPath, type FieldValues, useController, useFormContext } from 'react-hook-form'
import type { FormFieldHelpers } from './form.types'
import { assertUnsafeProps } from './form-guards'

type SwitchProps = ComponentProps<typeof Switch>
type SwitchContentProps = ComponentProps<typeof Switch.Content>
type SwitchControlProps = ComponentProps<typeof Switch.Control>
type SwitchThumbProps = ComponentProps<typeof Switch.Thumb>
type SwitchIconProps = ComponentProps<typeof Switch.Icon>
type DescriptionProps = ComponentProps<typeof Description>
type LabelProps = ComponentProps<typeof Label>

type FormSwitchProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  description?: ReactNode
  hideErrorMessage?: boolean
  normalize?: (value: boolean, helpers: FormFieldHelpers<TValues, TName>) => boolean
  onValueChange?: (value: boolean, helpers: FormFieldHelpers<TValues, TName>) => void
  switchProps?: Omit<SwitchProps, 'children' | 'defaultSelected' | 'isSelected' | 'name' | 'onChange' | 'value'>
  contentProps?: Omit<SwitchContentProps, 'children'>
  controlProps?: Omit<SwitchControlProps, 'children'>
  thumbProps?: Omit<SwitchThumbProps, 'children'>
  iconProps?: Omit<SwitchIconProps, 'children'>
  descriptionProps?: Omit<DescriptionProps, 'children'>
  labelProps?: Omit<LabelProps, 'children'>
}

export function FormSwitch<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  contentProps,
  controlProps,
  description,
  descriptionProps,
  hideErrorMessage = false,
  iconProps,
  label,
  labelProps,
  name,
  normalize,
  onValueChange,
  switchProps,
  thumbProps,
}: FormSwitchProps<TValues, TName>) {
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

  assertUnsafeProps('FormSwitch.switchProps', switchProps, ['children', 'defaultSelected', 'isSelected', 'name', 'onChange', 'value'])
  assertUnsafeProps('FormSwitch.contentProps', contentProps, ['children'])
  assertUnsafeProps('FormSwitch.controlProps', controlProps, ['children'])
  assertUnsafeProps('FormSwitch.thumbProps', thumbProps, ['children'])
  assertUnsafeProps('FormSwitch.iconProps', iconProps, ['children'])
  assertUnsafeProps('FormSwitch.descriptionProps', descriptionProps, ['children'])
  assertUnsafeProps('FormSwitch.labelProps', labelProps, ['children'])

  return (
    <Switch
      {...switchProps}
      isSelected={Boolean(field.value)}
      name={field.name}
      onBlur={field.onBlur}
      onChange={isSelected => {
        const nextValue = normalize ? normalize(isSelected, helpers) : isSelected
        field.onChange(nextValue)
        onValueChange?.(nextValue, helpers)
      }}
    >
      <Switch.Content {...contentProps}>
        <Switch.Control {...controlProps}>
          <Switch.Thumb {...thumbProps}>
            <Switch.Icon {...iconProps} />
          </Switch.Thumb>
        </Switch.Control>
        <Label {...labelProps}>{label}</Label>
      </Switch.Content>
      {description ? <Description {...descriptionProps}>{description}</Description> : null}
      {!hideErrorMessage && error ? <FieldError>{error.message}</FieldError> : null}
    </Switch>
  )
}

export type { FormSwitchProps }
