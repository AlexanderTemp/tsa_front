import type { SessionUser } from '../../shared/core/types/auth.types'
import { getTokenExpiration } from './jwt'
import { nbaseFetchProfile } from './nbase-backend'

export type SessionVerification = { status: 'authenticated'; user: SessionUser } | { status: 'invalid' } | { status: 'unavailable' }

type CachedSession = {
  expiresAt: number
  user: SessionUser
}

const DEFAULT_SESSION_CACHE_TTL_MS = 30_000
const MAX_CACHED_SESSIONS = 5_000

const sessionCache = new Map<string, CachedSession>()
const pendingVerifications = new Map<string, Promise<SessionVerification>>()

function getSessionCacheTtlMs() {
  const raw = Number.parseInt(process.env.SESSION_CACHE_TTL_MS ?? '', 10)
  return Number.isFinite(raw) && raw >= 0 ? raw : DEFAULT_SESSION_CACHE_TTL_MS
}

function readCachedSession(token: string, now: number) {
  const cached = sessionCache.get(token)
  if (!cached) {
    return null
  }

  if (cached.expiresAt <= now) {
    sessionCache.delete(token)
    return null
  }

  return cached.user
}

function cacheSession(token: string, user: SessionUser, tokenExpiresAtSeconds: number) {
  const ttlMs = getSessionCacheTtlMs()
  if (ttlMs === 0) {
    return
  }

  if (sessionCache.size >= MAX_CACHED_SESSIONS) {
    const oldestToken = sessionCache.keys().next().value
    if (oldestToken !== undefined) {
      sessionCache.delete(oldestToken)
    }
  }

  const now = Date.now()
  sessionCache.set(token, {
    user,
    expiresAt: Math.min(now + ttlMs, tokenExpiresAtSeconds * 1000),
  })
}

export function invalidateSessionCache(token?: string) {
  if (token === undefined) {
    sessionCache.clear()
    pendingVerifications.clear()
    return
  }

  sessionCache.delete(token)
}

async function fetchBackendSession(token: string): Promise<SessionVerification> {
  try {
    return await nbaseFetchProfile(token)
  } catch {
    return { status: 'unavailable' }
  }
}

// Un bloqueo o cambio de roles en el backend tarda hasta SESSION_CACHE_TTL_MS en reflejarse.
export async function verifyBackendSession(token: string): Promise<SessionVerification> {
  const expiration = getTokenExpiration(token)
  const now = Date.now()

  if (typeof expiration !== 'number' || expiration * 1000 <= now) {
    sessionCache.delete(token)
    return { status: 'invalid' }
  }

  const cachedUser = readCachedSession(token, now)
  if (cachedUser) {
    return { status: 'authenticated', user: cachedUser }
  }

  const pending = pendingVerifications.get(token)
  if (pending) {
    return pending
  }

  const verification = fetchBackendSession(token)
    .then(result => {
      if (result.status === 'authenticated') {
        cacheSession(token, result.user, expiration)
      }

      return result
    })
    .finally(() => {
      pendingVerifications.delete(token)
    })

  pendingVerifications.set(token, verification)
  return verification
}
