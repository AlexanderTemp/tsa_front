import { defineFeatureManifest } from '@/app/router/feature-manifest'
import { lazyRouteComponent } from '@/app/router/lazy-route'
import { paths } from '@/shared/config/paths'

const LoginPage = lazyRouteComponent(() => import('./pages/login-page'), 'LoginPage')

const CiudadaniaPage = lazyRouteComponent(() => import('./pages/ciudadania-page'), 'CiudadaniaPage')

const authFeatureManifest = defineFeatureManifest({
  feature: 'auth',
  defaults: {
    access: 'guest',
    shell: 'none',
  },
  routes: [
    {
      path: paths.auth.login,
      title: 'Iniciar sesión',
      description: 'Acceso principal a ADAS 3 mediante autenticación local o Ciudadanía Digital.',
      noIndex: true,
      element: <LoginPage />,
    },
    {
      path: paths.auth.ciudadania,
      title: 'Ciudadanía Digital',
      description: 'Completa el ingreso a ADAS 3 usando Ciudadanía Digital.',
      noIndex: true,
      element: <CiudadaniaPage />,
    },
    {
      path: paths.auth.ciudadaniaCallback,
      title: 'Ciudadanía Digital',
      description: 'Completa el ingreso a ADAS 3 usando Ciudadanía Digital.',
      noIndex: true,
      element: <CiudadaniaPage />,
    },
  ],
})

export default authFeatureManifest
