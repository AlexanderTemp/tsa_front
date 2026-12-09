import { describe, expect, test } from 'bun:test'
import { prepareActionResponse } from '../../server/utils/action-response'

describe('prepareActionResponse', () => {
  test('uses an explicit action error code as HTTP status', () => {
    const response = prepareActionResponse({ status: 'error', code: 403, message: 'Forbidden' })

    expect(response.status).toBe(403)
    expect(response.body).toEqual({ status: 'error', code: 403, message: 'Forbidden' })
  })

  test('defaults action errors to 400 and removes internal cookie metadata', () => {
    const response = prepareActionResponse({
      status: 'error',
      message: 'Invalid operation',
      setCookieHeaders: ['session=one', 'refresh=two'],
    })

    expect(response.status).toBe(400)
    expect(response.cookies).toEqual(['session=one', 'refresh=two'])
    expect(response.body).toEqual({ status: 'error', message: 'Invalid operation' })
  })

  test('prepares a binary file response with content headers and separate cookies', async () => {
    const body = new Blob(['%PDF-1.7\nfile bytes'], { type: 'application/pdf' })
    const response = prepareActionResponse(
      {
        status: 'success',
        file: body,
        fileName: 'syllabus/temario-ñ.pdf',
        setCookieHeaders: ['session=one; HttpOnly', 'refresh=two; HttpOnly'],
      },
      'file'
    )

    expect(response.status).toBe(200)
    expect(response.body).toBeUndefined()
    expect(response.cookies).toEqual(['session=one; HttpOnly', 'refresh=two; HttpOnly'])
    expect(response.file?.body).toBe(body)
    expect(await response.file?.body.text()).toBe('%PDF-1.7\nfile bytes')
    expect(response.file?.headers).toEqual({
      'Content-Type': 'application/pdf',
      'Content-Length': String(body.size),
      'Content-Disposition': 'attachment; filename="temario-_.pdf"; filename*=UTF-8\'\'temario-%C3%B1.pdf',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    })
  })

  test('keeps file action errors as regular JSON responses with cookies separated', () => {
    const response = prepareActionResponse(
      {
        status: 'error',
        code: 503,
        message: 'File processing is unavailable',
        setCookieHeaders: ['session=cleared; HttpOnly'],
      },
      'file'
    )

    expect(response.status).toBe(503)
    expect(response.body).toEqual({ status: 'error', code: 503, message: 'File processing is unavailable' })
    expect(response.cookies).toEqual(['session=cleared; HttpOnly'])
    expect(response.file).toBeUndefined()
  })

  test('returns a JSON error when a declared file action returns an invalid success result', () => {
    const response = prepareActionResponse(
      { status: 'success', file: 'not a Blob', fileName: 'temario.pdf', setCookieHeaders: 'session=one' },
      'file'
    )

    expect(response.status).toBe(500)
    expect(response.body).toMatchObject({ status: 'error', code: 500, message: expect.any(String) })
    expect(response.cookies).toEqual(['session=one'])
    expect(response.file).toBeUndefined()
  })
})
