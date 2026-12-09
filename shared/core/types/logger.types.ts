const LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'] as const

export type LogLevel = (typeof LOG_LEVELS)[number]

export type LogContext = Record<string, unknown>

export type LoggerMessageInput = string | number | boolean | Record<string, unknown> | Error | null | undefined

export type LogEntry = {
  count: number
  firstSeenAt: string
  lastSeenAt: string
  level: LogLevel
  message: string | Record<string, unknown>
  context?: LogContext
}

export type LogBatch = {
  entries: LogEntry[]
}
