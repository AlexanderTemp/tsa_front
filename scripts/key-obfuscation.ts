type Matrix8x8 = bigint[]

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const CHAR_MAP = new Uint8Array(123)

for (let index = 0; index < BASE64.length; index += 1) {
  CHAR_MAP[BASE64.charCodeAt(index)] = index
}

const TOTAL_BITS = 4096n
const MASK64 = (1n << 64n) - 1n

export function encode8x8(input: string): Matrix8x8 {
  const paddingMatch = input.match(/=+$/)
  const padCount = paddingMatch ? paddingMatch[0].length : 0
  const core = input.slice(0, input.length - padCount)
  const length = core.length

  if (padCount > 3 || length > 0xffff) {
    throw new Error('Padding/count out of range')
  }

  let data = BigInt(padCount) << BigInt(16 + 6 * length)
  data |= BigInt(length) << BigInt(6 * length)

  for (let index = 0; index < length; index += 1) {
    const value = BigInt(CHAR_MAP[core.charCodeAt(index)])
    data |= value << BigInt(6 * (length - 1 - index))
  }

  data <<= TOTAL_BITS - BigInt(2 + 16 + 6 * length)

  const matrix: Matrix8x8 = new Array(64)
  for (let index = 0; index < 64; index += 1) {
    const shift = TOTAL_BITS - 64n * BigInt(index + 1)
    matrix[index] = (data >> shift) & MASK64
  }

  return matrix
}

export function compressMatrix(matrix: bigint[]): bigint[] {
  let last = matrix.length - 1

  while (last >= 0 && matrix[last] === 0n) {
    last -= 1
  }

  return last < 0 ? [] : matrix.slice(0, last + 1)
}
