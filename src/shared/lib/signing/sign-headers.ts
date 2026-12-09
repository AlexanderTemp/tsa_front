import { buildActionSignaturePayload, requiresActionSignature } from '@shared/core/action-signature'
import { decode8x8, decompressMatrix } from './key-obfuscation'

const encoder = new TextEncoder()
const forceSignActions = import.meta.env.VITE_SIGN_ACTION === 'true'
const signingKeyEnv = import.meta.env.VITE_ACTION_SIGNING_KEY || ''
const keyId = import.meta.env.VITE_ACTION_KID || ''

async function hasNativeEd25519() {
  const subtle = globalThis.crypto?.subtle

  if (!subtle) {
    return false
  }

  try {
    await subtle.generateKey({ name: 'Ed25519', namedCurve: 'Ed25519' }, false, ['sign', 'verify'])
    return true
  } catch {
    return false
  }
}

let cachedPrivateKeyBase64: string | undefined

function decodePrivateKey() {
  if (!cachedPrivateKeyBase64) {
    const matrix = signingKeyEnv
      .split(',')
      .map(part => part.trim())
      .filter(Boolean)
      .map(value => BigInt(value))

    cachedPrivateKeyBase64 = decode8x8(decompressMatrix(matrix))
  }

  return cachedPrivateKeyBase64
}

export class ActionSigningError extends Error {
  readonly requiresSecureContext: boolean

  constructor(message: string, options?: { cause?: unknown; requiresSecureContext?: boolean }) {
    super(message, options)
    this.name = 'ActionSigningError'
    this.requiresSecureContext = options?.requiresSecureContext ?? false
  }
}

async function signPayload(payload: string) {
  if (!import.meta.env.DEV && globalThis.isSecureContext === false) {
    throw new ActionSigningError('Action signing requires a secure context', { requiresSecureContext: true })
  }

  if (!signingKeyEnv) {
    throw new ActionSigningError('Missing private signing key')
  }

  const useNative = globalThis.isSecureContext !== false && (await hasNativeEd25519())
  if (!useNative && !import.meta.env.DEV) {
    throw new ActionSigningError('Ed25519 is not supported in this browser')
  }

  const pkcs8Base64 = decodePrivateKey()
  const pkcs8Bytes = Uint8Array.from(atob(pkcs8Base64), character => character.charCodeAt(0))
  const payloadBytes = encoder.encode(payload)
  let signature: Uint8Array

  if (useNative) {
    const key = await crypto.subtle.importKey('pkcs8', pkcs8Bytes.buffer, { name: 'Ed25519', namedCurve: 'Ed25519' }, false, ['sign'])
    signature = new Uint8Array(await crypto.subtle.sign('Ed25519', key, payloadBytes))
  } else if (import.meta.env.DEV) {
    const { signDevelopmentPayload } = await import('./sign-headers-dev')
    signature = signDevelopmentPayload(pkcs8Bytes, payloadBytes)
  } else {
    throw new ActionSigningError('Ed25519 is not supported in this browser')
  }

  return btoa(String.fromCharCode(...signature))
}

export async function signHeaders(actionName: string, body: string): Promise<Record<string, string>> {
  if (!requiresActionSignature(forceSignActions, globalThis.location?.hostname ?? '')) {
    return {}
  }

  const timestamp = new Date().toISOString()
  let signature: string

  try {
    signature = await signPayload(buildActionSignaturePayload({ actionName, body, timestamp }))
  } catch (error) {
    throw error instanceof ActionSigningError ? error : new ActionSigningError('Could not sign action request', { cause: error })
  }

  return {
    'x-signature': signature,
    'x-kid': keyId,
    'x-timestamp': timestamp,
  }
}
