import { Form as HeroForm } from '@heroui/react'
import { zodResolver } from '@hookform/resolvers/zod'
import type { ActionResult, ErrorState, SuccessState, ValidationIssue } from '@shared/core/types/action.types'
import { type ComponentProps, type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import {
  type DefaultValues,
  type FieldErrors,
  type FieldPath,
  type FieldValues,
  FormProvider,
  type UseFormRegister,
  type UseFormReturn,
  useForm,
} from 'react-hook-form'
import type { z } from 'zod'
import { useOwnerSource } from '@/shared/lib/dev-source'
import { DevSourceButton } from '@/shared/ui/dev-source-button'
import type { FormFieldState } from './form.types'

type AppFormMode = 'onBlur' | 'onChange' | 'onSubmit' | 'onTouched' | 'all'
type HeroFormProps = Omit<ComponentProps<typeof HeroForm>, 'children' | 'onSubmit'>

type AppFormHelpers<TValues extends FieldValues> = {
  form: UseFormReturn<TValues>
  formId: string
}

type AppFormResult<SuccessData, ErrorData> = ActionResult<SuccessData, ErrorData>

/** @public */
export type AppFormRenderProps<TValues extends FieldValues, SuccessData, ErrorData> = {
  form: UseFormReturn<TValues>
  formId: string
  register: UseFormRegister<TValues>
  errors: FieldErrors<TValues>
  state: AppFormResult<SuccessData, ErrorData> | null
  isPending: boolean
  isValid: boolean
  canSubmit: boolean
}

type AppFormProps<
  TValues extends FieldValues,
  SuccessData = Record<string, unknown>,
  ErrorData = Record<string, unknown>,
> = HeroFormProps & {
  schema: z.ZodType<TValues, TValues>
  defaultValues?: DefaultValues<TValues>
  /** Estado que la pantalla da a los campos: los ocultos (`isHidden`) no se validan ni se envían. */
  fields?: Partial<Record<string, FormFieldState>>
  mode?: AppFormMode
  submitAction: (
    values: TValues,
    helpers: AppFormHelpers<TValues>
  ) => Promise<AppFormResult<SuccessData, ErrorData>> | AppFormResult<SuccessData, ErrorData>
  onSuccess?: (result: SuccessState<SuccessData>, helpers: AppFormHelpers<TValues>) => Promise<void> | void
  onError?: (result: ErrorState<ErrorData>, helpers: AppFormHelpers<TValues>) => Promise<void> | void
  children: (props: AppFormRenderProps<TValues, SuccessData, ErrorData>) => ReactNode
}

function applyValidationIssues<TValues extends FieldValues>(form: UseFormReturn<TValues>, issues?: ValidationIssue[]) {
  if (!issues?.length) {
    return
  }

  for (const issue of issues) {
    form.setError(issue.path as FieldPath<TValues>, {
      type: 'server',
      message: issue.message,
    })
  }
}

export function AppForm<TValues extends FieldValues, SuccessData = Record<string, unknown>, ErrorData = Record<string, unknown>>({
  children,
  defaultValues,
  fields,
  id,
  mode = 'onChange',
  onError,
  onSuccess,
  schema,
  submitAction,
  validationBehavior = 'aria',
  ...formProps
}: AppFormProps<TValues, SuccessData, ErrorData>) {
  const generatedId = useId()
  const devSource = useOwnerSource()
  const formId = id || generatedId
  const [state, setState] = useState<AppFormResult<SuccessData, ErrorData> | null>(null)
  const [isPending, setIsPending] = useState(false)
  const submitLock = useRef(false)
  const hiddenFields = useRef<string[]>([])
  hiddenFields.current = Object.entries(fields ?? {})
    .flatMap(([name, state]) => (state?.isHidden ? [name] : []))
    .sort()
  const hiddenFieldsKey = JSON.stringify(hiddenFields.current)
  const previousHiddenFieldsKey = useRef(hiddenFieldsKey)

  const form = useForm<TValues, undefined, TValues>({
    defaultValues,
    mode,
    resolver: (values, context, options) => {
      const hidden = hiddenFields.current
      const visibleValues =
        hidden.length === 0 ? values : Object.fromEntries(Object.entries(values).filter(([name]) => !hidden.includes(name)))
      return zodResolver<TValues, undefined, TValues>(schema)(visibleValues as TValues, context, options)
    },
  })

  useEffect(() => {
    if (previousHiddenFieldsKey.current === hiddenFieldsKey) return
    previousHiddenFieldsKey.current = hiddenFieldsKey
    void form.trigger()
  }, [form, hiddenFieldsKey])

  const editedFields = useRef(new Set<string>())

  useEffect(() => {
    const subscription = form.watch((_values, { name, type }) => {
      if (!name) {
        editedFields.current.clear()
        return
      }

      const field = name.split('.')[0]
      if (type === 'change') editedFields.current.add(field)
      if (!(mode === 'onChange' || mode === 'all' || form.formState.isSubmitted)) return

      const related = new Set([...editedFields.current, ...Object.keys(form.formState.errors)])
      related.delete(field)
      if (related.size > 0) void form.trigger([...related] as FieldPath<TValues>[])
    })
    return () => subscription.unsubscribe()
  }, [form, mode])

  const canSubmit = form.formState.isValid && !isPending
  const helpers: AppFormHelpers<TValues> = {
    form,
    formId,
  }

  const handleSubmit = form.handleSubmit(async values => {
    form.clearErrors()
    setState(null)
    setIsPending(true)

    try {
      const result = await submitAction(values, helpers)
      setState(result)

      if (result.status === 'error') {
        applyValidationIssues(form, result.errors)

        if (onError) {
          await onError(result, helpers)
        }

        return
      }

      if (onSuccess) {
        await onSuccess(result, helpers)
      }
    } catch (error) {
      const fallbackResult = {
        status: 'error',
        message: error instanceof Error ? error.message : 'Unexpected form submission error',
      } as ErrorState<ErrorData>

      setState(fallbackResult)

      if (onError) {
        await onError(fallbackResult, helpers)
      }
    } finally {
      setIsPending(false)
    }
  })

  const submitOnce = async (event: FormEvent<HTMLFormElement>) => {
    if (submitLock.current) {
      event.preventDefault()
      return
    }

    submitLock.current = true

    try {
      await handleSubmit(event)
    } finally {
      submitLock.current = false
    }
  }

  return (
    <FormProvider {...form}>
      <HeroForm {...formProps} id={formId} validationBehavior={validationBehavior} onSubmit={submitOnce}>
        {/* `@container`: `FormGrid` reparte las columnas según el ancho del formulario, no de la pantalla. */}
        <div className="@container relative flex flex-col gap-5">
          <DevSourceButton className="right-0 top-0" file={devSource} hasFormData hasFormEditor target="el formulario" />
          {children({
            canSubmit,
            errors: form.formState.errors,
            form,
            formId,
            isPending,
            isValid: form.formState.isValid,
            register: form.register,
            state,
          })}
        </div>
      </HeroForm>
    </FormProvider>
  )
}

export type { AppFormProps }
