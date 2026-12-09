import chalk from 'chalk'
import pino from 'pino'
import pretty from 'pino-pretty'
import type { LogContext, LoggerMessageInput, LogLevel } from '../../shared/core/types/logger.types'

type ServerLogLevel = LogLevel | 'request' | 'response-error'

const showTimestamp = process.env.LOGGER_SHOW_TIMESTAMP === 'true'
const isProduction = process.env.NODE_ENV === 'production'

const querySeparator = '  ·  '

const methodRegex = /^(?:GET|POST|PUT|DELETE|PATCH)\b/
const errorStatusRegex = / [45]\d\d$/
// Una sola captura: `split` deja en las posiciones impares lo que se resalta.
const highlightRegex =
  /([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}|\bundefined\b|\bnull\b|\[object Object\]|\/{2,})/
const uuidRegex = /^[0-9a-fA-F]{8}-/

function highlight(text: string, base: (value: string) => string) {
  return text
    .split(highlightRegex)
    .map((part, index) => {
      if (index % 2 === 0) return part && base(part)
      return uuidRegex.test(part) ? chalk.yellow(part) : chalk.red(part)
    })
    .join('')
}

function isRequestLevel(level: unknown) {
  return level === 31 || level === 51 || (typeof level === 'string' && ['request', 'response-error'].includes(level.toLowerCase()))
}

const messageFormat = (log: Record<string, unknown>, messageKey: string): string => {
  const rawMessage = typeof log[messageKey] === 'string' ? log[messageKey] : ''
  if (!isRequestLevel(log.level)) return rawMessage

  const [request = '', query] = rawMessage.split(querySeparator)
  const status = request.match(errorStatusRegex)?.[0]
  const target = status ? request.slice(0, -status.length) : request
  const formatted = highlight(target, value => value).replace(methodRegex, match => chalk.blue(match))

  return `${formatted}${status ? chalk.red(status) : ''}${query ? chalk.gray(querySeparator + highlight(query, chalk.gray)) : ''}`
}

const prettyTransport = pretty({
  colorize: true,
  translateTime: showTimestamp ? 'yyyy-mm-dd HH:MM:ss.l' : false,
  ignore: 'pid,hostname,reqId',
  levelFirst: true,
  customLevels: {
    10: 'TRACE',
    20: 'DEBUG',
    30: 'INFO',
    31: 'REQUEST',
    40: 'WARN',
    50: 'ERROR',
    51: 'RESPONSE-ERROR',
    60: 'FATAL',
  },
  customColors: {
    trace: 'blue',
    debug: 'cyan',
    info: 'green',
    request: 'yellow',
    warn: 'yellow',
    error: 'red',
    'response-error': 'red',
    fatal: 'magenta',
  },
  messageFormat,
  hideObject: false,
  singleLine: false,
})

type PinoCustomLogger = pino.Logger & Record<'request', pino.LogFn> & Record<'response-error', pino.LogFn>

const rawLogger = pino(
  {
    level: process.env.LOGGER_LEVEL || (isProduction ? 'info' : 'debug'),
    customLevels: {
      request: 31,
      'response-error': 51,
    },
    base: undefined,
    timestamp: showTimestamp ? pino.stdTimeFunctions.isoTime : undefined,
    formatters: {
      level: label => ({ level: label }),
      log: object => object,
    },
    serializers: {
      err: pino.stdSerializers.err,
    },
  },
  isProduction ? undefined : prettyTransport
) as unknown as PinoCustomLogger

type MessageFirstLogger = Omit<PinoCustomLogger, ServerLogLevel> &
  Record<ServerLogLevel, (message?: LoggerMessageInput, context?: LogContext) => void>

const levels: ServerLogLevel[] = ['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'request', 'response-error']

const loggerWithMessageFirst = rawLogger as unknown as MessageFirstLogger

for (const level of levels) {
  const original = rawLogger[level].bind(rawLogger)
  loggerWithMessageFirst[level] = (message?: LoggerMessageInput, context?: LogContext) => {
    const { message: normalizedMessage, context: normalizedContext } = normalizeLogArguments(message, context)

    if (level === 'request' && !isProduction) {
      original(normalizedMessage)
      return
    }

    if (Object.keys(normalizedContext).length > 0) {
      original(normalizedContext, normalizedMessage)
      return
    }

    if (normalizedMessage) {
      original(normalizedMessage)
      return
    }

    original('')
  }
}

type LogNormalizationResult = {
  message: string
  context: LogContext
}

function normalizeLogArguments(message?: LoggerMessageInput, context?: LogContext): LogNormalizationResult {
  let normalizedMessage = ''
  let normalizedContext: LogContext = { ...(context ?? {}) }

  if (message instanceof Error) {
    normalizedMessage = message.message
    normalizedContext = {
      ...normalizedContext,
      name: message.name,
      stack: message.stack,
    }
    return {
      message: normalizedMessage,
      context: normalizedContext,
    }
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

  return {
    message: normalizedMessage,
    context: normalizedContext,
  }
}

export const logger = loggerWithMessageFirst

/** Solo en desarrollo: la query puede llevar datos personales. */
export function logBackendRequest(method: string, path: string, query?: Record<string, string | undefined>) {
  if (isProduction) return

  const params = Object.entries(query ?? {})
    .filter(([, value]) => typeof value === 'string' && value.length > 0)
    .map(([key, value]) => `${key}:${value}`)
  logger.request(`${method} ${path}${params.length > 0 ? `${querySeparator}${params.join(', ')}` : ''}`)
}
