import { defineFeatureManifest } from '@/app/router/feature-manifest'
import { lazyRouteComponent } from '@/app/router/lazy-route'
import { paths } from '@/shared/config/paths'
import { appIcons } from '@/shared/ui/icon/catalog'
import { DashboardGreeting, DashboardIntro } from './components/dashboard-header'

const DashboardPage = lazyRouteComponent(() => import('./pages/dashboard-page'), 'DashboardPage', {
  fullScreen: false,
})

const dashboardFeatureManifest = defineFeatureManifest({
  feature: 'dashboard',
  defaults: {
    access: 'protected',
    shell: 'workspace',
  },
  routes: [
    {
      path: paths.dashboard.root,
      title: 'Inicio',
      description: 'Accesos a los módulos disponibles para la sesión actual.',
      navigation: {
        id: 'dashboard.home',
        label: 'Pantalla de inicio',
        icon: appIcons.sidebarPage.home,
        description: 'Pantalla de inicio de la aplicación.',
        order: 10,
        matchMode: 'exact',
      },
      panel: {
        title: <DashboardGreeting />,
        description: <DashboardIntro />,
        actionItems: [
          {
            id: 'dashboard.panel.profile',
            label: 'Mi perfil',
            description: 'Revisa tus datos, tus roles y tu actividad reciente.',
            icon: appIcons.userMenu.profile,
            to: paths.profile.root,
          },
          {
            id: 'dashboard.panel.appearance',
            label: 'Apariencia',
            description: 'Cambia el estilo visual, el modo y la familia de color.',
            icon: appIcons.action.appearance,
            to: paths.settings.appearance,
          },
        ],
      },
      noIndex: true,
      element: <DashboardPage />,
    },
  ],
})

export default dashboardFeatureManifest
