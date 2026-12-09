import type { ReactNode } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { HeadbarSearchButton, HeadbarSidebarToggle, HeadbarThemeMenu, HeadbarUserMenu } from '@/app/layouts/headbar-actions'
import { ShellBreadcrumb } from '@/app/layouts/shell-breadcrumb'
import { type ResolvedShellPanel, ShellFrame, useRouteLayout } from '@/app/layouts/shell-frame'
import { type RouteNavigationRegistryItem, resolveRouteNavigationItems } from '@/app/navigation/route-navigation-registry'
import type { ShellPanelActionItem, ShellPanelConfig } from '@/app/router/feature-manifest'
import { paths } from '@/shared/config/paths'
import { logout } from '@/shared/lib/auth-client'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { appIcons } from '@/shared/ui/icon/catalog'

type SettingsLayoutProps = {
  children?: ReactNode
}

const fallbackSettingsNavigationItem: RouteNavigationRegistryItem = {
  id: 'settings.fallback',
  icon: appIcons.action.settings,
  label: 'Configuración',
  section: 'Configuración',
  shell: 'settings',
  title: 'Configuración',
  to: paths.settings.account,
}

function isShellPanelConfig(panel: RouteNavigationRegistryItem['panel']): panel is ShellPanelConfig {
  return Boolean(panel && typeof panel === 'object')
}

function findCurrentSettingsItem(pathname: string, items: RouteNavigationRegistryItem[]) {
  return items.find(item => item.to === pathname) || items[0] || fallbackSettingsNavigationItem
}

function resolveSettingsPanelDescription(item: RouteNavigationRegistryItem) {
  if (isShellPanelConfig(item.panel) && item.panel.description !== undefined) {
    return item.panel.description
  }

  return item.description
}

function resolveSettingsPanelMeta(item: RouteNavigationRegistryItem) {
  if (isShellPanelConfig(item.panel) && item.panel.meta !== undefined) {
    return item.panel.meta
  }

  return item.section
}

function SettingsHeadbar({ currentItem }: { currentItem: RouteNavigationRegistryItem }) {
  return (
    <header className="app-headbar relative z-20 h-14 shrink-0 border-b">
      <div className="flex h-full items-center gap-2 px-3 sm:px-4">
        <HeadbarSidebarToggle />
        <ShellBreadcrumb
          items={[
            { label: 'Inicio', to: paths.dashboard.root },
            { label: currentItem.section || 'Configuración' },
            { label: currentItem.label },
          ]}
        />

        <div className="flex shrink-0 items-center gap-1">
          <HeadbarSearchButton className="lg:hidden" />
          <HeadbarThemeMenu />
          <HeadbarUserMenu />
        </div>
      </div>
    </header>
  )
}

function buildSettingsCategories(items: RouteNavigationRegistryItem[], pathname: string) {
  const groups = new Map<string, RouteNavigationRegistryItem[]>()

  for (const item of items) {
    const section = item.section || 'Configuración'
    const sectionItems = groups.get(section) || []
    sectionItems.push(item)
    groups.set(section, sectionItems)
  }

  const categories = [...groups.entries()].map(([section, sectionItems]) => ({
    id: section,
    items: sectionItems.map(item => ({
      ...item,
      matchPaths: item.matchPaths && item.matchPaths.length > 0 ? item.matchPaths : [item.to],
    })),
    label: section,
  }))

  const activeItemId = items.find(item => item.to === pathname)?.id

  return { activeItemId, categories }
}

export function SettingsLayout({ children }: SettingsLayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const layout = useRouteLayout()
  const isAuthenticated = useAuthSelector(snapshot => snapshot.isAuthenticated)
  const role = useAuthSelector(snapshot => snapshot.role)
  const permissions = useAuthSelector(snapshot => snapshot.permissions)
  const navigationItems = resolveRouteNavigationItems({
    authSnapshot: {
      isAuthenticated,
      role,
      permissions,
    },
    shell: 'settings',
  })
  const currentItem = findCurrentSettingsItem(location.pathname, navigationItems)
  const { activeItemId, categories } = buildSettingsCategories(navigationItems, location.pathname)

  const handleLogout = async () => {
    const result = await logout()
    if ('redirecting' in result) {
      return
    }
    navigate(paths.auth.login, { replace: true })
  }

  const actionItems: ShellPanelActionItem[] = [
    {
      id: 'settings.back-dashboard',
      label: 'Volver al inicio',
      description: 'Regresa al workspace principal de la aplicación.',
      icon: appIcons.action.back,
      onPress: () => navigate(paths.dashboard.root),
    },
    {
      id: 'settings.logout',
      label: 'Cerrar sesión',
      description: 'Finaliza la sesión actual y vuelve al acceso.',
      icon: appIcons.action.logout,
      onPress: () => {
        void handleLogout()
      },
    },
  ]

  const panel: ResolvedShellPanel = {
    actionItems,
    description: resolveSettingsPanelDescription(currentItem),
    eyebrow: 'Configuración',
    meta: resolveSettingsPanelMeta(currentItem),
    title: currentItem.label,
  }

  return (
    <ShellFrame
      activeItemId={activeItemId}
      categories={categories}
      headbar={<SettingsHeadbar currentItem={currentItem} />}
      layout={layout}
      panel={panel}
    >
      {layout === 'full' ? (children ?? <Outlet />) : <div className="max-w-5xl">{children ?? <Outlet />}</div>}
    </ShellFrame>
  )
}
