import type { ReactNode } from 'react'
import AppIcon from '@/shared/ui/icon/app-icon'
import type { AppIconName } from '@/shared/ui/icon/catalog'

type IconTileProps = {
  children?: ReactNode
  icon?: AppIconName
  /** Resalta el recuadro cuando el elemento padre con la clase `group` recibe hover. */
  isGroupHoverHighlighted?: boolean
  size?: 'sm' | 'md' | 'lg'
  tone?: 'neutral' | 'primary' | 'warning' | 'danger'
}

const sizeClassNames = { sm: 'size-8', md: 'size-10', lg: 'size-12' } as const
const iconSizes = { sm: 16, md: 18, lg: 20 } as const
const toneClassNames = {
  neutral: 'border-default/45 bg-content2/70 text-muted',
  primary: 'border-primary/25 bg-primary/10 text-primary shadow-[0_0_18px_-6px_var(--glow-a)]',
  warning: 'border-warning/30 bg-warning/10 text-warning',
  danger: 'border-danger/30 bg-danger/10 text-danger',
} as const
const groupHoverClassName =
  'transition-colors group-hover:border-primary/30 group-hover:bg-primary/10 group-hover:text-primary group-hover:shadow-[0_0_16px_-6px_var(--glow-a)]'

export function IconTile({ children, icon, isGroupHoverHighlighted = false, size = 'md', tone = 'neutral' }: IconTileProps) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-(--radius) border ${sizeClassNames[size]} ${toneClassNames[tone]} ${isGroupHoverHighlighted ? groupHoverClassName : ''}`}
    >
      {icon ? <AppIcon icon={icon} size={iconSizes[size]} /> : children}
    </span>
  )
}
