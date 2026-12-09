import { Card } from '@heroui/react'
import type { ReactNode } from 'react'
import AppIcon from '@/shared/ui/icon/app-icon'
import type { AppIconName } from '@/shared/ui/icon/catalog'

type DemoSectionCardProps = {
  actions?: ReactNode
  children: ReactNode
  description: string
  icon: AppIconName
  title: string
}

export function DemoSectionCard({ actions, children, description, icon, title }: DemoSectionCardProps) {
  return (
    <Card className="overflow-hidden" variant="transparent">
      <Card.Header className="border-b border-default/45 pb-4">
        <div className="flex w-full items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-(--radius) border border-primary/25 bg-primary/10 text-primary shadow-[0_0_18px_-6px_var(--glow-a)]">
            <AppIcon icon={icon} size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <Card.Title>{title}</Card.Title>
            <Card.Description>{description}</Card.Description>
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      </Card.Header>
      <Card.Content className="pt-4">{children}</Card.Content>
    </Card>
  )
}
