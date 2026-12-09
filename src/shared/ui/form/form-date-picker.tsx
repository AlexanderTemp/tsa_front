import { Calendar, DateField, DatePicker, Description, FieldError, Label } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import type { DateValue } from 'react-aria-components'
import { type FieldPath, type FieldValues, useController, useFormContext } from 'react-hook-form'
import type { FormFieldHelpers } from './form.types'
import { assertUnsafeProps } from './form-guards'

type DatePickerProps<TDate extends DateValue> = ComponentProps<typeof DatePicker<TDate>>
type DatePickerTriggerProps = ComponentProps<typeof DatePicker.Trigger>
type DatePickerTriggerIndicatorProps = ComponentProps<typeof DatePicker.TriggerIndicator>
type DatePickerPopoverProps = ComponentProps<typeof DatePicker.Popover>
type DateFieldGroupProps = ComponentProps<typeof DateField.Group>
type CalendarProps<TDate extends DateValue> = ComponentProps<typeof Calendar<TDate>>
type CalendarHeaderProps = ComponentProps<typeof Calendar.Header>
type CalendarNavButtonProps = ComponentProps<typeof Calendar.NavButton>
type CalendarGridProps = ComponentProps<typeof Calendar.Grid>
type CalendarGridHeaderProps = ComponentProps<typeof Calendar.GridHeader>
type CalendarGridBodyProps = ComponentProps<typeof Calendar.GridBody>
type CalendarHeaderCellProps = ComponentProps<typeof Calendar.HeaderCell>
type CalendarCellProps = ComponentProps<typeof Calendar.Cell>
type CalendarYearPickerGridProps = ComponentProps<typeof Calendar.YearPickerGrid>
type CalendarYearPickerGridBodyProps = ComponentProps<typeof Calendar.YearPickerGridBody>
type CalendarYearPickerCellProps = ComponentProps<typeof Calendar.YearPickerCell>
type DescriptionProps = ComponentProps<typeof Description>
type LabelProps = ComponentProps<typeof Label>

type FormDatePickerProps<
  TValues extends FieldValues,
  TName extends FieldPath<TValues> = FieldPath<TValues>,
  TDate extends DateValue = DateValue,
> = {
  name: TName
  label: ReactNode
  description?: ReactNode
  hideErrorMessage?: boolean
  normalize?: (value: TDate | null, helpers: FormFieldHelpers<TValues, TName>) => TDate | null
  onValueChange?: (value: TDate | null, helpers: FormFieldHelpers<TValues, TName>) => void
  datePickerProps?: Omit<DatePickerProps<TDate>, 'children' | 'defaultValue' | 'isInvalid' | 'name' | 'onBlur' | 'onChange' | 'value'>
  dateFieldGroupProps?: Omit<DateFieldGroupProps, 'children'>
  triggerProps?: Omit<DatePickerTriggerProps, 'children'>
  triggerIndicatorProps?: Omit<DatePickerTriggerIndicatorProps, 'children'>
  popoverProps?: Omit<DatePickerPopoverProps, 'children'>
  calendarProps?: Omit<CalendarProps<TDate>, 'aria-label' | 'children' | 'value'>
  calendarHeaderProps?: Omit<CalendarHeaderProps, 'children'>
  previousButtonProps?: Omit<CalendarNavButtonProps, 'slot'>
  nextButtonProps?: Omit<CalendarNavButtonProps, 'slot'>
  gridProps?: Omit<CalendarGridProps, 'children'>
  gridHeaderProps?: Omit<CalendarGridHeaderProps, 'children'>
  gridBodyProps?: Omit<CalendarGridBodyProps, 'children'>
  headerCellProps?: Omit<CalendarHeaderCellProps, 'children'>
  cellProps?: Omit<CalendarCellProps, 'children' | 'date'>
  yearPickerGridProps?: Omit<CalendarYearPickerGridProps, 'children'>
  yearPickerGridBodyProps?: Omit<CalendarYearPickerGridBodyProps, 'children'>
  yearPickerCellProps?: Omit<CalendarYearPickerCellProps, 'children' | 'year'>
  descriptionProps?: Omit<DescriptionProps, 'children'>
  labelProps?: Omit<LabelProps, 'children'>
  calendarAriaLabel?: string
}

export function FormDatePicker<
  TValues extends FieldValues,
  TName extends FieldPath<TValues> = FieldPath<TValues>,
  TDate extends DateValue = DateValue,
>({
  calendarAriaLabel,
  calendarHeaderProps,
  calendarProps,
  cellProps,
  dateFieldGroupProps,
  datePickerProps,
  description,
  descriptionProps,
  gridBodyProps,
  gridHeaderProps,
  gridProps,
  headerCellProps,
  hideErrorMessage = false,
  label,
  labelProps,
  name,
  nextButtonProps,
  normalize,
  onValueChange,
  popoverProps,
  previousButtonProps,
  triggerIndicatorProps,
  triggerProps,
  yearPickerCellProps,
  yearPickerGridBodyProps,
  yearPickerGridProps,
}: FormDatePickerProps<TValues, TName, TDate>) {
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

  assertUnsafeProps('FormDatePicker.datePickerProps', datePickerProps, [
    'children',
    'defaultValue',
    'isInvalid',
    'name',
    'onBlur',
    'onChange',
    'value',
  ])
  assertUnsafeProps('FormDatePicker.dateFieldGroupProps', dateFieldGroupProps, ['children'])
  assertUnsafeProps('FormDatePicker.triggerProps', triggerProps, ['children'])
  assertUnsafeProps('FormDatePicker.triggerIndicatorProps', triggerIndicatorProps, ['children'])
  assertUnsafeProps('FormDatePicker.popoverProps', popoverProps, ['children'])
  assertUnsafeProps('FormDatePicker.calendarProps', calendarProps, ['aria-label', 'children', 'value'])
  assertUnsafeProps('FormDatePicker.calendarHeaderProps', calendarHeaderProps, ['children'])
  assertUnsafeProps('FormDatePicker.previousButtonProps', previousButtonProps, ['slot'])
  assertUnsafeProps('FormDatePicker.nextButtonProps', nextButtonProps, ['slot'])
  assertUnsafeProps('FormDatePicker.gridProps', gridProps, ['children'])
  assertUnsafeProps('FormDatePicker.gridHeaderProps', gridHeaderProps, ['children'])
  assertUnsafeProps('FormDatePicker.gridBodyProps', gridBodyProps, ['children'])
  assertUnsafeProps('FormDatePicker.headerCellProps', headerCellProps, ['children'])
  assertUnsafeProps('FormDatePicker.cellProps', cellProps, ['children', 'date'])
  assertUnsafeProps('FormDatePicker.yearPickerGridProps', yearPickerGridProps, ['children'])
  assertUnsafeProps('FormDatePicker.yearPickerGridBodyProps', yearPickerGridBodyProps, ['children'])
  assertUnsafeProps('FormDatePicker.yearPickerCellProps', yearPickerCellProps, ['children', 'year'])
  assertUnsafeProps('FormDatePicker.descriptionProps', descriptionProps, ['children'])
  assertUnsafeProps('FormDatePicker.labelProps', labelProps, ['children'])

  return (
    <DatePicker<TDate>
      {...datePickerProps}
      className={datePickerProps?.className ?? 'w-full'}
      isInvalid={Boolean(error)}
      name={field.name}
      onBlur={field.onBlur}
      onChange={value => {
        const nextValue = normalize ? normalize((value as TDate | null) ?? null, helpers) : ((value as TDate | null) ?? null)
        field.onChange(nextValue)
        onValueChange?.(nextValue, helpers)
      }}
      value={(field.value as TDate | null | undefined) ?? null}
    >
      <Label {...labelProps}>{label}</Label>
      <DateField.Group {...dateFieldGroupProps} fullWidth={dateFieldGroupProps?.fullWidth ?? true}>
        <DateField.Input>{segment => <DateField.Segment segment={segment} />}</DateField.Input>
        <DateField.Suffix>
          <DatePicker.Trigger {...triggerProps}>
            <DatePicker.TriggerIndicator {...triggerIndicatorProps} />
          </DatePicker.Trigger>
        </DateField.Suffix>
      </DateField.Group>
      {description ? <Description {...descriptionProps}>{description}</Description> : null}
      {!hideErrorMessage && error ? <FieldError>{error.message}</FieldError> : null}
      <DatePicker.Popover {...popoverProps}>
        <Calendar<TDate> {...calendarProps} aria-label={calendarAriaLabel || (typeof label === 'string' ? label : field.name)}>
          <Calendar.Header {...calendarHeaderProps}>
            <Calendar.YearPickerTrigger>
              <Calendar.YearPickerTriggerHeading />
              <Calendar.YearPickerTriggerIndicator />
            </Calendar.YearPickerTrigger>
            <Calendar.NavButton {...previousButtonProps} slot="previous" />
            <Calendar.NavButton {...nextButtonProps} slot="next" />
          </Calendar.Header>
          <Calendar.Grid {...gridProps}>
            <Calendar.GridHeader {...gridHeaderProps}>
              {day => <Calendar.HeaderCell {...headerCellProps}>{day}</Calendar.HeaderCell>}
            </Calendar.GridHeader>
            <Calendar.GridBody {...gridBodyProps}>{date => <Calendar.Cell {...cellProps} date={date} />}</Calendar.GridBody>
          </Calendar.Grid>
          <Calendar.YearPickerGrid {...yearPickerGridProps}>
            <Calendar.YearPickerGridBody {...yearPickerGridBodyProps}>
              {({ year }) => <Calendar.YearPickerCell {...yearPickerCellProps} year={year} />}
            </Calendar.YearPickerGridBody>
          </Calendar.YearPickerGrid>
        </Calendar>
      </DatePicker.Popover>
    </DatePicker>
  )
}

export type { FormDatePickerProps }
