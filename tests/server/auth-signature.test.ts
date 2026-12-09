import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { webcrypto } from 'node:crypto'
import { resetUsedSignatures, verifyEd25519 } from '../../server/utils/auth.utils'
import { buildActionSignaturePayload } from '../../shared/core/action-signature'

const signingEnvKeys = ['SIGN_KID_CURRENT', 'SIGN_PUB_CURRENT', 'SIGN_WINDOW_MS'] as const
const previousEnv = Object.fromEntries(signingEnvKeys.map(key => [key, process.env[key]]))

let privateKey: CryptoKey

beforeAll(async () => {
  // Los tipos de Node no reconocen Ed25519 como algoritmo de par de claves.
  const keyPair = (await webcrypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as unknown as CryptoKeyPair
  const publicKey = await webcrypto.subtle.exportKey('spki', keyPair.publicKey)

  privateKey = keyPair.privateKey
  process.env.SIGN_KID_CURRENT = 'test-kid'
  process.env.SIGN_PUB_CURRENT = Buffer.from(publicKey).toString('base64')
  process.env.SIGN_WINDOW_MS = '300000'
})

afterEach(() => {
  resetUsedSignatures()
})

afterAll(() => {
  for (const key of signingEnvKeys) {
    if (previousEnv[key] === undefined) {
      delete process.env[key]
    } else {
      process.env[key] = previousEnv[key]
    }
  }
})

async function createSignedRequest(actionName: string, body: string, timestamp = new Date().toISOString()) {
  const signature = await webcrypto.subtle.sign(
    'Ed25519',
    privateKey,
    Buffer.from(buildActionSignaturePayload({ actionName, body, timestamp }))
  )

  return new Request(`http://localhost/call/${actionName}`, {
    method: 'POST',
    headers: {
      'x-signature': Buffer.from(signature).toString('base64'),
      'x-kid': 'test-kid',
      'x-timestamp': timestamp,
    },
  })
}

describe('verifyEd25519', () => {
  test('rejects malformed timestamps before processing a key', async () => {
    const request = new Request('http://localhost/call/test', {
      headers: {
        'x-signature': 'invalid',
        'x-kid': '1',
        'x-timestamp': 'not-a-date',
      },
    })

    expect(await verifyEd25519(request, '{}', 'test')).toBe(false)
  })

  test('accepts a valid signature for the signed action', async () => {
    const request = await createSignedRequest('auth.login', '{"a":1}')

    expect(await verifyEd25519(request, '{"a":1}', 'auth.login')).toBe(true)
  })

  test('rejects a valid signature replayed against another action', async () => {
    const request = await createSignedRequest('auth.changeRole', '{}')

    expect(await verifyEd25519(request, '{}', 'auth.logout')).toBe(false)
  })

  test('rejects a signature that was already used', async () => {
    const request = await createSignedRequest('auth.login', '{}')

    expect(await verifyEd25519(request, '{}', 'auth.login')).toBe(true)
    expect(await verifyEd25519(request, '{}', 'auth.login')).toBe(false)
  })

  test('rejects a used signature re-encoded with a non-canonical base64', async () => {
    const request = await createSignedRequest('auth.login', '{}')
    const signature = request.headers.get('x-signature') ?? ''
    // El último carácter antes de `==` solo aporta 2 bits: cambiar los 4 bits de relleno no altera los bytes.
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
    const lastIndex = signature.length - 3
    const reencoded = `${signature.slice(0, lastIndex)}${alphabet[alphabet.indexOf(signature[lastIndex] ?? 'A') | 0b1111]}==`
    const replay = new Request(request.url, {
      method: 'POST',
      headers: { ...Object.fromEntries(request.headers), 'x-signature': reencoded },
    })

    expect(reencoded).not.toBe(signature)
    expect(await verifyEd25519(request, '{}', 'auth.login')).toBe(true)
    expect(await verifyEd25519(replay, '{}', 'auth.login')).toBe(false)
  })

  test('rejects signatures outside the time window', async () => {
    const staleTimestamp = new Date(Date.now() - 10 * 60 * 1000).toISOString()
    const request = await createSignedRequest('auth.login', '{}', staleTimestamp)

    expect(await verifyEd25519(request, '{}', 'auth.login')).toBe(false)
  })
})
