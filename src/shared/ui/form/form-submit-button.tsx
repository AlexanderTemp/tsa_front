import { Button, Spinner } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import { useFormState } from 'react-hook-form'

type ButtonProps = ComponentProps<typeof Button>

type FormSubmitButtonProps = Omit<ButtonProps, 'children' | 'isPending' | 'type'> & {
  children: ReactNode
  requireChanges?: boolean
}

// Durante el envío usa `isPending` y no `isDisabled`: conserva el foco y bloquea el envío implícito con Enter.
export function FormSubmitButton({ children, isDisabled, requireChanges = false, ...buttonProps }: FormSubmitButtonProps) {
  const { isDirty, isSubmitting, isValid } = useFormState()

  return (
    <Button {...buttonProps} isDisabled={isDisabled || !isValid || (requireChanges && !isDirty)} isPending={isSubmitting} type="submit">
      {isSubmitting ? <Spinner color="current" size="sm" /> : null}
      {children}
    </Button>
  )
}

export type { FormSubmitButtonProps }
