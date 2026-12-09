import { buildSidebarCategories } from '@/app/navigation/sidebar-categories'
import { resolveSidebarItems } from '@/app/navigation/sidebar-registry'
import { paths } from '@/shared/config/paths'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { useNavigationSelector } from '@/shared/stores/navigation.store'
import { usePreferencesSelector } from '@/shared/stores/preferences.store'

export function useAvailableModules() {
  const isAuthenticated = useAuthSelector(snapshot => snapshot.isAuthenticated)
  const role = useAuthSelector(snapshot => snapshot.role)
  const permissions = useAuthSelector(snapshot => snapshot.permissions)
  const modules = useNavigationSelector(snapshot => snapshot.modules)
  const tags = usePreferencesSelector(snapshot => snapshot.preferences.tags)
  const items = resolveSidebarItems({ isAuthenticated, role, permissions }, modules).filter(
    item => item.to !== paths.dashboard.root && item.to !== paths.profile.root
  )

  return { categories: buildSidebarCategories(items, { tags }), total: items.length }
}
