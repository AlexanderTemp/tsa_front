import { Button, buttonVariants } from '@heroui/react'
import { useMediaQuery } from '@/shared/hooks/use-media-query'
import { navigationActions, useNavigationSelector } from '@/shared/stores/navigation.store'
import { searchActions } from '@/shared/stores/search.store'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { ThemeModeMenu } from '@/shared/ui/theme/theme-mode-menu'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'
import { AppUserMenu } from './app-user-menu'

const headbarActionClassName = 'headbar-action shrink-0 rounded-full text-muted hover:text-foreground'

export function HeadbarSearchButton({ className = '' }: { className?: string }) {
  return (
    <Button
      aria-label="Abrir búsqueda"
      className={`${headbarActionClassName} ${className}`}
      isIconOnly
      onPress={() => searchActions.open()}
      size="md"
      variant="ghost"
    >
      <AppIcon icon={appIcons.action.search} size={19} />
    </Button>
  )
}

/** En escritorio la cuenta está en el pie del sidebar; no se monta oculta para no dejar un control sin foco posible. */
export function HeadbarUserMenu() {
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  return isDesktop ? null : <AppUserMenu />
}

export function HeadbarThemeMenu() {
  return (
    <ThemeModeMenu
      className={`${buttonVariants({ isIconOnly: true, size: 'md', variant: 'ghost' })} inline-flex ${headbarActionClassName}`}
      iconSize={19}
    />
  )
}

export function HeadbarSidebarToggle() {
  const isCollapsed = useNavigationSelector(snapshot => snapshot.isCollapsed)
  const collapseLabel = isCollapsed ? 'Expandir menú' : 'Contraer menú'

  return (
    <>
      <Button
        aria-label="Abrir menú"
        className={`${headbarActionClassName} lg:hidden`}
        isIconOnly
        onPress={() => navigationActions.openMobile()}
        size="md"
        variant="ghost"
      >
        <AppIcon icon={appIcons.layout.menu} size={19} />
      </Button>
      {/* Entre 1024 y 1279 px el sidebar se contrae solo, así que el control se oculta. */}
      <AppTooltip content={collapseLabel} delay={150} placement="bottom">
        <Button
          aria-label={collapseLabel}
          aria-pressed={isCollapsed}
          className={`${headbarActionClassName} hidden xl:inline-flex`}
          isIconOnly
          onPress={() => navigationActions.toggleCollapsed()}
          size="md"
          variant="ghost"
        >
          <AppIcon icon={appIcons.layout.sidebarCollapse} size={19} />
        </Button>
      </AppTooltip>
    </>
  )
}
