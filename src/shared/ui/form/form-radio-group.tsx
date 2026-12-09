import { Description, FieldError, Label, Radio, RadioGroup } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import { type FieldPath, type FieldPathValue, type FieldValues, useController, useFormContext } from 'react-hook-form'
import type { FormFieldHelpers } from './form.types'
import { assertUnsafeProps } from './form-guards'
import { useParentValue } from './use-parent-value'

type RadioGroupProps = ComponentProps<typeof RadioGroup>
type RadioProps = ComponentProps<typeof Radio>
type RadioControlProps = ComponentProps<typeof Radio.Control>
type RadioIndicatorProps = ComponentProps<typeof Radio.Indicator>
type RadioContentProps = ComponentProps<typeof Radio.Content>
type DescriptionProps = ComponentProps<typeof Description>
type LabelProps = ComponentProps<typeof Label>

/** @public */
export type FormRadioOption = {
  description?: ReactNode
  disabled?: boolean
  label: ReactNode
  /** Con `dependsOn`, el valor del campo padre al que pertenece la opción. */
  parent?: string
  value: string
}

type FormRadioGroupProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label?: ReactNode
  description?: ReactNode
  /**
   * Campo padre: solo se ofrecen las opciones cuyo `parent` coincide con su valor, el grupo se deshabilita
   * mientras el padre está vacío y se vacía cuando el padre cambia a uno al que no pertenece.
   */
  dependsOn?: FieldPath<TValues>
  hideErrorMessage?: boolean
  normalize?: (value: string, helpers: FormFieldHelpers<TValues, TName>) => string
  onValueChange?: (value: string, helpers: FormFieldHelpers<TValues, TName>) => void
  options: FormRadioOption[]
  groupProps?: Omit<RadioGroupProps, 'children' | 'defaultValue' | 'isInvalid' | 'name' | 'onChange' | 'value'>
  radioProps?: Omit<RadioProps, 'children' | 'isSelected' | 'name' | 'value'>
  controlProps?: Omit<RadioControlProps, 'children'>
  indicatorProps?: Omit<RadioIndicatorProps, 'children'>
  contentProps?: Omit<RadioContentProps, 'children'>
  descriptionProps?: Omit<DescriptionProps, 'children'>
  labelProps?: Omit<LabelProps, 'children'>
}

export function FormRadioGroup<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  contentProps,
  controlProps,
  dependsOn,
  description,
  descriptionProps,
  groupProps,
  hideErrorMessage = false,
  indicatorProps,
  label,
  labelProps,
  name,
  normalize,
  onValueChange,
  options,
  radioProps,
}: FormRadioGroupProps<TValues, TName>) {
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

  assertUnsafeProps('FormRadioGroup.groupProps', groupProps, ['children', 'defaultValue', 'isInvalid', 'name', 'onChange', 'value'])
  assertUnsafeProps('FormRadioGroup.radioProps', radioProps, ['children', 'isSelected', 'name', 'value'])
  assertUnsafeProps('FormRadioGroup.controlProps', controlProps, ['children'])
  assertUnsafeProps('FormRadioGroup.indicatorProps', indicatorProps, ['children'])
  assertUnsafeProps('FormRadioGroup.contentProps', contentProps, ['children'])
  assertUnsafeProps('FormRadioGroup.descriptionProps', descriptionProps, ['children'])
  assertUnsafeProps('FormRadioGroup.labelProps', labelProps, ['children'])

  const parentKey = useParentValue<TValues>(dependsOn, nextParent => {
    const current = form.getValues(name)
    if (current && !options.some(option => option.value === current && option.parent === nextParent)) {
      form.setValue(name, null as FieldPathValue<TValues, TName>, { shouldDirty: true })
    }
  })
  const isWaitingParent = dependsOn !== undefined && parentKey === null
  const visibleOptions = dependsOn ? options.filter(option => option.parent === parentKey) : options

  return (
    <RadioGroup
      {...groupProps}
      isDisabled={groupProps?.isDisabled || isWaitingParent}
      isInvalid={Boolean(error)}
      name={field.name}
      onBlur={field.onBlur}
      onChange={value => {
        const nextValue = normalize ? normalize(value, helpers) : value
        field.onChange(nextValue)
        onValueChange?.(nextValue, helpers)
      }}
      value={(field.value as string | null | undefined) ?? null}
    >
      {label ? <Label {...labelProps}>{label}</Label> : null}
      {description ? <Description {...descriptionProps}>{description}</Description> : null}
      {isWaitingParent ? <p className="text-muted text-sm">Elige primero una opción en el campo del que depende.</p> : null}
      {visibleOptions.map(option => {
        return (
          <Radio {...radioProps} isDisabled={option.disabled} key={option.value} value={option.value}>
            <Radio.Content {...contentProps}>
              <Radio.Control {...controlProps}>
                <Radio.Indicator {...indicatorProps} />
              </Radio.Control>
              <Label {...labelProps}>{option.label}</Label>
            </Radio.Content>
            {option.description ? <Description {...descriptionProps}>{option.description}</Description> : null}
          </Radio>
        )
      })}
      {!hideErrorMessage && error ? <FieldError>{error.message}</FieldError> : null}
    </RadioGroup>
  )
}

export type { FormRadioGroupProps }
