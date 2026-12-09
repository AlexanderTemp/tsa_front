import { Checkbox, CheckboxGroup, Description, FieldError, Label } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import { type FieldPath, type FieldPathValue, type FieldValues, useController, useFormContext } from 'react-hook-form'
import type { FormFieldHelpers } from './form.types'
import { assertUnsafeProps } from './form-guards'
import { useParentValue } from './use-parent-value'

type CheckboxGroupProps = ComponentProps<typeof CheckboxGroup>
type CheckboxProps = ComponentProps<typeof Checkbox>
type DescriptionProps = ComponentProps<typeof Description>
type LabelProps = ComponentProps<typeof Label>

type FormCheckboxGroupOption = {
  description?: ReactNode
  disabled?: boolean
  label: ReactNode
  /** Con `dependsOn`, el valor del campo padre al que pertenece la opción. */
  parent?: string
  value: string
}

type FormCheckboxGroupProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label?: ReactNode
  description?: ReactNode
  /**
   * Campo padre: solo se ofrecen las opciones cuyo `parent` coincide con su valor, el grupo se deshabilita
   * mientras el padre está vacío y se vacía cuando el padre cambia a uno al que no pertenece.
   */
  dependsOn?: FieldPath<TValues>
  hideErrorMessage?: boolean
  normalize?: (value: string[], helpers: FormFieldHelpers<TValues, TName>) => string[]
  onValueChange?: (value: string[], helpers: FormFieldHelpers<TValues, TName>) => void
  options: FormCheckboxGroupOption[]
  groupProps?: Omit<CheckboxGroupProps, 'children' | 'defaultValue' | 'isInvalid' | 'name' | 'onChange' | 'value'>
  checkboxProps?: Omit<CheckboxProps, 'children' | 'isSelected' | 'name' | 'value'>
  descriptionProps?: Omit<DescriptionProps, 'children'>
  labelProps?: Omit<LabelProps, 'children'>
}

export function FormCheckboxGroup<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  checkboxProps,
  dependsOn,
  description,
  descriptionProps,
  groupProps,
  hideErrorMessage = false,
  label,
  labelProps,
  name,
  normalize,
  onValueChange,
  options,
}: FormCheckboxGroupProps<TValues, TName>) {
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

  assertUnsafeProps('FormCheckboxGroup.groupProps', groupProps, ['children', 'defaultValue', 'isInvalid', 'name', 'onChange', 'value'])
  assertUnsafeProps('FormCheckboxGroup.checkboxProps', checkboxProps, ['children', 'isSelected', 'name', 'value'])
  assertUnsafeProps('FormCheckboxGroup.descriptionProps', descriptionProps, ['children'])
  assertUnsafeProps('FormCheckboxGroup.labelProps', labelProps, ['children'])

  const parentKey = useParentValue<TValues>(dependsOn, nextParent => {
    const current: unknown = form.getValues(name)
    const selected = Array.isArray(current) ? current : []
    const kept = selected.filter(value => options.some(option => option.value === value && option.parent === nextParent))
    if (kept.length !== selected.length) form.setValue(name, kept as FieldPathValue<TValues, TName>, { shouldDirty: true })
  })
  const isWaitingParent = dependsOn !== undefined && parentKey === null
  const visibleOptions = dependsOn ? options.filter(option => option.parent === parentKey) : options

  return (
    <CheckboxGroup
      {...groupProps}
      isDisabled={groupProps?.isDisabled || isWaitingParent}
      isInvalid={Boolean(error)}
      name={field.name}
      onBlur={field.onBlur}
      onChange={values => {
        const nextValue = normalize ? normalize(values, helpers) : values
        field.onChange(nextValue as FieldPathValue<TValues, TName>)
        onValueChange?.(nextValue, helpers)
      }}
      value={Array.isArray(field.value) ? field.value : []}
    >
      {label ? <Label {...labelProps}>{label}</Label> : null}
      {description ? <Description {...descriptionProps}>{description}</Description> : null}
      {isWaitingParent ? <p className="text-muted text-sm">Elige primero una opción en el campo del que depende.</p> : null}
      {visibleOptions.map(option => (
        <Checkbox {...checkboxProps} isDisabled={option.disabled} key={option.value} value={option.value}>
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Label {...labelProps}>{option.label}</Label>
          </Checkbox.Content>
          {option.description ? <Description {...descriptionProps}>{option.description}</Description> : null}
        </Checkbox>
      ))}
      {!hideErrorMessage && error ? <FieldError>{error.message}</FieldError> : null}
    </CheckboxGroup>
  )
}

export type { FormCheckboxGroupOption, FormCheckboxGroupProps }
