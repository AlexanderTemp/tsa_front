import type { AuthSnapshot, SessionUser } from '@shared/core/types/auth.types'
import { createStore } from '@xstate/store'
import { useSelector } from '@xstate/store-react'

function createAuthenticatedSnapshot(user: SessionUser): AuthSnapshot {
  return {
    status: 'authenticated',
    isInitialized: true,
    isAuthenticated: true,
    user,
    role: user.activeRole.code,
    permissions: user.permissions,
  }
}

const guestSnapshot: AuthSnapshot = {
  status: 'guest',
  isInitialized: true,
  isAuthenticated: false,
  user: null,
  role: '',
  permissions: [],
}

const initialSnapshot: AuthSnapshot = {
  status: 'unknown',
  isInitialized: false,
  isAuthenticated: false,
  user: null,
  role: '',
  permissions: [],
}

type AuthEvents = {
  initialize: undefined
  setGuest: undefined
  setUnavailable: undefined
  setAuthenticated: {
    user: SessionUser
  }
}

export const authStore = createStore<AuthSnapshot, AuthEvents, Record<string, never>>({
  context: initialSnapshot,
  on: {
    initialize: () => ({
      ...initialSnapshot,
    }),
    setGuest: () => ({
      ...guestSnapshot,
    }),
    setUnavailable: () => ({ ...initialSnapshot, status: 'unavailable' }),
    setAuthenticated: (_context, event) => createAuthenticatedSnapshot(event.user),
  },
})

export const authActions = {
  initialize() {
    authStore.trigger.initialize()
  },
  setGuest() {
    authStore.trigger.setGuest()
  },
  setUnavailable() {
    authStore.trigger.setUnavailable()
  },
  setAuthenticated(user: SessionUser) {
    authStore.trigger.setAuthenticated({ user })
  },
  updateUser(patch: Partial<Pick<SessionUser, 'coverUpdatedAt' | 'hasCover' | 'hasPhoto' | 'photoUpdatedAt'>>) {
    const { user } = authStore.getSnapshot().context
    if (user) authStore.trigger.setAuthenticated({ user: { ...user, ...patch } })
  },
}

export function getAuthSnapshot() {
  return authStore.getSnapshot().context
}

export function useAuthSelector<Result>(selector: (snapshot: AuthSnapshot) => Result) {
  return useSelector(authStore, snapshot => selector(snapshot.context))
}
