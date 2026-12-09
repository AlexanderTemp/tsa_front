import { describe, expect, test } from 'bun:test'
import { renderHook, waitFor } from '@testing-library/react'
import { useClosingEntries } from '@/app/modal/use-closing-entries'
import type { ModalEntrySnapshot } from '@/shared/types/modal.types'

const entry = (id: string): ModalEntrySnapshot => ({ id, key: `test.${id}`, props: {} })

describe('useClosingEntries', () => {
  test('conserva la entrada cerrada mientras se anima su salida y luego la suelta', async () => {
    const first = entry('a')
    const { rerender, result } = renderHook(({ entries }) => useClosingEntries(entries), { initialProps: { entries: [first] } })

    expect(result.current).toEqual([])

    rerender({ entries: [] })
    expect(result.current).toEqual([first])

    await waitFor(() => expect(result.current).toEqual([]))
  })

  test('al reemplazar una ventana por otra, solo la anterior queda saliendo', () => {
    const first = entry('a')
    const second = entry('b')
    const { rerender, result } = renderHook(({ entries }) => useClosingEntries(entries), { initialProps: { entries: [first] } })

    rerender({ entries: [second] })
    expect(result.current).toEqual([first])
  })
})
