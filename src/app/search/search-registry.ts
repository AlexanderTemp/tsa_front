import type { AccessRule } from '@shared/core/access'
import type { AuthSnapshot } from '@shared/core/types/auth.types'
import { appManifests } from '@/app/router/app-manifests'
import {
  type FeatureManifest,
  type FeatureRouteDefaults,
  type FeatureRouteDefinition,
  type RouteAccess,
  resolveAccessRule,
} from '@/app/router/feature-manifest'
import { appConfig } from '@/shared/config/app-config'
import { canAccess } from '@/shared/lib/access-control'
import type { AppIconName } from '@/shared/ui/icon/catalog'

type SearchEntry = AccessRule & {
  access: RouteAccess
  description?: string
  icon?: AppIconName
  id: string
  keywords: string[]
  section: string
  title: string
  to: string
}

type ResolveSearchEntriesOptions = Pick<AuthSnapshot, 'isAuthenticated' | 'role' | 'permissions'>

function isRouteAccessible(access: RouteAccess, isAuthenticated: boolean) {
  if (appConfig.auth.skip) {
    return access !== 'guest'
  }

  if (access === 'protected') {
    return isAuthenticated
  }

  if (access === 'guest') {
    return !isAuthenticated
  }

  return true
}

function getRoutePath(route: { index?: boolean; path?: string }) {
  if (route.index || !route.path) {
    return null
  }

  return route.path
}

function resolveRouteAccess(route: FeatureRouteDefinition, defaults: FeatureRouteDefaults): RouteAccess {
  return route.access ?? defaults.access ?? 'public'
}

function normalizeKeyword(value: string) {
  return value.trim().toLowerCase()
}

function collectSearchEntriesFromRoutes({
  defaults,
  feature,
  routes,
}: {
  defaults: FeatureRouteDefaults
  feature: string
  routes: FeatureRouteDefinition[]
}): SearchEntry[] {
  return routes.flatMap(route => {
    const routePath = getRoutePath(route)
    const accessRule = resolveAccessRule(route, defaults)
    const access = resolveRouteAccess(route, defaults)
    const childDefaults = {
      ...defaults,
      access,
      ...accessRule,
      shell: route.shell ?? defaults.shell,
    } satisfies FeatureRouteDefaults
    const childEntries = route.children
      ? collectSearchEntriesFromRoutes({
          defaults: childDefaults,
          feature,
          routes: route.children,
        })
      : []

    const navigation = route.navigation === false ? undefined : route.navigation

    if (!routePath || !navigation) {
      return childEntries
    }

    const section = navigation.section || route.title
    const label = navigation.label || route.title
    const description = route.description || navigation.description
    const icon = navigation.icon
    const keywords = [feature, route.title, route.description, route.path, navigation?.label, navigation?.description, section]
      .filter((value): value is string => Boolean(value))
      .map(normalizeKeyword)

    const entry = {
      access,
      ...accessRule,
      description,
      icon,
      id: `${feature}:${routePath}`,
      keywords,
      section,
      title: label,
      to: routePath,
    } satisfies SearchEntry

    return [entry, ...childEntries]
  })
}

function collectSearchEntries(manifests: readonly FeatureManifest[]) {
  return manifests.flatMap(manifest =>
    collectSearchEntriesFromRoutes({
      defaults: manifest.defaults ?? {},
      feature: manifest.feature,
      routes: manifest.routes,
    })
  )
}

const searchEntries: SearchEntry[] = collectSearchEntries(appManifests)

export function resolveSearchEntries(authSnapshot: ResolveSearchEntriesOptions) {
  return searchEntries.filter(entry => isRouteAccessible(entry.access, authSnapshot.isAuthenticated) && canAccess(authSnapshot, entry))
}
