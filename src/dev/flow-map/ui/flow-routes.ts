import { isValidElement, type ReactNode } from 'react'
import type { FeatureManifest, FeatureRouteDefinition } from '@/app/router/feature-manifest'
import type { FlowRoute } from '../core/flow-graph'

/** Nombre del componente de la ruta; las rutas lazy lo exponen como `LazyRoute(<export>)`. */
function componentName(element: ReactNode) {
  if (!isValidElement(element) || typeof element.type === 'string') return null
  const { displayName, name } = element.type as { displayName?: string; name?: string }
  const resolved = displayName ?? name ?? ''
  return resolved.match(/^LazyRoute\((\w+)\)$/)?.[1] ?? (/^[A-Za-z_$][\w$]*$/.test(resolved) ? resolved : null)
}

function joinPath(parentPath: string | undefined, route: FeatureRouteDefinition) {
  if (route.index || !route.path) return parentPath
  if (route.path.startsWith('/')) return route.path
  return `${parentPath?.replace(/\/$/, '') ?? ''}/${route.path}`
}

export function collectFlowRoutes(manifests: readonly FeatureManifest[], excludedFeatures: readonly string[]): FlowRoute[] {
  const visit = (feature: string, routes: FeatureRouteDefinition[], parentPath?: string): FlowRoute[] =>
    routes.flatMap(route => {
      const path = joinPath(parentPath, route)
      const component = componentName(route.element)
      const own = path && component ? [{ component, feature, path, title: route.title }] : []
      return [...own, ...(route.children ? visit(feature, route.children, path) : [])]
    })

  return manifests
    .filter(manifest => !excludedFeatures.includes(manifest.feature))
    .flatMap(manifest => visit(manifest.feature, manifest.routes))
}
