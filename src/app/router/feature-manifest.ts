import type { AccessRule } from '@shared/core/access'
import type { ReactNode } from 'react'
import type { RouteObject } from 'react-router-dom'
import type { AppIconName } from '@/shared/ui/icon/catalog'

export type RouteAccess = 'public' | 'guest' | 'protected'

export type RouteShell = 'none' | 'workspace' | 'settings'

/** `contained`: márgenes y ancho máximo del shell. `full`: la página ocupa todo el panel y define sus propios márgenes. */
export type RouteLayout = 'contained' | 'full'

export type ShellPanelActionItem = {
  id: string
  label: string
  description?: string
  icon: AppIconName
  onPress?: () => void
  to?: string
}

export type ShellPanelConfig = {
  actionItems?: ShellPanelActionItem[]
  actions?: ReactNode
  content?: ReactNode
  description?: ReactNode
  eyebrow?: string | null
  meta?: ReactNode
  title?: ReactNode
}

export type ShellPanelDefinition = boolean | ShellPanelConfig

/** @public */
export type FeatureRouteNavigationConfig = {
  id?: string
  label?: string
  icon?: AppIconName
  description?: string
  section?: string
  order?: number
  matchPaths?: string[]
  matchMode?: 'exact' | 'prefix'
}

/** @public */
export type FeatureRouteNavigation = false | FeatureRouteNavigationConfig

export type FeatureRouteHandle = {
  description?: string
  devSource?: string
  layout?: RouteLayout
  navigation?: FeatureRouteNavigation
  noIndex?: boolean
  panel?: ShellPanelDefinition
  title: string
}

export type FeatureRouteDefinition = Omit<RouteObject, 'children' | 'element' | 'handle'> & {
  title: string
  description?: string
  element: ReactNode
  children?: FeatureRouteDefinition[]
  access?: RouteAccess
  shell?: RouteShell
  layout?: RouteLayout
  navigation?: FeatureRouteNavigation
  noIndex?: boolean
  panel?: ShellPanelDefinition
} & AccessRule

export type FeatureRouteDefaults = {
  access?: RouteAccess
  shell?: RouteShell
} & AccessRule

export function resolveAccessRule(route: AccessRule, defaults: AccessRule): AccessRule {
  return {
    allowedRoles: route.allowedRoles ?? defaults.allowedRoles,
    permissions: route.permissions ?? defaults.permissions,
  }
}

export type FeatureManifest = {
  feature: string
  defaults?: FeatureRouteDefaults
  routes: FeatureRouteDefinition[]
}

export function defineFeatureManifest(manifest: FeatureManifest): FeatureManifest {
  return manifest
}
