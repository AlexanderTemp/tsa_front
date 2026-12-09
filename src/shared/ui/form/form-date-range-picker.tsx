import { DateField, DateRangePicker, Description, FieldError, Label, RangeCalendar } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import type { DateValue, RangeValue } from 'react-aria-components'
import { type FieldPath, type FieldPathValue, type FieldValues, useController, useFormContext } from 'react-hook-form'
import type { FormFieldHelpers } from './form.types'
import { assertUnsafeProps } from './form-guards'

type DateRangePickerProps = ComponentProps<typeof DateRangePicker<DateValue>>
type DateRangePickerPopoverProps = ComponentProps<typeof DateRangePicker.Popover>
type DateFieldGroupProps = ComponentProps<typeof DateField.Group>
type RangeCalendarProps = ComponentProps<typeof RangeCalendar<DateValue>>

/** @public */
export type FormDateRangeValue = RangeValue<DateValue> | null

type FormDateRangePickerProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  description?: ReactNode
  hideErrorMessage?: boolean
  normalize?: (value: FormDateRangeValue, helpers: FormFieldHelpers<TValues, TName>) => FormDateRangeValue
  onValueChange?: (value: FormDateRangeValue, helpers: FormFieldHelpers<TValues, TName>) => void
  dateRangePickerProps?: Omit<DateRangePickerProps, 'children' | 'defaultValue' | 'isInvalid' | 'name' | 'onBlur' | 'onChange' | 'value'>
  dateFieldGroupProps?: Omit<DateFieldGroupProps, 'children'>
  popoverProps?: Omit<DateRangePickerPopoverProps, 'children'>
  calendarProps?: Omit<RangeCalendarProps, 'aria-label' | 'children' | 'value'>
  calendarAriaLabel?: string
}

export function FormDateRangePicker<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  calendarAriaLabel,
  calendarProps,
  dateFieldGroupProps,
  dateRangePickerProps,
  description,
  hideErrorMessage = false,
  label,
  name,
  normalize,
  onValueChange,
  popoverProps,
}: FormDateRangePickerProps<TValues, TName>) {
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

  assertUnsafeProps('FormDateRangePicker.dateRangePickerProps', dateRangePickerProps, [
    'children',
    'defaultValue',
    'isInvalid',
    'name',
    'onBlur',
    'onChange',
    'value',
  ])
  assertUnsafeProps('FormDateRangePicker.dateFieldGroupProps', dateFieldGroupProps, ['children'])
  assertUnsafeProps('FormDateRangePicker.popoverProps', popoverProps, ['children'])
  assertUnsafeProps('FormDateRangePicker.calendarProps', calendarProps, ['aria-label', 'children', 'value'])

  return (
    <DateRangePicker<DateValue>
      {...dateRangePickerProps}
      className={dateRangePickerProps?.className ?? 'w-full'}
      isInvalid={Boolean(error)}
      onBlur={field.onBlur}
      onChange={value => {
        const nextValue = normalize ? normalize(value ?? null, helpers) : (value ?? null)
        field.onChange(nextValue as FieldPathValue<TValues, TName>)
        onValueChange?.(nextValue, helpers)
      }}
      value={(field.value as FormDateRangeValue | undefined) ?? null}
    >
      <Label>{label}</Label>
      <DateField.Group {...dateFieldGroupProps} fullWidth={dateFieldGroupProps?.fullWidth ?? true}>
        <DateField.Input slot="start">{segment => <DateField.Segment segment={segment} />}</DateField.Input>
        <DateRangePicker.RangeSeparator />
        <DateField.Input slot="end">{segment => <DateField.Segment segment={segment} />}</DateField.Input>
        <DateField.Suffix>
          <DateRangePicker.Trigger>
            <DateRangePicker.TriggerIndicator />
          </DateRangePicker.Trigger>
        </DateField.Suffix>
      </DateField.Group>
      {description ? <Description>{description}</Description> : null}
      {!hideErrorMessage && error ? <FieldError>{error.message}</FieldError> : null}
      <DateRangePicker.Popover {...popoverProps}>
        <RangeCalendar<DateValue> {...calendarProps} aria-label={calendarAriaLabel || (typeof label === 'string' ? label : field.name)}>
          <RangeCalendar.Header>
            <RangeCalendar.YearPickerTrigger>
              <RangeCalendar.YearPickerTriggerHeading />
              <RangeCalendar.YearPickerTriggerIndicator />
            </RangeCalendar.YearPickerTrigger>
            <RangeCalendar.NavButton slot="previous" />
            <RangeCalendar.NavButton slot="next" />
          </RangeCalendar.Header>
          <RangeCalendar.Grid>
            <RangeCalendar.GridHeader>{day => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}</RangeCalendar.GridHeader>
            <RangeCalendar.GridBody>{date => <RangeCalendar.Cell date={date} />}</RangeCalendar.GridBody>
          </RangeCalendar.Grid>
          <RangeCalendar.YearPickerGrid>
            <RangeCalendar.YearPickerGridBody>
              {({ year }) => <RangeCalendar.YearPickerCell year={year} />}
            </RangeCalendar.YearPickerGridBody>
          </RangeCalendar.YearPickerGrid>
        </RangeCalendar>
      </DateRangePicker.Popover>
    </DateRangePicker>
  )
}

export type { FormDateRangePickerProps }
