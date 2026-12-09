import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { Hono } from 'hono'
import { z } from 'zod'
import { invalidateSessionCache } from '../../server/utils/auth-session'
import { logger } from '../../server/utils/logger'
import { requestContextMiddleware, type ServerEnv } from '../../server/utils/request-context'
import { protectedAction, publicAction } from '../../server/utils/server-action.utils'
import { defineProtectedActionContract, definePublicActionContract } from '../../shared/core/action-contract'
import { GENERIC_ERROR_MESSAGE } from '../../shared/messages/common'
import { createSessionResponse, createTestJwt, testUser } from './test-auth-data'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
  invalidateSessionCache()
})

function createRequest() {
  const cookie = `adas-3-token=${createTestJwt()}`

  return {
    headers: {
      get(name: string) {
        return name.toLowerCase() === 'cookie' ? cookie : null
      },
    },
  } as Request
}

async function invokeInRequestContext(run: (request: Request) => Promise<unknown>, headers: Record<string, string> = {}) {
  const app = new Hono<ServerEnv>()
  app.use('*', requestContextMiddleware)
  app.get('/', async context => {
    const result = await run(context.req.raw)
    return context.text(JSON.stringify(result))
  })

  const response = await app.request('/', { headers: { 'x-request-id': 'request-test-123', ...headers } })
  return response.json()
}

describe('protectedAction', () => {
  test('passes validated input and authenticated user to the handler', async () => {
    globalThis.fetch = mock(() => Promise.resolve(createSessionResponse())) as unknown as typeof fetch
    const contract = defineProtectedActionContract<{ echoed: string }>()({
      name: 'test.secure',
      inputSchema: z.object({ value: z.string().min(1) }),
      allowedRoles: ['ADMINISTRADOR'],
    })
    const action = protectedAction(contract, async (input, _token, _request, user) => ({
      status: 'success',
      echoed: `${user.email}:${input.value}`,
    }))

    expect(await action({ value: 'ok' }, createRequest())).toEqual({
      status: 'success',
      echoed: `${testUser.email}:ok`,
    })
  })

  test('returns 403 before running a handler for a disallowed role', async () => {
    globalThis.fetch = mock(() => Promise.resolve(createSessionResponse())) as unknown as typeof fetch
    const handler = mock(async () => ({ status: 'success' as const, ok: true }))
    const action = protectedAction(
      defineProtectedActionContract<{ ok: boolean }>()({
        name: 'test.admin',
        allowedRoles: ['SUPERVISOR'],
      }),
      handler
    )

    const errorSpy = spyOn(logger, 'error').mockImplementation(() => undefined)
    try {
      const result = await action(undefined, createRequest())

      expect(result.status).toBe('error')
      expect(result).toMatchObject({ code: 403 })
      expect(handler).not.toHaveBeenCalled()
      expect(errorSpy).not.toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })

  test('returns 403 when the active role lacks a required permission', async () => {
    globalThis.fetch = mock(() => Promise.resolve(createSessionResponse())) as unknown as typeof fetch
    const handler = mock(async () => ({ status: 'success' as const, ok: true }))
    const action = protectedAction(
      defineProtectedActionContract<{ ok: boolean }>()({ name: 'test.audit', permissions: ['users:read', 'audit:read'] }),
      handler
    )

    expect(await action(undefined, createRequest())).toMatchObject({ status: 'error', code: 403 })
    expect(handler).not.toHaveBeenCalled()
  })

  test('returns 503 when identity cannot be verified', async () => {
    globalThis.fetch = mock(() => Promise.reject(new Error('offline'))) as unknown as typeof fetch
    const action = protectedAction(defineProtectedActionContract<Record<never, never>>()({ name: 'test.secure' }), async () => ({
      status: 'success',
    }))

    expect(await action(undefined, createRequest())).toMatchObject({ status: 'error', code: 503 })
  })

  test('maps schema failures to a 400 action result', async () => {
    globalThis.fetch = mock(() => Promise.resolve(createSessionResponse())) as unknown as typeof fetch
    const handler = mock(async (_input: { value: string }) => ({ status: 'success' as const }))
    const action = protectedAction(
      defineProtectedActionContract<Record<never, never>>()({
        name: 'test.validation',
        inputSchema: z.object({ value: z.string().min(1) }),
      }),
      handler
    )

    const errorSpy = spyOn(logger, 'error').mockImplementation(() => undefined)
    try {
      expect(await action({ value: '' }, createRequest())).toMatchObject({ status: 'error', code: 400 })
      expect(handler).not.toHaveBeenCalled()
      expect(errorSpy).not.toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })

  test('returns 401 without logging when a protected action has no session token', async () => {
    const errorSpy = spyOn(logger, 'error').mockImplementation(() => undefined)
    const action = protectedAction(defineProtectedActionContract<Record<never, never>>()({ name: 'test.noSession' }), async () => ({
      status: 'success',
    }))

    try {
      expect(await action(undefined, new Request('http://localhost/action'))).toMatchObject({ status: 'error', code: 401 })
      expect(errorSpy).not.toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })

  test('logs unexpected public-action errors with action and request IDs without logging input', async () => {
    const originalNodeEnv = process.env.NODE_ENV
    const error = new Error('Database operation failed')
    const secret = 'input-that-must-not-be-logged'
    const errorSpy = spyOn(logger, 'error').mockImplementation(() => undefined)

    try {
      process.env.NODE_ENV = 'production'
      const action = publicAction(
        definePublicActionContract<{ ok: boolean }>()({
          name: 'test.publicFailure',
          inputSchema: z.object({ secret: z.string() }),
        }),
        async () => {
          throw error
        }
      )
      const result = await invokeInRequestContext(request => action({ secret }, request))

      expect(result).toEqual({ status: 'error', code: 500, message: GENERIC_ERROR_MESSAGE })
      expect(errorSpy).toHaveBeenCalledWith(error, { actionName: 'test.publicFailure', requestId: 'request-test-123' })
      expect(JSON.stringify(errorSpy.mock.calls)).not.toContain(secret)
    } finally {
      errorSpy.mockRestore()
      if (originalNodeEnv === undefined) delete process.env.NODE_ENV
      else process.env.NODE_ENV = originalNodeEnv
    }
  })

  test('logs unexpected protected-action errors with the current request ID', async () => {
    globalThis.fetch = mock(() => Promise.resolve(createSessionResponse())) as unknown as typeof fetch
    const error = new Error('Handler failed')
    const errorSpy = spyOn(logger, 'error').mockImplementation(() => undefined)
    const action = protectedAction(defineProtectedActionContract<Record<never, never>>()({ name: 'test.protectedFailure' }), async () => {
      throw error
    })

    try {
      const result = await invokeInRequestContext(() => action(undefined, createRequest()))

      expect(result).toMatchObject({ status: 'error', code: 500 })
      expect(errorSpy).toHaveBeenCalledWith(error, { actionName: 'test.protectedFailure', requestId: 'request-test-123' })
    } finally {
      errorSpy.mockRestore()
    }
  })

  test('passes transformed and defaulted schema input to the handler', async () => {
    const contract = definePublicActionContract<{ total: number }>()({
      name: 'test.parsedInput',
      inputSchema: z.object({
        value: z.string().transform(value => value.length),
        repeat: z.number().default(2),
      }),
    })
    const handler = mock(async (input: { value: number; repeat: number }) => ({
      status: 'success' as const,
      total: input.value * input.repeat,
    }))
    const action = publicAction(contract, handler)

    expect(await action({ value: 'four' })).toEqual({ status: 'success', total: 8 })
    expect(handler).toHaveBeenCalledWith({ value: 4, repeat: 2 }, undefined)
  })

  test('passes undefined to a no-schema handler even when raw external input contains data', async () => {
    const contract = definePublicActionContract<{ accepted: true }>()({ name: 'test.noSchemaInput' })
    const handler = mock(async (_input: undefined) => ({ status: 'success' as const, accepted: true as const }))
    const action = publicAction(contract, handler)

    const result = await Reflect.apply(action, undefined, [{ untrusted: 'payload' }])

    expect(result).toEqual({ status: 'success', accepted: true })
    expect(handler).toHaveBeenCalledWith(undefined, undefined)
  })
})
