import { defineFeatureManifest } from '@/app/router/feature-manifest'
import { lazyRouteComponent } from '@/app/router/lazy-route'
import { paths } from '@/shared/config/paths'
import { appIcons } from '@/shared/ui/icon/catalog'

const ProfilePage = lazyRouteComponent(() => import('./pages/profile-page'), 'ProfilePage', {
  fullScreen: false,
})

const profileFeatureManifest = defineFeatureManifest({
  feature: 'profile',
  defaults: {
    access: 'protected',
    shell: 'workspace',
  },
  routes: [
    {
      path: paths.profile.root,
      title: 'Mi perfil',
      description: 'Datos de la cuenta y actividad reciente.',
      navigation: {
        id: 'profile.home',
        label: 'Mi perfil',
        icon: appIcons.userMenu.profile,
        description: 'Datos de la cuenta, roles y actividad reciente.',
        order: 20,
        matchMode: 'exact',
      },
      panel: false,
      noIndex: true,
      element: <ProfilePage />,
    },
  ],
})

export default profileFeatureManifest
