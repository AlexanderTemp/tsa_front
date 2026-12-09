import { Typography } from '@heroui/react'
import { defineFeatureManifest, type FeatureRouteDefinition } from '@/app/router/feature-manifest'
import { lazyRouteComponent } from '@/app/router/lazy-route'
import { appIcons } from '@/shared/ui/icon/catalog'
import { demoPaths } from './paths'

const TypographyGuidePage = lazyRouteComponent(() => import('./pages/typography-guide-page'), 'TypographyGuidePage', { fullScreen: false })
const StyleDemoPage = lazyRouteComponent(() => import('./pages/style-demo-page'), 'StyleDemoPage', { fullScreen: false })
const InboxPage = lazyRouteComponent(() => import('./pages/inbox-page'), 'InboxPage', { fullScreen: false })
const ComponentsPage = lazyRouteComponent(() => import('./pages/components-page'), 'ComponentsPage', { fullScreen: false })

// La misma página en dos rutas: el menú enlaza la base y la sección llega como parámetro.
const typographyGuideRoute = {
  title: 'Guía de textos',
  description: 'Variantes de texto de Typography y lectura de parámetros y query de la ruta.',
  panel: {
    actionItems: [
      {
        id: 'demo.typography.style-demo',
        label: 'Abrir estilo',
        description: 'Navega al módulo de referencia visual.',
        icon: appIcons.page.styleDemo,
        to: demoPaths.styleDemo,
      },
    ],
  },
  noIndex: true,
  element: <TypographyGuidePage />,
} satisfies Omit<FeatureRouteDefinition, 'path'>

const demoFeatureManifest = defineFeatureManifest({
  feature: 'demo',
  defaults: {
    access: 'protected',
    shell: 'workspace',
  },
  routes: [
    {
      ...typographyGuideRoute,
      path: demoPaths.typography,
      navigation: {
        id: 'demo.typography',
        icon: appIcons.sidebarPage.typography,
        section: 'Ejemplos',
        order: 20,
        matchMode: 'prefix',
      },
    },
    { ...typographyGuideRoute, path: demoPaths.typographySection },
    {
      path: demoPaths.styleDemo,
      title: 'Estilos',
      description: 'Estilos visuales, colores, sombras, capas y familias de tema, y los componentes sobre cada superficie.',
      navigation: {
        id: 'demo.styleDemo',
        icon: appIcons.sidebarPage.styleDemo,
        description: 'Estilos visuales y tokens del tema.',
        section: 'Ejemplos',
        order: 30,
      },
      panel: {
        eyebrow: 'Ejemplos',
        description: (
          <Typography.Paragraph>
            Estilos visuales, colores, sombras, capas y familias de tema, y los componentes sobre cada superficie.
          </Typography.Paragraph>
        ),
        meta: 'Módulo visual',
        actionItems: [
          {
            id: 'demo.style-demo.typography',
            label: 'Ver guía de textos',
            description: 'Abre las variantes de texto de Typography.',
            icon: appIcons.sidebarPage.typography,
            to: demoPaths.typography,
          },
        ],
      },
      noIndex: true,
      element: <StyleDemoPage />,
    },
    {
      path: demoPaths.inbox,
      title: 'Bandeja',
      description: 'Bandeja tipo correo con carpetas, búsqueda, paginado y panel de detalle.',
      layout: 'full',
      navigation: {
        id: 'demo.inbox',
        icon: appIcons.sidebarPage.inbox,
        description: 'Componente Inbox con datos de ejemplo.',
        section: 'Ejemplos',
        order: 45,
        matchMode: 'exact',
      },
      noIndex: true,
      element: <InboxPage />,
    },
    {
      path: demoPaths.components,
      title: 'Componentes',
      description: 'Catálogo de HeroUI, cards, feedback y overlays, navegación, Markdown y editor, y tabla virtualizada.',
      navigation: {
        id: 'demo.components',
        icon: appIcons.sidebarPage.components,
        description: 'Componentes del framework organizados por pestañas.',
        section: 'Ejemplos',
        order: 60,
        matchMode: 'exact',
      },
      noIndex: true,
      element: <ComponentsPage />,
    },
  ],
})

export default demoFeatureManifest
