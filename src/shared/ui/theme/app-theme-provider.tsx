import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { readDeviceThemePreference, type StoredThemePreference, themeMetaColors, themeStorageKey } from '@/shared/config/theme'
import { writeStorage } from '@/shared/lib/browser-storage'
import { getPreferencesSnapshot } from '@/shared/stores/preferences.store'
import { themeActions, useThemeSelector } from '@/shared/stores/theme.store'

type AppThemeProviderProps = {
  children: ReactNode
}

function setThemeColorMeta(content: string) {
  if (typeof document === 'undefined') {
    return
  }

  let themeColorMeta = document.querySelector('meta[name="theme-color"][data-managed="app-theme"]')

  if (!themeColorMeta) {
    themeColorMeta = document.createElement('meta')
    themeColorMeta.setAttribute('name', 'theme-color')
    themeColorMeta.setAttribute('data-managed', 'app-theme')
    document.head.append(themeColorMeta)
  }

  themeColorMeta.setAttribute('content', content)
}

export function AppThemeProvider({ children }: AppThemeProviderProps) {
  const theme = useThemeSelector(snapshot => snapshot.theme)
  const lastTheme = useThemeSelector(snapshot => snapshot.lastTheme)
  const resolvedTheme = useThemeSelector(snapshot => snapshot.resolvedTheme)
  const isDarkMode = useThemeSelector(snapshot => snapshot.isDarkMode)
  const isInitialized = useThemeSelector(snapshot => snapshot.isInitialized)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const storedPreference = getPreferencesSnapshot().preferences.theme ?? readDeviceThemePreference()

    themeActions.initialize(storedPreference.theme, storedPreference.lastTheme, mediaQuery.matches)

    const handleChange = (event: MediaQueryListEvent) => {
      themeActions.syncSystem(event.matches)
    }

    mediaQuery.addEventListener('change', handleChange)

    return () => {
      mediaQuery.removeEventListener('change', handleChange)
    }
  }, [])

  useEffect(() => {
    if (!isInitialized) {
      return
    }

    const root = document.documentElement

    root.dataset.theme = resolvedTheme
    root.classList.remove('light', 'dark')
    root.classList.add(isDarkMode ? 'dark' : 'light')
    root.style.colorScheme = isDarkMode ? 'dark' : 'light'

    writeStorage(
      themeStorageKey,
      JSON.stringify({
        theme,
        lastTheme,
      } satisfies StoredThemePreference)
    )

    setThemeColorMeta(isDarkMode ? themeMetaColors.dark : themeMetaColors.light)
  }, [isDarkMode, isInitialized, lastTheme, resolvedTheme, theme])

  return children
}
