import { Chip } from '@heroui/react'
import { Fragment, type ReactNode, useEffect, useRef, useState } from 'react'
import { Focusable } from 'react-aria-components'
import { Link } from 'react-router-dom'
import type { SidebarCategory as NavigationCategory } from '@/app/navigation/sidebar-categories'
import type { SidebarResolvedItem } from '@/app/navigation/sidebar-registry'
import { openNavigationTagsModal } from '@/features/settings/modals/navigation-tags.modal'
import { appConfig } from '@/shared/config/app-config'
import { useMediaQuery } from '@/shared/hooks/use-media-query'
import { navigationActions, useNavigationSelector } from '@/shared/stores/navigation.store'
import { usePreferencesSelector } from '@/shared/stores/preferences.store'
import { searchActions } from '@/shared/stores/search.store'
import { AppLogo } from '@/shared/ui/brand/app-logo'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'
import { SearchShortcutKbd } from '@/shared/ui/kbd'
import { getCommandLabel } from '@/shared/ui/search/command-label'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'

type NavigationBadgeColor = 'accent' | 'default' | 'success' | 'warning' | 'danger'

function resolveBadgeColor(status?: SidebarResolvedItem['status']): NavigationBadgeColor {
  switch (status) {
    case 'success':
      return 'success'
    case 'warning':
      return 'warning'
    case 'danger':
      return 'danger'
    case 'new':
      return 'accent'
    default:
      return 'default'
  }
}

function resolveStatusToneClass(tone?: SidebarResolvedItem['status']) {
  switch (tone) {
    case 'success':
      return 'text-success'
    case 'warning':
      return 'text-warning'
    case 'danger':
      return 'text-danger'
    // `info` queda neutro: el acento de algunas familias es rojo y lo haría parecer un error.
    case 'new':
      return 'text-primary'
    default:
      return 'text-muted'
  }
}

function resolveStatusIcon(status?: SidebarResolvedItem['status']): AppIconName | undefined {
  switch (status) {
    case 'success':
      return appIcons.status.success
    case 'warning':
      return appIcons.status.warning
    case 'danger':
      return appIcons.status.danger
    case 'info':
      return appIcons.status.info
    case 'new':
      return appIcons.status.new
    default:
      return undefined
  }
}

const sidebarRowClassName =
  'sidebar-row flex w-full items-center gap-2.5 rounded-(--sidebar-item-radius) text-left transition-colors duration-150'

function SidebarItemTagsButton({ isActive, item }: { isActive: boolean; item: SidebarResolvedItem }) {
  return (
    <button
      aria-label={`Etiquetas de ${item.label}`}
      className={`absolute top-1/2 right-1 flex size-6 -translate-y-1/2 items-center justify-center rounded-(--sidebar-item-radius) opacity-0 transition-opacity focus-visible:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100 ${
        isActive
          ? 'text-(--sidebar-active-fg)/70 hover:bg-(--sidebar-active-fg)/15 hover:text-(--sidebar-active-fg)'
          : 'text-(--sidebar-muted) hover:bg-(--sidebar-hover-bg) hover:text-(--sidebar-fg)'
      }`}
      onClick={() => openNavigationTagsModal({ label: item.label, path: item.to })}
      type="button"
    >
      <AppIcon icon={appIcons.action.tag} size={14} />
    </button>
  )
}

function SidebarNavItem({
  item,
  isActive,
  isCollapsed,
  onSelect,
}: {
  item: SidebarResolvedItem
  isActive: boolean
  isCollapsed: boolean
  onSelect: () => void
}) {
  const statusIcon = resolveStatusIcon(item.status)
  const hasPreferences = usePreferencesSelector(snapshot => snapshot.ownerId !== null)
  const collapsedLabel = item.secondaryLabel ? `${item.label}: ${item.secondaryLabel}` : item.label

  const link = (
    <Link
      aria-current={isActive ? 'page' : undefined}
      aria-label={isCollapsed ? collapsedLabel : undefined}
      className={`sidebar-item group/item ${sidebarRowClassName} min-h-8 py-1.5 ${isCollapsed ? 'justify-center px-0' : `pl-2 ${hasPreferences ? 'pr-8' : 'pr-2'}`} ${
        isActive
          ? 'bg-(--sidebar-active-bg) text-(--sidebar-active-fg) shadow-(--sidebar-active-shadow)'
          : 'text-(--sidebar-muted) hover:bg-(--sidebar-hover-bg) hover:text-(--sidebar-fg)'
      }`}
      onClick={onSelect}
      to={item.to}
    >
      <span
        className={`relative flex size-5 shrink-0 items-center justify-center transition-colors ${
          isActive ? 'text-(--sidebar-active-icon)' : 'text-(--sidebar-icon) group-hover/item:text-(--sidebar-fg)'
        }`}
      >
        <AppIcon icon={item.icon || appIcons.page.docs} size={18} />
        {statusIcon ? (
          <span
            className={`absolute -right-1 -top-1 inline-flex size-3 items-center justify-center ${resolveStatusToneClass(item.status)}`}
          >
            <AppIcon icon={statusIcon} size={11} />
          </span>
        ) : null}
      </span>

      {isCollapsed ? null : (
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="sidebar-item-label truncate text-[13px] font-medium leading-5">{item.label}</span>
          {item.secondaryLabel ? (
            <span className={`flex min-w-0 items-center gap-1.5 text-[11px] leading-4 ${resolveStatusToneClass(item.secondaryTone)}`}>
              {item.secondaryIcon ? <AppIcon className="shrink-0" icon={item.secondaryIcon} size={12} /> : null}
              <span className="truncate">{item.secondaryLabel}</span>
            </span>
          ) : null}
        </span>
      )}

      {!isCollapsed && item.badge !== undefined ? (
        <Chip color={resolveBadgeColor(item.status)} size="sm" variant="soft">
          {item.badge}
        </Chip>
      ) : null}
    </Link>
  )

  if (isCollapsed) {
    // Focusable conecta el tooltip con elementos nativos (Link, button), que no consumen su contexto. El texto
    // ya es la etiqueta del enlace: se oculta del árbol accesible para que no se lea también como descripción.
    return (
      <AppTooltip content={<span aria-hidden="true">{collapsedLabel}</span>} delay={150} placement="right">
        <Focusable>{link}</Focusable>
      </AppTooltip>
    )
  }

  if (!hasPreferences) {
    return link
  }

  return (
    <div className="group/row relative">
      {link}
      <SidebarItemTagsButton isActive={isActive} item={item} />
    </div>
  )
}

function SidebarCategory({
  category,
  activeItemId,
  isCollapsed,
  onSelect,
}: {
  category: NavigationCategory
  activeItemId?: string
  isCollapsed: boolean
  onSelect: () => void
}) {
  const hasActiveItem = category.items.some(item => item.id === activeItemId)
  const [isOpen, setIsOpen] = useState(true)
  const [hadActiveItem, setHadActiveItem] = useState(hasActiveItem)

  // Al navegar a una opción de esta categoría se abre; se ajusta en el render, sin un efecto que pinte dos veces.
  if (hasActiveItem !== hadActiveItem) {
    setHadActiveItem(hasActiveItem)
    if (hasActiveItem) setIsOpen(true)
  }

  const items = category.items.map(item => (
    <SidebarNavItem isActive={item.id === activeItemId} isCollapsed={isCollapsed} item={item} key={item.id} onSelect={onSelect} />
  ))

  if (isCollapsed || !category.label) {
    return <div className="flex flex-col gap-px">{items}</div>
  }

  return (
    <div className="flex flex-col">
      <button
        aria-expanded={isOpen}
        className="sidebar-group-label group/label flex h-7 w-full items-center gap-1 rounded-(--sidebar-item-radius) px-2 text-left text-[11.5px] font-medium tracking-[0.01em] text-(--sidebar-label) transition-colors hover:text-(--sidebar-fg)"
        onClick={() => setIsOpen(previous => !previous)}
        type="button"
      >
        <span className="min-w-0 flex-1 truncate">{category.label}</span>
        <span
          className={`shrink-0 transition-[opacity,transform] duration-200 ${
            isOpen ? 'rotate-90 opacity-0 group-hover/label:opacity-100 group-focus-visible/label:opacity-100' : 'opacity-100'
          }`}
        >
          <AppIcon icon={appIcons.layout.chevronRight} size={12} />
        </span>
      </button>

      <div
        className="grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none"
        inert={!isOpen}
        style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">
          <div className="flex flex-col gap-px">{items}</div>
        </div>
      </div>
    </div>
  )
}

function SidebarBrand({ isCollapsed }: { isCollapsed: boolean }) {
  return (
    <div className={`sidebar-brand flex h-14 shrink-0 items-center gap-2.5 ${isCollapsed ? 'justify-center px-2' : 'px-4'}`}>
      <span className="sidebar-brand-mark flex size-7 shrink-0 items-center justify-center rounded-(--sidebar-item-radius) bg-primary">
        <AppLogo className="size-4.5 text-primary-foreground!" />
      </span>
      {isCollapsed ? null : (
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[13px] font-semibold leading-4 text-(--sidebar-fg)">{appConfig.app.name}</span>
          <span className="truncate text-[11px] leading-4 text-(--sidebar-muted)">Versión {appConfig.app.version}</span>
        </span>
      )}
    </div>
  )
}

function SidebarSearchTrigger({ isCollapsed }: { isCollapsed: boolean }) {
  if (isCollapsed) {
    return (
      <AppTooltip content="Buscar" delay={150} placement="right" shortcut={getCommandLabel()}>
        <Focusable>
          <button
            aria-label="Abrir búsqueda"
            className={`${sidebarRowClassName} h-8 justify-center text-(--sidebar-icon) hover:bg-(--sidebar-hover-bg) hover:text-(--sidebar-fg)`}
            onClick={() => searchActions.open()}
            type="button"
          >
            <AppIcon icon={appIcons.action.search} size={18} />
          </button>
        </Focusable>
      </AppTooltip>
    )
  }

  return (
    <button
      className="sidebar-search flex h-8 w-full items-center gap-2 rounded-(--sidebar-item-radius) border border-(--sidebar-search-border) bg-(--sidebar-search-bg) pl-2 pr-1.5 text-left text-[13px] text-(--sidebar-muted) transition-colors hover:border-(--sidebar-search-border-hover) hover:text-(--sidebar-fg)"
      onClick={() => searchActions.open()}
      type="button"
    >
      <AppIcon className="shrink-0" icon={appIcons.action.search} size={16} />
      <span className="min-w-0 flex-1 truncate">Buscar</span>
      <SearchShortcutKbd />
    </button>
  )
}

export function TraditionalSidebar({
  activeItemId,
  categories,
  isMobileOpen,
  autoCollapseWhenCompact = false,
  renderFooter,
}: {
  activeItemId?: string
  categories: NavigationCategory[]
  isMobileOpen: boolean
  autoCollapseWhenCompact?: boolean
  renderFooter?: (state: { isCollapsed: boolean }) => ReactNode
}) {
  const userCollapsed = useNavigationSelector(snapshot => snapshot.isCollapsed)
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const isCompactViewport = useMediaQuery('(min-width: 1024px) and (max-width: 1279px)')
  const forceCollapsed = autoCollapseWhenCompact && isCompactViewport
  const isCollapsed = isDesktop && (userCollapsed || forceCollapsed)
  const hasItems = categories.some(category => category.items.length > 0)
  const asideRef = useRef<HTMLElement>(null)
  const isDrawerOpen = !isDesktop && isMobileOpen
  const [hasBeenVisible, setHasBeenVisible] = useState(isDesktop || isDrawerOpen)

  // El drawer cerrado queda `inert`: su pie se monta la primera vez que se ve, para que sus controles puedan recibir foco.
  if ((isDesktop || isDrawerOpen) && !hasBeenVisible) {
    setHasBeenVisible(true)
  }

  const footer = hasBeenVisible ? renderFooter?.({ isCollapsed }) : null

  // Drawer abierto: el resto del shell queda `inert` (ShellFrame), así que el foco entra al menú,
  // Escape lo cierra y al cerrarse el foco vuelve al control que lo abrió.
  useEffect(() => {
    if (!isDrawerOpen) {
      return
    }

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    asideRef.current?.querySelector<HTMLElement>('a[href], button:not([disabled])')?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        navigationActions.closeMobile()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus()
    }
  }, [isDrawerOpen])

  return (
    <aside
      aria-label={isDrawerOpen ? 'Menú' : undefined}
      data-collapsed={isCollapsed ? 'true' : undefined}
      // Cerrado como drawer queda fuera de pantalla: `inert` lo saca también del foco y del árbol accesible.
      inert={!isDesktop && !isMobileOpen}
      ref={asideRef}
      className={`traditional-sidebar fixed inset-y-0 left-0 z-40 flex h-full w-(--sidebar-width,264px) shrink-0 flex-col border-r border-(--sidebar-border) transition-[translate,width] duration-300 ease-out-quint motion-reduce:transition-none lg:static lg:translate-x-0 lg:w-(--sidebar-resolved-width,264px) ${
        isMobileOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <SidebarBrand isCollapsed={isCollapsed} />

      <div className={`shrink-0 pb-2 ${isCollapsed ? 'px-2' : 'px-3'}`}>
        <SidebarSearchTrigger isCollapsed={isCollapsed} />
      </div>

      <nav aria-label="Navegación" className={`flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-2 ${isCollapsed ? 'px-2' : 'px-3'}`}>
        {categories.map((category, index) => (
          <Fragment key={category.id}>
            {isCollapsed && index > 0 ? <span aria-hidden="true" className="mx-2 h-px shrink-0 bg-(--sidebar-border)" /> : null}
            <SidebarCategory
              activeItemId={activeItemId}
              category={category}
              isCollapsed={isCollapsed}
              onSelect={() => navigationActions.closeMobile()}
            />
          </Fragment>
        ))}
        {!hasItems ? <p className="px-2 py-6 text-center text-[13px] text-(--sidebar-muted)">Sin módulos disponibles.</p> : null}
      </nav>

      {footer ? (
        <div className={`sidebar-footer shrink-0 border-t border-(--sidebar-border) ${isCollapsed ? 'p-2' : 'p-2.5'}`}>{footer}</div>
      ) : null}
    </aside>
  )
}

export type { NavigationCategory }
