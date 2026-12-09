import { appConfig } from '@/shared/config/app-config'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { StatusSection, StatusView } from '@/shared/ui/error/status-view'
import { appIcons } from '@/shared/ui/icon/catalog'
import { ActivityFeed } from '../components/activity-feed'
import { ProfileDetails } from '../components/profile-details'
import { ProfileHeader } from '../components/profile-header'

export function ProfilePage() {
  const user = useAuthSelector(snapshot => snapshot.user)

  if (appConfig.auth.skip || !user) {
    return (
      <StatusSection>
        <StatusView
          description="El perfil necesita una sesión del backend y no está disponible cuando la autenticación está desactivada."
          headingLevel={2}
          icon={appIcons.userMenu.profile}
          title="Perfil no disponible"
        />
      </StatusSection>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ProfileHeader user={user} />
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <ProfileDetails user={user} />
        <div className="lg:col-span-2">
          <ActivityFeed />
        </div>
      </div>
    </div>
  )
}
