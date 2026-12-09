import { Icon } from '@iconify/react/dist/offline'
import { forwardRef, memo } from 'react'
import type { AppIconProps } from './app-icon.types'

function normalizeSize(size: number | string) {
  return typeof size === 'number' ? `${size}px` : size
}

const AppIcon = forwardRef<SVGSVGElement, AppIconProps>(function AppIcon(props, ref) {
  const { icon, size = 20, ...rest } = props
  const ariaLabel = rest['aria-label']
  const ariaHidden = ariaLabel || rest.role ? rest['aria-hidden'] : true

  return <Icon ref={ref as never} aria-hidden={ariaHidden} height={normalizeSize(size)} icon={icon} width={normalizeSize(size)} {...rest} />
})

export default memo(AppIcon)
