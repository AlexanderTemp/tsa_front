import { ed25519 } from '@noble/curves/ed25519.js'

// RFC 8410: PKCS#8 sin atributos, formato que produce generate:key.
const pkcs8Header = Uint8Array.of(0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20)

export function signDevelopmentPayload(pkcs8: Uint8Array, payload: Uint8Array) {
  if (pkcs8.length !== pkcs8Header.length + 32 || !pkcs8Header.every((byte, index) => pkcs8[index] === byte)) {
    throw new Error('Invalid Ed25519 PKCS#8 signing key. Generate a key with generate:key.')
  }

  return ed25519.sign(payload, pkcs8.subarray(pkcs8Header.length))
}
