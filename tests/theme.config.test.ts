import { describe, expect, test } from 'bun:test'
import { getThemePair, resolveTheme } from '../src/shared/config/theme'

describe('theme config helpers', () => {
  test('getThemePair keeps the light/dark family aligned', () => {
    expect(getThemePair('system', 'emerald-light')).toEqual(['emerald-light', 'emerald-dark'])
    expect(getThemePair('teal-dark', 'light')).toEqual(['teal-light', 'teal-dark'])
  })

  test('resolveTheme respects system preference and explicit themes', () => {
    expect(resolveTheme('system', 'navy-light', false)).toBe('navy-light')
    expect(resolveTheme('system', 'navy-light', true)).toBe('navy-dark')
    expect(resolveTheme('agetic-dark', 'light', false)).toBe('agetic-dark')
  })
})
