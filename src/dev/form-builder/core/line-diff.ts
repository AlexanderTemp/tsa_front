export type DiffLine = { kind: 'added' | 'removed' | 'unchanged'; text: string }

/**
 * Diff por líneas basado en la subsecuencia común más larga. Es O(n·m), suficiente para archivos
 * de formularios (cientos de líneas); para archivos grandes convendría Myers.
 */
export function diffLines(before: string, after: string): DiffLine[] {
  const left = before === '' ? [] : before.split('\n')
  const right = after === '' ? [] : after.split('\n')
  const lengths = Array.from({ length: left.length + 1 }, () => new Uint32Array(right.length + 1))

  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      lengths[i][j] = left[i] === right[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1])
    }
  }

  const lines: DiffLine[] = []
  let i = 0
  let j = 0

  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) {
      lines.push({ kind: 'unchanged', text: left[i] })
      i += 1
      j += 1
    } else if (lengths[i + 1][j] >= lengths[i][j + 1]) {
      lines.push({ kind: 'removed', text: left[i] })
      i += 1
    } else {
      lines.push({ kind: 'added', text: right[j] })
      j += 1
    }
  }

  for (; i < left.length; i += 1) lines.push({ kind: 'removed', text: left[i] })
  for (; j < right.length; j += 1) lines.push({ kind: 'added', text: right[j] })

  return lines
}
