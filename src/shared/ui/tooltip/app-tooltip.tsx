import { Kbd, Tooltip } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'

type TooltipRootProps = ComponentProps<typeof Tooltip>
type TooltipContentProps = ComponentProps<typeof Tooltip.Content>

type AppTooltipProps = Omit<TooltipRootProps, 'children'> & {
  children: ReactNode
  content: ReactNode
  contentClassName?: string
  offset?: TooltipContentProps['offset']
  placement?: TooltipContentProps['placement']
  shortcut?: ReactNode
  showArrow?: TooltipContentProps['showArrow']
  triggerAriaLabel?: string
  triggerClassName?: string
}

function cx(...classes: Array<false | null | string | undefined>) {
  return classes.filter(Boolean).join(' ')
}

export function AppTooltip({
  children,
  closeDelay = 0,
  content,
  contentClassName,
  delay = 250,
  offset,
  placement = 'bottom',
  shortcut,
  showArrow = true,
  triggerAriaLabel,
  triggerClassName,
  ...tooltipProps
}: AppTooltipProps) {
  const shouldWrapTrigger = Boolean(triggerClassName || triggerAriaLabel)
  const trigger = shouldWrapTrigger ? (
    <Tooltip.Trigger aria-label={triggerAriaLabel} className={triggerClassName}>
      {children}
    </Tooltip.Trigger>
  ) : (
    children
  )

  return (
    <Tooltip closeDelay={closeDelay} delay={delay} {...tooltipProps}>
      {trigger}
      <Tooltip.Content className={cx('app-tooltip', contentClassName)} offset={offset} placement={placement} showArrow={showArrow}>
        {showArrow ? <Tooltip.Arrow className="app-tooltip__arrow" /> : null}
        <span className="app-tooltip__inner">
          <span className="min-w-0">{content}</span>
          {shortcut ? <Kbd className="app-tooltip__shortcut">{shortcut}</Kbd> : null}
        </span>
      </Tooltip.Content>
    </Tooltip>
  )
}
