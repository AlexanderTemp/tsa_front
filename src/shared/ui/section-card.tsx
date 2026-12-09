import { Card } from '@heroui/react'
import type { ReactNode } from 'react'

type SectionCardProps = {
  aside?: ReactNode
  children?: ReactNode
  description?: ReactNode
  title: ReactNode
}

export function SectionCard({ aside, children, description, title }: SectionCardProps) {
  return (
    <section>
      <Card className="overflow-hidden" variant="default">
        <Card.Header className="flex-row items-start justify-between gap-4 border-b border-default/45 px-4 py-3">
          <div className="min-w-0">
            <Card.Title className="text-sm font-semibold text-foreground">{title}</Card.Title>
            {description ? <Card.Description className="mt-1 text-xs leading-5 text-muted">{description}</Card.Description> : null}
          </div>
          {aside ? <div className="shrink-0">{aside}</div> : null}
        </Card.Header>
        {children ? <Card.Content className="p-4">{children}</Card.Content> : null}
      </Card>
    </section>
  )
}
