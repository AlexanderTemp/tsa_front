import { beforeEach, describe, expect, test } from 'bun:test'
import type { SessionUser } from '../shared/core/types/auth.types'
import { authActions } from '../src/shared/stores/auth.store'
import { getNavigationSnapshot, navigationActions } from '../src/shared/stores/navigation.store'
import { testUser } from './server/test-auth-data'

function createUser(id: string, code = 'ADMINISTRADOR'): SessionUser {
  const role = { id: `role-${code}`, code, name: code }
  return { ...testUser, id, roles: [role], activeRole: role }
}

describe('navigation.store', () => {
  beforeEach(() => {
    authActions.setGuest()
    navigationActions.reset()
  })

  test('los indicadores de módulos se conservan en la sesión y se descartan al cerrarla', () => {
    authActions.setAuthenticated(createUser('1'))
    navigationActions.setModuleBadge('demo.stats', 3)
    navigationActions.patchModule('demo.components', { secondaryLabel: 'Error de conexión', secondaryTone: 'danger' })

    authActions.setAuthenticated(createUser('1', 'AUDITOR'))
    expect(getNavigationSnapshot().modules).toEqual({
      'demo.stats': { badge: 3 },
      'demo.components': { secondaryLabel: 'Error de conexión', secondaryTone: 'danger' },
    })

    authActions.setGuest()
    expect(getNavigationSnapshot().modules).toEqual({})
  })

  test('al cambiar de usuario se descartan los indicadores del anterior', () => {
    authActions.setAuthenticated(createUser('1'))
    navigationActions.setModuleStatus('demo.stats', 'warning')

    authActions.setAuthenticated(createUser('2'))
    expect(getNavigationSnapshot().modules).toEqual({})
  })
})
