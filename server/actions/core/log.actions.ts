import { logActionContracts } from '../../../shared/contracts/log.contracts'
import type { LogContext, LoggerMessageInput } from '../../../shared/core/types/logger.types'
import { logger } from '../../utils/logger'
import { publicAction } from '../../utils/server-action.utils'

type ServerActionResult = Record<string, (...args: never[]) => Promise<unknown>>

function handleMessage(logFn: (message?: LoggerMessageInput, context?: LogContext) => void, message: unknown, context: LogContext) {
  const safeContext = Object.keys(context).length > 0 ? context : undefined

  if (typeof message === 'object' && message !== null) {
    logFn(undefined, safeContext ? { ...safeContext, data: message } : { data: message })
    return
  }

  if (message === undefined || message === null) {
    logFn('', safeContext)
    return
  }

  logFn(String(message), safeContext)
}

const write = publicAction(logActionContracts.write, async input => {
  for (const entry of input.entries) {
    const cleanContext = {
      ...entry.context,
      count: entry.count,
      firstSeenAt: entry.firstSeenAt,
      lastSeenAt: entry.lastSeenAt,
      source: 'client',
    }

    switch (entry.level) {
      case 'trace':
        handleMessage(logger.trace.bind(logger), entry.message, cleanContext)
        break
      case 'debug':
        handleMessage(logger.debug.bind(logger), entry.message, cleanContext)
        break
      case 'info':
        handleMessage(logger.info.bind(logger), entry.message, cleanContext)
        break
      case 'warn':
        handleMessage(logger.warn.bind(logger), entry.message, cleanContext)
        break
      case 'error':
        handleMessage(logger.error.bind(logger), entry.message, cleanContext)
        break
      case 'fatal':
        handleMessage(logger.fatal.bind(logger), entry.message, cleanContext)
        break
    }
  }

  return {
    status: 'success' as const,
    ok: true as const,
  }
})

const logServerActions = {
  [logActionContracts.write.name]: write,
} as const satisfies ServerActionResult

export default logServerActions
