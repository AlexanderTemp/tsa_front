/** @public */
export type ModalPlacement = 'auto' | 'top' | 'center' | 'bottom'

export type ModalSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | 'cover' | 'full'

/** @public */
export type ModalBackdropVariant = 'opaque' | 'blur' | 'transparent'

/** @public */
export type ModalScrollBehavior = 'inside' | 'outside'

/** @public */
export type ModalPresentation = 'modal' | 'drawer'

/** @public */
export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom'

export type ModalPresentationOptions = {
  backdropVariant?: ModalBackdropVariant
  drawerPlacement?: DrawerPlacement
  isDismissable?: boolean
  isKeyboardDismissDisabled?: boolean
  placement?: ModalPlacement
  /** Por defecto `'drawer'`, a la derecha (`drawerPlacement`). */
  presentation?: ModalPresentation
  scroll?: ModalScrollBehavior
  size?: ModalSize
}

export type ModalEntrySnapshot<Props = unknown> = {
  id: string
  key: string
  options?: ModalPresentationOptions
  props: Props
}
