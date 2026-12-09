import { type AccessRule, isRestricted, satisfiesAccessRule } from '@shared/core/access'
import type { AuthSnapshot } from '@shared/core/types/auth.types'
import { appConfig } from '@/shared/config/app-config'
import { useAuthSelector } from '@/shared/stores/auth.store'

type AuthAccessSnapshot = Pick<AuthSnapshot, 'isAuthenticated' | 'role' | 'permissions'>

export function canAccess(authSnapshot: AuthAccessSnapshot, rule: AccessRule) {
  if (!isRestricted(rule) || appConfig.auth.skip) {
    return true
  }

  return authSnapshot.isAuthenticated && satisfiesAccessRule(authSnapshot, rule)
}

export function useCanAccess(rule: AccessRule) {
  return useAuthSelector(snapshot => canAccess(snapshot, rule))
}
