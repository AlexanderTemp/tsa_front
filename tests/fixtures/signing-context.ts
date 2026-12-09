import { webcrypto } from 'node:crypto'
import { compressMatrix, encode8x8 } from '../../scripts/key-obfuscation'
import { buildActionSignaturePayload } from '../../shared/core/action-signature'

const encoder = new TextEncoder()
const resultPrefix = 'SIGNING_CONTEXT_RESULT:'
const actionName = 'auth.login'
const actionBody = '{"email":"test@example.com"}'
const testKeyId = 'synthetic-test-key'

type TestBytes = Uint8Array<ArrayBuffer>
type ActionSigningErrorConstructor = new (message: string, options?: { cause?: unknown; requiresSecureContext?: boolean }) => Error

type TestKeyPair = {
  pkcs8Bytes: TestBytes
  publicKeyBytes: TestBytes
}

function report(value: unknown) {
  process.stdout.write(`${resultPrefix}${JSON.stringify(value)}\n`)
}

function setBrowserContext(hostname: string, secure: boolean) {
  Object.defineProperty(globalThis, 'location', { configurable: true, value: { hostname } })
  Object.defineProperty(globalThis, 'isSecureContext', { configurable: true, value: secure })
}

function setGlobalCrypto(value: unknown) {
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value })
}

function setCryptoAccessTrap(onAccess: () => void = () => {}) {
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    get() {
      onAccess()
      throw new Error('Unexpected WebCrypto access')
    },
  })
}

function setUnsupportedEd25519Crypto() {
  setGlobalCrypto({
    subtle: {
      async generateKey() {
        throw new Error('Synthetic Ed25519 unsupported')
      },
      async importKey() {
        throw new Error('Native import should not run')
      },
      async sign() {
        throw new Error('Native sign should not run')
      },
    },
  })
}

async function createTestKeyPair(): Promise<TestKeyPair> {
  const keyPair = (await webcrypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as unknown as CryptoKeyPair
  const pkcs8ArrayBuffer = await webcrypto.subtle.exportKey('pkcs8', keyPair.privateKey)
  const publicKeyArrayBuffer = await webcrypto.subtle.exportKey('spki', keyPair.publicKey)
  const pkcs8Bytes: TestBytes = new Uint8Array(pkcs8ArrayBuffer)
  const publicKeyBytes: TestBytes = new Uint8Array(publicKeyArrayBuffer)

  if (pkcs8Bytes.length !== 48) {
    throw new Error(`Expected a 48-byte Ed25519 PKCS8 key, received ${pkcs8Bytes.length} bytes`)
  }

  return { pkcs8Bytes, publicKeyBytes }
}

function encodePrivateKey(pkcs8Bytes: TestBytes) {
  const privateKeyBase64 = Buffer.from(pkcs8Bytes).toString('base64')
  return compressMatrix(encode8x8(privateKeyBase64))
    .map(value => value.toString())
    .join(',')
}

function configureSigningKey(key: TestKeyPair) {
  process.env.VITE_ACTION_SIGNING_KEY = encodePrivateKey(key.pkcs8Bytes)
  process.env.VITE_ACTION_KID = testKeyId
  process.env.SIGN_KID_CURRENT = testKeyId
  process.env.SIGN_PUB_CURRENT = Buffer.from(key.publicKeyBytes).toString('base64')
  process.env.SIGN_WINDOW_MS = '300000'
}

function configureMissingSigningKey() {
  process.env.VITE_ACTION_SIGNING_KEY = ''
  process.env.VITE_ACTION_KID = testKeyId
}

async function verifyWithNativeNode(headers: Record<string, string>, body: string, key: TestKeyPair) {
  const publicKey = await webcrypto.subtle.importKey('spki', key.publicKeyBytes, { name: 'Ed25519', namedCurve: 'Ed25519' }, false, [
    'verify',
  ])
  const signature = Uint8Array.from(atob(headers['x-signature'] ?? ''), character => character.charCodeAt(0))
  const payload = buildActionSignaturePayload({ actionName, body, timestamp: headers['x-timestamp'] ?? '' })

  return webcrypto.subtle.verify('Ed25519', publicKey, signature, encoder.encode(payload))
}

async function verifyWithBff(headers: Record<string, string>, body: string) {
  const { resetUsedSignatures, verifyEd25519 } = await import('../../server/utils/auth.utils')
  const request = new Request(`http://192.168.1.45/call/${actionName}`, { method: 'POST', headers })

  resetUsedSignatures()
  const verified = await verifyEd25519(request, body, actionName)

  resetUsedSignatures()
  const alteredBodyRejected = !(await verifyEd25519(request, `${body} `, actionName))

  resetUsedSignatures()
  const originalBodyAccepted = await verifyEd25519(request, body, actionName)
  const replayRejected = originalBodyAccepted && !(await verifyEd25519(request, body, actionName))
  resetUsedSignatures()

  return { verified, alteredBodyRejected, replayRejected }
}

function signingErrorDetails(error: unknown, ActionSigningError: ActionSigningErrorConstructor) {
  return {
    isActionSigningError: error instanceof ActionSigningError,
    requiresSecureContext: error instanceof ActionSigningError && 'requiresSecureContext' in error && error.requiresSecureContext === true,
  }
}

async function testInsecureSigning() {
  process.env.VITE_ACTION_SIGNING_KEY = 'synthetic-invalid-matrix'
  process.env.VITE_ACTION_KID = testKeyId
  setBrowserContext('192.168.1.45', false)

  const { ActionSigningError, signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  let signingError: unknown

  try {
    await signHeaders(actionName, actionBody)
  } catch (error) {
    signingError = error
  }

  const errorDetails = signingErrorDetails(signingError, ActionSigningError)
  const { createServerAction } = await import('../../src/shared/lib/client-action')
  const { uiText } = await import('../../src/shared/config/ui-text')
  const actionResult = await createServerAction(actionName)({ email: 'test@example.com', password: 'synthetic-test-password' })

  report({ errorDetails, actionResult, expectedMessage: uiText.errors.requestSigningRequiresHttps })
}

async function testRemoteInsecureSigning() {
  process.env.VITE_ACTION_SIGNING_KEY = 'synthetic-invalid-matrix'
  process.env.VITE_ACTION_KID = testKeyId
  setBrowserContext('192.168.1.45', false)

  const { ActionSigningError, signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  let signingError: unknown

  try {
    await signHeaders(actionName, '{}')
  } catch (error) {
    signingError = error
  }

  report(signingErrorDetails(signingError, ActionSigningError))
}

async function testLocalHttpWithoutSigning() {
  setBrowserContext('127.0.0.1', false)
  setCryptoAccessTrap()

  const { signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  report({ headers: await signHeaders(actionName, '{}') })
}

async function testSigningDisabledWithoutCrypto() {
  setBrowserContext('localhost', true)
  setCryptoAccessTrap()

  const { signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  report({ headers: await signHeaders(actionName, '{}') })
}

async function testSecureSigning() {
  const key = await createTestKeyPair()
  configureSigningKey(key)
  setBrowserContext('localhost', true)

  const { signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  const headers = await signHeaders(actionName, actionBody)

  report({
    hasExpectedHeaders: Boolean(headers['x-signature'] && headers['x-timestamp']),
    keyId: headers['x-kid'],
    verified: await verifyWithNativeNode(headers, actionBody, key),
  })
}

async function testDevelopmentHttpSigning() {
  const key = await createTestKeyPair()
  configureSigningKey(key)
  setBrowserContext('192.168.1.45', false)
  setCryptoAccessTrap()

  const { signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  const headers = await signHeaders(actionName, actionBody)
  const bffResults = await verifyWithBff(headers, actionBody)

  report({
    hasExpectedHeaders: Boolean(headers['x-signature'] && headers['x-timestamp']),
    keyId: headers['x-kid'],
    nativeNodeVerified: await verifyWithNativeNode(headers, actionBody, key),
    bffVerified: bffResults.verified,
    alteredBodyRejected: bffResults.alteredBodyRejected,
    replayRejected: bffResults.replayRejected,
  })
}

async function testDevelopmentUnsupportedWebCryptoSigning() {
  const key = await createTestKeyPair()
  configureSigningKey(key)
  setBrowserContext('192.168.1.45', true)
  setUnsupportedEd25519Crypto()

  const { signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  const headers = await signHeaders(actionName, actionBody)
  const bffResults = await verifyWithBff(headers, actionBody)

  report({
    hasExpectedHeaders: Boolean(headers['x-signature'] && headers['x-timestamp']),
    nativeNodeVerified: await verifyWithNativeNode(headers, actionBody, key),
    bffVerified: bffResults.verified,
  })
}

async function testSecureDevelopmentNativeSigning() {
  const key = await createTestKeyPair()
  configureSigningKey(key)
  setBrowserContext('192.168.1.45', true)

  const nativeCalls = { generateKey: 0, importKey: 0, sign: 0 }
  const subtle = {
    generateKey: async (...args: Parameters<typeof webcrypto.subtle.generateKey>) => {
      nativeCalls.generateKey += 1
      return webcrypto.subtle.generateKey(...args)
    },
    importKey: async (...args: Parameters<typeof webcrypto.subtle.importKey>) => {
      nativeCalls.importKey += 1
      const [format, keyData, algorithm, extractable, keyUsages] = args
      return webcrypto.subtle.importKey(format, keyData, algorithm, extractable, [...keyUsages])
    },
    sign: async (...args: Parameters<typeof webcrypto.subtle.sign>) => {
      nativeCalls.sign += 1
      return webcrypto.subtle.sign(...args)
    },
  }
  setGlobalCrypto({ subtle })

  const { signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  const headers = await signHeaders(actionName, actionBody)

  report({ nativeCalls, verified: await verifyWithNativeNode(headers, actionBody, key) })
}

async function testSecureDevelopmentNativeImportFailure() {
  const key = await createTestKeyPair()
  configureSigningKey(key)
  setBrowserContext('192.168.1.45', true)

  const nativeCalls = { generateKey: 0, importKey: 0, sign: 0 }
  const subtle = {
    generateKey: async (...args: Parameters<typeof webcrypto.subtle.generateKey>) => {
      nativeCalls.generateKey += 1
      return webcrypto.subtle.generateKey(...args)
    },
    async importKey() {
      nativeCalls.importKey += 1
      throw new Error('Synthetic native import failure')
    },
    async sign() {
      nativeCalls.sign += 1
      throw new Error('Native sign should not follow a failed import')
    },
  }
  setGlobalCrypto({ subtle })

  const { ActionSigningError, signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  let signingError: unknown
  let headers: Record<string, string> | null = null

  try {
    headers = await signHeaders(actionName, actionBody)
  } catch (error) {
    signingError = error
  }

  report({
    isActionSigningError: signingError instanceof ActionSigningError,
    nativeCalls,
    headers,
  })
}

async function testProductionHttpWithValidKey() {
  const key = await createTestKeyPair()
  configureSigningKey(key)
  setBrowserContext('192.168.1.45', false)

  let cryptoAccessed = false
  setCryptoAccessTrap(() => {
    cryptoAccessed = true
  })

  const { ActionSigningError, signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  let signingError: unknown

  try {
    await signHeaders(actionName, actionBody)
  } catch (error) {
    signingError = error
  }

  report({
    ...signingErrorDetails(signingError, ActionSigningError),
    cryptoAccessed,
  })
}

async function testProductionUnsupportedWebCrypto() {
  const key = await createTestKeyPair()
  configureSigningKey(key)
  setBrowserContext('192.168.1.45', true)
  setUnsupportedEd25519Crypto()

  const { ActionSigningError, signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  let signingError: unknown
  let signed = false

  try {
    const headers = await signHeaders(actionName, actionBody)
    signed = Boolean(headers['x-signature'])
  } catch (error) {
    signingError = error
  }

  report({ isActionSigningError: signingError instanceof ActionSigningError, signed })
}

async function testMissingKey() {
  configureMissingSigningKey()
  setBrowserContext('192.168.1.45', false)
  setCryptoAccessTrap()

  const { ActionSigningError, signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  let signingError: unknown
  let headers: Record<string, string> | null = null

  try {
    headers = await signHeaders(actionName, actionBody)
  } catch (error) {
    signingError = error
  }

  report({ isActionSigningError: signingError instanceof ActionSigningError, headers })
}

async function testMalformedFallbackKey(mode: 'malformed-oid' | 'malformed-length' | 'malformed-content') {
  const key = await createTestKeyPair()
  const malformedBytes = key.pkcs8Bytes.slice()

  if (mode === 'malformed-oid') {
    malformedBytes[11] = (malformedBytes[11] ?? 0) ^ 1
  } else if (mode === 'malformed-length') {
    malformedBytes[1] = (malformedBytes[1] ?? 0) + 1
  } else {
    malformedBytes[14] = (malformedBytes[14] ?? 0) ^ 1
  }

  configureSigningKey({ ...key, pkcs8Bytes: malformedBytes })
  setBrowserContext('192.168.1.45', true)
  setUnsupportedEd25519Crypto()

  const { ActionSigningError, signHeaders } = await import('../../src/shared/lib/signing/sign-headers')
  let signingError: unknown
  let signed = false

  try {
    const headers = await signHeaders(actionName, actionBody)
    signed = Boolean(headers['x-signature'])
  } catch (error) {
    signingError = error
  }

  report({ isActionSigningError: signingError instanceof ActionSigningError, signed })
}

const mode = process.argv[2]

if (mode === 'insecure') {
  await testInsecureSigning()
} else if (mode === 'remote-insecure') {
  await testRemoteInsecureSigning()
} else if (mode === 'local-http') {
  await testLocalHttpWithoutSigning()
} else if (mode === 'disabled') {
  await testSigningDisabledWithoutCrypto()
} else if (mode === 'secure') {
  await testSecureSigning()
} else if (mode === 'dev-http') {
  await testDevelopmentHttpSigning()
} else if (mode === 'dev-unsupported') {
  await testDevelopmentUnsupportedWebCryptoSigning()
} else if (mode === 'secure-native') {
  await testSecureDevelopmentNativeSigning()
} else if (mode === 'secure-native-import-fails') {
  await testSecureDevelopmentNativeImportFailure()
} else if (mode === 'prod-http-valid-key') {
  await testProductionHttpWithValidKey()
} else if (mode === 'prod-unsupported') {
  await testProductionUnsupportedWebCrypto()
} else if (mode === 'missing-key') {
  await testMissingKey()
} else if (mode === 'malformed-oid' || mode === 'malformed-length' || mode === 'malformed-content') {
  await testMalformedFallbackKey(mode)
} else {
  throw new Error(`Unknown test mode: ${mode}`)
}
