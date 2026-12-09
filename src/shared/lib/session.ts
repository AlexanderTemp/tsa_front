import type { SessionUser } from '@shared/core/types/auth.types'
import { unload } from 'swr'
import { appConfig } from '@/shared/config/app-config'
import { authActions, getAuthSnapshot } from '@/shared/stores/auth.store'
import { writeStorage } from './browser-storage'

const REFRESH_MARGIN_MS = 60 * 1000
const REFRESH_RETRY_MS = 30 * 1000
const SESSION_LOCK_NAME = 'adas-session-refresh'
const SESSION_CHANGE_KEY = 'adas-session-changed'
const SESSION_REQUEST_TIMEOUT_MS = 30_000

/** `rejected`: el BFF descartó la sesión. `unavailable`: fallo transitorio; la sesión puede seguir vigente. */
export type RefreshOutcome = 'refreshed' | 'rejected' | 'unavailable'

let refreshTimeoutId: ReturnType<typeof setTimeout> | null = null
let retryTimeoutId: ReturnType<typeof setTimeout> | null = null
let isCheckingSession = false
let localSessionOperation: Promise<unknown> = Promise.resolve()

function clearSessionTimers() {
  if (refreshTimeoutId) clearTimeout(refreshTimeoutId)
  if (retryTimeoutId) clearTimeout(retryTimeoutId)
  refreshTimeoutId = null
  retryTimeoutId = null
}

/** Todas las operaciones que cambian cookies y estado de sesión comparten el bloqueo entre pestañas. */
export function withSessionLock<T>(signal: AbortSignal, task: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(SESSION_LOCK_NAME, { signal }, task)
  }

  // Sin Web Locks, al menos se conserva la exclusión dentro de esta pestaña.
  const operation = localSessionOperation.then(() => {
    signal.throwIfAborted()
    return task()
  })
  localSessionOperation = operation.catch(() => undefined)
  return operation
}

/** Solo una señal: ninguna pestaña confía en datos de autenticación procedentes de localStorage. */
export function notifySessionChange() {
  writeStorage(SESSION_CHANGE_KEY, `${Date.now()}:${Math.random()}`)
}

export function acceptSession(user: SessionUser, expiresAt?: number, { broadcast = true } = {}) {
  const previous = getAuthSnapshot()
  const accessChanged =
    previous.user?.id !== user.id ||
    previous.user.activeRole.id !== user.activeRole.id ||
    JSON.stringify(previous.permissions) !== JSON.stringify(user.permissions)

  clearSessionTimers()
  authActions.setAuthenticated(user)
  startSessionRefresh(expiresAt)
  if (accessChanged) unload({ revalidate: previous.isAuthenticated })
  if (broadcast) notifySessionChange()
}

function setGuest({ broadcast = true } = {}) {
  clearSessionTimers()
  authActions.setGuest()
  unload({ revalidate: false })
  if (broadcast) notifySessionChange()
}

function retrySessionLater() {
  clearSessionTimers()
  if (!getAuthSnapshot().isAuthenticated) authActions.setUnavailable()
  retryTimeoutId = setTimeout(() => void restoreSession(), REFRESH_RETRY_MS)
}

async function refreshSession(signal: AbortSignal): Promise<RefreshOutcome> {
  const response = await fetch('/api/auth/refresh-token', {
    method: 'POST',
    credentials: 'include',
    signal,
    headers: { 'content-type': 'application/json' },
  }).catch(() => null)

  const result = (await response?.json().catch(() => null)) as { status?: string; newExp?: number; user?: SessionUser } | null
  if (response?.ok && result?.status === 'success' && typeof result.newExp === 'number' && result.user) {
    acceptSession(result.user, result.newExp)
    return 'refreshed'
  }

  if (response?.status === 401 || response?.status === 403) {
    await clearSession(signal)
    return 'rejected'
  }

  retrySessionLater()
  return 'unavailable'
}

export async function refreshAccessToken(): Promise<RefreshOutcome> {
  const signal = AbortSignal.timeout(SESSION_REQUEST_TIMEOUT_MS)
  return withSessionLock(signal, () => refreshSession(signal)).catch(() => {
    retrySessionLater()
    return 'unavailable'
  })
}

function scheduleTokenRefresh(expirationInSeconds: number) {
  if (refreshTimeoutId) clearTimeout(refreshTimeoutId)
  const refreshInMs = expirationInSeconds * 1000 - Date.now() - REFRESH_MARGIN_MS
  refreshTimeoutId = setTimeout(() => void refreshAccessToken(), Math.max(0, refreshInMs))
}

function startSessionRefresh(expiresAt?: number) {
  if (typeof expiresAt === 'number') scheduleTokenRefresh(expiresAt)
}

/** Con una señal se reutiliza el bloqueo de la operación de sesión que llama a esta función. */
export async function clearSession(signal?: AbortSignal): Promise<void> {
  if (!signal) {
    const timeout = AbortSignal.timeout(SESSION_REQUEST_TIMEOUT_MS)
    return withSessionLock(timeout, () => clearSession(timeout))
  }

  clearSessionTimers()
  await fetch('/api/auth/clear-cookie', {
    method: 'POST',
    credentials: 'include',
    signal,
    headers: { 'content-type': 'application/json' },
  }).catch(() => null)
  setGuest()
}

/** Consulta la sesión vigente, renueva solo si hace falta y conserva un estado recuperable ante indisponibilidad. */
export async function restoreSession() {
  const signal = AbortSignal.timeout(SESSION_REQUEST_TIMEOUT_MS)
  await withSessionLock(signal, async () => {
    const verified = await verifySession(signal)
    if (verified.session) {
      acceptSession(verified.session.user, verified.session.expiresAt, { broadcast: false })
    } else if (verified.unavailable) {
      retrySessionLater()
    } else if (verified.canRefresh) {
      await refreshSession(signal)
    } else if (getAuthSnapshot().isAuthenticated) {
      await clearSession(signal)
    } else {
      setGuest({ broadcast: false })
    }
  }).catch(() => retrySessionLater())
}

/** Un 401 de una acción puede ser una contraseña incorrecta: confirmar antes de descartar la sesión. */
export function handleUnauthorized() {
  if (appConfig.auth.skip || isCheckingSession || !getAuthSnapshot().isAuthenticated) return
  isCheckingSession = true
  void restoreSession().finally(() => {
    isCheckingSession = false
  })
}

/** La ausencia de cookies se distingue de un fallo de red o una respuesta no válida del BFF. */
export async function verifySession(signal = AbortSignal.timeout(SESSION_REQUEST_TIMEOUT_MS)) {
  const response = await fetch('/api/auth/verify', { method: 'GET', credentials: 'include', signal }).catch(() => null)
  const result = (await response?.json().catch(() => null)) as {
    canRefresh?: boolean
    expiresAt?: number
    isAuthenticated?: boolean
    user?: SessionUser
  } | null

  if (!response?.ok || typeof result?.isAuthenticated !== 'boolean' || (result.isAuthenticated && !result.user)) {
    return { canRefresh: true, session: null, unavailable: true as const }
  }
  if (!result.isAuthenticated || !result.user) return { canRefresh: result.canRefresh !== false, session: null }
  return { canRefresh: true, session: { user: result.user, expiresAt: result.expiresAt } }
}

export function startSessionSync() {
  if (appConfig.auth.skip) return () => {}
  const synchronize = () => void restoreSession()
  const onStorage = (event: StorageEvent) => {
    if (event.key === SESSION_CHANGE_KEY) synchronize()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener('focus', synchronize)
  window.addEventListener('online', synchronize)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('focus', synchronize)
    window.removeEventListener('online', synchronize)
    clearSessionTimers()
  }
}
