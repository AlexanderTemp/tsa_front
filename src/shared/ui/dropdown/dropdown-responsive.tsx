import { Button, Modal, Popover, Typography } from '@heroui/react'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMediaQuery } from '@/shared/hooks/use-media-query'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'

/** @public */
export type DropdownResponsiveItem = {
  key: string
  label?: ReactNode
  description?: ReactNode
  icon?: AppIconName
  iconSize?: number
  endContent?: ReactNode
  href?: string
  onPress?: () => void | Promise<void>
  isReadOnly?: boolean
  isSelected?: boolean
  isVisible?: boolean
  color?: 'default' | 'danger'
  className?: string
  content?: ReactNode | ((helpers: { close: () => void; isMobile: boolean }) => ReactNode)
}

type DropdownResponsiveSection = {
  key: string
  title?: ReactNode
  items: DropdownResponsiveItem[]
}

type DropdownResponsiveProps = {
  ariaLabel?: string
  dialogLabel?: string
  sections: DropdownResponsiveSection[]
  renderTrigger: (props: { isOpen: boolean; onPress: () => void }) => ReactNode
  desktopPlacement?: 'bottom' | 'bottom left' | 'bottom right' | 'bottom start' | 'bottom end' | 'top' | 'top start' | 'top end'
  panelClassName?: string
  itemClassName?: string
  size?: 'md' | 'sm'
  triggerClassName?: string
  triggerTooltip?: ReactNode
  triggerTooltipPlacement?: 'right' | 'bottom'
}

function isInternalHref(href?: string): href is string {
  return Boolean(href?.startsWith('/') && !href.startsWith('//'))
}

function resolveItemContent(item: DropdownResponsiveItem, helpers: { close: () => void; isMobile: boolean }) {
  if (typeof item.content === 'function') {
    return item.content(helpers)
  }

  return item.content
}

function DropdownResponsivePanel({
  close,
  isCompact = false,
  isMobile,
  itemClassName,
  panelClassName,
  sections,
}: {
  close: () => void
  isCompact?: boolean
  isMobile: boolean
  itemClassName?: string
  panelClassName?: string
  sections: DropdownResponsiveSection[]
}) {
  const navigate = useNavigate()
  const visibleSections = sections
    .map(section => ({
      ...section,
      items: section.items.filter(item => item.isVisible !== false),
    }))
    .filter(section => section.items.length > 0)

  const handleItemPress = async (item: DropdownResponsiveItem) => {
    if (item.isReadOnly) {
      return
    }

    await item.onPress?.()

    if (item.href) {
      if (isInternalHref(item.href)) {
        navigate(item.href)
      } else if (typeof window !== 'undefined') {
        window.location.assign(item.href)
      }
    }

    close()
  }

  return (
    <div className={`dropdown-panel ${panelClassName || 'w-75 p-3'}`}>
      <div className="flex flex-col gap-2">
        {visibleSections.map(section => (
          <div className="flex flex-col gap-1" key={section.key}>
            {section.title ? (
              <Typography.Paragraph size="xs" color="muted" weight="medium" className="px-2 pt-1 uppercase">
                {section.title}
              </Typography.Paragraph>
            ) : null}

            {section.items.map(item => {
              const customContent = resolveItemContent(item, { close, isMobile })

              if (customContent) {
                return (
                  <div className={item.className} key={item.key}>
                    {customContent}
                  </div>
                )
              }

              return (
                <button
                  className={`dropdown-item flex w-full items-center text-left ${isCompact ? 'gap-2.5 rounded-xl px-2 py-1.5' : 'gap-3 rounded-2xl px-3 py-2.5'} transition-colors ${item.color === 'danger' ? 'text-danger' : 'text-foreground'} ${itemClassName || ''} ${item.className || ''}`}
                  aria-pressed={item.isSelected}
                  data-danger={item.color === 'danger' || undefined}
                  disabled={item.isReadOnly}
                  key={item.key}
                  onClick={() => {
                    void handleItemPress(item)
                  }}
                  type="button"
                >
                  {item.icon ? (
                    <span
                      className={`dropdown-item-icon flex shrink-0 items-center justify-center rounded-full ${isCompact ? 'size-6' : 'size-8'} ${item.color === 'danger' ? 'bg-danger/10 text-danger' : 'text-muted'}`}
                    >
                      <AppIcon icon={item.icon} size={item.iconSize || 18} />
                    </span>
                  ) : null}

                  <div className="min-w-0 flex-1">
                    <Typography.Paragraph
                      className={`truncate font-medium ${isCompact ? 'text-sm' : 'text-[15px]'} ${item.color === 'danger' ? 'text-danger' : 'text-foreground'}`}
                    >
                      {item.label}
                    </Typography.Paragraph>
                    {item.description ? (
                      <Typography.Paragraph size="sm" color="muted" className="mt-0.5 line-clamp-1">
                        {item.description}
                      </Typography.Paragraph>
                    ) : null}
                  </div>

                  {item.endContent ? <div className="shrink-0">{item.endContent}</div> : null}
                  {item.isSelected ? <AppIcon className="shrink-0 text-primary" icon={appIcons.status.selected} size={16} /> : null}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

export function DropdownResponsive({
  ariaLabel = 'Abrir opciones',
  desktopPlacement = 'bottom end',
  dialogLabel = ariaLabel,
  itemClassName,
  panelClassName,
  renderTrigger,
  sections,
  size = 'md',
  triggerClassName,
  triggerTooltip,
  triggerTooltipPlacement = 'right',
}: DropdownResponsiveProps) {
  const isMobile = useMediaQuery('(max-width: 768px)')
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!isMobile) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isMobile])

  const close = () => {
    setIsOpen(false)
  }

  const handleTriggerPress = () => {
    setIsOpen(previousState => !previousState)
  }

  const trigger = renderTrigger({
    isOpen,
    onPress: handleTriggerPress,
  })

  if (isMobile) {
    return (
      <>
        <button aria-label={ariaLabel} className={triggerClassName || 'contents'} onClick={handleTriggerPress} type="button">
          {trigger}
        </button>
        <Modal.Backdrop isDismissable isOpen={isOpen} onOpenChange={setIsOpen} variant="blur">
          <Modal.Container placement="bottom" scroll="inside" size="lg">
            <Modal.Dialog aria-label={dialogLabel}>
              <Modal.Body className="px-3 pb-0 pt-3">
                <DropdownResponsivePanel
                  close={close}
                  isMobile
                  itemClassName={itemClassName}
                  panelClassName="w-full rounded-none border-0 bg-transparent p-0 shadow-none"
                  sections={sections}
                />
              </Modal.Body>
              <Modal.Footer className="px-3 pb-3 pt-2">
                <Button fullWidth onPress={close} variant="secondary">
                  Cerrar
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </>
    )
  }

  return (
    <Popover isOpen={isOpen} onOpenChange={setIsOpen}>
      {triggerTooltip ? (
        // Dentro del Popover: el disparador recibe a la vez el contexto del tooltip y el de apertura.
        <AppTooltip content={triggerTooltip} delay={150} placement={triggerTooltipPlacement}>
          <Popover.Trigger aria-label={ariaLabel} className={triggerClassName}>
            {trigger}
          </Popover.Trigger>
        </AppTooltip>
      ) : (
        <Popover.Trigger aria-label={ariaLabel} className={triggerClassName}>
          {trigger}
        </Popover.Trigger>
      )}
      <Popover.Content placement={desktopPlacement}>
        <Popover.Dialog aria-label={dialogLabel}>
          <DropdownResponsivePanel
            close={close}
            isCompact={size === 'sm'}
            isMobile={false}
            itemClassName={itemClassName}
            panelClassName={panelClassName}
            sections={sections}
          />
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  )
}

export type { DropdownResponsiveProps, DropdownResponsiveSection }
