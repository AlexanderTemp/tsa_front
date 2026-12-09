import { describe, expect, test } from 'bun:test'
import type { ActivityEvent } from '@shared/schemas/auth/activity.schema'
import { describeActivity, describeDevice, getActivityDayLabel } from '@/features/profile/lib/activity-format'

const me = { id: 'me', email: 'ana@example.com', givenNames: 'ANA MARÍA', firstSurname: 'PÉREZ' }
const admin = { id: 'admin', email: 'admin@example.com', givenNames: 'Juan', firstSurname: 'Quispe' }
const other = { id: 'other', email: 'luis@example.com', givenNames: null, firstSurname: null }

function event(action: string, overrides: Partial<ActivityEvent> = {}): ActivityEvent {
  return {
    id: action,
    occurredAt: '2026-10-08T14:30:00.000Z',
    action,
    actor: me,
    target: me,
    entityType: 'user',
    entityId: 'me',
    ip: null,
    userAgent: null,
    metadata: null,
    ...overrides,
  }
}

const describe_ = (value: ActivityEvent) => describeActivity(value, { roleNames: new Map([['SUPERVISOR', 'Supervisor']]), userId: 'me' })

describe('describeActivity', () => {
  test('las acciones propias se cuentan en segunda persona y sin autor', () => {
    expect(describe_(event('user.password_changed'))).toMatchObject({ author: null, text: 'Cambiaste tu contraseña', tone: 'neutral' })
    expect(describe_(event('user.cover_changed', { metadata: { removed: true } })).text).toBe('Quitaste la portada de tu perfil')
    expect(describe_(event('user.updated', { metadata: { fields: ['phone', 'documentType', 'documentNumber'] } })).detail).toBe(
      'Teléfono, documento'
    )
  })

  test('lo que otra persona hizo en la cuenta la nombra como autora', () => {
    const entry = describe_(event('user.roles_changed', { actor: admin, metadata: { roles: ['SUPERVISOR', 'USUARIO'] } }))

    expect(entry).toMatchObject({ author: admin, text: 'cambió tus roles', detail: 'Supervisor, USUARIO' })
  })

  test('lo que la cuenta hizo sobre otras nombra el registro afectado', () => {
    expect(describe_(event('user.unlocked', { target: other, entityId: 'other' })).text).toBe('Desbloqueaste la cuenta de luis@example.com')
    expect(describe_(event('user.deleted', { target: null, entityId: 'gone' })).text).toBe('Eliminaste la cuenta de otra persona')
    expect(describe_(event('role.created', { target: null, entityType: 'role', metadata: { code: 'SUPERVISOR' } })).text).toBe(
      'Creaste el rol Supervisor'
    )
  })

  test('la edición de una plantilla de documento nombra su código y los campos cambiados', () => {
    const entry = describe_(
      event('document_template.updated', {
        entityType: 'document_template',
        target: null,
        metadata: { code: 'constancia', fields: ['name', 'description'] },
      })
    )

    expect(entry).toMatchObject({ text: 'Actualizaste la plantilla de documento constancia', detail: 'Nombre, descripción' })
  })

  test('los intentos fallidos y los bloqueos se marcan como advertencia y peligro', () => {
    expect(describe_(event('auth.login_failed', { actor: null, metadata: { reason: 'invalid_credentials' } }))).toMatchObject({
      author: null,
      text: 'Intento de inicio de sesión con una contraseña incorrecta',
      tone: 'warning',
    })
    expect(describe_(event('auth.account_locked', { actor: null })).tone).toBe('danger')
  })

  test('una acción sin frase propia usa su nombre del historial; las paramétricas muestran su grupo', () => {
    expect(describe_(event('tramite.aprobado', { actor: admin })).text).toBe('registró: tramite.aprobado')
    expect(describe_(event('parameter.created', { target: null, metadata: { code: 'CI', group: 'DOC' } }))).toMatchObject({
      text: 'Creaste la paramétrica CI',
      detail: 'DOC',
    })
  })
})

describe('describeDevice', () => {
  test('resume el navegador y el sistema del User-Agent', () => {
    expect(describeDevice('Mozilla/5.0 (X11; Linux x86_64; rv:131.0) Gecko/20100101 Firefox/131.0')).toBe('Firefox en Linux')
    expect(describeDevice('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36')).toBe(
      'Chrome en Android'
    )
    expect(
      describeDevice(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36 Edg/129.0'
      )
    ).toBe('Edge en Windows')
    expect(describeDevice('curl/8.5.0')).toBe('curl/8.5.0')
    expect(describeDevice(null)).toBeNull()
  })
})

describe('getActivityDayLabel', () => {
  test('agrupa por hoy, ayer y la fecha completa', () => {
    const now = new Date(2026, 9, 8, 10)

    expect(getActivityDayLabel(new Date(2026, 9, 8, 0, 5), now)).toBe('Hoy')
    expect(getActivityDayLabel(new Date(2026, 9, 7, 23, 50), now)).toBe('Ayer')
    expect(getActivityDayLabel(new Date(2026, 9, 1, 9), now)).toBe('Jueves, 1 de octubre')
    expect(getActivityDayLabel(new Date(2025, 11, 31, 9), now)).toBe('Miércoles, 31 de diciembre de 2025')
  })
})
