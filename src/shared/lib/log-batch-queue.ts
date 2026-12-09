import type { LogBatch, LogEntry } from '@shared/core/types/logger.types'

type LogBatchQueueOptions = {
  batchSize?: number
  capacity?: number
  flushIntervalMs?: number
  onError?: (error: unknown) => void
  send: (batch: LogBatch) => Promise<void>
}

type LogBatchQueueSnapshot = {
  dropped: number
  pending: number
}

function stableSerialize(value: unknown, seen = new WeakSet<object>()): string {
  if (value === undefined) {
    return 'undefined'
  }

  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value)
  }

  if (seen.has(value)) {
    return '"[Circular]"'
  }

  seen.add(value)

  if (Array.isArray(value)) {
    return `[${value.map(item => stableSerialize(item, seen)).join(',')}]`
  }

  const entries = Object.entries(value).sort(([firstKey], [secondKey]) => firstKey.localeCompare(secondKey))
  return `{${entries.map(([key, nestedValue]) => `${JSON.stringify(key)}:${stableSerialize(nestedValue, seen)}`).join(',')}}`
}

function createLogFingerprint(entry: Pick<LogEntry, 'context' | 'level' | 'message'>) {
  return stableSerialize({
    context: entry.context,
    level: entry.level,
    message: entry.message,
  })
}

export class LogBatchQueue {
  private readonly batchSize: number
  private readonly capacity: number
  private readonly entries = new Map<string, LogEntry>()
  private readonly flushIntervalMs: number
  private flushTimer: ReturnType<typeof setTimeout> | undefined
  private isFlushing = false
  private dropped = 0

  constructor(private readonly options: LogBatchQueueOptions) {
    this.capacity = Math.max(1, options.capacity ?? 100)
    this.batchSize = Math.min(this.capacity, Math.max(1, options.batchSize ?? 25))
    this.flushIntervalMs = Math.max(1, options.flushIntervalMs ?? 1_000)
  }

  enqueue(entry: Pick<LogEntry, 'context' | 'level' | 'message'>, occurredAt = new Date().toISOString()) {
    const fingerprint = createLogFingerprint(entry)
    const existingEntry = this.entries.get(fingerprint)

    if (existingEntry) {
      existingEntry.count += 1
      existingEntry.lastSeenAt = occurredAt
      return
    }

    if (this.entries.size >= this.capacity) {
      this.dropped += 1
      return
    }

    this.entries.set(fingerprint, {
      ...entry,
      count: 1,
      firstSeenAt: occurredAt,
      lastSeenAt: occurredAt,
    })

    if (this.entries.size >= this.batchSize) {
      void this.flush()
      return
    }

    this.scheduleFlush()
  }

  async flush() {
    if (this.isFlushing || this.entries.size === 0) {
      return
    }

    this.clearFlushTimer()
    const batchEntries = [...this.entries.entries()].slice(0, this.batchSize)
    for (const [fingerprint] of batchEntries) {
      this.entries.delete(fingerprint)
    }

    this.isFlushing = true
    try {
      await this.options.send({ entries: batchEntries.map(([, entry]) => entry) })
    } catch (error) {
      this.options.onError?.(error)
    } finally {
      this.isFlushing = false
      if (this.entries.size > 0) {
        this.scheduleFlush()
      }
    }
  }

  getSnapshot(): LogBatchQueueSnapshot {
    return {
      dropped: this.dropped,
      pending: this.entries.size,
    }
  }

  dispose() {
    this.clearFlushTimer()
    this.entries.clear()
  }

  private scheduleFlush() {
    if (this.flushTimer) {
      return
    }

    this.flushTimer = setTimeout(() => {
      this.flushTimer = undefined
      void this.flush()
    }, this.flushIntervalMs)
  }

  private clearFlushTimer() {
    if (!this.flushTimer) {
      return
    }

    clearTimeout(this.flushTimer)
    this.flushTimer = undefined
  }
}
