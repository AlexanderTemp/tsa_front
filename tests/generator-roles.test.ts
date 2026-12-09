import { describe, expect, test } from 'bun:test'
import { formatAppRoleReferences, parseAppRoleKeys } from '../scripts/_shared/app-roles'

describe('generator role helpers', () => {
  test('accepts semantic keys and current backend values', () => {
    expect(parseAppRoleKeys('administrator')).toEqual(['administrator'])
    expect(parseAppRoleKeys('ADMINISTRADOR')).toEqual(['administrator'])
    expect(parseAppRoleKeys('user,ADMINISTRADOR')).toEqual(['user', 'administrator'])
  })

  test('emits references to the centralized role catalog', () => {
    expect(formatAppRoleReferences(['administrator'])).toBe('[appRoles.administrator]')
  })

  test('rejects roles missing from the project catalog', () => {
    expect(() => parseAppRoleKeys('UNKNOWN')).toThrow('Rol desconocido')
  })
})
