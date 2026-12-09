import type { IconProps } from '@iconify/react'
import type { AppIconName } from './catalog'

export type AppIconProps = {
  icon: AppIconName
  size?: number | string
} & Omit<IconProps, 'height' | 'icon' | 'width'>
