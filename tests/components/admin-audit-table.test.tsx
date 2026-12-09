import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { TableDescriptor } from '@shared/core/types/table.types'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { preferencesActions } from '@/shared/stores/preferences.store'

type AuditFetchData = { action?: string; from?: string }

const requests: TableDescriptor<AuditFetchData>[] = []
const loadAuditEventsTableAction = Object.assign(
  mock(async (descriptor: TableDescriptor<AuditFetchData>) => {
    requests.push(descriptor)
    return { status: 'success' as const, items: [], total: 0 }
  }),
  { cacheKey: 'test.admin-audit-refresh' }
)

mock.module('@/features/admin/lib/admin.actions', () => ({ loadAuditEventsTableAction }))
const { AdminAuditTable } = await import('@/features/admin/components/audit-table')

const dayMs = 24 * 60 * 60 * 1000
const selectedAt = new Date('2026-10-14T10:00:00-04:00')
const refreshedAt = new Date('2026-10-14T11:00:00-04:00')
const originalDateNow = Date.now

describe('AdminAuditTable', () => {
  afterEach(() => {
    Date.now = originalDateNow
    requests.length = 0
    preferencesActions.setOwner(null)
    localStorage.clear()
  })

  test('actualiza el inicio de Últimas 24 horas al pulsar Actualizar', async () => {
    let now = selectedAt.getTime()
    Date.now = () => now
    const user = userEvent.setup()

    render(<AdminAuditTable />)
    await waitFor(() => expect(requests.length).toBeGreaterThan(0))

    await user.click(screen.getByRole('button', { name: /Filtrar por período/ }))
    await user.click(await screen.findByRole('option', { name: 'Últimas 24 horas' }))

    const selectedFrom = new Date(selectedAt.getTime() - dayMs).toISOString()
    await waitFor(() => expect(requests.some(request => request.fetchData?.from === selectedFrom)).toBe(true))

    now = refreshedAt.getTime()
    const previousRequestCount = requests.length
    await user.click(screen.getByRole('button', { name: 'Actualizar' }))
    await waitFor(() => expect(requests.length).toBeGreaterThan(previousRequestCount))

    const refreshedFrom = requests[previousRequestCount]?.fetchData?.from
    expect(refreshedFrom).toBe(new Date(refreshedAt.getTime() - dayMs).toISOString())
    expect(refreshedFrom).not.toBe(selectedFrom)
  })
})
