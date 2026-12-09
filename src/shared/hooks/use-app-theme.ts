import { type AppTheme, getThemePair, type ResolvedAppTheme, type ThemeModePreference } from '@/shared/config/theme'
import { themeActions, useThemeSelector } from '@/shared/stores/theme.store'

export function useAppTheme() {
  const theme = useThemeSelector(snapshot => snapshot.theme)
  const lastTheme = useThemeSelector(snapshot => snapshot.lastTheme)
  const resolvedTheme = useThemeSelector(snapshot => snapshot.resolvedTheme)
  const isDarkMode = useThemeSelector(snapshot => snapshot.isDarkMode)
  const isLightMode = useThemeSelector(snapshot => snapshot.isLightMode)
  const isInitialized = useThemeSelector(snapshot => snapshot.isInitialized)
  const themeMode: ThemeModePreference = theme === 'system' ? 'system' : isDarkMode ? 'dark' : 'light'

  const changeTheme = (nextTheme: AppTheme) => {
    const prefersDarkMode = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false

    themeActions.setTheme(nextTheme, prefersDarkMode)
  }

  return {
    theme,
    lastTheme,
    resolvedTheme,
    isDarkMode,
    isLightMode,
    isInitialized,
    themeMode,
    changeTheme,
    setThemeMode(mode: ThemeModePreference) {
      const [lightTheme, darkTheme] = getThemePair(theme, lastTheme)
      changeTheme(mode === 'system' ? 'system' : mode === 'dark' ? darkTheme : lightTheme)
    },
    getThemePair(currentTheme: AppTheme = theme, currentLastTheme: ResolvedAppTheme = lastTheme) {
      return getThemePair(currentTheme, currentLastTheme)
    },
  }
}
