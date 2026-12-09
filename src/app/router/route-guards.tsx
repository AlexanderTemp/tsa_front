import type { AccessRule } from '@shared/core/access'
import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { appConfig } from '@/shared/config/app-config'
import { paths } from '@/shared/config/paths'
import { useCanAccess } from '@/shared/lib/access-control'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { LoadingScreen } from '@/shared/ui/loading-screen'
import { ForbiddenPage, SessionUnavailablePage } from './status-pages'

type GuardProps = {
  children: ReactNode
}

export function ProtectedRoute({ children, accessRule = {} }: GuardProps & { accessRule?: AccessRule }) {
  const status = useAuthSelector(snapshot => snapshot.status)
  const isInitialized = useAuthSelector(snapshot => snapshot.isInitialized)
  const isAuthenticated = useAuthSelector(snapshot => snapshot.isAuthenticated)
  const hasAccess = useCanAccess(accessRule)

  if (appConfig.auth.skip) {
    return <>{children}</>
  }

  if (status === 'unavailable') return <SessionUnavailablePage />

  if (!isInitialized) {
    return <LoadingScreen />
  }

  if (!isAuthenticated) {
    return <Navigate replace to={paths.auth.login} />
  }

  if (!hasAccess) {
    return <ForbiddenPage />
  }

  return <>{children}</>
}

export function GuestRoute({ children }: GuardProps) {
  const status = useAuthSelector(snapshot => snapshot.status)
  const isInitialized = useAuthSelector(snapshot => snapshot.isInitialized)
  const isAuthenticated = useAuthSelector(snapshot => snapshot.isAuthenticated)

  if (appConfig.auth.skip) {
    return <Navigate replace to={paths.dashboard.root} />
  }

  if (status === 'unavailable') return <SessionUnavailablePage />

  if (!isInitialized) {
    return <LoadingScreen />
  }

  if (isAuthenticated) {
    return <Navigate replace to={paths.dashboard.root} />
  }

  return <>{children}</>
}
