import { defineFeatureModal, type FeatureModalRenderProps, formModalOptions } from '@/app/modal/feature-modal'
import { modalActions } from '@/shared/stores/modal.store'
import { SettingsNavigationTagsForm } from '../components/navigation-tags-form'

export type NavigationTagsModalProps = {
  label: string
  path: string
}

function NavigationTagsModalBody({ close, props }: FeatureModalRenderProps<NavigationTagsModalProps>) {
  return <SettingsNavigationTagsForm onCancel={close} onSubmitted={close} path={props.path} />
}

const navigationTagsModal = defineFeatureModal<NavigationTagsModalProps>({
  key: 'settings.navigationTags',
  title: props => `Etiquetas de ${props.label}`,
  description: 'Cada etiqueta agrupa sus opciones en el menú y sirve para encontrarlas en la búsqueda.',
  body: NavigationTagsModalBody,
  footer: null,
  options: { ...formModalOptions, presentation: 'modal', size: 'sm' },
})

export function openNavigationTagsModal(props: NavigationTagsModalProps) {
  return modalActions.open(navigationTagsModal.key, props)
}

export default navigationTagsModal
