import { createStore } from '@xstate/store'
import { useSelector } from '@xstate/store-react'
import type { AppIconName } from '@/shared/ui/icon/catalog'
import { authStore } from './auth.store'
import { preferencesActions } from './preferences.store'

/** @public */
export type NavigationStatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'new'

export type NavigationModuleState = {
  badge?: string | number
  secondaryLabel?: string
  secondaryIcon?: AppIconName
  secondaryTone?: NavigationStatusTone
  status?: NavigationStatusTone
  hidden?: boolean
}

export type NavigationSnapshot = {
  isCollapsed: boolean
  isMobileOpen: boolean
  modules: Record<string, NavigationModuleState>
}

type NavigationEvents = {
  setCollapsed: {
    value: boolean
  }
  toggleCollapsed: undefined
  setMobileOpen: {
    value: boolean
  }
  toggleMobileOpen: undefined
  patchModule: {
    id: string
    patch: Partial<NavigationModuleState>
  }
  clearModule: {
    id: string
  }
  clearModuleSecondaryState: {
    id: string
  }
  clearAllModuleSecondaryState: undefined
  clearAllModules: undefined
  reset: undefined
}

const initialNavigationSnapshot: NavigationSnapshot = {
  isCollapsed: false,
  isMobileOpen: false,
  modules: {},
}

function normalizeModuleState(state: NavigationModuleState) {
  const nextState: NavigationModuleState = { ...state }

  if (nextState.badge === undefined) {
    delete nextState.badge
  }

  if (nextState.secondaryLabel === undefined) {
    delete nextState.secondaryLabel
  }

  if (nextState.secondaryIcon === undefined) {
    delete nextState.secondaryIcon
  }

  if (nextState.secondaryTone === undefined) {
    delete nextState.secondaryTone
  }

  if (nextState.status === undefined) {
    delete nextState.status
  }

  if (nextState.hidden === undefined) {
    delete nextState.hidden
  }

  return nextState
}

const navigationStore = createStore<NavigationSnapshot, NavigationEvents, Record<string, never>>({
  context: initialNavigationSnapshot,
  on: {
    setCollapsed: (context, event) => {
      if (context.isCollapsed === event.value) {
        return context
      }

      return {
        ...context,
        isCollapsed: event.value,
      }
    },
    toggleCollapsed: context => ({
      ...context,
      isCollapsed: !context.isCollapsed,
    }),
    setMobileOpen: (context, event) => {
      if (context.isMobileOpen === event.value) {
        return context
      }

      return {
        ...context,
        isMobileOpen: event.value,
      }
    },
    toggleMobileOpen: context => ({
      ...context,
      isMobileOpen: !context.isMobileOpen,
    }),
    patchModule: (context, event) => {
      const currentModule = context.modules[event.id] || {}
      const nextModule = normalizeModuleState({
        ...currentModule,
        ...event.patch,
      })

      if (JSON.stringify(currentModule) === JSON.stringify(nextModule)) {
        return context
      }

      return {
        ...context,
        modules: {
          ...context.modules,
          [event.id]: nextModule,
        },
      }
    },
    clearModule: (context, event) => {
      if (!(event.id in context.modules)) {
        return context
      }

      const modules = { ...context.modules }
      delete modules[event.id]

      return {
        ...context,
        modules,
      }
    },
    clearModuleSecondaryState: (context, event) => {
      const currentModule = context.modules[event.id]

      if (!currentModule) {
        return context
      }

      const nextModule = normalizeModuleState({
        ...currentModule,
        secondaryLabel: undefined,
        secondaryIcon: undefined,
        secondaryTone: undefined,
      })

      if (JSON.stringify(currentModule) === JSON.stringify(nextModule)) {
        return context
      }

      return {
        ...context,
        modules: {
          ...context.modules,
          [event.id]: nextModule,
        },
      }
    },
    clearAllModuleSecondaryState: context => {
      let hasChanges = false
      const modules = Object.fromEntries(
        Object.entries(context.modules).map(([moduleId, moduleState]) => {
          const nextModule = normalizeModuleState({
            ...moduleState,
            secondaryLabel: undefined,
            secondaryIcon: undefined,
            secondaryTone: undefined,
          })

          if (JSON.stringify(moduleState) !== JSON.stringify(nextModule)) {
            hasChanges = true
          }

          return [moduleId, nextModule]
        })
      )

      if (!hasChanges) {
        return context
      }

      return {
        ...context,
        modules,
      }
    },
    clearAllModules: context => {
      if (Object.keys(context.modules).length === 0) {
        return context
      }

      return {
        ...context,
        modules: {},
      }
    },
    reset: () => ({
      ...initialNavigationSnapshot,
    }),
  },
})

// Los indicadores de módulos pertenecen a la sesión: se descartan al cerrarla o al cambiar de usuario, para que no
// los vea quien inicie sesión después en la misma pestaña. Al navegar se conservan hasta que el código los limpia.
let sessionUserId = authStore.getSnapshot().context.user?.id ?? null

authStore.subscribe(({ context }) => {
  const userId = context.user?.id ?? null

  if (sessionUserId !== null && userId !== sessionUserId) {
    navigationStore.trigger.clearAllModules()
  }

  sessionUserId = userId
})

export const navigationActions = {
  initializeCollapsed(value: boolean) {
    navigationStore.trigger.setCollapsed({ value })
  },
  setCollapsed(value: boolean) {
    navigationStore.trigger.setCollapsed({ value })
    preferencesActions.setSidebarCollapsed(value)
  },
  toggleCollapsed() {
    navigationStore.trigger.toggleCollapsed()
    preferencesActions.setSidebarCollapsed(navigationStore.getSnapshot().context.isCollapsed)
  },
  openMobile() {
    navigationStore.trigger.setMobileOpen({ value: true })
  },
  closeMobile() {
    navigationStore.trigger.setMobileOpen({ value: false })
  },
  toggleMobile() {
    navigationStore.trigger.toggleMobileOpen()
  },
  patchModule(id: string, patch: Partial<NavigationModuleState>) {
    navigationStore.trigger.patchModule({ id, patch })
  },
  setModuleBadge(id: string, badge?: NavigationModuleState['badge']) {
    navigationStore.trigger.patchModule({ id, patch: { badge } })
  },
  setModuleSecondaryLabel(id: string, secondaryLabel?: string) {
    navigationStore.trigger.patchModule({ id, patch: { secondaryLabel } })
  },
  setModuleSecondaryIcon(id: string, secondaryIcon?: NavigationModuleState['secondaryIcon']) {
    navigationStore.trigger.patchModule({ id, patch: { secondaryIcon } })
  },
  setModuleSecondaryTone(id: string, secondaryTone?: NavigationModuleState['secondaryTone']) {
    navigationStore.trigger.patchModule({ id, patch: { secondaryTone } })
  },
  setModuleStatus(id: string, status?: NavigationModuleState['status']) {
    navigationStore.trigger.patchModule({ id, patch: { status } })
  },
  hideModule(id: string) {
    navigationStore.trigger.patchModule({ id, patch: { hidden: true } })
  },
  showModule(id: string) {
    navigationStore.trigger.patchModule({ id, patch: { hidden: false } })
  },
  clearModule(id: string) {
    navigationStore.trigger.clearModule({ id })
  },
  clearModuleSecondaryState(id: string) {
    navigationStore.trigger.clearModuleSecondaryState({ id })
  },
  clearAllModuleSecondaryState() {
    navigationStore.trigger.clearAllModuleSecondaryState()
  },
  clearAllModules() {
    navigationStore.trigger.clearAllModules()
  },
  reset() {
    navigationStore.trigger.reset()
  },
}

export function getNavigationSnapshot() {
  return navigationStore.getSnapshot().context
}

export function useNavigationSelector<Result>(selector: (snapshot: NavigationSnapshot) => Result) {
  return useSelector(navigationStore, snapshot => selector(snapshot.context))
}
