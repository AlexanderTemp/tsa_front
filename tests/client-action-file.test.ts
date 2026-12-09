import { describe, expect, mock, spyOn, test } from 'bun:test'
import type { ActionFile, ActionResult } from '../shared/core/types/action.types'
import { fileActionNames } from '../shared/generated/file-actions.generated'
import { createServerAction } from '../src/shared/lib/client-action'
import { authActions, getAuthSnapshot } from '../src/shared/stores/auth.store'

const actionName = 'auth.login' as const
const originalFetch = globalThis.fetch
const loginInput = { email: 'persona@example.com', password: 'Contraseña1!' }

async function withFileAction<T>(run: () => Promise<T>) {
  const names = fileActionNames as Set<string>
  const wasPresent = names.has(actionName)
  names.add(actionName)

  try {
    return await run()
  } finally {
    if (!wasPresent) names.delete(actionName)
  }
}

function restoreAuth(snapshot: ReturnType<typeof getAuthSnapshot>) {
  if (snapshot.user) authActions.setAuthenticated(snapshot.user)
  else if (snapshot.status === 'guest') authActions.setGuest()
  else if (snapshot.status === 'unavailable') authActions.setUnavailable()
  else authActions.initialize()
}

function readFileResult(result: ActionResult): ActionResult<ActionFile> {
  return result as unknown as ActionResult<ActionFile>
}

describe('client action file transport', () => {
  test('returns application/json content as a Blob and uses the extended filename header', async () => {
    const timeoutController = new AbortController()
    const timeoutSpy = spyOn(AbortSignal, 'timeout').mockReturnValue(timeoutController.signal)
    const body = '{"status":"success","data":"still a file"}'
    let requestSignal: AbortSignal | null | undefined
    const fetchMock = mock((_input: string | URL | Request, init?: RequestInit) => {
      requestSignal = init?.signal
      return Promise.resolve(
        new Response(body, {
          status: 200,
          headers: {
            'content-type': 'application/json',
            'content-disposition': 'attachment; filename="report.json"; filename*=UTF-8\'\'reporte-%C3%B1.json',
          },
        })
      )
    })

    try {
      globalThis.fetch = fetchMock as unknown as typeof fetch
      await withFileAction(async () => {
        const result = readFileResult(await createServerAction(actionName)(loginInput))

        expect(result.status).toBe('success')
        if (result.status !== 'success') throw new Error('Expected a successful file response')
        expect(result.file).toBeInstanceOf(Blob)
        expect(result.file.type).toBe('application/json')
        expect(await result.file.text()).toBe(body)
        expect(result.fileName).toBe('reporte-ñ.json')
        expect(timeoutSpy).toHaveBeenCalledWith(30_000)
        expect(requestSignal).toBe(timeoutController.signal)
        expect(fetchMock).toHaveBeenCalledTimes(1)
      })
    } finally {
      timeoutSpy.mockRestore()
      globalThis.fetch = originalFetch
    }
  })

  for (const { status, message } of [
    { status: 400, message: 'File rejected' },
    { status: 401, message: 'Authentication required' },
    { status: 503, message: 'File service unavailable' },
  ]) {
    test(`keeps HTTP ${status} file action responses as JSON errors`, async () => {
      const initialAuth = getAuthSnapshot()
      if (status === 401) authActions.setGuest()
      const errorBody = { status: 'error' as const, code: status, message }
      const fetchMock = mock((_input: string | URL | Request, _init?: RequestInit) =>
        Promise.resolve(
          new Response(JSON.stringify(errorBody), {
            status,
            headers: { 'content-type': 'application/json' },
          })
        )
      )

      try {
        globalThis.fetch = fetchMock as unknown as typeof fetch
        await withFileAction(async () => {
          expect(await createServerAction(actionName)(loginInput)).toEqual(errorBody)
          expect(fetchMock).toHaveBeenCalledTimes(1)
        })
      } finally {
        globalThis.fetch = originalFetch
        restoreAuth(initialAuth)
      }
    })
  }

  for (const { label, contentDisposition } of [
    { label: 'missing', contentDisposition: undefined },
    { label: 'malformed', contentDisposition: "attachment; filename*=UTF-8''%ZZ" },
  ]) {
    test(`rejects a successful file response with a ${label} Content-Disposition header`, async () => {
      const fetchMock = mock((_input: string | URL | Request, _init?: RequestInit) =>
        Promise.resolve(
          new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46]), {
            status: 200,
            headers: {
              'content-type': 'application/pdf',
              ...(contentDisposition ? { 'content-disposition': contentDisposition } : {}),
            },
          })
        )
      )

      try {
        globalThis.fetch = fetchMock as unknown as typeof fetch
        await withFileAction(async () => {
          expect(await createServerAction(actionName)(loginInput)).toEqual({
            status: 'error',
            code: 502,
            message: 'Respuesta de archivo inválida.',
          })
          expect(fetchMock).toHaveBeenCalledTimes(1)
        })
      } finally {
        globalThis.fetch = originalFetch
      }
    })
  }
})
