import type { LogLevel } from '@shared/core/types/logger.types'
import { paths } from './paths'
import { defaultTheme, themeStorageKey } from './theme'

function getLogLevel(value: string | undefined, fallback: LogLevel): LogLevel {
  const logLevels: readonly LogLevel[] = ['trace', 'debug', 'info', 'warn', 'error', 'fatal']

  if (value && logLevels.includes(value as LogLevel)) {
    return value as LogLevel
  }

  return fallback
}

export const appConfig = {
  app: {
    name: import.meta.env.VITE_APP_NAME || 'Frontend ADAS 3',
    version: import.meta.env.VITE_APP_VERSION || '0.1.0',
    description: import.meta.env.VITE_APP_DESCRIPTION || 'Base React + Vite + Hono enfocada en features, server actions y agentes AI.',
  },
  theme: {
    default: defaultTheme,
    storageKey: themeStorageKey,
  },
  auth: {
    skip: import.meta.env.VITE_SKIP_AUTH === 'true',
    isLocalAuthEnabled: import.meta.env.VITE_USE_LOCAL_AUTH !== 'false',
    redirectPath: paths.dashboard.root,
  },
  logging: {
    enableClientConsole: import.meta.env.VITE_ENABLE_CLIENT_CONSOLE !== 'false',
    enableClientLogSync: import.meta.env.VITE_ENABLE_CLIENT_LOG_SYNC !== 'false',
    consoleLevel: getLogLevel(import.meta.env.VITE_CLIENT_CONSOLE_LOG_LEVEL, import.meta.env.DEV ? 'debug' : 'info'),
    syncLevel: getLogLevel(import.meta.env.VITE_CLIENT_LOG_SYNC_LEVEL, import.meta.env.DEV ? 'warn' : 'error'),
  },
  support: {
    email: import.meta.env.VITE_SUPPORT_EMAIL?.trim() ?? '',
    schedule: import.meta.env.VITE_SUPPORT_SCHEDULE?.trim() ?? '',
  },
  search: {
    maxResults: Number.parseInt(import.meta.env.VITE_SEARCH_MAX_RESULTS || '10', 10),
  },
} as const
