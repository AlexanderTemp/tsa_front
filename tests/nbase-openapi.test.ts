import { describe, expect, test } from 'bun:test'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { resolveNbaseOpenApiUrl } from '../scripts/_shared/nbase-openapi'

const environmentKeys = ['BACKEND_BASE_URL', 'NBASE_OPENAPI_URL'] as const

function withIsolatedEnvironment(run: (repositoryRoot: string) => void) {
  const originalEnvironment = new Map(environmentKeys.map(key => [key, process.env[key]] as const))
  const repositoryRoot = mkdtempSync(join(tmpdir(), 'nbase-openapi-test-'))

  for (const key of environmentKeys) delete process.env[key]

  try {
    run(repositoryRoot)
  } finally {
    for (const key of environmentKeys) {
      const value = originalEnvironment.get(key)
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
    rmSync(repositoryRoot, { recursive: true, force: true })
  }
}

describe('NBase OpenAPI URL resolver', () => {
  test('uses custom backend and OpenAPI environment values without writing to .env', () => {
    withIsolatedEnvironment(repositoryRoot => {
      const envFile = join(repositoryRoot, '.env')
      writeFileSync(envFile, 'BACKEND_BASE_URL=http://env-file.internal/api/v1\n')

      expect(resolveNbaseOpenApiUrl(repositoryRoot)).toBe('http://env-file.internal/docs-json')

      process.env.BACKEND_BASE_URL = 'https://env-override.internal/api/v1'
      expect(resolveNbaseOpenApiUrl(repositoryRoot)).toBe('https://env-override.internal/docs-json')

      process.env.NBASE_OPENAPI_URL = 'https://spec.internal/openapi.json'
      expect(resolveNbaseOpenApiUrl(repositoryRoot)).toBe('https://spec.internal/openapi.json')

      expect(readFileSync(envFile, 'utf8')).toBe('BACKEND_BASE_URL=http://env-file.internal/api/v1\n')
    })
  })
})
