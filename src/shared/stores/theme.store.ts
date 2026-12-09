import { createStore } from '@xstate/store'
import { useSelector } from '@xstate/store-react'
import { type AppTheme, defaultLastTheme, defaultTheme, type ResolvedAppTheme, resolveTheme } from '@/shared/config/theme'
import { preferencesActions } from './preferences.store'

export type ThemeSnapshot = {
  isDarkMode: boolean
  isInitialized: boolean
  isLightMode: boolean
  lastTheme: ResolvedAppTheme
  resolvedTheme: ResolvedAppTheme
  theme: AppTheme
}

type ThemeEvents = {
  initialize: {
    lastTheme: ResolvedAppTheme
    prefersDarkMode: boolean
    theme: AppTheme
  }
  setTheme: {
    prefersDarkMode: boolean
    theme: AppTheme
  }
  syncSystem: {
    prefersDarkMode: boolean
  }
}

function createThemeSnapshot(
  theme: AppTheme,
  lastTheme: ResolvedAppTheme,
  prefersDarkMode: boolean,
  isInitialized: boolean
): ThemeSnapshot {
  const resolvedTheme = resolveTheme(theme, lastTheme, prefersDarkMode)

  return {
    theme,
    lastTheme,
    resolvedTheme,
    isDarkMode: resolvedTheme.endsWith('-dark') || resolvedTheme === 'dark',
    isLightMode: resolvedTheme.endsWith('-light') || resolvedTheme === 'light',
    isInitialized,
  }
}

const initialSnapshot = createThemeSnapshot(defaultTheme, defaultLastTheme, false, false)

const themeStore = createStore<ThemeSnapshot, ThemeEvents, Record<string, never>>({
  context: initialSnapshot,
  on: {
    initialize: (_context, event) => createThemeSnapshot(event.theme, event.lastTheme, event.prefersDarkMode, true),
    setTheme: (context, event) =>
      createThemeSnapshot(event.theme, event.theme === 'system' ? context.lastTheme : event.theme, event.prefersDarkMode, true),
    syncSystem: (context, event) => {
      if (context.theme !== 'system') {
        return context
      }

      return createThemeSnapshot(context.theme, context.lastTheme, event.prefersDarkMode, true)
    },
  },
})

export const themeActions = {
  initialize(theme: AppTheme, lastTheme: ResolvedAppTheme, prefersDarkMode: boolean) {
    themeStore.trigger.initialize({
      theme,
      lastTheme,
      prefersDarkMode,
    })
  },
  setTheme(theme: AppTheme, prefersDarkMode: boolean) {
    themeStore.trigger.setTheme({
      theme,
      prefersDarkMode,
    })
    const { lastTheme } = themeStore.getSnapshot().context
    preferencesActions.setTheme({ lastTheme, theme })
  },
  syncSystem(prefersDarkMode: boolean) {
    themeStore.trigger.syncSystem({
      prefersDarkMode,
    })
  },
}

export function getThemeSnapshot() {
  return themeStore.getSnapshot().context
}

export function useThemeSelector<Result>(selector: (snapshot: ThemeSnapshot) => Result) {
  return useSelector(themeStore, snapshot => selector(snapshot.context))
}
