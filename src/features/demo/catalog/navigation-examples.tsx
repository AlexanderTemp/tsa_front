import { Button, Chip, Typography } from '@heroui/react'
import { useEffect, useRef, useState } from 'react'
import { navigationActions } from '@/shared/stores/navigation.store'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { DemoSectionCard } from './demo-section-card'

export function NavigationBehaviorExamples() {
  const [notificationCount, setNotificationCount] = useState(0)
  const timeoutIdsRef = useRef<number[]>([])

  useEffect(() => {
    return () => {
      timeoutIdsRef.current.forEach(timeoutId => {
        window.clearTimeout(timeoutId)
      })
    }
  }, [])

  const scheduleNavigationTimeout = (callback: () => void, delay: number) => {
    const timeoutId = window.setTimeout(() => {
      timeoutIdsRef.current = timeoutIdsRef.current.filter(currentId => currentId !== timeoutId)
      callback()
    }, delay)

    timeoutIdsRef.current.push(timeoutId)
  }

  const addModuleNotification = () => {
    setNotificationCount(previousCount => {
      const nextCount = previousCount + 1
      navigationActions.setModuleBadge('demo.styleDemo', nextCount)
      return nextCount
    })
  }

  const addModuleWarning = () => {
    navigationActions.setModuleStatus('demo.inbox', 'warning')
  }

  const addModuleError = () => {
    navigationActions.setModuleStatus('demo.components', 'danger')
  }

  const addModuleNew = () => {
    navigationActions.setModuleStatus('demo.typography', 'new')
  }

  const clearModuleSignals = () => {
    navigationActions.setModuleBadge('demo.styleDemo', undefined)
    navigationActions.setModuleStatus('demo.inbox', undefined)
    navigationActions.setModuleStatus('demo.components', undefined)
    navigationActions.setModuleStatus('demo.typography', undefined)
    setNotificationCount(0)
  }

  const addSecondaryModuleCurrent = () => {
    navigationActions.patchModule('demo.styleDemo', {
      secondaryLabel: 'Demostrando funcionalidad',
      secondaryIcon: appIcons.action.view,
      secondaryTone: 'success',
    })
  }

  const addSecondaryModuleLoading = () => {
    navigationActions.patchModule('demo.inbox', {
      secondaryLabel: 'Cargando datos...',
      secondaryIcon: appIcons.action.refresh,
      secondaryTone: 'info',
    })

    scheduleNavigationTimeout(() => {
      navigationActions.patchModule('demo.inbox', {
        secondaryLabel: 'Datos actualizados',
        secondaryIcon: appIcons.status.success,
        secondaryTone: 'success',
      })
    }, 2000)

    scheduleNavigationTimeout(() => {
      navigationActions.clearModuleSecondaryState('demo.inbox')
    }, 5000)
  }

  const addSecondaryModuleContext = () => {
    navigationActions.patchModule('demo.typography', {
      secondaryLabel: '3 campos pendientes',
      secondaryIcon: appIcons.status.info,
      secondaryTone: 'info',
    })
  }

  const addSecondaryModuleError = () => {
    navigationActions.patchModule('demo.components', {
      secondaryLabel: 'Error de conexión',
      secondaryIcon: appIcons.status.danger,
      secondaryTone: 'danger',
    })
  }

  const clearSpecificSecondaryItem = () => {
    navigationActions.clearModuleSecondaryState('demo.styleDemo')
  }

  const clearAllSecondaryModuleStatesDemo = () => {
    navigationActions.clearAllModuleSecondaryState()
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <DemoSectionCard
        actions={<Chip size="sm">{notificationCount} activas</Chip>}
        description="Agrega indicadores al módulo correspondiente usando el store global de navegación."
        icon={appIcons.object.bell}
        title="Indicadores en módulos"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button onPress={addModuleNotification} size="sm">
            <AppIcon icon={appIcons.object.bell} size={15} />
            Notificación
          </Button>
          <Button onPress={addModuleWarning} size="sm" variant="secondary">
            <AppIcon icon={appIcons.status.warning} size={15} />
            Advertencia
          </Button>
          <Button onPress={addModuleError} size="sm" variant="danger">
            <AppIcon icon={appIcons.status.danger} size={15} />
            Error
          </Button>
          <Button onPress={addModuleNew} size="sm" variant="secondary">
            <AppIcon icon={appIcons.status.new} size={15} />
            Nuevo
          </Button>
          <Button className="sm:col-span-2" onPress={clearModuleSignals} size="sm" variant="ghost">
            <AppIcon icon={appIcons.action.remove} size={15} />
            Limpiar notificaciones
          </Button>
        </div>
      </DemoSectionCard>

      <DemoSectionCard
        description="Labels contextuales en el módulo afectado para replicar el comportamiento de la v2."
        icon={appIcons.action.help}
        title="Estados secundarios de módulos"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button onPress={addSecondaryModuleCurrent} size="sm">
            <AppIcon icon={appIcons.action.view} size={15} />
            Módulo actual
          </Button>
          <Button onPress={addSecondaryModuleLoading} size="sm" variant="secondary">
            <AppIcon icon={appIcons.action.refresh} size={15} />
            Estado Carga
          </Button>
          <Button onPress={addSecondaryModuleContext} size="sm" variant="secondary">
            <AppIcon icon={appIcons.status.info} size={15} />
            Info Contextual
          </Button>
          <Button onPress={addSecondaryModuleError} size="sm" variant="danger-soft">
            <AppIcon icon={appIcons.status.danger} size={15} />
            Estado Error
          </Button>
          <Button onPress={clearSpecificSecondaryItem} size="sm" variant="ghost">
            <AppIcon icon={appIcons.action.close} size={15} />
            Limpiar Actual
          </Button>
          <Button onPress={clearAllSecondaryModuleStatesDemo} size="sm" variant="ghost">
            <AppIcon icon={appIcons.action.remove} size={15} />
            Limpiar Todos
          </Button>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-(--radius) border border-default/45 bg-content2/70 p-3">
          <AppIcon className="mt-0.5 shrink-0 text-primary" icon={appIcons.status.info} size={14} />
          <Typography.Paragraph size="xs" color="muted">
            Los estados se mantienen al navegar hasta que el código los limpia y se descartan al cerrar sesión. No reemplazan el estado
            activo real del módulo.
          </Typography.Paragraph>
        </div>
      </DemoSectionCard>
    </div>
  )
}
