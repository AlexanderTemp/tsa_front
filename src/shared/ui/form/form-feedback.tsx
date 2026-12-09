import { Alert, Button } from '@heroui/react'
import type { ActionResult } from '@shared/core/types/action.types'
import type { ReactNode } from 'react'
import { FormSubmitButton } from './form-submit-button'

export function FormErrorAlert({ state, title = 'No se pudo guardar' }: { state: ActionResult | null; title?: ReactNode }) {
  if (state?.status !== 'error') {
    return null
  }

  return (
    <Alert status="danger">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{title}</Alert.Title>
        <Alert.Description>{state.message}</Alert.Description>
      </Alert.Content>
    </Alert>
  )
}

type FormActionsProps = {
  onCancel?: () => void
  requireChanges?: boolean
  submitLabel: ReactNode
}

export function FormActions({ onCancel, requireChanges, submitLabel }: FormActionsProps) {
  return (
    <div className="flex justify-end gap-2">
      {onCancel ? (
        <Button onPress={onCancel} variant="secondary">
          Cancelar
        </Button>
      ) : null}
      <FormSubmitButton requireChanges={requireChanges}>{submitLabel}</FormSubmitButton>
    </div>
  )
}
