const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

export function decompressMatrix(compactMatrix: bigint[]) {
  const fullMatrix = compactMatrix.slice(0, 64)

  if (fullMatrix.length < 64) {
    fullMatrix.push(...Array<bigint>(64 - fullMatrix.length).fill(0n))
  }

  return fullMatrix
}

export function decode8x8(matrix: bigint[]) {
  let data = 0n

  for (let index = 0; index < 64; index += 1) {
    data |= matrix[index] << (64n * BigInt(63 - index))
  }

  const totalBits = 4096n
  const paddingCount = Number((data >> (totalBits - 2n)) & 0b11n)
  const lengthShift = totalBits - 2n - 16n
  const length = Number((data >> lengthShift) & 0xffffn)

  let result = ''
  for (let index = 0; index < length; index += 1) {
    const shift = lengthShift - BigInt(6 * (index + 1))
    const charIndex = Number((data >> shift) & 0x3fn)
    result += BASE64[charIndex]
  }

  return result + '='.repeat(paddingCount)
}
