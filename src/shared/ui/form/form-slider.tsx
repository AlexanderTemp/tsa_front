import { Description, ErrorMessage, Label, Slider } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import { TextContext } from 'react-aria-components/Text'
import { type FieldPath, type FieldPathValue, type FieldValues, useController, useFormContext } from 'react-hook-form'
import type { FormFieldHelpers } from './form.types'
import { assertUnsafeProps } from './form-guards'

type SliderProps = ComponentProps<typeof Slider>
type SliderThumbProps = ComponentProps<typeof Slider.Thumb>

type FormSliderProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  description?: ReactNode
  hideErrorMessage?: boolean
  normalize?: (value: number, helpers: FormFieldHelpers<TValues, TName>) => number
  onValueChange?: (value: number, helpers: FormFieldHelpers<TValues, TName>) => void
  sliderProps?: Omit<SliderProps, 'children' | 'defaultValue' | 'onChange' | 'onChangeEnd' | 'value'>
  thumbProps?: Omit<SliderThumbProps, 'children' | 'name' | 'onBlur'>
}

export function FormSlider<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  description,
  hideErrorMessage = false,
  label,
  name,
  normalize,
  onValueChange,
  sliderProps,
  thumbProps,
}: FormSliderProps<TValues, TName>) {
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

  assertUnsafeProps('FormSlider.sliderProps', sliderProps, ['children', 'defaultValue', 'onChange', 'onChangeEnd', 'value'])
  assertUnsafeProps('FormSlider.thumbProps', thumbProps, ['children', 'name', 'onBlur'])

  return (
    <TextContext value={null}>
      <div className="flex flex-col gap-1">
        <Slider
          {...sliderProps}
          onChange={value => {
            const number = Array.isArray(value) ? value[0] : value
            const nextValue = normalize ? normalize(number, helpers) : number
            field.onChange(nextValue as FieldPathValue<TValues, TName>)
            onValueChange?.(nextValue, helpers)
          }}
          value={typeof field.value === 'number' ? field.value : (sliderProps?.minValue ?? 0)}
        >
          <Label>{label}</Label>
          <Slider.Output />
          <Slider.Track>
            <Slider.Fill />
            <Slider.Thumb {...thumbProps} name={field.name} onBlur={field.onBlur} />
          </Slider.Track>
        </Slider>
        {description ? <Description>{description}</Description> : null}
        {!hideErrorMessage && error ? <ErrorMessage>{error.message}</ErrorMessage> : null}
      </div>
    </TextContext>
  )
}

export type { FormSliderProps }
