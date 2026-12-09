import { Button, Typography } from '@heroui/react'
import { defineFeatureModal, type FeatureModalRenderProps } from '@/app/modal/feature-modal'
import { type ModalOpenOptions, modalActions } from '@/shared/stores/modal.store'

export type DemoHealthCheckModalProps = {
  description?: string
  heading?: string
}

function DemoHealthCheckModalBody({ props }: FeatureModalRenderProps<DemoHealthCheckModalProps>) {
  void props

  return <Typography.Paragraph>Reemplaza este contenido con el flujo real: confirmación, formulario o detalle.</Typography.Paragraph>
}

function DemoHealthCheckModalFooter({ close }: FeatureModalRenderProps<DemoHealthCheckModalProps>) {
  return (
    <>
      <Button onPress={close} variant="secondary">
        Cancelar
      </Button>
      <Button onPress={close}>Confirmar</Button>
    </>
  )
}

const demoHealthCheckModal = defineFeatureModal<DemoHealthCheckModalProps>({
  key: 'demo.healthCheck',
  title: props => props.heading || 'Estado del sistema',
  description: props => props.description || 'Resumen del estado de los servicios de la plataforma.',
  body: DemoHealthCheckModalBody,
  footer: DemoHealthCheckModalFooter,
})

export function openDemoHealthCheckModal(props: DemoHealthCheckModalProps = {}, options?: ModalOpenOptions) {
  return modalActions.open(demoHealthCheckModal.key, props, options)
}

export default demoHealthCheckModal
