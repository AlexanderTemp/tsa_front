import { beforeEach, describe, expect, test } from 'bun:test'
import { authActions, getAuthSnapshot } from '../src/shared/stores/auth.store'
import { testUser } from './server/test-auth-data'

const auditor = { id: 'role-auditor', code: 'AUDITOR', name: 'Auditor' }
const mockUser = { ...testUser, roles: [...testUser.roles, auditor], activeRole: auditor, permissions: ['audit:read'] }

describe('auth.store', () => {
  beforeEach(() => {
    authActions.initialize()
  })

  test('setAuthenticated toma el rol activo y sus permisos', () => {
    authActions.setAuthenticated(mockUser)

    expect(getAuthSnapshot()).toEqual({
      status: 'authenticated',
      isInitialized: true,
      isAuthenticated: true,
      user: mockUser,
      role: 'AUDITOR',
      permissions: ['audit:read'],
    })
  })

  test('setGuest resets the store to a guest snapshot', () => {
    authActions.setAuthenticated(mockUser)
    authActions.setGuest()

    expect(getAuthSnapshot()).toEqual({
      status: 'guest',
      isInitialized: true,
      isAuthenticated: false,
      user: null,
      role: '',
      permissions: [],
    })
  })

  test('setUnavailable conserva un estado separado del invitado mientras la sesión no se puede comprobar', () => {
    authActions.setUnavailable()

    expect(getAuthSnapshot()).toEqual({
      status: 'unavailable',
      isInitialized: false,
      isAuthenticated: false,
      user: null,
      role: '',
      permissions: [],
    })
  })
})
