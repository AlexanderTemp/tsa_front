import type { LogBatch, LogContext, LoggerMessageInput, LogLevel } from '@shared/core/types/logger.types'
import { endpoints } from '@shared/endpoints'
import { getAuthSnapshot } from '@/shared/stores/auth.store'
import { appConfig } from '../config/app-config'
import { LogBatchQueue } from './log-batch-queue'
import { signHeaders } from './signing/sign-headers'

const logActionName = 'core.log'
const levelOrder: LogLevel[] = ['trace', 'debug', 'info', 'warn', 'error', 'fatal']

type LoggerConfig = {
  component: string
}

async function sendLogBatch(payload: LogBatch) {
  const body = JSON.stringify(payload)
  const signedHeaders = await signHeaders(logActionName, body)
  const headers = new Headers({
    'content-type': 'application/json',
  })

  for (const [key, value] of Object.entries(signedHeaders)) {
    headers.set(key, value)
  }

  const response = await fetch(`${endpoints.actions.call}/${logActionName}`, {
    body,
    credentials: 'include',
    headers,
    method: 'POST',
  })

  if (!response.ok) {
    throw new Error(`Log sync failed with status ${response.status}`)
  }
}

const serverLogQueue = new LogBatchQueue({
  batchSize: 25,
  capacity: 100,
  flushIntervalMs: 1_000,
  send: sendLogBatch,
  onError: error => {
    if (appConfig.logging.enableClientConsole) {
      console.error('[client-logger] failed to sync log batch', error)
    }
  },
})

function canLog(level: LogLevel, minimumLevel: LogLevel) {
  return levelOrder.indexOf(level) >= levelOrder.indexOf(minimumLevel)
}

function normalizeLogArguments(
  message?: LoggerMessageInput,
  context?: LogContext
): {
  message: string | Record<string, unknown>
  context: LogContext
} {
  let normalizedMessage: string | Record<string, unknown> = ''
  let normalizedContext: LogContext = { ...(context ?? {}) }

  if (message instanceof Error) {
    normalizedMessage = message.message
    normalizedContext = {
      ...normalizedContext,
      name: message.name,
      stack: message.stack,
    }
    return { message: normalizedMessage, context: normalizedContext }
  }

  const messageType = typeof message
  if (messageType === 'string' || messageType === 'number' || messageType === 'boolean') {
    normalizedMessage = String(message)
  } else if (message && messageType === 'object') {
    normalizedContext = {
      ...(message as LogContext),
      ...normalizedContext,
    }
  } else if (message != null) {
    normalizedMessage = String(message)
  }

  return { message: normalizedMessage, context: normalizedContext }
}

class ClientLogger {
  constructor(private readonly config: LoggerConfig = { component: 'app' }) {}

  trace(message?: LoggerMessageInput, context?: LogContext) {
    this.log('trace', message, context)
  }

  debug(message?: LoggerMessageInput, context?: LogContext) {
    this.log('debug', message, context)
  }

  info(message?: LoggerMessageInput, context?: LogContext) {
    this.log('info', message, context)
  }

  warn(message?: LoggerMessageInput, context?: LogContext) {
    this.log('warn', message, context)
  }

  error(message?: LoggerMessageInput, context?: LogContext) {
    this.log('error', message, context)
  }

  fatal(message?: LoggerMessageInput, context?: LogContext) {
    this.log('fatal', message, context)
  }

  child(component: string) {
    return new ClientLogger({
      component,
    })
  }

  private log(level: LogLevel, message?: LoggerMessageInput, context?: LogContext) {
    const { message: normalizedMessage, context: normalizedContext } = normalizeLogArguments(message, context)
    const authSnapshot = getAuthSnapshot()
    const logContext: LogContext = {
      ...normalizedContext,
      component: this.config.component,
      path: typeof window !== 'undefined' ? window.location.pathname : undefined,
      role: authSnapshot.role || undefined,
      userId: authSnapshot.user?.id || undefined,
      username: authSnapshot.user?.email || undefined,
    }

    if (appConfig.logging.enableClientConsole && canLog(level, appConfig.logging.consoleLevel)) {
      this.logToConsole(level, normalizedMessage, logContext)
    }

    if (appConfig.logging.enableClientLogSync && canLog(level, appConfig.logging.syncLevel)) {
      serverLogQueue.enqueue({
        level,
        message: normalizedMessage,
        context: logContext,
      })
    }
  }

  private logToConsole(level: LogLevel, message: string | Record<string, unknown>, context: LogContext) {
    const prefix = `[${this.config.component}]`
    const payload = Object.keys(context).length > 0 ? [message, context] : [message]

    switch (level) {
      case 'trace':
        console.trace(prefix, ...payload)
        break
      case 'debug':
        console.debug(prefix, ...payload)
        break
      case 'info':
        console.info(prefix, ...payload)
        break
      case 'warn':
        console.warn(prefix, ...payload)
        break
      case 'error':
      case 'fatal':
        console.error(prefix, ...payload)
        break
    }
  }
}

/** @public */
export const logger = new ClientLogger()

export function createLogger(component: string) {
  return logger.child(component)
}
