import { describe, expect, test } from 'bun:test'
import type { LogBatch, LogEntry } from '@shared/core/types/logger.types'
import { logBatchSchema } from '@shared/schemas/core/log.schema'
import { LogBatchQueue } from '@/shared/lib/log-batch-queue'

function createEntry(index: number): Pick<LogEntry, 'context' | 'level' | 'message'> {
  return {
    context: { component: 'test', index },
    level: 'error',
    message: `Failure ${index}`,
  }
}

describe('LogBatchQueue', () => {
  test('aggregates repeated content into a single entry', async () => {
    const batches: LogBatch[] = []
    const queue = new LogBatchQueue({
      flushIntervalMs: 60_000,
      send: async batch => {
        batches.push(batch)
      },
    })

    queue.enqueue(createEntry(1), '2026-01-01T00:00:00.000Z')
    queue.enqueue(createEntry(1), '2026-01-01T00:00:01.000Z')
    queue.enqueue(createEntry(1), '2026-01-01T00:00:02.000Z')
    await queue.flush()

    expect(batches).toHaveLength(1)
    expect(batches[0].entries).toEqual([
      {
        ...createEntry(1),
        count: 3,
        firstSeenAt: '2026-01-01T00:00:00.000Z',
        lastSeenAt: '2026-01-01T00:00:02.000Z',
      },
    ])
  })

  test('bounds pending unique entries while a batch is in flight', async () => {
    let releaseSend: () => void = () => {}
    const blockedSend = new Promise<void>(resolve => {
      releaseSend = resolve
    })
    const queue = new LogBatchQueue({
      batchSize: 1,
      capacity: 2,
      flushIntervalMs: 60_000,
      send: () => blockedSend,
    })

    queue.enqueue(createEntry(1))
    queue.enqueue(createEntry(2))
    queue.enqueue(createEntry(3))
    queue.enqueue(createEntry(4))

    expect(queue.getSnapshot()).toEqual({ dropped: 1, pending: 2 })

    releaseSend()
    await blockedSend
    queue.dispose()
  })

  test('rejects batches larger than the server contract limit', () => {
    const entries = Array.from({ length: 26 }, (_value, index) => ({
      ...createEntry(index),
      count: 1,
      firstSeenAt: '2026-01-01T00:00:00.000Z',
      lastSeenAt: '2026-01-01T00:00:00.000Z',
    }))

    expect(logBatchSchema.safeParse({ entries }).success).toBe(false)
  })
})
