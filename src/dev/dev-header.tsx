import { Button, buttonVariants } from '@heroui/react'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useMediaQuery } from '@/shared/hooks/use-media-query'
import { searchActions } from '@/shared/stores/search.store'
import { DropdownResponsive } from '@/shared/ui/dropdown/dropdown-responsive'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { AppSearch } from '@/shared/ui/search/app-search'
import { ThemeModeMenu } from '@/shared/ui/theme/theme-mode-menu'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'
import { DevIcon } from './form-builder/ui/dev-icon'
import { devToolsPaths } from './paths'

const devTools = [
  { label: 'Features', path: devToolsPaths.featureBuilder },
  { label: 'Componentes', path: devToolsPaths.componentCatalog },
  { label: 'Iconos', path: devToolsPaths.iconCatalog },
  { label: 'Contrato', path: devToolsPaths.contractChecker },
  { label: 'Flujo', path: devToolsPaths.flowMap },
]

const iconButtonClassName = 'text-muted hover:text-foreground'

type DevHeaderProps = {
  children?: ReactNode
  onBack?: { label: string; onPress: () => void }
  title: string
}

export function DevHeader({ children, onBack, title }: DevHeaderProps) {
  const { pathname } = useLocation()
  const isWide = useMediaQuery('(min-width: 1024px)')
  const backLabel = onBack?.label ?? 'Volver a la aplicación'

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-separator bg-content1 px-2 sm:gap-3 sm:px-3">
      <AppTooltip content={backLabel} placement="bottom">
        {onBack ? (
          <Button aria-label={backLabel} className={iconButtonClassName} isIconOnly onPress={onBack.onPress} size="sm" variant="ghost">
            <DevIcon name="back" />
          </Button>
        ) : (
          <Link
            aria-label={backLabel}
            className="flex size-8 shrink-0 items-center justify-center rounded-(--radius) text-muted outline-none transition-colors hover:bg-default hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/60"
            to="/"
          >
            <DevIcon name="back" />
          </Link>
        )}
      </AppTooltip>
      <h1 className="min-w-0 truncate text-[14px] font-semibold text-foreground">{title}</h1>
      {isWide ? null : (
        <DropdownResponsive
          ariaLabel="Herramientas de desarrollo"
          desktopPlacement="bottom start"
          renderTrigger={() => <DevIcon name="chevronDown" size={16} />}
          sections={[
            {
              items: devTools.map(tool => ({
                href: tool.path,
                isSelected: pathname.startsWith(tool.path),
                key: tool.path,
                label: tool.label,
              })),
              key: 'tools',
            },
          ]}
          size="sm"
          triggerClassName={`${buttonVariants({ isIconOnly: true, size: 'sm', variant: 'ghost' })} inline-flex shrink-0 ${iconButtonClassName}`}
        />
      )}

      <nav aria-label="Herramientas de desarrollo" className="ml-2 hidden items-center gap-0.5 rounded-full bg-default/60 p-0.5 lg:flex">
        {devTools.map(tool => {
          const isCurrent = pathname.startsWith(tool.path)
          return (
            <Link
              aria-current={isCurrent ? 'page' : undefined}
              className={`rounded-full px-3 py-1 text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/60 ${
                isCurrent ? 'bg-content1 text-foreground shadow-sm' : 'text-muted hover:text-foreground'
              }`}
              key={tool.path}
              to={tool.path}
            >
              {tool.label}
            </Link>
          )
        })}
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        <AppTooltip content="Buscar en la aplicación (Ctrl+K)" placement="bottom">
          <Button
            aria-label="Abrir búsqueda"
            className={iconButtonClassName}
            isIconOnly
            onPress={() => searchActions.open()}
            size="sm"
            variant="ghost"
          >
            <AppIcon icon={appIcons.action.search} size={18} />
          </Button>
        </AppTooltip>
        <ThemeModeMenu
          className={`${buttonVariants({ isIconOnly: true, size: 'sm', variant: 'ghost' })} inline-flex ${iconButtonClassName}`}
        />
        {children}
      </div>
      <AppSearch />
    </header>
  )
}
