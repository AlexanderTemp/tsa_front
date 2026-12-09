import { describe, expect, mock, spyOn, test } from 'bun:test'
import { uploadProfileCover, uploadProfilePhoto } from '../../server/services/account/profile-image.service'

const originalFetch = globalThis.fetch

describe('profile image uploads', () => {
  test('usa un timeout extendido en foto y portada y conserva los errores del backend', async () => {
    const controller = new AbortController()
    const timeoutSpy = spyOn(AbortSignal, 'timeout').mockReturnValue(controller.signal)
    const calls: Array<{ url: URL; init?: RequestInit }> = []
    const responses = [
      { status: 503, message: 'El servicio de análisis no está disponible' },
      { status: 400, message: 'La imagen no es válida' },
    ]
    globalThis.fetch = mock((input: string | URL, init?: RequestInit) => {
      calls.push({ url: new URL(input), init })
      const response = responses[calls.length - 1]
      return Promise.resolve(
        new Response(JSON.stringify({ message: response?.message }), {
          status: response?.status,
          headers: { 'content-type': 'application/json' },
        })
      )
    }) as unknown as typeof fetch

    try {
      const file = new File(['image-bytes'], 'profile.png', { type: 'image/png' })
      const photoResult = await uploadProfilePhoto('token', file)
      const coverResult = await uploadProfileCover('token', file)

      expect(timeoutSpy.mock.calls.map(([milliseconds]) => milliseconds)).toEqual([25_000, 25_000])
      expect(calls.map(({ url }) => url.pathname)).toEqual(['/api/v1/users/me/photo', '/api/v1/users/me/cover'])
      expect(calls.map(({ init }) => init?.signal)).toEqual([controller.signal, controller.signal])
      expect(photoResult).toEqual({
        ok: false,
        status: 502,
        message: 'El servicio de análisis no está disponible',
      })
      expect(coverResult).toEqual({ ok: false, status: 400, message: 'La imagen no es válida' })
    } finally {
      timeoutSpy.mockRestore()
      globalThis.fetch = originalFetch
    }
  })
})
