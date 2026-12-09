import type { ActionError, ActionInput, ActionSuccess, Actions } from '@shared/actions'
import { readActionFileName } from '@shared/core/action-file'
import type { ActionResult } from '@shared/core/types/action.types'
import { endpoints } from '@shared/endpoints'
import { fileActionNames } from '@shared/generated/file-actions.generated'
import { uiText } from '@/shared/config/ui-text'
import { createLogger } from '@/shared/lib/logger'
import { handleUnauthorized } from './session'
import { ActionSigningError, signHeaders } from './signing/sign-headers'

const logger = createLogger('client-action')

const defaultTimeoutMs = 30_000

type ServerActionOptions = {
  timeoutMs?: number
  /** Solo ante fallos de red, no ante errores HTTP. Usar solo en acciones idempotentes (lecturas). Por defecto, 0. */
  retries?: number
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && (error.name === 'AbortError' || error.name === 'TimeoutError')
}

function resolveNetworkErrorMessage(error: unknown): string {
  if (error instanceof ActionSigningError) {
    return error.requiresSecureContext ? uiText.errors.requestSigningRequiresHttps : uiText.errors.requestSigningFailed
  }

  if (isAbortError(error)) {
    return uiText.errors.requestTimeout
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return uiText.errors.connectionLost
  }

  return error instanceof Error ? error.message : uiText.errors.connectionUnknown
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = error => reject(error)
    reader.readAsDataURL(file)
  })
}

async function serializeData(value: unknown): Promise<unknown> {
  if (value instanceof File) {
    const base64 = await fileToBase64(value)
    const [, data] = base64.split(',')

    return {
      __file: true,
      name: value.name,
      type: value.type,
      data,
    }
  }

  if (Array.isArray(value)) {
    return Promise.all(value.map(item => serializeData(item)))
  }

  if (value && typeof value === 'object') {
    const entries = await Promise.all(
      Object.entries(value).map(async ([key, nestedValue]) => {
        return [key, await serializeData(nestedValue)] as const
      })
    )

    return Object.fromEntries(entries)
  }

  return value
}

export type ActionCaller<Name extends Actions> = [ActionInput<Name>] extends [undefined]
  ? (data?: ActionInput<Name>) => Promise<ActionResult<ActionSuccess<Name>, ActionError<Name>>>
  : (data: ActionInput<Name>) => Promise<ActionResult<ActionSuccess<Name>, ActionError<Name>>>

async function callServerAction<Name extends Actions>(
  actionName: Name,
  options: ServerActionOptions,
  ...args: [ActionInput<Name>] extends [undefined] ? [data?: ActionInput<Name>] : [data: ActionInput<Name>]
): Promise<ActionResult<ActionSuccess<Name>, ActionError<Name>>> {
  const timeoutMs = options.timeoutMs ?? defaultTimeoutMs
  const maxAttempts = 1 + Math.max(0, options.retries ?? 0)
  let lastError: unknown

  try {
    const data = args[0]
    const serializedData = await serializeData(data ?? {})
    const body = JSON.stringify(serializedData)

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      // Firma por intento: el servidor rechaza firmas repetidas.
      const requestHeaders = new Headers({
        'content-type': 'application/json',
        ...(await signHeaders(actionName, body)),
      })

      try {
        const response = await fetch(`${endpoints.actions.call}/${actionName}`, {
          method: 'POST',
          credentials: 'include',
          headers: requestHeaders,
          body,
          signal: AbortSignal.timeout(timeoutMs),
        })

        if (response.status === 401) {
          handleUnauthorized()
        }

        if (response.ok && fileActionNames.has(actionName)) {
          const fileName = readActionFileName(response.headers.get('content-disposition'))
          if (!fileName) return { status: 'error', code: 502, message: 'Respuesta de archivo inválida.' }
          const file = await response.blob()
          return { status: 'success', file, fileName } as ActionResult<ActionSuccess<Name>, ActionError<Name>>
        }

        const result = (await response.json().catch(() => null)) as ActionResult<ActionSuccess<Name>, ActionError<Name>> | null

        if (!response.ok && result) {
          return result
        }

        if (!result) {
          return {
            status: 'error',
            message: `Error ${response.status}: ${response.statusText}`,
          }
        }

        return result
      } catch (error) {
        lastError = error

        if (attempt < maxAttempts) {
          logger.warn('Server action retry', {
            actionName,
            attempt,
            error: error instanceof Error ? error.message : String(error),
          })
          await delay(2 ** (attempt - 1) * 400)
        }
      }
    }

    throw lastError
  } catch (error) {
    logger.error('Server action request failed', {
      actionName,
      error: error instanceof Error ? error.message : String(error),
    })

    return {
      status: 'error',
      message: resolveNetworkErrorMessage(error),
    }
  }
}

export function createServerAction<Name extends Actions>(actionName: Name, options: ServerActionOptions = {}): ActionCaller<Name> {
  return ((data?: ActionInput<Name>) => callServerAction(actionName, options, data)) as ActionCaller<Name>
}

export type { ServerActionOptions }
