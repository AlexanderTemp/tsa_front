import { Description, FieldError, Label, ListBox, Select } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import { type FieldPath, type FieldPathValue, type FieldValues, useController, useFormContext } from 'react-hook-form'
import type { FormFieldHelpers } from './form.types'
import { assertUnsafeProps } from './form-guards'
import { useParentValue } from './use-parent-value'

type SelectProps = ComponentProps<typeof Select>
type SelectTriggerProps = ComponentProps<typeof Select.Trigger>
type SelectValueProps = ComponentProps<typeof Select.Value>
type SelectIndicatorProps = ComponentProps<typeof Select.Indicator>
type SelectPopoverProps = ComponentProps<typeof Select.Popover>
type ListBoxProps = ComponentProps<typeof ListBox>
type ListBoxItemProps = ComponentProps<typeof ListBox.Item>
type DescriptionProps = ComponentProps<typeof Description>
type LabelProps = ComponentProps<typeof Label>
type FormSelectKey = string | number

/** @public */
export type FormSelectOption = {
  description?: ReactNode
  disabled?: boolean
  id: FormSelectKey
  label: ReactNode
  /** Con `dependsOn`, el valor del campo padre al que pertenece la opción. */
  parent?: string
  textValue?: string
}

type FormSelectProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  options: FormSelectOption[]
  /**
   * Campo padre: solo se ofrecen las opciones cuyo `parent` coincide con su valor, la lista se deshabilita
   * mientras el padre está vacío y se vacía cuando el padre cambia a uno al que no pertenece.
   */
  dependsOn?: FieldPath<TValues>
  description?: ReactNode
  emptyOption?: string
  hideErrorMessage?: boolean
  renderOption?: (option: FormSelectOption) => ReactNode
  normalize?: (value: FormSelectKey | null, helpers: FormFieldHelpers<TValues, TName>) => FormSelectKey | null
  onValueChange?: (value: FormSelectKey | null, helpers: FormFieldHelpers<TValues, TName>) => void
  selectProps?: Omit<
    SelectProps,
    | 'children'
    | 'defaultSelectedKey'
    | 'defaultValue'
    | 'isInvalid'
    | 'name'
    | 'onBlur'
    | 'onChange'
    | 'onSelectionChange'
    | 'selectedKey'
    | 'value'
  >
  triggerProps?: Omit<SelectTriggerProps, 'children'>
  valueProps?: Omit<SelectValueProps, 'children'>
  indicatorProps?: Omit<SelectIndicatorProps, 'children'>
  popoverProps?: Omit<SelectPopoverProps, 'children'>
  listBoxProps?: Omit<ListBoxProps, 'children'>
  itemProps?: Omit<ListBoxItemProps, 'children' | 'id' | 'isDisabled' | 'textValue'>
  descriptionProps?: Omit<DescriptionProps, 'children'>
  labelProps?: Omit<LabelProps, 'children'>
}

const emptyOptionKey = '__empty__'

function normalizeSelectedKey(value: unknown) {
  if (value === null || value === undefined || value === '' || value === emptyOptionKey) {
    return null
  }

  return value as FormSelectKey
}

export function FormSelect<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  dependsOn,
  description,
  descriptionProps,
  emptyOption,
  hideErrorMessage = false,
  indicatorProps,
  itemProps,
  label,
  labelProps,
  listBoxProps,
  name,
  normalize,
  onValueChange,
  options,
  popoverProps,
  renderOption,
  selectProps,
  triggerProps,
  valueProps,
}: FormSelectProps<TValues, TName>) {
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

  assertUnsafeProps('FormSelect.selectProps', selectProps, [
    'children',
    'defaultSelectedKey',
    'defaultValue',
    'isInvalid',
    'name',
    'onBlur',
    'onChange',
    'onSelectionChange',
    'selectedKey',
    'value',
  ])
  assertUnsafeProps('FormSelect.triggerProps', triggerProps, ['children'])
  assertUnsafeProps('FormSelect.valueProps', valueProps, ['children'])
  assertUnsafeProps('FormSelect.indicatorProps', indicatorProps, ['children'])
  assertUnsafeProps('FormSelect.popoverProps', popoverProps, ['children'])
  assertUnsafeProps('FormSelect.listBoxProps', listBoxProps, ['children'])
  assertUnsafeProps('FormSelect.itemProps', itemProps, ['children', 'id', 'isDisabled', 'textValue'])
  assertUnsafeProps('FormSelect.descriptionProps', descriptionProps, ['children'])
  assertUnsafeProps('FormSelect.labelProps', labelProps, ['children'])

  const parentKey = useParentValue<TValues>(dependsOn, nextParent => {
    const current = normalizeSelectedKey(form.getValues(name))
    if (current !== null && !options.some(option => option.id === current && option.parent === nextParent)) {
      form.setValue(name, null as FieldPathValue<TValues, TName>, { shouldDirty: true })
    }
  })
  const isWaitingParent = dependsOn !== undefined && parentKey === null
  const visibleOptions = dependsOn ? options.filter(option => option.parent === parentKey) : options
  const items: FormSelectOption[] = emptyOption ? [{ id: emptyOptionKey, label: emptyOption }, ...visibleOptions] : visibleOptions

  return (
    <Select
      fullWidth
      {...selectProps}
      isDisabled={selectProps?.isDisabled || isWaitingParent}
      isInvalid={Boolean(error)}
      name={field.name}
      onBlur={field.onBlur}
      placeholder={selectProps?.placeholder ?? emptyOption}
      onSelectionChange={key => {
        const nextValue = normalize ? normalize(normalizeSelectedKey(key), helpers) : normalizeSelectedKey(key)
        field.onChange(nextValue)
        onValueChange?.(nextValue, helpers)
      }}
      selectedKey={normalizeSelectedKey(field.value)}
    >
      <Label {...labelProps}>{label}</Label>
      <Select.Trigger {...triggerProps}>
        <Select.Value {...valueProps} />
        <Select.Indicator {...indicatorProps} />
      </Select.Trigger>
      <Select.Popover {...popoverProps}>
        <ListBox {...listBoxProps}>
          {items.map(option => {
            return (
              <ListBox.Item
                {...itemProps}
                id={option.id}
                isDisabled={option.disabled}
                key={String(option.id)}
                textValue={option.textValue || (typeof option.label === 'string' ? option.label : undefined)}
              >
                {renderOption ? renderOption(option) : option.label}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            )
          })}
        </ListBox>
      </Select.Popover>
      {description ? <Description {...descriptionProps}>{description}</Description> : null}
      {!hideErrorMessage && error ? <FieldError>{error.message}</FieldError> : null}
    </Select>
  )
}

export type { FormSelectProps }
