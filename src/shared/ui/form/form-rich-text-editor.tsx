import { Description, ErrorMessage, Label, Skeleton } from '@heroui/react'
import { lazy, type ReactNode, Suspense, useId } from 'react'
import { TextContext } from 'react-aria-components/Text'
import { type FieldPath, type FieldPathValue, type FieldValues, useController, useFormContext } from 'react-hook-form'
import type { FormFieldHelpers } from './form.types'

// Tiptap pesa más que el resto de los campos: se carga solo en las pantallas que usan este campo.
const RichTextEditor = lazy(() => import('./rich-text-editor').then(module => ({ default: module.RichTextEditor })))

type FormRichTextEditorProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  description?: ReactNode
  hideErrorMessage?: boolean
  isDisabled?: boolean
  minRows?: number
  placeholder?: string
  normalize?: (value: string, helpers: FormFieldHelpers<TValues, TName>) => string
  onValueChange?: (value: string, helpers: FormFieldHelpers<TValues, TName>) => void
}

/**
 * Texto enriquecido guardado como Markdown: se valida como cualquier cadena y se muestra con el
 * componente Markdown, que lo sanitiza.
 */
export function FormRichTextEditor<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  description,
  hideErrorMessage = false,
  isDisabled,
  label,
  minRows = 5,
  name,
  normalize,
  onValueChange,
  placeholder,
}: FormRichTextEditorProps<TValues, TName>) {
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

  return (
    <TextContext value={null}>
      <div className="flex flex-col gap-1">
        <Label id={labelId}>{label}</Label>
        <Suspense fallback={<Skeleton className="w-full rounded-(--field-radius)" style={{ height: `${minRows * 1.65 + 4.5}em` }} />}>
          <RichTextEditor
            describedBy={describedBy}
            isDisabled={isDisabled}
            isInvalid={Boolean(error)}
            labelId={labelId}
            minRows={minRows}
            onBlur={field.onBlur}
            onChange={markdown => {
              const nextValue = normalize ? normalize(markdown, helpers) : markdown
              field.onChange(nextValue as FieldPathValue<TValues, TName>)
              onValueChange?.(nextValue, helpers)
            }}
            placeholder={placeholder}
            ref={field.ref}
            value={typeof field.value === 'string' ? field.value : ''}
          />
        </Suspense>
        {description ? <Description id={descriptionId}>{description}</Description> : null}
        {!hideErrorMessage && error ? <ErrorMessage id={errorId}>{error.message}</ErrorMessage> : null}
      </div>
    </TextContext>
  )
}

export type { FormRichTextEditorProps }
