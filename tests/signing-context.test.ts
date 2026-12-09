import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const projectRoot = resolve(import.meta.dir, '..')
const fixturePath = resolve(import.meta.dir, 'fixtures/signing-context.ts')
const resultPrefix = 'SIGNING_CONTEXT_RESULT:'
const buildDirectory = mkdtempSync(join(tmpdir(), 'adas-signing-context-'))
const fixtureBundles = new Map<boolean, string>()

async function getFixtureBundle(isDev: boolean) {
  const cachedBundle = fixtureBundles.get(isDev)
  if (cachedBundle) {
    return cachedBundle
  }

  const outdir = join(buildDirectory, isDev ? 'dev' : 'prod')
  const result = await Bun.build({
    entrypoints: [fixturePath],
    outdir,
    target: 'bun',
    define: { 'import.meta.env.DEV': isDev ? 'true' : 'false' },
  })

  if (!result.success) {
    throw new Error(result.logs.map(log => log.message).join('\n') || 'Could not build signing fixture')
  }

  const bundlePath = result.outputs[0]?.path
  if (!bundlePath) {
    throw new Error('Signing fixture build produced no output')
  }

  fixtureBundles.set(isDev, bundlePath)
  return bundlePath
}

async function runFixture(
  mode:
    | 'insecure'
    | 'remote-insecure'
    | 'local-http'
    | 'disabled'
    | 'secure'
    | 'dev-http'
    | 'dev-unsupported'
    | 'secure-native'
    | 'secure-native-import-fails'
    | 'prod-http-valid-key'
    | 'prod-unsupported'
    | 'missing-key'
    | 'malformed-oid'
    | 'malformed-length'
    | 'malformed-content',
  signingEnabled: boolean,
  isDev = false
) {
  const bundlePath = await getFixtureBundle(isDev)
  const child = spawnSync(process.execPath, ['--no-env-file', 'run', bundlePath, mode], {
    cwd: projectRoot,
    encoding: 'utf8',
    env: Object.fromEntries([
      ['PATH', process.env.PATH ?? ''],
      ['VITE_SIGN_ACTION', String(signingEnabled)],
    ]),
    timeout: 15_000,
  })

  if (child.error) {
    throw child.error
  }

  expect(child.status, child.stderr || child.stdout).toBe(0)
  const resultLine = child.stdout.split('\n').find(line => line.startsWith(resultPrefix))

  if (!resultLine) {
    throw new Error(child.stderr || child.stdout || 'Signing fixture did not report a result')
  }

  return JSON.parse(resultLine.slice(resultPrefix.length)) as Record<string, unknown>
}

beforeAll(async () => {
  await Promise.all([getFixtureBundle(false), getFixtureBundle(true)])
})

afterAll(() => {
  rmSync(buildDirectory, { recursive: true, force: true })
})

describe('client action signing secure-context boundary', () => {
  test('fails closed on production HTTP before decoding a signing key and returns the HTTPS guidance [full-only]', async () => {
    const result = (await runFixture('insecure', true)) as {
      errorDetails: { isActionSigningError: boolean; requiresSecureContext: boolean }
      actionResult: { status: string; message?: string }
      expectedMessage: string
    }

    expect(result.errorDetails).toEqual({ isActionSigningError: true, requiresSecureContext: true })
    expect(result.actionResult).toEqual({ status: 'error', message: result.expectedMessage })
    expect(result.expectedMessage).toMatch(/HTTPS/i)
  })

  test('returns no signature headers when signing is disabled and does not access crypto', async () => {
    expect(await runFixture('disabled', false)).toEqual({ headers: {} })
  })

  test('requires signatures for remote IP hosts even when forced signing is disabled', async () => {
    expect(await runFixture('remote-insecure', false)).toEqual({ isActionSigningError: true, requiresSecureContext: true })
  })

  test('does not sign loopback HTTP requests when forced signing is disabled', async () => {
    expect(await runFixture('local-http', false)).toEqual({ headers: {} })
  })

  test('creates a verifiable Ed25519 signature with native WebCrypto in a secure context', async () => {
    expect(await runFixture('secure', true)).toEqual({ hasExpectedHeaders: true, keyId: 'synthetic-test-key', verified: true })
  })

  test('signs remote HTTP requests in development and the BFF verifies body binding and replay protection', async () => {
    expect(await runFixture('dev-http', false, true)).toEqual({
      hasExpectedHeaders: true,
      keyId: 'synthetic-test-key',
      nativeNodeVerified: true,
      bffVerified: true,
      alteredBodyRejected: true,
      replayRejected: true,
    })
  })

  test('uses the development signer when secure WebCrypto does not support Ed25519', async () => {
    expect(await runFixture('dev-unsupported', false, true)).toEqual({
      hasExpectedHeaders: true,
      nativeNodeVerified: true,
      bffVerified: true,
    })
  })

  test('prefers native WebCrypto when available in a secure development context', async () => {
    expect(await runFixture('secure-native', true, true)).toEqual({
      nativeCalls: { generateKey: 1, importKey: 1, sign: 1 },
      verified: true,
    })
  })

  test('does not retry a failed native signing operation with the development signer', async () => {
    expect(await runFixture('secure-native-import-fails', true, true)).toEqual({
      isActionSigningError: true,
      nativeCalls: { generateKey: 1, importKey: 1, sign: 0 },
      headers: null,
    })
  })

  test('fails closed on production HTTP even when a valid signing key is present', async () => {
    expect(await runFixture('prod-http-valid-key', false)).toEqual({
      isActionSigningError: true,
      requiresSecureContext: true,
      cryptoAccessed: false,
    })
  })

  test('fails closed in production when secure WebCrypto cannot sign Ed25519', async () => {
    expect(await runFixture('prod-unsupported', true)).toEqual({ isActionSigningError: true, signed: false })
  })

  test('does not send unsigned remote actions in development when the signing key is missing', async () => {
    expect(await runFixture('missing-key', false, true)).toEqual({ isActionSigningError: true, headers: null })
  })

  test.each(['malformed-oid', 'malformed-length', 'malformed-content'] as const)(
    'rejects %s PKCS8 input in the development signer',
    async mode => {
      expect(await runFixture(mode, false, true)).toEqual({ isActionSigningError: true, signed: false })
    }
  )
})
