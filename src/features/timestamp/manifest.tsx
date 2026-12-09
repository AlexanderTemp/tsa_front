import { defineFeatureManifest } from '@/app/router/feature-manifest'
import { lazyRouteComponent } from '@/app/router/lazy-route'
import { paths } from '@/shared/config/paths'
import { appIcons } from '@/shared/ui/icon/catalog'

const TimestampPage = lazyRouteComponent(() => import('./pages/timestamp-page'), 'TimestampPage', {
  fullScreen: false,
})

const TimestampSubscriptionsPage = lazyRouteComponent(() => import('./pages/subscriptions-page'), 'TimestampSubscriptionsPage', {
  fullScreen: false,
})

const TimestampPlanPage = lazyRouteComponent(() => import('./pages/plan-page'), 'TimestampPlanPage', { fullScreen: false })

const timestampFeatureManifest = defineFeatureManifest({
  feature: 'timestamp',
  defaults: {
    access: 'protected',
    shell: 'workspace',
  },
  routes: [
    {
      path: paths.timestamp.root,
      title: 'Sellado de tiempo',
      panel: true,
      navigation: {
        id: 'timestamp.root',
        label: 'Sellado de tiempo',
        description: 'Suscripción al sellado de tiempo de documentos.',
        section: 'General',
        order: 30,
        icon: appIcons.object.calendar,
      },
      element: <TimestampPage />,
    },
    {
      path: paths.timestamp.plan,
      title: 'Planes de sellado',
      description: 'Planes de cuota y vigencia del sellado de tiempo.',
      permissions: ['timestamp:manage'],
      panel: true,
      navigation: {
        id: 'timestamp.plan',
        label: 'Planes de sellado',
        description: 'Planes de cuota y vigencia del sellado de tiempo.',
        icon: appIcons.adminPage.parameters,
        section: 'Administración',
        order: 100,
        matchMode: 'exact',
      },
      element: <TimestampPlanPage />,
    },
    {
      path: paths.timestamp.subscriptions,
      title: 'Suscripciones de sellado',
      description: 'Contratos y estado de las suscripciones de sellado de tiempo.',
      permissions: ['timestamp:manage'],
      panel: true,
      navigation: {
        id: 'timestamp.subscriptions',
        label: 'Suscripciones de sellado',
        description: 'Contratos y estado de las suscripciones de sellado de tiempo.',
        icon: appIcons.object.calendar,
        section: 'Administración',
        order: 101,
        matchMode: 'exact',
      },
      element: <TimestampSubscriptionsPage />,
    },
  ],
})

export default timestampFeatureManifest
