import { appConfig } from '@/shared/config/app-config'
import { readDeviceThemePreference } from '@/shared/config/theme'
import { readDeviceVisualStyle } from '@/shared/config/visual-style'
import { createServerAction } from '@/shared/lib/client-action'
import { authStore } from '@/shared/stores/auth.store'
import { navigationActions } from '@/shared/stores/navigation.store'
import {
  applyRemotePreferences,
  clearPendingRemoteSave,
  getPreferencesSnapshot,
  hasPendingRemoteSave,
  isPreferencesStorageKey,
  markPendingRemoteSave,
  preferencesActions,
  subscribeToLocalChanges,
} from '@/shared/stores/preferences.store'
import { themeActions } from '@/shared/stores/theme.store'
import { visualStyleActions } from '@/shared/stores/visual-style.store'

const loadPreferencesAction = createServerAction('preferences.load')
const savePreferencesAction = createServerAction('preferences.save')

const saveDelayMs = 1000

/**
 * Una cuenta que todavía no eligió tema o estilo toma los del navegador, así nadie pierde su apariencia al ingresar
 * por primera vez; con `persistDefaults` en `false` esa elección todavía no se guarda, porque las preferencias del
 * backend pueden traerla.
 */
function applyPreferences({ persistDefaults = true } = {}) {
  const { ownerId, preferences } = getPreferencesSnapshot()
  if (!ownerId) return

  const theme = preferences.theme ?? readDeviceThemePreference()
  const visualStyle = preferences.visualStyle ?? readDeviceVisualStyle()

  themeActions.initialize(theme.theme, theme.lastTheme, window.matchMedia('(prefers-color-scheme: dark)').matches)
  visualStyleActions.initialize(visualStyle)
  navigationActions.initializeCollapsed(preferences.sidebarCollapsed ?? false)

  if (persistDefaults && !preferences.theme) preferencesActions.setTheme(theme)
  if (persistDefaults && !preferences.visualStyle) preferencesActions.setVisualStyle(visualStyle)
}

/** Si dos equipos cambian las preferencias a la vez, gana el último en guardar. */
export function startPreferencesSync() {
  const isRemoteEnabled = !appConfig.auth.skip
  let currentOwnerId: string | null | undefined
  let saveTimer: number | undefined
  let isInitialSync = false
  let ownerRevision = 0
  let syncGeneration = 0
  let isStopped = false

  const save = async (ownerId: string) => {
    if (isStopped || currentOwnerId !== ownerId) return

    window.clearTimeout(saveTimer)
    const generation = syncGeneration
    const savedRevision = ownerRevision
    const result = await savePreferencesAction({ data: getPreferencesSnapshot().preferences })

    // Un cambio hecho mientras se guardaba sigue pendiente y tiene su propio guardado programado.
    if (
      result.status === 'success' &&
      !isStopped &&
      currentOwnerId === ownerId &&
      syncGeneration === generation &&
      savedRevision === ownerRevision
    ) {
      clearPendingRemoteSave(ownerId)
    }
  }

  const syncWithBackend = async (ownerId: string) => {
    const generation = syncGeneration
    const loadedRevision = ownerRevision
    isInitialSync = true

    try {
      if (!hasPendingRemoteSave(ownerId)) {
        const result = await loadPreferencesAction()
        if (isStopped || currentOwnerId !== ownerId || syncGeneration !== generation) return

        if (result.status === 'success') {
          if (result.data.updatedAt && ownerRevision === loadedRevision) {
            applyRemotePreferences(ownerId, result.data.data)
          }
          // Primera sincronización de la cuenta: se suben las preferencias que tenga este navegador.
          else if (!result.data.updatedAt) markPendingRemoteSave(ownerId)
        }
      }

      if (!isStopped && currentOwnerId === ownerId && syncGeneration === generation) applyPreferences()
    } finally {
      if (syncGeneration === generation) isInitialSync = false
    }

    if (!isStopped && currentOwnerId === ownerId && syncGeneration === generation && hasPendingRemoteSave(ownerId)) {
      await save(ownerId)
    }
  }

  const syncOwner = (ownerId: string | null) => {
    if (ownerId === currentOwnerId) return

    window.clearTimeout(saveTimer)
    syncGeneration++
    ownerRevision = 0
    isInitialSync = false
    currentOwnerId = ownerId
    preferencesActions.setOwner(ownerId)

    if (ownerId && isRemoteEnabled) {
      applyPreferences({ persistDefaults: false })
      void syncWithBackend(ownerId)
    } else {
      applyPreferences()
    }
  }

  const unsubscribeLocalChanges = subscribeToLocalChanges(ownerId => {
    if (ownerId === currentOwnerId) ownerRevision++
    if (!isRemoteEnabled || isInitialSync || ownerId !== currentOwnerId) return

    window.clearTimeout(saveTimer)
    saveTimer = window.setTimeout(() => void save(ownerId), saveDelayMs)
  })

  syncOwner(authStore.getSnapshot().context.user?.id ?? null)
  const authSubscription = authStore.subscribe(snapshot => syncOwner(snapshot.context.user?.id ?? null))

  const handleStorage = (event: StorageEvent) => {
    const { ownerId } = getPreferencesSnapshot()

    if (ownerId && isPreferencesStorageKey(event.key, ownerId)) {
      // Una actualización de otra pestaña durante la carga debe prevalecer sobre la respuesta remota pendiente.
      ownerRevision++
      preferencesActions.setOwner(ownerId)
      applyPreferences()
    }
  }

  window.addEventListener('storage', handleStorage)

  return () => {
    isStopped = true
    syncGeneration++
    window.clearTimeout(saveTimer)
    unsubscribeLocalChanges()
    authSubscription.unsubscribe()
    window.removeEventListener('storage', handleStorage)
  }
}
