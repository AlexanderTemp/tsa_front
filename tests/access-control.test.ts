import { describe, expect, test } from 'bun:test'
import { satisfiesAccessRule } from '../shared/core/access'
import { canAccess } from '../src/shared/lib/access-control'

const session = { role: 'TECNICO', permissions: ['users:read', 'parameters:manage'] }

describe('satisfiesAccessRule', () => {
  test('exige el rol activo entre los permitidos y todos los permisos', () => {
    expect(satisfiesAccessRule(session, {})).toBe(true)
    expect(satisfiesAccessRule(session, { allowedRoles: ['TECNICO', 'ADMINISTRADOR'] })).toBe(true)
    expect(satisfiesAccessRule(session, { allowedRoles: ['ADMINISTRADOR'] })).toBe(false)
    expect(satisfiesAccessRule(session, { permissions: ['users:read'] })).toBe(true)
    expect(satisfiesAccessRule(session, { permissions: ['users:read', 'users:manage'] })).toBe(false)
    expect(satisfiesAccessRule(session, { allowedRoles: ['TECNICO'], permissions: ['roles:read'] })).toBe(false)
  })
})

describe('canAccess', () => {
  test('sin sesión solo permite lo que no tiene restricciones', () => {
    const guest = { isAuthenticated: false, role: '', permissions: [] }

    expect(canAccess(guest, {})).toBe(true)
    expect(canAccess(guest, { permissions: ['users:read'] })).toBe(false)
    expect(canAccess({ ...session, isAuthenticated: true }, { permissions: ['users:read'] })).toBe(true)
  })
})
