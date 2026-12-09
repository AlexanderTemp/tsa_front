import { defineFeatureManifest } from '@/app/router/feature-manifest'
import { lazyRouteComponent } from '@/app/router/lazy-route'
import { paths } from '@/shared/config/paths'
import { appIcons } from '@/shared/ui/icon/catalog'

const SettingsRootRedirectPage = lazyRouteComponent(() => import('./pages/settings-root-redirect-page'), 'SettingsRootRedirectPage')

const SettingsAccountPage = lazyRouteComponent(() => import('./pages/settings-account-page'), 'SettingsAccountPage', {
  fullScreen: false,
})

const SettingsSecurityPage = lazyRouteComponent(() => import('./pages/settings-security-page'), 'SettingsSecurityPage', {
  fullScreen: false,
})

const SettingsAppearancePage = lazyRouteComponent(() => import('./pages/settings-appearance-page'), 'SettingsAppearancePage', {
  fullScreen: false,
})

const SettingsHelpPage = lazyRouteComponent(() => import('./pages/settings-help-page'), 'SettingsHelpPage', {
  fullScreen: false,
})

const settingsFeatureManifest = defineFeatureManifest({
  feature: 'settings',
  defaults: {
    access: 'protected',
    shell: 'settings',
  },
  routes: [
    {
      element: <SettingsRootRedirectPage />,
      noIndex: true,
      path: paths.settings.root,
      shell: 'none',
      title: 'Configuración',
      description: 'Preferencias de usuario y ajustes de la aplicación.',
    },
    {
      element: <SettingsAccountPage />,
      noIndex: true,
      path: paths.settings.account,
      title: 'Cuenta',
      description: 'Información de tu cuenta y perfil.',
      navigation: {
        id: 'settings.account',
        label: 'Mi cuenta',
        description: 'Perfil, usuario y roles',
        icon: appIcons.settingsPage.account,
        section: 'Configuración',
        order: 10,
        matchMode: 'exact',
      },
      panel: {
        description: 'Datos principales del usuario autenticado, roles operativos y contacto de referencia.',
        meta: 'Usuario',
      },
    },
    {
      element: <SettingsSecurityPage />,
      noIndex: true,
      path: paths.settings.security,
      title: 'Seguridad',
      description: 'Configuración de seguridad y privacidad.',
      navigation: {
        id: 'settings.security',
        description: 'Contraseña y privacidad',
        icon: appIcons.settingsPage.security,
        section: 'Configuración',
        order: 20,
        matchMode: 'exact',
      },
      panel: {
        description: 'Controles de contraseña y privacidad de la cuenta activa.',
        meta: 'Credenciales',
      },
    },
    {
      element: <SettingsAppearancePage />,
      noIndex: true,
      path: paths.settings.appearance,
      title: 'Apariencia',
      description: 'Configuración de apariencia de la aplicación.',
      navigation: {
        id: 'settings.appearance',
        description: 'Temas y experiencia visual',
        icon: appIcons.settingsPage.appearance,
        section: 'Configuración',
        order: 30,
        matchMode: 'exact',
      },
      panel: {
        description: 'Selecciona el estilo visual y el tema de color de la aplicación.',
        meta: 'Personalización',
      },
    },
    {
      element: <SettingsHelpPage />,
      path: paths.settings.help,
      title: 'Ayuda',
      description: 'Preguntas frecuentes, atajos de teclado y canales de soporte.',
      navigation: {
        id: 'settings.help',
        description: 'Preguntas frecuentes y soporte',
        icon: appIcons.settingsPage.help,
        section: 'Soporte',
        order: 40,
        matchMode: 'exact',
      },
      panel: {
        description: 'Respuestas rápidas, atajos de teclado y canales de contacto con el equipo de soporte.',
        meta: 'Soporte',
      },
    },
  ],
})

export default settingsFeatureManifest
