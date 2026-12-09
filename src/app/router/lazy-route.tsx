import { type ComponentType, isValidElement, lazy, type ReactNode, Suspense, useState } from 'react'
import { sourceFromLoader } from '@/shared/lib/dev-source'
import { LoadingScreen } from '@/shared/ui/loading-screen'

type LazyRouteOptions = {
  fullScreen?: boolean
}

type ModuleShape = Record<string, unknown>

type Preloadable = {
  devSource?: string
  preload?: () => Promise<unknown>
}

export function lazyRouteComponent<Props extends object = Record<string, never>>(
  loader: () => Promise<ModuleShape>,
  exportName: string,
  options?: LazyRouteOptions
) {
  let modulePromise: Promise<ComponentType<Props>> | undefined
  let loadedComponent: ComponentType<Props> | undefined

  function load() {
    modulePromise ??= loader()
      .then(module => {
        const resolvedComponent = module[exportName]

        if (typeof resolvedComponent !== 'function') {
          throw new Error(`No se encontró el export "${exportName}" en el módulo lazy de ruta.`)
        }

        loadedComponent = resolvedComponent as ComponentType<Props>
        return loadedComponent
      })
      .catch(error => {
        modulePromise = undefined
        throw error
      })

    return modulePromise
  }

  const LazyComponent = lazy(async () => ({ default: await load() }))

  // biome-ignore lint/correctness/noComponentHookFactories: Cada componente se crea una vez al declarar la ruta, fuera del render.
  function LazyRouteComponent(props: Props) {
    // El router carga el módulo antes de mostrar la ruta (`routeLazy`); el Suspense solo cubre un render anterior a la carga.
    const [Component] = useState(() => loadedComponent)

    if (Component) {
      return <Component {...props} />
    }

    return (
      <Suspense fallback={<LoadingScreen fullScreen={options?.fullScreen} />}>
        <LazyComponent {...props} />
      </Suspense>
    )
  }

  LazyRouteComponent.displayName = `LazyRoute(${exportName})`
  LazyRouteComponent.preload = load
  LazyRouteComponent.devSource = import.meta.env.DEV ? sourceFromLoader(loader) : undefined

  return LazyRouteComponent
}

function findLazyRoute(element: ReactNode): Preloadable | undefined {
  if (!isValidElement<{ children?: ReactNode }>(element)) {
    return undefined
  }

  const type = element.type as Preloadable
  return type.preload ? type : findLazyRoute(element.props.children)
}

export function routeDevSource(element: ReactNode) {
  return findLazyRoute(element)?.devSource
}

/**
 * Declara como `lazy` de React Router la ruta cuyo elemento contiene un `lazyRouteComponent`, dentro o no de un guard.
 * Al navegar, el router mantiene la pantalla actual mientras descarga la nueva y `useNavigation().state` queda en
 * `'loading'`; una vez cargada, volver a la ruta o cambiar su query no espera nada.
 */
export function routeLazy(element: ReactNode) {
  const preload = findLazyRoute(element)?.preload

  return preload
    ? {
        lazy: async () => {
          await preload()
          return {}
        },
      }
    : {}
}
