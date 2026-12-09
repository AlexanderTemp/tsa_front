import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { authActions } from '../src/shared/stores/auth.store'
import { getModalSnapshot, modalActions } from '../src/shared/stores/modal.store'
import { testUser } from './server/test-auth-data'

describe('modal.store', () => {
  beforeEach(() => {
    authActions.setAuthenticated(testUser)
  })

  afterEach(() => {
    modalActions.closeByKey('roles.details')
    modalActions.closeByKey('health.check')
    authActions.setGuest()
  })

  test('open replaces the previous feature modal entry', () => {
    modalActions.open('roles.details', { id: '1' })
    modalActions.open('health.check', { status: 'ok' })

    const snapshot = getModalSnapshot()

    expect(snapshot.entries).toHaveLength(1)
    expect(snapshot.entries[0]?.key).toBe('health.check')
    expect(snapshot.entries[0]?.props).toEqual({ status: 'ok' })
  })

  test('close and closeByKey remove the active modal entry', () => {
    const modalId = modalActions.open('roles.details', { id: '1' })
    expect(modalId).not.toBeNull()
    if (modalId === null) throw new Error('La apertura autenticada debe devolver un ID de modal')

    modalActions.close(modalId)
    expect(getModalSnapshot().entries).toHaveLength(0)

    modalActions.open('roles.details', { id: '2' })
    modalActions.closeByKey('health.check')
    expect(getModalSnapshot().entries).toHaveLength(1)

    modalActions.closeByKey('roles.details')
    expect(getModalSnapshot().entries).toHaveLength(0)
  })

  test('open ignores modal requests from a guest session', () => {
    authActions.setGuest()

    modalActions.open('roles.details', { id: 'private-record' })

    expect(getModalSnapshot().entries).toHaveLength(0)
  })

  test('open ignores modal requests while authentication is unknown or unavailable', () => {
    authActions.initialize()
    modalActions.open('roles.details', { id: 'private-record' })
    expect(getModalSnapshot().entries).toHaveLength(0)

    authActions.setUnavailable()
    modalActions.open('health.check', { status: 'private' })
    expect(getModalSnapshot().entries).toHaveLength(0)
  })
})
