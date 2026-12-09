import { Card, Chip } from '@heroui/react'
import { useId } from 'react'
import { Link } from 'react-router-dom'
import type { SidebarCategory } from '@/app/navigation/sidebar-categories'
import type { SidebarResolvedItem } from '@/app/navigation/sidebar-registry'
import { StatusSection, StatusView } from '@/shared/ui/error/status-view'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { IconTile } from '@/shared/ui/icon-tile'
import { useAvailableModules } from '../lib/available-modules'

function ModuleStatusBadge({ item }: { item: SidebarResolvedItem }) {
  if (item.badge !== undefined) {
    return (
      <Chip color="accent" size="sm" variant="soft">
        {item.badge}
      </Chip>
    )
  }

  if (item.status === 'danger') {
    return (
      <Chip color="danger" size="sm" variant="soft">
        Atención
      </Chip>
    )
  }

  if (item.status === 'warning') {
    return (
      <Chip color="warning" size="sm" variant="soft">
        Revisar
      </Chip>
    )
  }

  if (item.status === 'new') {
    return (
      <Chip color="success" size="sm" variant="soft">
        Nuevo
      </Chip>
    )
  }

  return null
}

function ModuleLink({ item }: { item: SidebarResolvedItem }) {
  return (
    <Link
      className="group flex h-full items-start gap-3 rounded-[calc(var(--radius)*0.85)] p-3 transition-colors hover:bg-content2/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary/70"
      to={item.to}
    >
      <IconTile icon={item.icon} isGroupHoverHighlighted>
        <span className="text-xs font-semibold">{item.label.slice(0, 2).toUpperCase()}</span>
      </IconTile>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">{item.label}</span>
          <ModuleStatusBadge item={item} />
        </span>
        {item.description ? <span className="line-clamp-2 text-xs leading-[1.45] text-muted">{item.description}</span> : null}
        {item.secondaryLabel ? (
          <span className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            {item.secondaryIcon ? <AppIcon className="shrink-0" icon={item.secondaryIcon} size={13} /> : null}
            <span className="truncate">{item.secondaryLabel}</span>
          </span>
        ) : null}
      </span>
      <AppIcon
        className="mt-2.5 shrink-0 text-muted/50 transition-[translate,color] group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transition-none"
        icon={appIcons.layout.chevronRight}
        size={15}
      />
    </Link>
  )
}

function ModuleSection({ category }: { category: SidebarCategory }) {
  const headingId = useId()
  const { isPersonal, items, label } = category

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2 px-1">
        {isPersonal ? <AppIcon className="text-muted" icon={appIcons.action.tag} size={15} /> : null}
        <h2 className="text-sm font-semibold text-foreground" id={headingId}>
          {isPersonal ? <span className="sr-only">Etiqueta: </span> : null}
          {label}
        </h2>
        <Chip size="sm" variant="secondary">
          {items.length} {items.length === 1 ? 'módulo' : 'módulos'}
        </Chip>
      </div>
      <Card className="p-1.5">
        <ul className="grid gap-0.5 md:grid-cols-2 2xl:grid-cols-3">
          {items.map(item => (
            <li key={item.id}>
              <ModuleLink item={item} />
            </li>
          ))}
        </ul>
      </Card>
    </section>
  )
}

export function DashboardPage() {
  const { categories, total } = useAvailableModules()

  if (total === 0) {
    return (
      <StatusSection>
        <StatusView
          description="Solicita acceso a una persona administradora para ver aquí los módulos de tu rol."
          headingLevel={2}
          icon={appIcons.sidebarPage.home}
          title="No hay módulos disponibles"
        />
      </StatusSection>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      {categories.map(category => (
        <ModuleSection category={category} key={category.id} />
      ))}
    </div>
  )
}
