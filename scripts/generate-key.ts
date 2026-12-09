import { generateKeyPairSync } from 'node:crypto'
import { info } from './_shared/cli'
import { compressMatrix, encode8x8 } from './key-obfuscation'

function generateEd25519Keys() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519', {
    publicKeyEncoding: {
      type: 'spki',
      format: 'der',
    },
    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'der',
    },
  })

  return {
    privateKeyBase64: privateKey.toString('base64'),
    publicKeyBase64: publicKey.toString('base64'),
  }
}

const { privateKeyBase64, publicKeyBase64 } = generateEd25519Keys()
const compressedPrivateKey = compressMatrix(encode8x8(privateKeyBase64))
const privateKeyEnv = compressedPrivateKey.map(value => value.toString()).join(',')

info('Generated signing keys. Copy the values below into your environment:')
console.log(`VITE_ACTION_SIGNING_KEY=${privateKeyEnv}`)
console.log(`SIGN_PUB_CURRENT=${publicKeyBase64}`)
