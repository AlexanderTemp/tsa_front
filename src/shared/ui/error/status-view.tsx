import type { ReactNode } from 'react'
import AppIcon from '@/shared/ui/icon/app-icon'
import type { AppIconName } from '@/shared/ui/icon/catalog'

type StatusTone = 'danger' | 'neutral' | 'warning'

type StatusViewProps = {
  actions?: ReactNode
  children?: ReactNode
  code?: string
  description: ReactNode
  headingLevel?: 1 | 2
  icon: AppIconName
  isAlert?: boolean
  title: ReactNode
  tone?: StatusTone
}

const toneClassNames: Record<StatusTone, string> = {
  danger: 'border-danger/25 bg-danger/10 text-danger',
  neutral: 'border-default/55 bg-content2/70 text-muted',
  warning: 'border-warning/30 bg-warning/12 text-warning',
}

export function StatusView({
  actions,
  children,
  code,
  description,
  headingLevel = 1,
  icon,
  isAlert = false,
  title,
  tone = 'neutral',
}: StatusViewProps) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2'

  return (
    <div className="flex w-full max-w-lg flex-col items-center text-center">
      <span
        className={`flex size-14 items-center justify-center rounded-[calc(var(--radius)*1.4)] border shadow-surface ${toneClassNames[tone]}`}
      >
        <AppIcon icon={icon} size={26} />
      </span>

      <div className="mt-5" role={isAlert ? 'alert' : undefined}>
        {code ? <p className="font-mono text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Error {code}</p> : null}
        <Heading className={`text-xl font-semibold text-balance text-foreground ${code ? 'mt-1.5' : ''}`}>{title}</Heading>
        <p className="mx-auto mt-2 max-w-md text-sm text-pretty text-muted">{description}</p>
      </div>

      {actions ? <div className="mt-6 flex flex-wrap justify-center gap-2">{actions}</div> : null}
      {children ? <div className="mt-8 w-full">{children}</div> : null}
    </div>
  )
}

export function StatusSection({ children }: { children: ReactNode }) {
  return <div className="flex min-h-[min(34rem,calc(100dvh-12rem))] items-center justify-center px-4 py-12">{children}</div>
}
