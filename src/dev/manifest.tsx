import { defineFeatureManifest } from '@/app/router/feature-manifest'
import { lazyRouteComponent } from '@/app/router/lazy-route'
import { appIcons } from '@/shared/ui/icon/catalog'
import { devToolsPaths } from './paths'

const FeatureBuilderPage = lazyRouteComponent(() => import('./feature-builder/feature-builder-page'), 'FeatureBuilderPage', {
  fullScreen: true,
})

const ContractCheckerPage = lazyRouteComponent(() => import('./contract-checker/contract-checker-page'), 'ContractCheckerPage', {
  fullScreen: true,
})

const ComponentCatalogPage = lazyRouteComponent(() => import('./component-catalog/component-catalog-page'), 'ComponentCatalogPage', {
  fullScreen: true,
})

const FlowMapPage = lazyRouteComponent(() => import('./flow-map/flow-map-page'), 'FlowMapPage', { fullScreen: true })

const IconCatalogPage = lazyRouteComponent(() => import('./icon-catalog/icon-catalog-page'), 'IconCatalogPage', {
  fullScreen: true,
})

const FormBuilderPage = lazyRouteComponent(() => import('./form-builder/form-builder-page'), 'FormBuilderPage', {
  fullScreen: true,
})

export const devToolsManifest = defineFeatureManifest({
  feature: 'dev-tools',
  defaults: {
    access: 'public',
    shell: 'none',
  },
  routes: [
    {
      path: devToolsPaths.formBuilder,
      title: 'Editor de formularios',
      description: 'Diseña formularios con drag and drop y genera su schema Zod, componente y server action.',
      navigation: {
        id: 'dev.formBuilder',
        icon: appIcons.sidebarPage.forms,
        section: 'Desarrollo',
        order: 1000,
      },
      noIndex: true,
      element: <FormBuilderPage />,
    },
    {
      path: devToolsPaths.featureBuilder,
      title: 'Generador de features',
      description: 'Crea features y agrega páginas, CRUD, recursos, actions, modales y tablas con vista previa del código.',
      navigation: {
        id: 'dev.featureBuilder',
        icon: appIcons.sidebarPage.featureBuilder,
        section: 'Desarrollo',
        order: 1001,
      },
      noIndex: true,
      element: <FeatureBuilderPage />,
    },
    {
      path: devToolsPaths.contractChecker,
      title: 'Contrato del backend',
      description: 'Compara el contrato OpenAPI de NBase con el que usa el frontend y muestra los cambios incompatibles.',
      navigation: {
        id: 'dev.contractChecker',
        icon: appIcons.sidebarPage.backendContract,
        section: 'Desarrollo',
        order: 1002,
      },
      noIndex: true,
      element: <ContractCheckerPage />,
    },
    {
      path: devToolsPaths.flowMap,
      title: 'Mapa de flujo',
      description: 'Pantallas, modales, formularios, actions y endpoints del backend, y cómo se conectan, leídos del código.',
      navigation: {
        id: 'dev.flowMap',
        icon: appIcons.sidebarPage.flowMap,
        section: 'Desarrollo',
        order: 1003,
      },
      noIndex: true,
      element: <FlowMapPage />,
    },
    {
      path: devToolsPaths.componentCatalog,
      title: 'Catálogo de componentes',
      description: 'Tablas, modales y actions de cada feature, con el código para usarlos en otra pantalla.',
      navigation: {
        id: 'dev.componentCatalog',
        icon: appIcons.sidebarPage.componentCatalog,
        section: 'Desarrollo',
        order: 1004,
      },
      noIndex: true,
      element: <ComponentCatalogPage />,
    },
    {
      path: devToolsPaths.iconCatalog,
      title: 'Catálogo de iconos',
      description: 'Iconos del catálogo appIcons, con su referencia y su nombre de Iconify para copiarlos.',
      navigation: {
        id: 'dev.iconCatalog',
        icon: appIcons.sidebarPage.iconCatalog,
        section: 'Desarrollo',
        order: 1005,
      },
      noIndex: true,
      element: <IconCatalogPage />,
    },
  ],
})
