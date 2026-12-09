import { useEffect } from 'react'

const pressableSelector = '.button, [data-pressable="true"]'

function isDisabledPressable(element: HTMLElement) {
  return (
    element.hasAttribute('disabled') ||
    element.getAttribute('aria-disabled') === 'true' ||
    element.getAttribute('data-disabled') === 'true' ||
    element.getAttribute('data-ripple') === 'false'
  )
}

function createRipple(element: HTMLElement, event: PointerEvent) {
  const rect = element.getBoundingClientRect()
  const size = Math.max(rect.width, rect.height) * 2
  const ripple = document.createElement('span')

  ripple.className = 'press-ripple'
  ripple.style.setProperty('--press-ripple-size', `${size}px`)
  ripple.style.setProperty('--press-ripple-x', `${event.clientX - rect.left}px`)
  ripple.style.setProperty('--press-ripple-y', `${event.clientY - rect.top}px`)
  ripple.addEventListener('animationend', () => ripple.remove(), { once: true })

  element.append(ripple)
}

export function PressRippleProvider() {
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0) {
        return
      }

      const target = event.target

      if (!(target instanceof Element)) {
        return
      }

      const element = target.closest<HTMLElement>(pressableSelector)

      if (!element || isDisabledPressable(element)) {
        return
      }

      createRipple(element, event)
    }

    document.addEventListener('pointerdown', handlePointerDown, { capture: true })

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, { capture: true })
    }
  }, [])

  return null
}
