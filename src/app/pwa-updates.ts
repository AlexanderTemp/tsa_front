import { registerSW } from 'virtual:pwa-register'
import { appToast } from '@/shared/ui/toast/app-toast'

/**
 * Registra el service worker y avisa cuando hay una versión nueva desplegada. La nueva versión se activa al aceptar el
 * aviso, o sola al cerrar todas las pestañas de la aplicación; no se recarga sin aviso para no perder lo que se edita.
 */
export function startPwaUpdates() {
  const updateServiceWorker = registerSW({
    onNeedRefresh() {
      appToast.info('Hay una versión nueva de la aplicación.', {
        actionProps: { children: 'Actualizar', onPress: () => void updateServiceWorker() },
        description: 'Guarda lo que estés editando antes de actualizar.',
        timeout: 0,
      })
    },
  })
}
