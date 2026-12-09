import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildClientEnvTypes, parseClientEnvironmentKeys } from '../scripts/_shared/client-env'

const projectRoot = resolve(import.meta.dir, '..')
const sample = readFileSync(resolve(projectRoot, '.env.example'), 'utf8')
const clientEnvironmentKeys = parseClientEnvironmentKeys(sample)

describe('client environment contract', () => {
  test('contains unique and sorted public keys', () => {
    expect(new Set(clientEnvironmentKeys).size).toBe(clientEnvironmentKeys.length)
    expect([...clientEnvironmentKeys].sort()).toEqual([...clientEnvironmentKeys])
    expect(clientEnvironmentKeys.every(key => key.startsWith('VITE_'))).toBe(true)
  })

  test('keeps generated TypeScript declarations synchronized with .env.example', () => {
    const generatedTypes = readFileSync(resolve(projectRoot, 'src/generated/client-environment.generated.d.ts'), 'utf8')

    expect(generatedTypes).toBe(buildClientEnvTypes(clientEnvironmentKeys))
  })

  test('rejects duplicate client variables', () => {
    expect(() => parseClientEnvironmentKeys('VITE_APP_NAME=adas\nVITE_APP_NAME=other')).toThrow('Variable de cliente duplicada')
  })
})
