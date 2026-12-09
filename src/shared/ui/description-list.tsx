import type { ReactNode } from 'react'
import type { AppIconName } from '@/shared/ui/icon/catalog'
import { IconTile } from '@/shared/ui/icon-tile'

export type DescriptionItem = {
  icon?: AppIconName
  label: ReactNode
  value: ReactNode
}

export function DescriptionList({ columns = 1, items }: { columns?: 1 | 2; items: DescriptionItem[] }) {
  return (
    <dl className={`grid gap-4 ${columns === 2 ? 'sm:grid-cols-2' : ''}`}>
      {items.map((item, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: la lista es estática y el label puede no ser texto.
        <div className="flex min-w-0 items-start gap-3" key={index}>
          {item.icon ? <IconTile icon={item.icon} size="sm" /> : null}
          <div className="min-w-0">
            <dt className="text-xs text-muted">{item.label}</dt>
            <dd className="mt-0.5 text-sm wrap-break-word text-foreground">{item.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  )
}
