import { webcrypto } from 'node:crypto'
import { buildActionSignaturePayload } from '../../../shared/core/action-signature'

const keyPair = (await webcrypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as unknown as CryptoKeyPair
process.env.VITE_SIGN_ACTION = 'false'
process.env.SIGN_KID_CURRENT = 'synthetic-policy-test'
process.env.SIGN_PUB_CURRENT = Buffer.from(await webcrypto.subtle.exportKey('spki', keyPair.publicKey)).toString('base64')
process.env.SIGN_WINDOW_MS = '300000'

const { app } = await import('../../../server')
const actionName = 'policy.probe'
const body = '{}'
const urlFor = (hostname: string) => `http://${hostname}/call/${actionName}`

function post(url: string, signatureHeaders: Record<string, string> = {}) {
  return app.fetch(
    new Request(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin', ...signatureHeaders },
      body,
    })
  )
}

async function createSignature() {
  const timestamp = new Date().toISOString()
  const signature = await webcrypto.subtle.sign(
    'Ed25519',
    keyPair.privateKey,
    Buffer.from(buildActionSignaturePayload({ actionName, body, timestamp }))
  )

  return {
    'x-kid': 'synthetic-policy-test',
    'x-timestamp': timestamp,
    'x-signature': Buffer.from(signature).toString('base64'),
  }
}

const remoteWithoutSignature = await post(urlFor('192.168.1.20'))
const loopbackWithoutSignature = await post(urlFor('localhost'))
const signatureHeaders = await createSignature()
const signedRemote = await post(urlFor('192.168.1.20'), signatureHeaders)
const replayedRemote = await post(urlFor('192.168.1.20'), signatureHeaders)

process.stdout.write(
  `ACTION_SIGNATURE_POLICY_RESULT:${JSON.stringify({
    remoteWithoutSignature: remoteWithoutSignature.status,
    loopbackWithoutSignature: loopbackWithoutSignature.status,
    signedRemote: signedRemote.status,
    replayedRemote: replayedRemote.status,
  })}\n`
)
