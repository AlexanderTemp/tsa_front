import type { ComponentProps } from 'react'
import { isRouteErrorResponse, useRouteError } from 'react-router-dom'
import { ErrorFallbackView } from './error-fallback-view'

type RouteErrorPageProps = {
  layout?: ComponentProps<typeof ErrorFallbackView>['layout']
}

export function RouteErrorPage({ layout = 'page' }: RouteErrorPageProps) {
  const error = useRouteError()

  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      return (
        <ErrorFallbackView description="La dirección no existe o ya no está disponible." layout={layout} title="Página no encontrada" />
      )
    }

    return (
      <ErrorFallbackView
        description={`La navegación respondió ${error.status} ${error.statusText}.`}
        error={error.data instanceof Error ? error.data : new Error(error.statusText)}
        layout={layout}
        title="No se pudo cargar la ruta"
      />
    )
  }

  return (
    <ErrorFallbackView
      description="Ocurrió un error al cargar o mostrar la pantalla. Si se repite, comparte el detalle técnico con el equipo de soporte."
      error={error}
      layout={layout}
      title="No se pudo mostrar esta pantalla"
    />
  )
}
