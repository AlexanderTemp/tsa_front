import { Navigate } from 'react-router-dom'
import { paths } from '@/shared/config/paths'

export function SettingsRootRedirectPage() {
  return <Navigate replace to={paths.settings.account} />
}
