import { webcrypto } from 'node:crypto'
import { buildActionSignaturePayload } from '../../shared/core/action-signature'
import { accessTokenCookieName } from './session-cookie'

const DEFAULT_SIGN_WINDOW_MS = 5 * 60 * 1000

function parseWindowMs(raw?: string) {
  const value = Number(raw)
  return raw && Number.isFinite(value) ? value : null
}

// Lectura diferida para no depender del orden de importación (tests).
function getSignWindowMs() {
  return parseWindowMs(process.env.SIGN_WINDOW_MS) ?? DEFAULT_SIGN_WINDOW_MS
}

function getSignPublicKeys() {
  return new Map(
    [
      [process.env.SIGN_KID_CURRENT, process.env.SIGN_PUB_CURRENT],
      [process.env.SIGN_KID_PREV, process.env.SIGN_PUB_PREV],
    ].filter(([kid, key]) => Boolean(kid && key)) as Array<[string, string]>
  )
}

// Registro en memoria: con varias instancias, cada una detecta solo sus propias repeticiones.
const usedSignatures = new Map<string, number>()
const PRUNE_INTERVAL_MS = 10_000
let lastPruneAt = 0

function pruneUsedSignatures(now: number) {
  if (now - lastPruneAt < PRUNE_INTERVAL_MS) {
    return
  }

  lastPruneAt = now
  for (const [signature, expiresAt] of usedSignatures) {
    if (expiresAt <= now) {
      usedSignatures.delete(signature)
    }
  }
}

export function resetUsedSignatures() {
  usedSignatures.clear()
  lastPruneAt = 0
}

export function getToken(request?: Request) {
  if (!request) {
    return undefined
  }

  const cookieHeader = request.headers.get('cookie')
  if (!cookieHeader) {
    return undefined
  }

  const tokenCookie = cookieHeader.split(';').find(cookie => cookie.trim().startsWith(`${accessTokenCookieName}=`))
  if (!tokenCookie) {
    return undefined
  }

  const value = tokenCookie.slice(tokenCookie.indexOf('=') + 1).trim()
  return value ? decodeURIComponent(value) : undefined
}

export async function verifyEd25519(request: Request, bodyText: string, actionName: string) {
  const signatureBase64 = request.headers.get('x-signature') || ''
  const kid = request.headers.get('x-kid') || ''
  const timestamp = request.headers.get('x-timestamp') || ''

  if (!signatureBase64 || !kid || !timestamp) {
    return false
  }

  const parsedTimestamp = Date.parse(timestamp)
  if (!Number.isFinite(parsedTimestamp)) {
    return false
  }

  const now = Date.now()
  const signWindowMs = getSignWindowMs()
  if (Math.abs(now - parsedTimestamp) > signWindowMs) {
    return false
  }

  const publicKeyBase64 = getSignPublicKeys().get(kid)
  if (!publicKeyBase64) {
    return false
  }

  // base64 admite varias codificaciones de los mismos bytes: el registro de firmas usadas usa los bytes.
  const signature = Buffer.from(signatureBase64, 'base64')
  if (signature.length !== 64) {
    return false
  }
  const signatureKey = signature.toString('hex')

  pruneUsedSignatures(now)
  const usedUntil = usedSignatures.get(signatureKey)
  if (usedUntil !== undefined && usedUntil > now) {
    return false
  }

  try {
    const publicKey = await webcrypto.subtle.importKey(
      'spki',
      Buffer.from(publicKeyBase64, 'base64'),
      { name: 'Ed25519', namedCurve: 'Ed25519' },
      false,
      ['verify']
    )

    const isValid = await webcrypto.subtle.verify(
      'Ed25519',
      publicKey,
      signature,
      Buffer.from(buildActionSignaturePayload({ actionName, body: bodyText, timestamp }))
    )

    if (isValid) {
      usedSignatures.set(signatureKey, parsedTimestamp + signWindowMs)
    }

    return isValid
  } catch {
    return false
  }
}
