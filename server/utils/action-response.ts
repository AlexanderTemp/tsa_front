import type { ActionResponseType } from '../../shared/core/action-contract'
import { fileContentDisposition, sanitizeActionFileName } from '../../shared/core/action-file'
import type { ActionResult } from '../../shared/core/types/action.types'
import { GENERIC_ERROR_MESSAGE } from '../../shared/messages/common'

type ActionResultWithCookies = ActionResult & {
  setCookieHeaders?: string | string[]
}

type PreparedActionResponse = {
  body: unknown
  cookies: string[]
  status: number
  file?: { body: Blob; headers: Record<string, string> }
}

export function prepareActionResponse(result: unknown, responseType: ActionResponseType = 'json'): PreparedActionResponse {
  const invalidFileResponse = (cookies: string[] = []): PreparedActionResponse => ({
    body: { status: 'error', code: 500, message: GENERIC_ERROR_MESSAGE },
    cookies,
    status: 500,
  })

  if (!result || typeof result !== 'object') {
    if (responseType === 'file') return invalidFileResponse()
    return {
      body: result,
      cookies: [] as string[],
      status: 200,
    }
  }

  const actionResult = result as ActionResultWithCookies
  const cookies = actionResult.setCookieHeaders
    ? Array.isArray(actionResult.setCookieHeaders)
      ? actionResult.setCookieHeaders
      : [actionResult.setCookieHeaders]
    : []
  const { setCookieHeaders: _setCookieHeaders, ...body } = actionResult
  const explicitCode = actionResult.status === 'error' ? actionResult.code : undefined
  const status =
    actionResult.status === 'error'
      ? typeof explicitCode === 'number' && explicitCode >= 400 && explicitCode <= 599
        ? explicitCode
        : 400
      : 200

  if (responseType === 'file' && actionResult.status !== 'error') {
    const fileName = typeof body.fileName === 'string' ? sanitizeActionFileName(body.fileName) : undefined
    if (actionResult.status !== 'success' || !(body.file instanceof Blob) || !fileName) return invalidFileResponse(cookies)

    return {
      body: undefined,
      cookies,
      status: 200,
      file: {
        body: body.file,
        headers: {
          'Content-Type': body.file.type || 'application/octet-stream',
          'Content-Length': String(body.file.size),
          'Content-Disposition': fileContentDisposition(fileName),
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      },
    }
  }

  return {
    body,
    cookies,
    status,
  }
}
