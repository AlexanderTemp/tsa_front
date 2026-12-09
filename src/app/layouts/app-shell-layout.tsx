import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation, useMatches } from 'react-router-dom'
import { buildSidebarCategories } from '@/app/navigation/sidebar-categories'
import { resolveSidebarItems, type SidebarResolvedItem } from '@/app/navigation/sidebar-registry'
import type { FeatureRouteHandle, ShellPanelConfig, ShellPanelDefinition } from '@/app/router/feature-manifest'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { navigationActions, useNavigationSelector } from '@/shared/stores/navigation.store'
import { usePreferencesSelector } from '@/shared/stores/preferences.store'
import { AppHeadbar } from './app-headbar'
import { type ResolvedShellPanel, ShellFrame } from './shell-frame'
import { ShellPanelRuntimeProvider } from './shell-panel-context'

type RuntimeShellPanelState = {
  panel: ShellPanelDefinition
  routeKey: string
}

function hasShellPanelField(panel: ShellPanelConfig, key: keyof ShellPanelConfig) {
  return Object.hasOwn(panel, key)
}

function isShellPanelConfig(panel: ShellPanelDefinition | undefined): panel is ShellPanelConfig {
  return Boolean(panel && typeof panel === 'object')
}

function mergeShellPanelConfig(
  base: ShellPanelDefinition | undefined,
  override: ShellPanelDefinition | undefined
): ShellPanelDefinition | undefined {
  if (override === undefined) {
    return base
  }

  if (override === false) {
    return false
  }

  if (override === true) {
    return base ?? true
  }

  if (!isShellPanelConfig(base)) {
    return override
  }

  return {
    ...base,
    ...override,
    actionItems: hasShellPanelField(override, 'actionItems') ? override.actionItems : base?.actionItems,
    actions: hasShellPanelField(override, 'actions') ? override.actions : base?.actions,
    content: hasShellPanelField(override, 'content') ? override.content : base?.content,
    meta: hasShellPanelField(override, 'meta') ? override.meta : base?.meta,
  }
}

function resolveShellPanelConfig(
  panel: ShellPanelDefinition | undefined,
  handle: FeatureRouteHandle | undefined
): ResolvedShellPanel | null {
  if (!panel) {
    return null
  }

  if (panel === true) {
    return {
      actionItems: [],
      description: handle?.description,
      title: handle?.title,
    }
  }

  return {
    actionItems: panel.actionItems ?? [],
    actions: panel.actions,
    content: panel?.content,
    description: hasShellPanelField(panel, 'description') ? panel.description || undefined : handle?.description,
    eyebrow: panel.eyebrow || undefined,
    meta: panel.meta,
    title: hasShellPanelField(panel, 'title') ? panel.title || undefined : handle?.title,
  }
}

function scoreSidebarItemMatch({
  hasActiveHashItem,
  hash,
  item,
  pathname,
}: {
  hasActiveHashItem: boolean
  hash: string
  item: SidebarResolvedItem
  pathname: string
}) {
  if (item.to.includes('#') && `${pathname}${hash}` === item.to) {
    return 10_000 + item.to.length
  }

  if (hasActiveHashItem) {
    return -1
  }

  return item.matchPaths.reduce((score, matchPath) => {
    if (pathname === matchPath) {
      return Math.max(score, 5_000 + matchPath.length)
    }

    if (item.matchMode !== 'exact' && pathname.startsWith(`${matchPath}/`)) {
      return Math.max(score, matchPath.length)
    }

    return score
  }, -1)
}

function findActiveSidebarItem({
  hasActiveHashItem,
  hash,
  items,
  pathname,
}: {
  hasActiveHashItem: boolean
  hash: string
  items: SidebarResolvedItem[]
  pathname: string
}) {
  return items
    .map(item => ({
      item,
      score: scoreSidebarItemMatch({ hasActiveHashItem, hash, item, pathname }),
    }))
    .filter(candidate => candidate.score >= 0)
    .sort((left, right) => right.score - left.score)[0]?.item
}

export function AppShellLayout() {
  const location = useLocation()
  const matches = useMatches()
  const [runtimePanelState, setRuntimePanelState] = useState<RuntimeShellPanelState | null>(null)
  const navigationModules = useNavigationSelector(snapshot => snapshot.modules)
  const isAuthenticated = useAuthSelector(snapshot => snapshot.isAuthenticated)
  const role = useAuthSelector(snapshot => snapshot.role)
  const permissions = useAuthSelector(snapshot => snapshot.permissions)
  const tags = usePreferencesSelector(snapshot => snapshot.preferences.tags)

  useEffect(() => {
    if (location.pathname) {
      navigationActions.closeMobile()
    }
  }, [location.pathname])

  const setRuntimePanel = useCallback(
    (panel: ShellPanelDefinition | null) => {
      setRuntimePanelState(panel !== null ? { panel, routeKey: location.key } : null)
    },
    [location.key]
  )

  const items = resolveSidebarItems({ isAuthenticated, role, permissions }, navigationModules)
  const hasActiveHashItem = items.some(item => item.to.includes('#') && `${location.pathname}${location.hash}` === item.to)
  const categories = buildSidebarCategories(items, { tags })
  const activeItem = findActiveSidebarItem({
    hasActiveHashItem,
    hash: location.hash,
    items,
    pathname: location.pathname,
  })
  const activeCategoryId = activeItem ? (activeItem.section ?? '') : categories[0]?.id
  const activeCategory = categories.find(category => category.id === activeCategoryId) || categories[0]
  const currentMatch = [...matches].reverse().find(match => {
    const handle = match.handle as FeatureRouteHandle | undefined
    return Boolean(handle?.title)
  })
  const currentHandle = currentMatch?.handle as FeatureRouteHandle | undefined
  const currentTitle = currentHandle?.title || 'Workspace'
  const runtimePanel = runtimePanelState?.routeKey === location.key ? runtimePanelState.panel : undefined
  const shellPanelConfig = mergeShellPanelConfig(currentHandle?.panel, runtimePanel)
  const shellPanel = resolveShellPanelConfig(shellPanelConfig, currentHandle)

  return (
    <ShellFrame
      activeItemId={activeItem?.id}
      categories={categories}
      headbar={<AppHeadbar categoryLabel={activeItem ? activeCategory?.label : undefined} currentTitle={currentTitle} />}
      layout={currentHandle?.layout}
      panel={shellPanel}
    >
      <ShellPanelRuntimeProvider onPanelChange={setRuntimePanel}>
        <Outlet />
      </ShellPanelRuntimeProvider>
    </ShellFrame>
  )
}
