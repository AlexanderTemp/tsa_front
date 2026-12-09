import { Navigate } from 'react-router-dom'
import { appConfig } from '@/shared/config/app-config'
import { paths } from '@/shared/config/paths'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { LoadingScreen } from '@/shared/ui/loading-screen'
import { SessionUnavailablePage } from './status-pages'

export function RootRedirectPage() {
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

  return <Navigate replace to={isAuthenticated ? paths.dashboard.root : paths.auth.login} />
}
