import type { ModalOptions } from '../../../src/dev/feature-builder/core/generator-options'
import { ensureFeatureExists } from './action'
import { GeneratorError } from './errors'
import { singleQuoted, toCamelCase, toPascalCase } from './naming'
import type { GeneratorWorkspace } from './workspace'

function createModalTemplate(featureDirectoryName: string, options: ModalOptions) {
  const featureKey = toCamelCase(featureDirectoryName)
  const baseName = `${toPascalCase(featureDirectoryName)}${toPascalCase(options.name)}`
  const modalBodyComponentName = `${baseName}ModalBody`
  const modalFooterComponentName = `${baseName}ModalFooter`
  const modalDefinitionName = `${featureKey}${toPascalCase(options.name)}Modal`
  const modalPropsName = `${baseName}ModalProps`
  const openHelperName = `open${baseName}Modal`
  const title = singleQuoted(options.title)

  return `import { Button } from '@heroui/react'
import { defineFeatureModal, type FeatureModalRenderProps } from '@/app/modal/feature-modal'
import { modalActions, type ModalOpenOptions } from '@/shared/stores/modal.store'

export type ${modalPropsName} = {
  description?: string
  heading?: string
}

function ${modalBodyComponentName}({ props }: FeatureModalRenderProps<${modalPropsName}>) {
  void props

  return <p>Reemplaza este contenido con el flujo real: confirmación, formulario o detalle.</p>
}

function ${modalFooterComponentName}({ close }: FeatureModalRenderProps<${modalPropsName}>) {
  return (
    <>
      <Button onPress={close} variant="secondary">
        Cancelar
      </Button>
      <Button onPress={close}>Confirmar</Button>
    </>
  )
}

const ${modalDefinitionName} = defineFeatureModal<${modalPropsName}>({
  key: '${featureKey}.${toCamelCase(options.name)}',
  title: props => props.heading || '${title}',
  description: props => props.description || 'Flujo pendiente de implementar para ${title}.',
  options: {
    backdropVariant: '${options.backdrop}',${options.presentation === 'modal' ? `\n    placement: '${options.placement}',\n    presentation: 'modal',` : ''}
    size: '${options.size}',
  },
  body: ${modalBodyComponentName},
  footer: ${modalFooterComponentName},
})

export function ${openHelperName}(props: ${modalPropsName} = {}, options?: ModalOpenOptions) {
  return modalActions.open(${modalDefinitionName}.key, props, options)
}

export default ${modalDefinitionName}
`
}

export function planModal(workspace: GeneratorWorkspace, featureDirectoryName: string, options: ModalOptions) {
  ensureFeatureExists(workspace, featureDirectoryName)
  const modalFile = `src/features/${featureDirectoryName}/modals/${options.name}.modal.tsx`

  if (workspace.exists(modalFile)) {
    throw new GeneratorError(`El modal ya existe: ${modalFile}`, 409)
  }

  workspace.write(modalFile, createModalTemplate(featureDirectoryName, options))
}
