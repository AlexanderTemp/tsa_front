import { Description, ErrorMessage, InputOTP, Label, REGEXP_ONLY_DIGITS, REGEXP_ONLY_DIGITS_AND_CHARS } from '@heroui/react'
import { type ComponentProps, type ReactNode, useId } from 'react'
import { TextContext } from 'react-aria-components/Text'
import { type FieldPath, type FieldPathValue, type FieldValues, useController, useFormContext } from 'react-hook-form'
import type { FormFieldHelpers } from './form.types'
import { assertUnsafeProps } from './form-guards'

type InputOTPProps = ComponentProps<typeof InputOTP>

type FormInputOTPProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  length: number
  charset?: 'digits' | 'alphanumeric'
  description?: ReactNode
  hideErrorMessage?: boolean
  normalize?: (value: string, helpers: FormFieldHelpers<TValues, TName>) => string
  onValueChange?: (value: string, helpers: FormFieldHelpers<TValues, TName>) => void
  inputOTPProps?: Omit<InputOTPProps, 'children' | 'defaultValue' | 'isInvalid' | 'maxLength' | 'name' | 'onBlur' | 'onChange' | 'value'>
}

export function FormInputOTP<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  charset = 'digits',
  description,
  hideErrorMessage = false,
  inputOTPProps,
  label,
  length,
  name,
  normalize,
  onValueChange,
}: FormInputOTPProps<TValues, TName>) {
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
  const labelId = useId()
  const descriptionId = useId()
  const errorId = useId()
  const describedBy = [description ? descriptionId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined

  assertUnsafeProps('FormInputOTP.inputOTPProps', inputOTPProps, [
    'children',
    'defaultValue',
    'isInvalid',
    'maxLength',
    'name',
    'onBlur',
    'onChange',
    'value',
  ])

  return (
    <TextContext value={null}>
      <div className="flex flex-col gap-2">
        <Label id={labelId}>{label}</Label>
        <InputOTP
          inputMode={charset === 'digits' ? 'numeric' : 'text'}
          pattern={charset === 'digits' ? REGEXP_ONLY_DIGITS : REGEXP_ONLY_DIGITS_AND_CHARS}
          {...inputOTPProps}
          aria-describedby={describedBy}
          aria-labelledby={labelId}
          isInvalid={Boolean(error)}
          maxLength={length}
          name={field.name}
          onBlur={field.onBlur}
          onChange={value => {
            const nextValue = normalize ? normalize(value, helpers) : value
            field.onChange(nextValue as FieldPathValue<TValues, TName>)
            onValueChange?.(nextValue, helpers)
          }}
          ref={field.ref}
          value={typeof field.value === 'string' ? field.value : ''}
        >
          <InputOTP.Group>
            {Array.from({ length }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: cada casilla es la posición del carácter; no hay otra identidad.
              <InputOTP.Slot index={index} key={index} />
            ))}
          </InputOTP.Group>
        </InputOTP>
        {description ? <Description id={descriptionId}>{description}</Description> : null}
        {!hideErrorMessage && error ? <ErrorMessage id={errorId}>{error.message}</ErrorMessage> : null}
      </div>
    </TextContext>
  )
}

export type { FormInputOTPProps }
