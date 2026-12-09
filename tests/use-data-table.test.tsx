import { afterEach, describe, expect, test } from 'bun:test'
import type { ActionResult } from '@shared/core/types/action.types'
import type { TableDescriptor, TableFetchAction, TableResult } from '@shared/core/types/table.types'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { mutate, SWRConfig } from 'swr'
import { useDataTable } from '@/shared/hooks/use-data-table'
import { withTableInvalidation } from '@/shared/lib/table-action'

type TestRow = {
  id: string
  name: string
}

type TestTableResult = ActionResult<TableResult<TestRow>>
type TestFetchHandler = (descriptor: TableDescriptor) => Promise<TestTableResult>

function createFetchAction(cacheKey: string, handler: TestFetchHandler): TableFetchAction<TestRow> {
  return Object.assign(handler, { cacheKey })
}

function createDeferred<T>() {
  let resolvePromise: (value: T) => void = () => {}
  const promise = new Promise<T>(resolve => {
    resolvePromise = resolve
  })

  return { promise, resolve: resolvePromise }
}

function createIsolatedSWRWrapper() {
  const cache = new Map()

  return function IsolatedSWRWrapper({ children }: { children: ReactNode }) {
    return (
      <SWRConfig
        value={{
          dedupingInterval: 10_000,
          provider: () => cache,
          revalidateOnFocus: false,
          revalidateOnReconnect: false,
        }}
      >
        {children}
      </SWRConfig>
    )
  }
}

afterEach(async () => {
  await act(async () => {
    await mutate(() => true, undefined, { revalidate: false })
  })
})

describe('useDataTable remote cache', () => {
  test('shares cached data and deduplicates equal requests', async () => {
    let requestCount = 0
    const fetchAction = createFetchAction('test.shared-cache', async () => {
      requestCount += 1
      return {
        status: 'success',
        items: [{ id: '1', name: 'Cached row' }],
        total: 1,
      }
    })
    const wrapper = createIsolatedSWRWrapper()
    const firstRender = renderHook(
      () => ({
        first: useDataTable({ fetchAction }),
        second: useDataTable({ fetchAction }),
      }),
      { wrapper }
    )

    await waitFor(() => {
      expect(firstRender.result.current.first.items).toEqual([{ id: '1', name: 'Cached row' }])
      expect(firstRender.result.current.second.items).toEqual([{ id: '1', name: 'Cached row' }])
    })
    expect(requestCount).toBe(1)

    firstRender.unmount()
    const secondRender = renderHook(() => useDataTable({ fetchAction }), { wrapper })
    expect(secondRender.result.current.items).toEqual([{ id: '1', name: 'Cached row' }])
    await waitFor(() => {
      expect(requestCount).toBe(2)
    })
  })

  test('keeps the newest descriptor when responses finish out of order', async () => {
    const pendingRequests = new Map<number, ReturnType<typeof createDeferred<TestTableResult>>>()
    const fetchAction = createFetchAction('test.out-of-order', descriptor => {
      const deferred = createDeferred<TestTableResult>()
      pendingRequests.set(descriptor.page, deferred)
      return deferred.promise
    })
    const wrapper = createIsolatedSWRWrapper()
    const table = renderHook(() => useDataTable({ fetchAction, initialRowsPerPage: 10 }), { wrapper })

    await waitFor(() => {
      expect(pendingRequests.has(1)).toBe(true)
    })
    await act(async () => {
      pendingRequests.get(1)?.resolve({
        status: 'success',
        items: [{ id: '1', name: 'Page 1' }],
        total: 30,
      })
    })
    await waitFor(() => {
      expect(table.result.current.items[0]?.name).toBe('Page 1')
    })

    act(() => table.result.current.setPage(2))
    await waitFor(() => expect(pendingRequests.has(2)).toBe(true))
    act(() => table.result.current.setPage(3))
    await waitFor(() => expect(pendingRequests.has(3)).toBe(true))

    await act(async () => {
      pendingRequests.get(3)?.resolve({
        status: 'success',
        items: [{ id: '3', name: 'Page 3' }],
        total: 30,
      })
    })
    await waitFor(() => {
      expect(table.result.current.items[0]?.name).toBe('Page 3')
    })

    await act(async () => {
      pendingRequests.get(2)?.resolve({
        status: 'success',
        items: [{ id: '2', name: 'Page 2' }],
        total: 30,
      })
    })
    expect(table.result.current.items[0]?.name).toBe('Page 3')
    expect(table.result.current.page).toBe(3)
  })

  test('revalidates mounted table variants after a successful mutation', async () => {
    let requestCount = 0
    const fetchAction = createFetchAction('test.invalidation', async () => {
      requestCount += 1
      return {
        status: 'success',
        items: [{ id: String(requestCount), name: `Version ${requestCount}` }],
        total: 1,
      }
    })
    const table = renderHook(() => useDataTable({ fetchAction }))

    await waitFor(() => expect(table.result.current.items[0]?.name).toBe('Version 1'))

    const mutation = withTableInvalidation(async () => ({ status: 'success' as const }), [fetchAction])
    await act(async () => {
      await mutation()
    })

    await waitFor(() => expect(table.result.current.items[0]?.name).toBe('Version 2'))
    expect(requestCount).toBe(2)
  })

  test('does not invalidate tables after a failed mutation', async () => {
    let invalidationCount = 0
    const target = { cacheKey: 'test.failed-mutation' }
    const mutation = withTableInvalidation(
      async () => ({ status: 'error' as const }),
      [target],
      async () => {
        invalidationCount += 1
      }
    )

    await mutation()

    expect(invalidationCount).toBe(0)
  })
})

describe('useDataTable filters', () => {
  test('vuelve a la primera página cuando cambia fetchData', async () => {
    const items = Array.from({ length: 25 }, (_value, index) => ({ id: String(index), name: `Fila ${index}` }))
    const table = renderHook(({ status }) => useDataTable({ fetchData: { status }, localItems: items }), {
      initialProps: { status: 'all' },
    })

    act(() => table.result.current.setPage(3))
    await waitFor(() => expect(table.result.current.page).toBe(3))

    table.rerender({ status: 'active' })

    expect(table.result.current.page).toBe(1)
  })
})

describe('useDataTable carga continua', () => {
  const rows = Array.from({ length: 5 }, (_value, index) => ({ id: String(index + 1), name: `Fila ${index + 1}` }))

  test('acumula páginas sin repetir filas y se detiene en el total', async () => {
    const requestedPages: number[] = []
    const fetchAction = createFetchAction('test.infinite-pages', async descriptor => {
      requestedPages.push(descriptor.page)
      // La segunda página repite la última fila de la primera, como cuando llega un registro nuevo entre cargas.
      const start = descriptor.page === 1 ? 0 : (descriptor.page - 1) * 2 - 1
      return { status: 'success', items: rows.slice(start, start + 2), total: rows.length }
    })
    const table = renderHook(() => useDataTable({ fetchAction, initialRowsPerPage: 2, pagination: 'infinite' }), {
      wrapper: createIsolatedSWRWrapper(),
    })

    await waitFor(() => expect(table.result.current.items.map(row => row.id)).toEqual(['1', '2']))
    expect(table.result.current.hasMore).toBe(true)

    act(() => table.result.current.loadMore())
    await waitFor(() => expect(table.result.current.items.map(row => row.id)).toEqual(['1', '2', '3']))

    act(() => table.result.current.loadMore())
    await waitFor(() => expect(table.result.current.items.map(row => row.id)).toEqual(['1', '2', '3', '4', '5']))

    expect(table.result.current.hasMore).toBe(false)
    expect(table.result.current.pageEnd).toBe(5)
    expect(requestedPages).toEqual([1, 2, 3])
  })

  test('sigue el cursor y termina al recibir null aunque cambie total', async () => {
    const requests: Array<string | null | undefined> = []
    const fetchAction = createFetchAction('test.infinite-cursor', async descriptor => {
      const cursor = descriptor.cursor
      requests.push(cursor)

      if (cursor === undefined) {
        return { status: 'success', items: rows.slice(0, 1), total: 1, nextCursor: 'cursor-1' }
      }

      if (cursor === 'cursor-1') {
        return { status: 'success', items: rows.slice(1, 2), total: 4, nextCursor: 'cursor-2' }
      }

      return { status: 'success', items: rows.slice(2, 3), total: 10, nextCursor: null }
    })
    const table = renderHook(() => useDataTable({ fetchAction, initialRowsPerPage: 1, pagination: 'infinite' }), {
      wrapper: createIsolatedSWRWrapper(),
    })

    await waitFor(() => expect(table.result.current.items.map(row => row.id)).toEqual(['1']))
    expect(table.result.current.hasMore).toBe(true)

    act(() => table.result.current.loadMore())
    await waitFor(() => expect(table.result.current.items.map(row => row.id)).toEqual(['1', '2']))
    expect(table.result.current.hasMore).toBe(true)

    act(() => table.result.current.loadMore())
    await waitFor(() => expect(table.result.current.items.map(row => row.id)).toEqual(['1', '2', '3']))

    expect(table.result.current.hasMore).toBe(false)
    expect(requests).toEqual([undefined, 'cursor-1', 'cursor-2'])
  })

  test('ignora loadMore mientras la página siguiente sigue cargando', async () => {
    const pendingPages = new Map<number, ReturnType<typeof createDeferred<TestTableResult>>>()
    const fetchAction = createFetchAction('test.infinite-guard', descriptor => {
      if (descriptor.page === 1) return Promise.resolve({ status: 'success', items: rows.slice(0, 2), total: rows.length })
      const deferred = createDeferred<TestTableResult>()
      pendingPages.set(descriptor.page, deferred)
      return deferred.promise
    })
    const table = renderHook(() => useDataTable({ fetchAction, initialRowsPerPage: 2, pagination: 'infinite' }), {
      wrapper: createIsolatedSWRWrapper(),
    })

    await waitFor(() => expect(table.result.current.items).toHaveLength(2))
    act(() => table.result.current.loadMore())
    await waitFor(() => expect(table.result.current.isLoadingMore).toBe(true))
    act(() => table.result.current.loadMore())
    act(() => table.result.current.loadMore())

    await act(async () => {
      pendingPages.get(2)?.resolve({ status: 'success', items: rows.slice(2, 4), total: rows.length })
    })
    await waitFor(() => expect(table.result.current.items).toHaveLength(4))
    expect([...pendingPages.keys()]).toEqual([2])
  })

  test('vuelve a la primera página cuando cambia fetchData', async () => {
    const requests: string[] = []
    const fetchAction: TableFetchAction<TestRow, { folder: string }> = Object.assign(
      async (descriptor: TableDescriptor<{ folder: string }>): Promise<TestTableResult> => {
        requests.push(`${descriptor.fetchData?.folder}:${descriptor.page}`)
        return { status: 'success', items: rows.slice((descriptor.page - 1) * 2, descriptor.page * 2), total: rows.length }
      },
      { cacheKey: 'test.infinite-filters' }
    )
    const table = renderHook(
      ({ folder }) => useDataTable({ fetchAction, fetchData: { folder }, initialRowsPerPage: 2, pagination: 'infinite' }),
      { initialProps: { folder: 'inbox' }, wrapper: createIsolatedSWRWrapper() }
    )

    await waitFor(() => expect(table.result.current.items).toHaveLength(2))
    act(() => table.result.current.loadMore())
    await waitFor(() => expect(table.result.current.items).toHaveLength(4))

    table.rerender({ folder: 'archive' })

    await waitFor(() => expect(requests).toContain('archive:1'))
    await waitFor(() => expect(table.result.current.items).toHaveLength(2))
    expect(requests).toEqual(['inbox:1', 'inbox:2', 'archive:1'])
  })

  test('reinicia el cursor cuando cambia fetchData', async () => {
    const requests: Array<{ folder?: string; cursor?: string | null }> = []
    const fetchAction: TableFetchAction<TestRow, { folder: string }> = Object.assign(
      async (descriptor: TableDescriptor<{ folder: string }>): Promise<TestTableResult> => {
        const cursor = descriptor.cursor
        requests.push({ folder: descriptor.fetchData?.folder, cursor })

        if (descriptor.fetchData?.folder === 'inbox' && cursor === undefined) {
          return { status: 'success', items: rows.slice(0, 2), total: 4, nextCursor: 'inbox-next' }
        }

        if (descriptor.fetchData?.folder === 'inbox') {
          return { status: 'success', items: rows.slice(2, 4), total: 5, nextCursor: 'inbox-more' }
        }

        return { status: 'success', items: rows.slice(0, 2), total: 20, nextCursor: null }
      },
      { cacheKey: 'test.infinite-cursor-filters' }
    )
    const table = renderHook(
      ({ folder }) => useDataTable({ fetchAction, fetchData: { folder }, initialRowsPerPage: 2, pagination: 'infinite' }),
      { initialProps: { folder: 'inbox' }, wrapper: createIsolatedSWRWrapper() }
    )

    await waitFor(() => expect(table.result.current.items).toHaveLength(2))
    act(() => table.result.current.loadMore())
    await waitFor(() => expect(table.result.current.items).toHaveLength(4))

    table.rerender({ folder: 'archive' })

    await waitFor(() => expect(table.result.current.items).toHaveLength(2))
    expect(table.result.current.hasMore).toBe(false)
    expect(requests).toEqual([
      { folder: 'inbox', cursor: undefined },
      { folder: 'inbox', cursor: 'inbox-next' },
      { folder: 'archive', cursor: undefined },
    ])
  })

  test('no muestra filas de la consulta anterior mientras carga la primera página nueva', async () => {
    const oldRows = [
      { id: 'old-1', name: 'Inbox row 1' },
      { id: 'old-2', name: 'Inbox row 2' },
      { id: 'old-3', name: 'Inbox row 3' },
      { id: 'old-4', name: 'Inbox row 4' },
    ]
    const newRows = [
      { id: 'new-1', name: 'Archive row 1' },
      { id: 'new-2', name: 'Archive row 2' },
    ]
    const pendingRequests = new Map<string, ReturnType<typeof createDeferred<TestTableResult>>>()
    const fetchAction: TableFetchAction<TestRow, { folder: string }> = Object.assign(
      (descriptor: TableDescriptor<{ folder: string }>) => {
        const deferred = createDeferred<TestTableResult>()
        pendingRequests.set(`${descriptor.fetchData?.folder}:${descriptor.page}`, deferred)
        return deferred.promise
      },
      { cacheKey: 'test.infinite-pending-filter' }
    )
    const table = renderHook(
      ({ folder }) => useDataTable({ fetchAction, fetchData: { folder }, initialRowsPerPage: 2, pagination: 'infinite' }),
      { initialProps: { folder: 'inbox' }, wrapper: createIsolatedSWRWrapper() }
    )

    await waitFor(() => expect(pendingRequests.has('inbox:1')).toBe(true))
    await act(async () => {
      pendingRequests.get('inbox:1')?.resolve({ status: 'success', items: oldRows.slice(0, 2), total: oldRows.length })
    })
    await waitFor(() => expect(table.result.current.items).toEqual(oldRows.slice(0, 2)))

    act(() => table.result.current.loadMore())
    await waitFor(() => expect(pendingRequests.has('inbox:2')).toBe(true))
    await act(async () => {
      pendingRequests.get('inbox:2')?.resolve({ status: 'success', items: oldRows.slice(2, 4), total: oldRows.length })
    })
    await waitFor(() => expect(table.result.current.items).toEqual(oldRows))

    table.rerender({ folder: 'archive' })
    expect(table.result.current.items).toEqual([])

    await waitFor(() => expect(pendingRequests.has('archive:1')).toBe(true))
    expect(table.result.current.items).toEqual([])

    await act(async () => {
      pendingRequests.get('archive:1')?.resolve({ status: 'success', items: newRows, total: newRows.length })
    })
    await waitFor(() => expect(table.result.current.items).toEqual(newRows))
  })

  test('revalida todas las páginas almacenadas al remontar una tabla de carga continua', async () => {
    let version = 1
    const requests: string[] = []
    const fetchAction = createFetchAction('test.infinite-remount', async descriptor => {
      requests.push(`p${descriptor.page}:v${version}`)
      return {
        status: 'success',
        items: rows.slice((descriptor.page - 1) * 2, descriptor.page * 2).map(row => ({ ...row, name: `${row.name} v${version}` })),
        total: rows.length,
      }
    })
    const wrapper = createIsolatedSWRWrapper()
    const firstMount = renderHook(() => useDataTable({ fetchAction, initialRowsPerPage: 2, pagination: 'infinite' }), {
      wrapper,
    })

    await waitFor(() => expect(firstMount.result.current.items.map(row => row.name)).toEqual(['Fila 1 v1', 'Fila 2 v1']))
    expect(requests).toEqual(['p1:v1'])

    act(() => firstMount.result.current.loadMore())
    await waitFor(() =>
      expect(firstMount.result.current.items.map(row => row.name)).toEqual(['Fila 1 v1', 'Fila 2 v1', 'Fila 3 v1', 'Fila 4 v1'])
    )
    expect(requests).toEqual(['p1:v1', 'p2:v1'])
    firstMount.unmount()

    version = 2
    const secondMount = renderHook(() => useDataTable({ fetchAction, initialRowsPerPage: 2, pagination: 'infinite' }), {
      wrapper,
    })

    await waitFor(() =>
      expect(secondMount.result.current.items.map(row => row.name)).toEqual(['Fila 1 v2', 'Fila 2 v2', 'Fila 3 v2', 'Fila 4 v2'])
    )
    expect(requests).toEqual(['p1:v1', 'p2:v1', 'p1:v2', 'p2:v2'])
  })

  test('una mutación vuelve a cargar las páginas ya cargadas', async () => {
    let version = 1
    const fetchAction = createFetchAction('test.infinite-invalidation', async descriptor => ({
      status: 'success',
      items: rows.slice((descriptor.page - 1) * 2, descriptor.page * 2).map(row => ({ ...row, name: `${row.name} v${version}` })),
      total: rows.length,
    }))
    const table = renderHook(() => useDataTable({ fetchAction, initialRowsPerPage: 2, pagination: 'infinite' }))

    await waitFor(() => expect(table.result.current.items).toHaveLength(2))
    act(() => table.result.current.loadMore())
    await waitFor(() => expect(table.result.current.items).toHaveLength(4))

    version = 2
    const mutation = withTableInvalidation(async () => ({ status: 'success' as const }), [fetchAction])
    await act(async () => {
      await mutation()
    })

    await waitFor(() =>
      expect(table.result.current.items.map(row => row.name)).toEqual(['Fila 1 v2', 'Fila 2 v2', 'Fila 3 v2', 'Fila 4 v2'])
    )
  })

  test('muestra los datos locales de a una página', async () => {
    const table = renderHook(() => useDataTable({ initialRowsPerPage: 2, localItems: rows, pagination: 'infinite' }))

    expect(table.result.current.items.map(row => row.id)).toEqual(['1', '2'])

    act(() => table.result.current.loadMore())
    act(() => table.result.current.loadMore())
    await waitFor(() => expect(table.result.current.items).toHaveLength(5))

    expect(table.result.current.hasMore).toBe(false)
    expect(table.result.current.pageStart).toBe(1)
    expect(table.result.current.pageEnd).toBe(5)
  })
})
