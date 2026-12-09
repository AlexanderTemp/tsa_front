import { describe, expect, test } from 'bun:test'
import { requiresActionSignature } from '../shared/core/action-signature'

describe('requiresActionSignature', () => {
  test.each([
    ['localhost', false, false],
    ['LOCALHOST', false, false],
    ['preview.localhost', false, false],
    ['127.0.0.1', false, false],
    ['127.42.10.8', false, false],
    ['::1', false, false],
    ['[::1]', false, false],
    ['', false, false],
    ['192.168.1.20', false, true],
    ['adas.example.test', false, true],
    ['localhost', true, true],
    ['', true, true],
  ] as const)('hostname %s with force=%s resolves to %s', (hostname, force, expected) => {
    expect(requiresActionSignature(force, hostname)).toBe(expected)
  })
})
