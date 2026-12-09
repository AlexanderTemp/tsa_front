import { Fragment } from 'react'
import { Link } from 'react-router-dom'

export type ShellBreadcrumbItem = {
  label: string
  to?: string
}

export function ShellBreadcrumb({ items }: { items: ShellBreadcrumbItem[] }) {
  const visibleItems = items.filter((item, index) => item.label && item.label !== items[index - 1]?.label)

  return (
    <nav aria-label="Ruta de navegación" className="min-w-0 flex-1">
      <ol className="flex min-w-0 items-center gap-1.5 text-[13px]">
        {visibleItems.map((item, index) => {
          const isCurrent = index === visibleItems.length - 1

          return (
            <Fragment key={`${item.label}:${item.to ?? ''}`}>
              {index > 0 ? (
                <li aria-hidden="true" className="hidden shrink-0 text-muted/60 sm:block">
                  /
                </li>
              ) : null}
              <li className={`min-w-0 ${isCurrent ? 'shrink' : 'hidden shrink-0 sm:block'}`}>
                {isCurrent ? (
                  <span aria-current="page" className="block truncate font-medium text-foreground">
                    {item.label}
                  </span>
                ) : item.to ? (
                  <Link className="block truncate rounded-sm text-muted transition-colors hover:text-foreground" to={item.to}>
                    {item.label}
                  </Link>
                ) : (
                  <span className="block truncate text-muted">{item.label}</span>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
