import { readStorage } from '@/shared/lib/browser-storage'

export const themeStorageKey = 'app_theme_v3'

export const lightThemes = [
  'light',
  'agetic-light',
  'emerald-light',
  'teal-light',
  'navy-light',
  'blue-light',
  'indigo-light',
  'purple-light',
  'cerise-light',
  'turquoise-light',
  'cobalt-light',
] as const

export const darkThemes = [
  'dark',
  'agetic-dark',
  'emerald-dark',
  'teal-dark',
  'navy-dark',
  'blue-dark',
  'indigo-dark',
  'purple-dark',
  'cerise-dark',
  'turquoise-dark',
  'cobalt-dark',
] as const

export type ResolvedAppTheme = [...typeof lightThemes, ...typeof darkThemes][number]
export type AppTheme = 'system' | ResolvedAppTheme

export type StoredThemePreference = {
  theme: AppTheme
  lastTheme: ResolvedAppTheme
}

export type ThemeMode = 'light' | 'dark'
export type ThemeModePreference = ThemeMode | 'system'

type ThemeFamilyPreview = Record<ThemeMode, { accent: string; secondary: string }>

/** Los colores de `preview` replican `--accent` y `--secondary` de adas-theme.css para las miniaturas del selector. */
export const themeFamilies = [
  {
    id: 'coral',
    label: 'Coral',
    light: 'light',
    dark: 'dark',
    preview: { light: { accent: '#ea580c', secondary: '#16a34a' }, dark: { accent: '#ff6d5a', secondary: '#38d6d9' } },
  },
  {
    id: 'agetic',
    label: 'Agetic',
    light: 'agetic-light',
    dark: 'agetic-dark',
    preview: { light: { accent: '#780f3c', secondary: '#53baaa' }, dark: { accent: '#ec6e97', secondary: '#53baaa' } },
  },
  {
    id: 'emerald',
    label: 'Esmeralda',
    light: 'emerald-light',
    dark: 'emerald-dark',
    preview: { light: { accent: '#15985f', secondary: '#24899c' }, dark: { accent: '#22c186', secondary: '#3bb4c7' } },
  },
  {
    id: 'teal',
    label: 'Petróleo',
    light: 'teal-light',
    dark: 'teal-dark',
    preview: { light: { accent: '#24899c', secondary: '#3280b4' }, dark: { accent: '#3bb4c7', secondary: '#55a0d8' } },
  },
  {
    id: 'navy',
    label: 'Marino',
    light: 'navy-light',
    dark: 'navy-dark',
    preview: { light: { accent: '#3280b4', secondary: '#576eda' }, dark: { accent: '#5aa5ff', secondary: '#7a8cff' } },
  },
  {
    id: 'blue',
    label: 'Azul',
    light: 'blue-light',
    dark: 'blue-dark',
    preview: { light: { accent: '#2563eb', secondary: '#7a65d8' }, dark: { accent: '#3b82f6', secondary: '#9087ef' } },
  },
  {
    id: 'indigo',
    label: 'Índigo',
    light: 'indigo-light',
    dark: 'indigo-dark',
    preview: { light: { accent: '#7a65d8', secondary: '#cb52a5' }, dark: { accent: '#9087ef', secondary: '#e06fbe' } },
  },
  {
    id: 'purple',
    label: 'Púrpura',
    light: 'purple-light',
    dark: 'purple-dark',
    preview: { light: { accent: '#cb52a5', secondary: '#d4517e' }, dark: { accent: '#e06fbe', secondary: '#e16c92' } },
  },
  {
    id: 'cerise',
    label: 'Cereza',
    light: 'cerise-light',
    dark: 'cerise-dark',
    preview: { light: { accent: '#d4517e', secondary: '#6548c6' }, dark: { accent: '#e16c92', secondary: '#9087ef' } },
  },
  {
    id: 'turquoise',
    label: 'Turquesa',
    light: 'turquoise-light',
    dark: 'turquoise-dark',
    preview: { light: { accent: '#1c926b', secondary: '#15985f' }, dark: { accent: '#2dc295', secondary: '#22c186' } },
  },
  {
    id: 'cobalt',
    label: 'Cobalto',
    light: 'cobalt-light',
    dark: 'cobalt-dark',
    preview: { light: { accent: '#0071e3', secondary: '#5856d6' }, dark: { accent: '#0a84ff', secondary: '#7d7aff' } },
  },
] as const satisfies ReadonlyArray<{
  id: string
  label: string
  light: (typeof lightThemes)[number]
  dark: (typeof darkThemes)[number]
  preview: ThemeFamilyPreview
}>

export type ThemeFamily = (typeof themeFamilies)[number]

export function getThemeFamily(theme: ResolvedAppTheme): ThemeFamily {
  return themeFamilies.find(family => family.light === theme || family.dark === theme) ?? themeFamilies[0]
}

export function getThemeMode(theme: ResolvedAppTheme): ThemeMode {
  return theme === 'dark' || theme.endsWith('-dark') ? 'dark' : 'light'
}

export const defaultTheme: AppTheme = 'dark'
export const defaultLastTheme: ResolvedAppTheme = darkThemes[0]

export const themeMetaColors = {
  light: '#F7F7F9',
  dark: '#0D1018',
} as const

function isLightTheme(theme: ResolvedAppTheme): theme is (typeof lightThemes)[number] {
  return (lightThemes as readonly string[]).includes(theme)
}

function isDarkTheme(theme: ResolvedAppTheme): theme is (typeof darkThemes)[number] {
  return (darkThemes as readonly string[]).includes(theme)
}

export function getThemePair(currentTheme: AppTheme, lastTheme: ResolvedAppTheme) {
  const baseTheme = currentTheme === 'system' ? lastTheme : currentTheme

  let index = -1

  if (isLightTheme(baseTheme)) {
    index = lightThemes.indexOf(baseTheme)
  } else if (isDarkTheme(baseTheme)) {
    index = darkThemes.indexOf(baseTheme)
  }

  if (index === -1) {
    index = 0
  }

  return [lightThemes[index], darkThemes[index]] as const
}

export function resolveTheme(currentTheme: AppTheme, lastTheme: ResolvedAppTheme, prefersDarkMode: boolean): ResolvedAppTheme {
  if (currentTheme === 'system') {
    const [lightTheme, darkTheme] = getThemePair(currentTheme, lastTheme)
    return prefersDarkMode ? darkTheme : lightTheme
  }

  return currentTheme
}

function isResolvedTheme(value: unknown): value is ResolvedAppTheme {
  return typeof value === 'string' && [...lightThemes, ...darkThemes].includes(value as ResolvedAppTheme)
}

export function parseThemePreference(value: unknown): StoredThemePreference | null {
  if (!value || typeof value !== 'object' || !('theme' in value) || !('lastTheme' in value)) {
    return null
  }

  const { lastTheme, theme } = value
  return isResolvedTheme(lastTheme) && (theme === 'system' || isResolvedTheme(theme)) ? { lastTheme, theme } : null
}

export function readDeviceThemePreference(): StoredThemePreference {
  try {
    return parseThemePreference(JSON.parse(readStorage(themeStorageKey) ?? 'null')) ?? { lastTheme: defaultLastTheme, theme: defaultTheme }
  } catch {
    return { lastTheme: defaultLastTheme, theme: defaultTheme }
  }
}
