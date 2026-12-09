import { Card } from '@heroui/react'
import type { ComponentProps, KeyboardEvent, KeyboardEventHandler, MouseEvent, MouseEventHandler } from 'react'

type CardProps = ComponentProps<typeof Card>

type PressableCardPressEvent = KeyboardEvent<HTMLDivElement> | MouseEvent<HTMLDivElement>

type PressableCardProps = Omit<CardProps, 'aria-disabled' | 'data-pressable' | 'onClick' | 'onKeyDown'> & {
  isDisabled?: boolean
  isSelected?: boolean
  onClick?: MouseEventHandler<HTMLDivElement>
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>
  onPress?: (event: PressableCardPressEvent) => void
}

export function PressableCard({
  isDisabled,
  isSelected,
  onClick,
  onKeyDown,
  onPress,
  role = 'button',
  tabIndex,
  ...props
}: PressableCardProps) {
  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    onClick?.(event)

    if (!event.defaultPrevented && !isDisabled) {
      onPress?.(event)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)

    if (event.defaultPrevented || isDisabled || !onPress) {
      return
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onPress(event)
    }
  }

  return (
    <Card
      aria-disabled={isDisabled || undefined}
      aria-pressed={typeof isSelected === 'boolean' ? isSelected : undefined}
      data-disabled={isDisabled || undefined}
      data-pressable="true"
      data-selected={isSelected || undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role={role}
      tabIndex={isDisabled ? -1 : (tabIndex ?? 0)}
      {...props}
    />
  )
}
