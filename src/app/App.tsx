import { RouterProvider } from 'react-router-dom'
import { AppErrorBoundary } from '@/shared/ui/error/app-error-boundary'
import { registerAppIconCollections } from '@/shared/ui/icon/iconify-registry'
import { PressRippleProvider } from '@/shared/ui/pressable/press-ripple-provider'
import { AppThemeProvider } from '@/shared/ui/theme/app-theme-provider'
import { AppVisualStyleProvider } from '@/shared/ui/theme/app-visual-style-provider'
import { AppToastProvider } from '@/shared/ui/toast/app-toast-provider'
import { ModalHost } from './modal/modal-host'
import { router } from './router/router'

registerAppIconCollections()

export function App() {
  return (
    <AppThemeProvider>
      <AppVisualStyleProvider>
        <PressRippleProvider />
        <AppToastProvider />
        <AppErrorBoundary
          description="Ocurrió un error no controlado. Si se repite, comparte el detalle técnico con el equipo de soporte."
          title="La aplicación dejó de responder"
        >
          <RouterProvider router={router} />
          <ModalHost />
        </AppErrorBoundary>
      </AppVisualStyleProvider>
    </AppThemeProvider>
  )
}
