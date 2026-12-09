import type { AccessRule } from '@shared/core/access'
import type { AuthSnapshot } from '@shared/core/types/auth.types'
import { appManifests } from '@/app/router/app-manifests'
import { canAccess } from '@/shared/lib/access-control'
import type { AppIconName } from '@/shared/ui/icon/catalog'
import {
  type FeatureManifest,
  type FeatureRouteDefaults,
  type FeatureRouteDefinition,
  type RouteShell,
  resolveAccessRule,
  type ShellPanelDefinition,
} from '../router/feature-manifest'

export type RouteNavigationRegistryItem = AccessRule & {
  description?: string
  icon?: AppIconName
  id: string
  label: string
  matchMode?: 'exact' | 'prefix'
  matchPaths?: string[]
  order?: number
  panel?: ShellPanelDefinition
  section?: string
  shell: RouteShell
  title: string
  to: string
}

type CollectRouteNavigationItemsOptions = {
  defaults: FeatureRouteDefaults
  feature: string
  parentPath?: string
  routes: FeatureRouteDefinition[]
}

type ResolveRouteNavigationItemsOptions = {
  authSnapshot?: Pick<AuthSnapshot, 'isAuthenticated' | 'role' | 'permissions'>
  shell?: RouteShell
}

const navigationSectionOrder = ['', 'Ejemplos', 'Administración', 'Configuración', 'General'] as const

function resolveRouteShell(route: FeatureRouteDefinition, defaults: FeatureRouteDefaults) {
  return route.shell ?? defaults.shell ?? 'none'
}

function joinRoutePath(parentPath: string | undefined, routePath: string | undefined, isIndex?: boolean) {
  if (isIndex) {
    return parentPath
  }

  if (!routePath) {
    return undefined
  }

  if (routePath.startsWith('/')) {
    return routePath
  }

  if (!parentPath || parentPath === '/') {
    return `/${routePath}`
  }

  return `${parentPath.replace(/\/$/, '')}/${routePath}`
}

function createNavigationId(feature: string, routePath: string) {
  const normalizedPath = routePath
    .replace(/^\//, '')
    .replace(/[^a-zA-Z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')

  return normalizedPath ? `${feature}.${normalizedPath}` : `${feature}.root`
}

function collectRouteNavigationItemsFromRoutes({
  defaults,
  feature,
  parentPath,
  routes,
}: CollectRouteNavigationItemsOptions): RouteNavigationRegistryItem[] {
  return routes.flatMap(route => {
    const routePath = joinRoutePath(parentPath, route.path, route.index)
    const navigation = route.navigation
    const shell = resolveRouteShell(route, defaults)
    const accessRule = resolveAccessRule(route, defaults)
    const childDefaults = {
      ...defaults,
      access: route.access ?? defaults.access,
      ...accessRule,
      shell,
    } satisfies FeatureRouteDefaults
    const childItems = route.children
      ? collectRouteNavigationItemsFromRoutes({
          defaults: childDefaults,
          feature,
          parentPath: routePath,
          routes: route.children,
        })
      : []

    if (!routePath || !navigation) {
      return childItems
    }

    const item: RouteNavigationRegistryItem = {
      ...accessRule,
      description: navigation.description ?? route.description,
      icon: navigation.icon,
      id: navigation.id ?? createNavigationId(feature, routePath),
      label: navigation.label ?? route.title,
      matchMode: navigation.matchMode,
      matchPaths: navigation.matchPaths,
      order: navigation.order,
      panel: route.panel,
      section: navigation.section,
      shell,
      title: route.title,
      to: routePath,
    }

    return [item, ...childItems]
  })
}

function collectRouteNavigationItems(manifests: readonly FeatureManifest[]) {
  return manifests.flatMap(manifest =>
    collectRouteNavigationItemsFromRoutes({
      defaults: manifest.defaults ?? {},
      feature: manifest.feature,
      routes: manifest.routes,
    })
  )
}

function sortRouteNavigationItems(left: RouteNavigationRegistryItem, right: RouteNavigationRegistryItem) {
  const leftSection = left.section ?? ''
  const rightSection = right.section ?? ''

  if (leftSection !== rightSection) {
    const leftSectionIndex = navigationSectionOrder.indexOf(leftSection as (typeof navigationSectionOrder)[number])
    const rightSectionIndex = navigationSectionOrder.indexOf(rightSection as (typeof navigationSectionOrder)[number])

    if (leftSectionIndex !== -1 || rightSectionIndex !== -1) {
      return (
        (leftSectionIndex === -1 ? Number.MAX_SAFE_INTEGER : leftSectionIndex) -
        (rightSectionIndex === -1 ? Number.MAX_SAFE_INTEGER : rightSectionIndex)
      )
    }

    return leftSection.localeCompare(rightSection)
  }

  return (left.order || 0) - (right.order || 0)
}

const routeNavigationRegistry = collectRouteNavigationItems(appManifests).slice().sort(sortRouteNavigationItems)

export function resolveRouteNavigationItems({ authSnapshot, shell }: ResolveRouteNavigationItemsOptions = {}) {
  return routeNavigationRegistry.filter(item => {
    if (shell && item.shell !== shell) {
      return false
    }

    if (authSnapshot && !canAccess(authSnapshot, item)) {
      return false
    }

    return true
  })
}
