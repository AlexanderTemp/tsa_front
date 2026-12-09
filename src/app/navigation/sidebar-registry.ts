import type { AccessRule } from '@shared/core/access'
import type { AuthSnapshot } from '@shared/core/types/auth.types'
import type { NavigationModuleState, NavigationSnapshot } from '@/shared/stores/navigation.store'
import { getNavigationSnapshot } from '@/shared/stores/navigation.store'
import type { AppIconName } from '@/shared/ui/icon/catalog'
import { resolveRouteNavigationItems } from './route-navigation-registry'

type SidebarRegistryItem = AccessRule & {
  id: string
  label: string
  to: string
  icon?: AppIconName
  description?: string
  section?: string
  order?: number
  matchPaths?: string[]
  matchMode?: 'exact' | 'prefix'
}

export type SidebarResolvedItem = SidebarRegistryItem &
  NavigationModuleState & {
    matchPaths: string[]
  }

function resolveNavigationModuleState(modules: NavigationSnapshot['modules'], moduleId: string) {
  return modules[moduleId] || {}
}

/** Los componentes pasan `modules` desde `useNavigationSelector` para volver a renderizar cuando cambia. */
export function resolveSidebarItems(
  authSnapshot: Pick<AuthSnapshot, 'isAuthenticated' | 'role' | 'permissions'>,
  modules: NavigationSnapshot['modules'] = getNavigationSnapshot().modules
) {
  return resolveRouteNavigationItems({ authSnapshot, shell: 'workspace' })
    .map(item => {
      const state = resolveNavigationModuleState(modules, item.id)
      const matchPaths = item.matchPaths && item.matchPaths.length > 0 ? item.matchPaths : [item.to]

      return {
        ...item,
        ...state,
        matchPaths,
      }
    })
    .filter(item => item.hidden !== true)
}
