import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { backendFetch, backendRequest } from '../../server/utils/backend-client'

const originalFetch = globalThis.fetch

function createTimeoutController() {
  const controller = new AbortController()
  const timeoutSpy = spyOn(AbortSignal, 'timeout').mockImplementation(() => controller.signal)
  return { controller, timeoutSpy }
}

function rejectWhenAborted(signal: AbortSignal | null | undefined) {
  return new Promise<Response>((_resolve, reject) => {
    if (!signal) return
    const rejectOnAbort = () => reject(signal.reason)
    if (signal.aborted) rejectOnAbort()
    else signal.addEventListener('abort', rejectOnAbort, { once: true })
  })
}

function responseWithAbortableBody(signal: AbortSignal | null | undefined) {
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        if (!signal) return
        const errorBody = () => controller.error(signal.reason)
        if (signal.aborted) errorBody()
        else signal.addEventListener('abort', errorBody, { once: true })
      },
    })
  )
}

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('backend client timeouts', () => {
  test('las respuestas exitosas usan el límite de 10 segundos sin repetir solicitudes', async () => {
    const { controller, timeoutSpy } = createTimeoutController()
    const requestInits: RequestInit[] = []
    const fetchMock = mock((_input: string | URL, init?: RequestInit) => {
      requestInits.push(init ?? {})
      return Promise.resolve(new Response('{"ok":true}'))
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch

    try {
      const result = await backendRequest({ method: 'GET', path: '/users' })
      const response = await backendFetch({ method: 'GET', path: '/users' })

      expect(result).toMatchObject({ ok: true, status: 200, data: { ok: true }, text: '{"ok":true}' })
      expect(await response.text()).toBe('{"ok":true}')
      expect(fetchMock).toHaveBeenCalledTimes(2)
      expect(timeoutSpy.mock.calls.map(([milliseconds]) => milliseconds)).toEqual([10_000, 10_000])
      expect(requestInits.map(init => init.signal)).toEqual([controller.signal, controller.signal])
    } finally {
      timeoutSpy.mockRestore()
    }
  })

  test('backendFetch permite configurar un timeout explícito', async () => {
    const { controller, timeoutSpy } = createTimeoutController()
    const originalFetch = globalThis.fetch
    const requestInits: RequestInit[] = []
    globalThis.fetch = mock((_input: string | URL, init?: RequestInit) => {
      requestInits.push(init ?? {})
      return Promise.resolve(new Response(null, { status: 204 }))
    }) as unknown as typeof fetch

    try {
      await backendFetch({ method: 'GET', path: '/users' }, { timeoutMs: 25_000 })

      expect(timeoutSpy).toHaveBeenCalledWith(25_000)
      expect(requestInits[0]?.signal).toBe(controller.signal)
    } finally {
      timeoutSpy.mockRestore()
      globalThis.fetch = originalFetch
    }
  })

  test('backendRequest passes its timeout signal to fetch', async () => {
    const { controller, timeoutSpy } = createTimeoutController()
    let resolveStarted!: (signal: AbortSignal | null | undefined) => void
    const started = new Promise<AbortSignal | null | undefined>(resolve => {
      resolveStarted = resolve
    })
    globalThis.fetch = mock((_input: string | URL, init?: RequestInit) => {
      resolveStarted(init?.signal)
      return rejectWhenAborted(init?.signal)
    }) as unknown as typeof fetch

    try {
      const pending = backendRequest({ method: 'GET', path: '/users' })
      const signal = await started

      expect(timeoutSpy).toHaveBeenCalledWith(10_000)
      expect(signal).toBe(controller.signal)
      const timeoutError = new DOMException('Backend timed out', 'TimeoutError')
      controller.abort(timeoutError)
      await expect(pending).rejects.toBe(timeoutError)
    } finally {
      timeoutSpy.mockRestore()
    }
  })

  test('backendRequest abort signal also cancels response body reading', async () => {
    const { controller, timeoutSpy } = createTimeoutController()
    globalThis.fetch = mock((_input: string | URL, init?: RequestInit) =>
      Promise.resolve(responseWithAbortableBody(init?.signal))
    ) as unknown as typeof fetch

    try {
      const pending = backendRequest({ method: 'GET', path: '/users' })
      await Promise.resolve()
      expect(timeoutSpy).toHaveBeenCalledWith(10_000)

      const timeoutError = new DOMException('Backend body timed out', 'TimeoutError')
      controller.abort(timeoutError)
      await expect(pending).rejects.toBe(timeoutError)
    } finally {
      timeoutSpy.mockRestore()
    }
  })

  test('backendFetch keeps the timeout signal attached while its caller reads the body', async () => {
    const { controller, timeoutSpy } = createTimeoutController()
    let capturedSignal: AbortSignal | null | undefined
    globalThis.fetch = mock((_input: string | URL, init?: RequestInit) => {
      capturedSignal = init?.signal
      return Promise.resolve(responseWithAbortableBody(capturedSignal))
    }) as unknown as typeof fetch

    try {
      const response = await backendFetch({ method: 'GET', path: '/users' })
      expect(timeoutSpy).toHaveBeenCalledWith(10_000)
      expect(capturedSignal).toBe(controller.signal)

      const body = response.text()
      const timeoutError = new DOMException('Backend stream timed out', 'TimeoutError')
      controller.abort(timeoutError)
      await expect(body).rejects.toBe(timeoutError)
    } finally {
      timeoutSpy.mockRestore()
    }
  })
})

describe('backend client base URL', () => {
  async function requestUrl(baseUrl: string) {
    const originalBackendBaseUrl = process.env.BACKEND_BASE_URL
    const originalFetch = globalThis.fetch
    let requestedUrl: string | URL | undefined

    process.env.BACKEND_BASE_URL = baseUrl

    globalThis.fetch = mock((input: string | URL) => {
      requestedUrl = input
      return Promise.resolve(new Response('{}'))
    }) as unknown as typeof fetch

    try {
      await backendRequest({ method: 'GET', path: '/users' })
      return String(requestedUrl)
    } finally {
      globalThis.fetch = originalFetch
      if (originalBackendBaseUrl === undefined) delete process.env.BACKEND_BASE_URL
      else process.env.BACKEND_BASE_URL = originalBackendBaseUrl
    }
  }

  test('respeta BACKEND_BASE_URL', async () => {
    expect(await requestUrl('https://nbase.internal/api/v1')).toBe('https://nbase.internal/api/v1/users')
  })
})
