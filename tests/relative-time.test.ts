import { describe, expect, test } from 'bun:test'
import { formatRelativeTime } from '../src/shared/lib/relative-time'

describe('formatRelativeTime', () => {
  const now = Date.UTC(2026, 9, 2, 12)

  test('describe el tiempo transcurrido en español', () => {
    expect(formatRelativeTime(now - 20_000, now)).toBe('Ahora')
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe('Hace 5 minutos')
    expect(formatRelativeTime(now - 59 * 60_000 - 50_000, now)).toBe('Hace 59 minutos')
    expect(formatRelativeTime(now - 2 * 3_600_000, now)).toBe('Hace 2 horas')
    expect(formatRelativeTime(now - 30 * 3_600_000, now)).toBe('Ayer')
    expect(formatRelativeTime(now - 9 * 86_400_000, now)).toBe('La semana pasada')
  })
})
