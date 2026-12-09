import { Button } from '@heroui/react'
import { useNavigate } from 'react-router-dom'
import { useShellPanel } from '@/app/layouts/shell-panel-context'
import { paths } from '@/shared/config/paths'
import { initializeAuth } from '@/shared/lib/auth-client'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { searchActions } from '@/shared/stores/search.store'
import { StatusSection, StatusView } from '@/shared/ui/error/status-view'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { SearchShortcutKbd } from '@/shared/ui/kbd'

function HomeButton() {
  const navigate = useNavigate()

  return <Button onPress={() => navigate(paths.dashboard.root)}>Volver al inicio</Button>
}

export function SessionUnavailablePage() {
  return (
    <StatusSection>
      <StatusView
        actions={<Button onPress={() => void initializeAuth()}>Reintentar</Button>}
        description="No pudimos comprobar tu sesión. Reintentaremos automáticamente cuando el servicio esté disponible."
        icon={appIcons.status.warning}
        isAlert
        title="No se pudo conectar"
        tone="warning"
      />
    </StatusSection>
  )
}

export function NotFoundPage() {
  return (
    <StatusSection>
      <StatusView
        actions={
          <>
            <HomeButton />
            <Button onPress={() => searchActions.open()} variant="secondary">
              <AppIcon icon={appIcons.action.search} size={16} />
              Buscar una pantalla
              <SearchShortcutKbd />
            </Button>
          </>
        }
        code="404"
        description="La dirección no existe o ya no está disponible. Revisa el enlace o busca la pantalla que necesitas."
        icon={appIcons.statusPage.notFound}
        title="Página no encontrada"
      />
    </StatusSection>
  )
}

export function ForbiddenPage() {
  const role = useAuthSelector(snapshot => snapshot.role)
  // Una pantalla sin acceso no muestra el encabezado de la ruta para no revelar su título ni su descripción.
  useShellPanel(false)

  return (
    <StatusSection>
      <StatusView
        actions={<HomeButton />}
        code="403"
        description={
          <>
            {role ? (
              <>
                Tu rol actual (<span className="font-medium text-foreground capitalize">{role.toLowerCase()}</span>) no tiene permiso para
                ver esta pantalla.
              </>
            ) : (
              'Tu rol actual no tiene permiso para ver esta pantalla.'
            )}{' '}
            Si necesitas el acceso, solicítalo a una persona administradora.
          </>
        }
        icon={appIcons.statusPage.forbidden}
        title="No tienes acceso a esta pantalla"
        tone="warning"
      />
    </StatusSection>
  )
}
