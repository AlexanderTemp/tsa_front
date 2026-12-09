import type { ReactNode } from 'react'
import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form'

type FormFieldHelpers<TValues extends FieldValues, TName extends FieldPath<TValues>> = {
  form: UseFormReturn<TValues>
  name: TName
}

type FormFieldNormalizeMode = 'blur' | 'change'

type FormFieldState = {
  description?: ReactNode
  isDisabled?: boolean
  isHidden?: boolean
}

export type { FormFieldHelpers, FormFieldNormalizeMode, FormFieldState }
