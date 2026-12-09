import type { ReactNode } from 'react'
import type { RouteShell } from './feature-manifest'
import { lazyRouteComponent } from './lazy-route'

type ShellDefinition = {
  element: ReactNode
}

const AppShellLayout = lazyRouteComponent(() => import('../layouts/app-shell-layout'), 'AppShellLayout', {
  fullScreen: false,
})

const SettingsLayout = lazyRouteComponent(() => import('@/features/settings/layouts/settings-layout'), 'SettingsLayout', {
  fullScreen: false,
})

export const shellRegistry = {
  none: {
    element: null,
  },
  workspace: {
    element: <AppShellLayout />,
  },
  settings: {
    element: <SettingsLayout />,
  },
} satisfies Record<RouteShell, ShellDefinition>

export const routeShells = Object.keys(shellRegistry) as RouteShell[]
