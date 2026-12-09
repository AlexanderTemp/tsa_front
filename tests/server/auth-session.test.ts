import { afterEach, describe, expect, mock, test } from 'bun:test'
import { invalidateSessionCache, verifyBackendSession } from '../../server/utils/auth-session'
import { createSessionResponse, createTestJwt, testUser } from './test-auth-data'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
  invalidateSessionCache()
})

describe('verifyBackendSession', () => {
  test('accepts a token only when the backend confirms the profile', async () => {
    const fetchMock = mock((_input: string | URL | Request, _init?: RequestInit) => Promise.resolve(createSessionResponse()))
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const result = await verifyBackendSession(createTestJwt())

    expect(result).toEqual({ status: 'authenticated', user: testUser })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('authorization')).toStartWith('Bearer ')
  })

  test('rejects a structurally valid token rejected by the backend', async () => {
    globalThis.fetch = mock(() => Promise.resolve(new Response(null, { status: 401 }))) as unknown as typeof fetch

    expect(await verifyBackendSession(createTestJwt())).toEqual({ status: 'invalid' })
  })

  test('keeps only the session fields from the backend response', async () => {
    const { activeRole, permissions, ...user } = testUser
    globalThis.fetch = mock(() =>
      Promise.resolve(Response.json({ user: { ...user, phone: '70000000', hasPhoto: false }, activeRole, permissions, extra: true }))
    ) as unknown as typeof fetch

    expect(await verifyBackendSession(createTestJwt())).toEqual({ status: 'authenticated', user: testUser })
  })

  test('treats a response without the session shape as unavailable', async () => {
    globalThis.fetch = mock(() => Promise.resolve(Response.json({ user: { id: 'user-1' } }))) as unknown as typeof fetch

    expect(await verifyBackendSession(createTestJwt())).toEqual({ status: 'unavailable' })
  })

  test('fails closed when the authentication backend is unavailable', async () => {
    globalThis.fetch = mock(() => Promise.reject(new Error('connection refused'))) as unknown as typeof fetch

    expect(await verifyBackendSession(createTestJwt())).toEqual({ status: 'unavailable' })
  })

  test('rejects expired tokens without contacting the backend', async () => {
    const fetchMock = mock(() => Promise.resolve(createSessionResponse()))
    globalThis.fetch = fetchMock as unknown as typeof fetch

    expect(await verifyBackendSession(createTestJwt(1))).toEqual({ status: 'invalid' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('reuses a confirmed session without contacting the backend again', async () => {
    const fetchMock = mock(() => Promise.resolve(createSessionResponse()))
    globalThis.fetch = fetchMock as unknown as typeof fetch
    const token = createTestJwt()

    await verifyBackendSession(token)
    const result = await verifyBackendSession(token)

    expect(result).toEqual({ status: 'authenticated', user: testUser })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test('shares a single backend request between concurrent verifications', async () => {
    const fetchMock = mock(() => Promise.resolve(createSessionResponse()))
    globalThis.fetch = fetchMock as unknown as typeof fetch
    const token = createTestJwt()

    const results = await Promise.all([verifyBackendSession(token), verifyBackendSession(token), verifyBackendSession(token)])

    expect(results.every(result => result.status === 'authenticated')).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test('does not cache rejected sessions', async () => {
    const fetchMock = mock(() => Promise.resolve(new Response(null, { status: 401 })))
    globalThis.fetch = fetchMock as unknown as typeof fetch
    const token = createTestJwt()

    await verifyBackendSession(token)
    await verifyBackendSession(token)

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  test('verifies again after the session is invalidated', async () => {
    const fetchMock = mock(() => Promise.resolve(createSessionResponse()))
    globalThis.fetch = fetchMock as unknown as typeof fetch
    const token = createTestJwt()

    await verifyBackendSession(token)
    invalidateSessionCache(token)
    await verifyBackendSession(token)

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  test('skips the cache when SESSION_CACHE_TTL_MS is 0', async () => {
    const previousTtl = process.env.SESSION_CACHE_TTL_MS
    process.env.SESSION_CACHE_TTL_MS = '0'
    const fetchMock = mock(() => Promise.resolve(createSessionResponse()))
    globalThis.fetch = fetchMock as unknown as typeof fetch
    const token = createTestJwt()

    try {
      await verifyBackendSession(token)
      await verifyBackendSession(token)
    } finally {
      if (previousTtl === undefined) {
        delete process.env.SESSION_CACHE_TTL_MS
      } else {
        process.env.SESSION_CACHE_TTL_MS = previousTtl
      }
    }

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
