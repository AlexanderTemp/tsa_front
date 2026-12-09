import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { z } from 'zod'
import { serverActions } from '../../../server/generated/server-actions.generated'
import { invalidateSessionCache } from '../../../server/utils/auth-session'
import { protectedAction } from '../../../server/utils/server-action.utils'
import { accessTokenCookieName } from '../../../server/utils/session-cookie'
import { defineProtectedActionContract } from '../../../shared/core/action-contract'
import { readActionFileName } from '../../../shared/core/action-file'
import { buildActionSignaturePayload } from '../../../shared/core/action-signature'
import type { ActionFile } from '../../../shared/core/types/action.types'
import { fileActionNames } from '../../../shared/generated/file-actions.generated'
import { createSessionResponse, createTestJwt, testUser } from '../test-auth-data'

// Proceso separado: el dispatcher lee VITE_SIGN_ACTION al importar y usa las clases HTTP nativas.
process.env.VITE_SIGN_ACTION = 'true'
const pair = (await webcrypto.subtle.generateKey('Ed25519', true, ['sign', 'verify'])) as unknown as CryptoKeyPair
process.env.SIGN_KID_CURRENT = 'file-test'
process.env.SIGN_PUB_CURRENT = Buffer.from(await webcrypto.subtle.exportKey('spki', pair.publicKey)).toString('base64')
const { app } = await import('../../../server')

const contract = defineProtectedActionContract<ActionFile>()({
  name: 'test.download',
  inputSchema: z.object({ id: z.uuid() }),
  permissions: ['users:read'],
  responseType: 'file',
})
const bytes = new Uint8Array([0, 1, 127, 128, 255])
let calls = 0
let permissions = ['users:read']
Object.assign(serverActions, {
  [contract.name]: protectedAction(contract, async () => {
    calls++
    return {
      status: 'success',
      file: new Blob([bytes], { type: 'application/octet-stream' }),
      fileName: 'informe-año.bin',
      setCookieHeaders: ['download=done; HttpOnly; Path=/', 'second=value; HttpOnly; Path=/'],
    }
  }),
})
;(fileActionNames as Set<string>).add(contract.name)
globalThis.fetch = (async () => createSessionResponse({ ...testUser, permissions })) as unknown as typeof fetch

const body = JSON.stringify({ id: '6f1c3c2e-5b1a-4c6e-9d1a-1b2c3d4e5f60' })
const cookie = `${accessTokenCookieName}=${createTestJwt()}`
let clock = Date.now()
async function signature(action = contract.name, payload = body) {
  const timestamp = new Date(clock++).toISOString()
  const value = await webcrypto.subtle.sign(
    'Ed25519',
    pair.privateKey,
    Buffer.from(buildActionSignaturePayload({ actionName: action, body: payload, timestamp }))
  )
  return { 'x-kid': 'file-test', 'x-timestamp': timestamp, 'x-signature': Buffer.from(value).toString('base64') }
}
function post(headers: Record<string, string>, payload = body, action: string = contract.name, session = cookie) {
  return app.fetch(
    new Request(`http://localhost/call/${action}`, {
      method: 'POST',
      body: payload,
      headers: { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin', cookie: session, ...headers },
    })
  )
}

const signed = await signature()
const downloaded = await post(signed)
assert.equal(downloaded.status, 200)
assert.deepEqual(new Uint8Array(await downloaded.arrayBuffer()), bytes)
assert.equal(readActionFileName(downloaded.headers.get('content-disposition')), 'informe-año.bin')
assert.equal(downloaded.headers.get('content-type'), 'application/octet-stream')
assert.equal(downloaded.headers.get('cache-control'), 'private, no-store')
assert.equal(downloaded.headers.get('x-content-type-options'), 'nosniff')
assert.equal(downloaded.headers.getSetCookie().length, 2)
assert.equal(calls, 1)

for (const response of [
  await post(signed),
  await post({}),
  await post(await signature(), JSON.stringify({ id: 'changed' })),
  await post(await signature(), body, 'auth.logout'),
]) {
  assert.equal(response.status, 401)
  assert.equal(response.headers.get('content-disposition'), null)
  assert.equal((await response.json()).status, 'error')
}
assert.equal(calls, 1)

const withoutSession = await post(await signature(), body, contract.name, '')
assert.equal(withoutSession.status, 401)
assert.equal((await withoutSession.json()).code, 401)

const invalid = '{"id":"invalid"}'
const invalidInput = await post(await signature(contract.name, invalid), invalid)
assert.equal(invalidInput.status, 400)
assert.equal((await invalidInput.json()).code, 400)

permissions = []
invalidateSessionCache()
const forbidden = await post(await signature())
assert.equal(forbidden.status, 403)
assert.equal((await forbidden.json()).code, 403)
assert.equal(calls, 1)
console.log('Signed file dispatcher verified')
