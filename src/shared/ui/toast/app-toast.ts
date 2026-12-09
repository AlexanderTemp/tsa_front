import { toast } from '@heroui/react'
import type { ActionResult } from '@shared/core/types/action.types'
import type { ReactNode } from 'react'

type HeroToastOptions = NonNullable<Parameters<typeof toast>[1]>
type HeroToastVariantOptions = Omit<HeroToastOptions, 'variant'>
type HeroToastPromiseOptions = Parameters<(typeof toast)['promise']>[1]
type HeroToastVariant = HeroToastOptions['variant']

type ActionResultToastOptions = {
  errorDescription?: ReactNode
  errorMessage?: ReactNode
  successDescription?: ReactNode
  successMessage?: ReactNode
}

type ConfirmToastOptions = {
  confirmLabel?: ReactNode
  description?: ReactNode
  onConfirm: () => void | Promise<void>
  timeout?: number
  variant?: HeroToastVariant
}

type ConfirmActionToastOptions = Omit<ConfirmToastOptions, 'onConfirm'> & {
  action: () => Promise<ActionResult>
}

const genericErrorMessage = 'No se pudo completar la operación.'

function errorMessageOf(error: unknown) {
  return error instanceof Error && error.message ? error.message : genericErrorMessage
}

function resolveMessage(message: ReactNode | undefined, fallback: ReactNode) {
  if (message === undefined || message === null || message === '') {
    return fallback
  }

  return message
}

function showActionResultToast(result: ActionResult, options: ActionResultToastOptions = {}) {
  if (result.status === 'success') {
    return toast.success(resolveMessage(result.message, options.successMessage || 'Operación completada correctamente.'), {
      description: options.successDescription,
    })
  }

  return toast.danger(resolveMessage(result.message, options.errorMessage || genericErrorMessage), {
    description: options.errorDescription,
  })
}

export function withSuccessToast<Values, Result extends ActionResult>(action: (values: Values) => Promise<Result>) {
  return async (values: Values) => {
    const result = await action(values)
    if (result.status === 'success') showActionResultToast(result)
    return result
  }
}

export const appToast = {
  success(message: ReactNode, options?: HeroToastVariantOptions) {
    return toast.success(message, options)
  },
  info(message: ReactNode, options?: HeroToastVariantOptions) {
    return toast.info(message, options)
  },
  warning(message: ReactNode, options?: HeroToastVariantOptions) {
    return toast.warning(message, options)
  },
  error(message: ReactNode, options?: HeroToastVariantOptions) {
    return toast.danger(message, options)
  },
  loading(message: ReactNode, options?: HeroToastVariantOptions) {
    return toast(message, {
      ...options,
      isLoading: true,
      timeout: 0,
    })
  },
  confirm(message: ReactNode, options: ConfirmToastOptions) {
    let toastId = ''

    toastId = toast(message, {
      description: options.description,
      timeout: options.timeout ?? 0,
      variant: options.variant ?? 'warning',
      actionProps: {
        children: options.confirmLabel || 'Confirmar',
        onPress: () => {
          toast.close(toastId)
          Promise.resolve()
            .then(options.onConfirm)
            .catch(error => toast.danger(errorMessageOf(error)))
        },
      },
    })

    return toastId
  },
  confirmAction(message: ReactNode, { action, ...options }: ConfirmActionToastOptions) {
    return this.confirm(message, {
      ...options,
      onConfirm: async () => {
        showActionResultToast(await action())
      },
    })
  },
  promise<T>(promise: Promise<T> | (() => Promise<T>), options: HeroToastPromiseOptions) {
    return toast.promise(promise, options)
  },
  fromActionResult(result: ActionResult, options?: ActionResultToastOptions) {
    return showActionResultToast(result, options)
  },
  close(key: string) {
    toast.close(key)
  },
}
