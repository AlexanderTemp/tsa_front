import { Button, Drawer, Modal, Spinner, Typography } from '@heroui/react'
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react'
import { featureModalLoaders } from '@/app/generated/feature-modals.generated'
import { type AnyFeatureModalDefinition, resolveFeatureModalValue } from '@/app/modal/feature-modal'
import { useClosingEntries } from '@/app/modal/use-closing-entries'
import { useMediaQuery } from '@/shared/hooks/use-media-query'
import { createLogger } from '@/shared/lib/logger'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { modalAccessKey, modalActions, useModalSelector } from '@/shared/stores/modal.store'
import type { ModalPresentationOptions, ModalSize } from '@/shared/types/modal.types'
import { DevSourceButton } from '@/shared/ui/dev-source-button'
import { AppErrorBoundary } from '@/shared/ui/error/app-error-boundary'
import { appToast } from '@/shared/ui/toast/app-toast'

const logger = createLogger('modal-host')

const drawerWidthClassNames: Record<ModalSize, string> = {
  xs: 'sm:w-80',
  sm: 'sm:w-96',
  md: 'sm:w-lg',
  lg: 'sm:w-160',
  xl: 'sm:w-3xl',
  '2xl': 'sm:w-4xl',
  '3xl': 'sm:w-5xl',
  '4xl': 'sm:w-6xl',
  '5xl': 'sm:w-7xl',
  cover: 'sm:w-4xl',
  full: 'w-screen max-w-none sm:w-screen',
}

// HeroUI solo define el modal hasta `lg`; los tamaños mayores agregan su clase en `heroui.css`.
const wideModalClassNames: Partial<Record<ModalSize, string>> = {
  xl: 'modal__dialog--xl',
  '2xl': 'modal__dialog--2xl',
  '3xl': 'modal__dialog--3xl',
  '4xl': 'modal__dialog--4xl',
  '5xl': 'modal__dialog--5xl',
}

type ModalContainerSize = ComponentProps<typeof Modal.Container>['size']

const mobileQuery = '(max-width: 768px)'

type OverlaySurfaceProps = {
  children: ReactNode
  dialogLabel: string
  isMobile: boolean
  /** `false` mientras se anima la salida de una ventana que ya se cerró. */
  isOpen: boolean
  onClose: () => void
  options: ModalPresentationOptions
}

function OverlaySurface({ children, dialogLabel, isMobile, isOpen, onClose, options }: OverlaySurfaceProps) {
  const onOpenChange = (nextIsOpen: boolean) => {
    if (!nextIsOpen) onClose()
  }
  const backdropVariant = options.backdropVariant ?? (isMobile ? 'blur' : undefined)

  if (options.presentation !== 'modal') {
    // En móvil solo cambia `placement`: pasar a otro componente al cruzar el ancho (al girar una tablet) montaría de nuevo
    // el contenido y perdería lo escrito en el formulario.
    const placement = isMobile ? 'bottom' : (options.drawerPlacement ?? 'right')
    const isSide = placement === 'left' || placement === 'right'

    return (
      <Drawer.Backdrop
        isDismissable={options.isDismissable}
        isKeyboardDismissDisabled={options.isKeyboardDismissDisabled}
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        variant={backdropVariant}
      >
        <Drawer.Content className={isMobile ? 'drawer__content--sheet' : undefined} placement={placement}>
          {/* El ancho va en el panel: Drawer.Content es la capa fija que lo ubica a lo ancho de la pantalla. */}
          <Drawer.Dialog aria-label={dialogLabel} className={isSide && options.size ? drawerWidthClassNames[options.size] : undefined}>
            {children}
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    )
  }

  return (
    <Modal.Backdrop
      isDismissable={options.isDismissable}
      isKeyboardDismissDisabled={options.isKeyboardDismissDisabled}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      variant={backdropVariant}
    >
      <Modal.Container
        placement={options.placement}
        scroll={options.scroll}
        size={options.size && wideModalClassNames[options.size] ? undefined : (options.size as ModalContainerSize)}
      >
        <Modal.Dialog aria-label={dialogLabel} className={options.size ? wideModalClassNames[options.size] : undefined}>
          {children}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}

export function ModalHost() {
  const accessKey = useAuthSelector(modalAccessKey)
  return accessKey ? <AuthenticatedModalHost key={accessKey} /> : null
}

function AuthenticatedModalHost() {
  const entries = useModalSelector(snapshot => snapshot.entries)
  const isMobile = useMediaQuery(mobileQuery)
  const closingEntries = useClosingEntries(entries)
  const [definitions, setDefinitions] = useState<Record<string, AnyFeatureModalDefinition>>({})
  const loadingKeys = useRef(new Set<string>())
  const modalLoaders = featureModalLoaders as Record<string, () => Promise<AnyFeatureModalDefinition>>

  useEffect(() => {
    // Sin cancelación al limpiar: una carga en curso debe completarse aunque el efecto se repita, o la clave
    // quedaría marcada como cargando y el modal mostraría el spinner para siempre.
    for (const entry of entries) {
      if (definitions[entry.key] || loadingKeys.current.has(entry.key)) {
        continue
      }

      const loader = modalLoaders[entry.key]

      if (!loader) {
        continue
      }

      loadingKeys.current.add(entry.key)

      void loader()
        .then((definition: AnyFeatureModalDefinition) => {
          setDefinitions(previousDefinitions => {
            if (previousDefinitions[entry.key]) {
              return previousDefinitions
            }

            return {
              ...previousDefinitions,
              [entry.key]: definition,
            }
          })
        })
        .catch((error: unknown) => {
          logger.error('Modal load failed', {
            key: entry.key,
            error: error instanceof Error ? error.message : String(error),
          })
          modalActions.closeByKey(entry.key)
          appToast.error('No se pudo abrir la ventana. Inténtalo de nuevo.')
        })
        .finally(() => {
          loadingKeys.current.delete(entry.key)
        })
    }
  }, [definitions, entries])

  if (entries.length === 0 && closingEntries.length === 0) {
    return null
  }

  const surfaces = [...entries.map(entry => ({ entry, isOpen: true })), ...closingEntries.map(entry => ({ entry, isOpen: false }))]

  return (
    <>
      {surfaces.map(({ entry, isOpen }) => {
        const definition = definitions[entry.key]
        const handleClose = () => {
          modalActions.close(entry.id)
        }

        if (!definition) {
          return (
            <OverlaySurface
              dialogLabel="Cargando modal"
              isMobile={isMobile}
              isOpen={isOpen}
              key={entry.id}
              onClose={handleClose}
              options={{ ...entry.options, isDismissable: false, isKeyboardDismissDisabled: true }}
            >
              <div className="flex items-center justify-center py-10">
                <Spinner />
              </div>
            </OverlaySurface>
          )
        }

        const Body = definition.body
        const Footer = definition.footer
        const resolvedTitle = resolveFeatureModalValue(definition.title, entry.props as Record<string, unknown>)
        const resolvedDescription = resolveFeatureModalValue(definition.description, entry.props as Record<string, unknown>)
        const resolvedCloseLabel = resolveFeatureModalValue(definition.closeLabel, entry.props as Record<string, unknown>) || 'Cerrar'
        const dialogLabel = typeof resolvedTitle === 'string' && resolvedTitle.trim() ? resolvedTitle : `Modal ${entry.key}`
        const options = {
          ...definition.options,
          ...entry.options,
        }

        const Parts = options.presentation === 'modal' ? Modal : Drawer

        return (
          <OverlaySurface
            dialogLabel={dialogLabel}
            isMobile={isMobile}
            isOpen={isOpen}
            key={entry.id}
            onClose={handleClose}
            options={options}
          >
            {definition.showCloseTrigger !== false ? <Parts.CloseTrigger /> : null}
            <DevSourceButton className="bottom-2 left-2" file={definition.devSource} target="el modal" />
            {/* Dentro del diálogo: el error conserva el foco atrapado y el botón de cierre. */}
            <AppErrorBoundary
              description="Ocurrió un error al mostrar este contenido. Puedes reintentar o cerrar la ventana."
              layout="inline"
              resetKeys={[entry.id]}
              title="No se pudo mostrar esta ventana"
            >
              {resolvedTitle || resolvedDescription ? (
                <Parts.Header>
                  {resolvedTitle ? <Parts.Heading>{resolvedTitle}</Parts.Heading> : null}
                  {resolvedDescription ? <Typography.Paragraph>{resolvedDescription}</Typography.Paragraph> : null}
                </Parts.Header>
              ) : null}
              <Parts.Body>
                <Body close={handleClose} modalId={entry.id} props={entry.props as Record<string, unknown>} />
              </Parts.Body>
              {Footer === null ? null : (
                <Parts.Footer>
                  {Footer ? (
                    <Footer close={handleClose} modalId={entry.id} props={entry.props as Record<string, unknown>} />
                  ) : (
                    <Button onPress={handleClose} variant="secondary">
                      {resolvedCloseLabel}
                    </Button>
                  )}
                </Parts.Footer>
              )}
            </AppErrorBoundary>
          </OverlaySurface>
        )
      })}
    </>
  )
}
