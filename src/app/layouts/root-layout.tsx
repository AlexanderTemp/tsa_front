import { Outlet, useLocation } from 'react-router-dom'
import { SkipLink } from '@/shared/ui/a11y/skip-link'
import { AppErrorBoundary } from '@/shared/ui/error/app-error-boundary'
import { PageMetadata } from '@/shared/ui/page/page-metadata'
import { NavigationProgressBar } from '@/shared/ui/progress/navigation-progress-bar'

export function RootLayout() {
  const location = useLocation()

  return (
    <AppErrorBoundary
      description="Ocurrió un error al mostrar la pantalla. Si se repite, comparte el detalle técnico con el equipo de soporte."
      resetKeys={[location.pathname]}
      title="No se pudo mostrar esta pantalla"
    >
      <SkipLink />
      <PageMetadata />
      <NavigationProgressBar />
      <Outlet />
    </AppErrorBoundary>
  )
}
