import { Button, Typography } from '@heroui/react'
import { type NewNotification, notificationActions } from '@/shared/stores/notification.store'
import { searchActions } from '@/shared/stores/search.store'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'
import { appToast } from '@/shared/ui/toast/app-toast'
import { openDemoHealthCheckModal } from '../modals/health-check.modal'
import { demoPaths } from '../paths'
import { DemoSectionCard } from './demo-section-card'

const sampleNotifications: Array<{ icon: AppIconName; label: string; notification: NewNotification }> = [
  {
    icon: appIcons.status.info,
    label: 'Informativa',
    notification: { title: 'Mantenimiento programado', description: 'El servicio de reportes se reiniciará hoy a las 22:00.' },
  },
  {
    icon: appIcons.status.success,
    label: 'Éxito',
    notification: { title: 'Exportación lista', description: 'El reporte mensual se generó correctamente.', tone: 'success' },
  },
  {
    icon: appIcons.status.warning,
    label: 'Advertencia',
    notification: {
      title: 'Sensor sin lecturas',
      description: 'La estación norte no envía datos desde hace 15 minutos.',
      tone: 'warning',
      to: demoPaths.inbox,
    },
  },
  {
    icon: appIcons.status.danger,
    label: 'Error',
    notification: { title: 'Sincronización fallida', description: 'No se pudo conectar con el servidor de roles.', tone: 'danger' },
  },
]

export function NotificationCenterExample() {
  return (
    <DemoSectionCard
      description="Agrega avisos al centro de notificaciones de la cabecera con notificationActions. Se guardan por usuario y se sincronizan entre pestañas."
      icon={appIcons.object.bell}
      title="Centro de notificaciones"
    >
      <div className="flex flex-wrap gap-3">
        {sampleNotifications.map(sample => (
          <Button key={sample.label} onPress={() => notificationActions.add(sample.notification)} size="sm" variant="secondary">
            <AppIcon icon={sample.icon} size={15} />
            {sample.label}
          </Button>
        ))}
        <Button onPress={() => notificationActions.clear()} size="sm" variant="ghost">
          <AppIcon icon={appIcons.notification.clear} size={15} />
          Vaciar
        </Button>
      </div>
      <Typography.Paragraph className="mt-3" color="muted" size="xs">
        La advertencia incluye un enlace: al abrirla desde el panel se marca como leída y navega a la Bandeja.
      </Typography.Paragraph>
    </DemoSectionCard>
  )
}

export function FeedbackOverlaysExample() {
  return (
    <DemoSectionCard
      description="Repasa la integración de toast, modal global, búsqueda y confirmaciones dentro del nuevo tema."
      icon={appIcons.object.bell}
      title="Feedback y overlays"
    >
      <div className="grid gap-4">
        <div className="space-y-2">
          <Typography.Paragraph size="xs" weight="medium" color="muted" className="uppercase tracking-wide">
            Toasts
          </Typography.Paragraph>
          <div className="flex flex-wrap gap-2">
            <Button onPress={() => appToast.success('Cambios visuales aplicados correctamente.')} size="sm">
              Toast success
            </Button>
            <Button onPress={() => appToast.warning('Aún faltan ajustes finos del lenguaje visual.')} size="sm" variant="secondary">
              Toast warning
            </Button>
            <Button
              onPress={() =>
                appToast.confirm('Confirmar muestra visual', {
                  description: 'Esto solo sirve para validar el patrón del toast con confirmación.',
                  onConfirm: () => {
                    appToast.success('Confirmación aceptada.')
                  },
                })
              }
              size="sm"
              variant="secondary"
            >
              Toast confirm
            </Button>
          </div>
        </div>

        <div className="space-y-2 border-t border-default/45 pt-4">
          <Typography.Paragraph size="xs" weight="medium" color="muted" className="uppercase tracking-wide">
            Overlays
          </Typography.Paragraph>
          <div className="flex flex-wrap gap-2">
            <Button
              onPress={() => {
                openDemoHealthCheckModal({
                  heading: 'Modal visual de referencia',
                  description: 'Este modal sirve para revisar cómo se ve la capa de overlays sobre el nuevo sistema de tema.',
                })
              }}
              size="sm"
            >
              Abrir modal
            </Button>
            <Button
              onPress={() => {
                openDemoHealthCheckModal(
                  {
                    heading: 'Drawer de referencia',
                    description: 'El mismo modal global abierto como panel lateral con presentation: drawer.',
                  },
                  { presentation: 'drawer' }
                )
              }}
              size="sm"
              variant="secondary"
            >
              Abrir drawer
            </Button>
            <Button onPress={() => searchActions.open()} size="sm" variant="secondary">
              Abrir búsqueda
            </Button>
          </div>
        </div>
      </div>
    </DemoSectionCard>
  )
}
