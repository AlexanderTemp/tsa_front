import { describe, expect, test } from 'bun:test'
import type { AdminRoleRow } from '@shared/schemas/admin/roles.schema'
import { countChanges, togglePermission } from '@/features/admin/lib/permission-matrix'

function role(id: string, permissions: string[]): AdminRoleRow {
  return {
    id,
    code: id.toUpperCase(),
    name: id,
    description: null,
    isSystem: false,
    isActive: true,
    permissions,
    userCount: 0,
    createdAt: '',
  }
}

describe('matriz de permisos', () => {
  const tecnico = role('tecnico', ['users:read'])
  const supervisor = role('supervisor', [])

  test('registra los permisos finales de cada rol modificado y cuenta cada casilla cambiada', () => {
    let draft = togglePermission({}, tecnico, 'users:read')
    draft = togglePermission(draft, tecnico, 'audit:read')
    draft = togglePermission(draft, supervisor, 'roles:read')

    expect(draft).toEqual({ tecnico: ['audit:read'], supervisor: ['roles:read'] })
    expect(countChanges(draft, [tecnico, supervisor])).toBe(3)
  })

  test('descarta el rol cuando sus casillas vuelven a lo guardado, aunque cambie el orden', () => {
    let draft = togglePermission({}, role('auditor', ['users:read', 'audit:read']), 'users:read')
    draft = togglePermission(draft, role('auditor', ['users:read', 'audit:read']), 'users:read')

    expect(draft).toEqual({})
  })

  test('ignora los cambios de roles que ya no existen', () => {
    expect(countChanges({ eliminado: ['users:read'] }, [tecnico])).toBe(0)
  })
})
