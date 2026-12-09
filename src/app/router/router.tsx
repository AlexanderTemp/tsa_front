import { type AccessRule, isRestricted } from '@shared/core/access'
import type { ReactNode } from 'react'
import type { RouteObject } from 'react-router-dom'
import { createBrowserRouter } from 'react-router-dom'
import { RouteErrorPage } from '@/shared/ui/error/route-error-page'
import { LoadingScreen } from '@/shared/ui/loading-screen'
import { RootLayout } from '../layouts/root-layout'
import { appManifests } from './app-manifests'
import {
  type FeatureManifest,
  type FeatureRouteDefaults,
  type FeatureRouteDefinition,
  type FeatureRouteHandle,
  type RouteAccess,
  type RouteShell,
  resolveAccessRule,
} from './feature-manifest'
import { routeDevSource, routeLazy } from './lazy-route'
import { RootRedirectPage } from './root-redirect-page'
import { GuestRoute, ProtectedRoute } from './route-guards'
import { routeShells, shellRegistry } from './shell-registry'
import { NotFoundPage } from './status-pages'

type FeatureRouteEntry = {
  defaults: FeatureRouteDefaults
  route: FeatureRouteDefinition
}

type ShellRouteGroups = Record<RouteAccess, FeatureRouteEntry[]>

const routeAccesses: RouteAccess[] = ['public', 'guest', 'protected']

function resolveRouteAccess(route: FeatureRouteDefinition, defaults: FeatureRouteDefaults): RouteAccess {
  return route.access ?? defaults.access ?? 'public'
}

function resolveRouteShell(route: FeatureRouteDefinition, defaults: FeatureRouteDefaults): RouteShell {
  return route.shell ?? defaults.shell ?? 'none'
}

function wrapWithAccessGuard({ access, accessRule, element }: { access: RouteAccess; accessRule?: AccessRule; element: ReactNode }) {
  if (access === 'guest') {
    return <GuestRoute>{element}</GuestRoute>
  }

  if (access === 'protected') {
    return <ProtectedRoute accessRule={accessRule}>{element}</ProtectedRoute>
  }

  return element
}

function buildFeatureRoute(entry: FeatureRouteEntry, accessGroup?: RouteAccess): RouteObject {
  const { defaults, route } = entry
  const { title, description, children, element, index, layout, noIndex, panel, path } = route
  const resolvedAccess = resolveRouteAccess(route, defaults)
  const accessRule = resolveAccessRule(route, defaults)
  const mustApplyAccessGuard =
    !accessGroup || accessGroup !== resolvedAccess || (resolvedAccess === 'protected' && isRestricted(accessRule))

  const resolvedElement = mustApplyAccessGuard
    ? wrapWithAccessGuard({
        access: resolvedAccess,
        accessRule,
        element,
      })
    : element
  const childDefaults = {
    ...defaults,
    access: resolvedAccess,
    ...accessRule,
  } satisfies FeatureRouteDefaults

  if (index) {
    return {
      index: true,
      element: resolvedElement,
      ...routeLazy(element),
      ...(accessGroup ? { errorElement: <RouteErrorPage layout="section" /> } : {}),
      handle: {
        title,
        description,
        devSource: routeDevSource(element),
        layout,
        navigation: route.navigation,
        noIndex,
        panel,
      } satisfies FeatureRouteHandle,
    }
  }

  return {
    path,
    element: resolvedElement,
    ...routeLazy(element),
    ...(accessGroup ? { errorElement: <RouteErrorPage layout="section" /> } : {}),
    handle: {
      title,
      description,
      devSource: routeDevSource(element),
      layout,
      navigation: route.navigation,
      noIndex,
      panel,
    } satisfies FeatureRouteHandle,
    children: children?.map(childRoute => buildFeatureRoute({ defaults: childDefaults, route: childRoute }, accessGroup)),
  }
}

function createShellRouteGroups(): Record<RouteShell, ShellRouteGroups> {
  const groups = {} as Record<RouteShell, ShellRouteGroups>

  for (const shell of routeShells) {
    groups[shell] = {
      public: [],
      guest: [],
      protected: [],
    }
  }

  return groups
}

function collectFeatureRoutes(manifests: readonly FeatureManifest[]) {
  const noneRoutes: FeatureRouteEntry[] = []
  const shellRoutes = createShellRouteGroups()

  for (const manifest of manifests) {
    const defaults = manifest.defaults ?? {}

    for (const route of manifest.routes) {
      const entry = {
        defaults,
        route,
      }
      const shell = resolveRouteShell(route, defaults)
      const access = resolveRouteAccess(route, defaults)

      if (shell === 'none') {
        noneRoutes.push(entry)
        continue
      }

      shellRoutes[shell][access].push(entry)
    }
  }

  return {
    noneRoutes,
    shellRoutes,
  }
}

// Las direcciones sin ruta se muestran dentro del workspace protegido, con su navegación; sin sesión, el guard
// redirige al login antes de revelar si la dirección existe.
const notFoundRoute: RouteObject = {
  path: '*',
  element: <NotFoundPage />,
  handle: { noIndex: true, title: 'Página no encontrada' } satisfies FeatureRouteHandle,
}

function buildShellRoute(shell: RouteShell, access: RouteAccess, entries: FeatureRouteEntry[]): RouteObject | null {
  if (shell === 'none' || entries.length === 0) {
    return null
  }

  const shellElement = shellRegistry[shell].element

  return {
    element: wrapWithAccessGuard({
      access,
      element: shellElement,
    }),
    ...routeLazy(shellElement),
    errorElement: <RouteErrorPage />,
    children: [
      ...entries.map(entry => buildFeatureRoute(entry, access)),
      ...(shell === 'workspace' && access === 'protected' ? [notFoundRoute] : []),
    ],
  }
}

const { noneRoutes, shellRoutes } = collectFeatureRoutes(appManifests)
const routedShells = routeShells
  .flatMap(shell => routeAccesses.map(access => buildShellRoute(shell, access, shellRoutes[shell][access])))
  .filter((route): route is RouteObject => route !== null)

const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <LoadingScreen />,
    children: [
      {
        path: '/',
        element: <RootRedirectPage />,
      },
      ...noneRoutes.map(entry => buildFeatureRoute(entry)),
      ...routedShells,
    ],
  },
]

export const router = createBrowserRouter(routes)
