import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, renderHook, waitFor } from '@testing-library/react'
import useSWR, { mutate, useSWRConfig } from 'swr'
import useSWRInfinite, { unstable_serialize } from 'swr/infinite'
import { changePassword, changeRole, initializeAuth, logout } from '../src/shared/lib/auth-client'
import { clearSession, handleUnauthorized, refreshAccessToken, startSessionSync, verifySession } from '../src/shared/lib/session'
import { authActions, getAuthSnapshot } from '../src/shared/stores/auth.store'
import { testUser } from './server/test-auth-data'

const originalFetch = globalThis.fetch

type Route = { status: number; body?: unknown } | 'network-error'

function controlTimeoutSignals() {
  const controllers: AbortController[] = []
  const timeoutSpy = spyOn(AbortSignal, 'timeout').mockImplementation(() => {
    const controller = new AbortController()
    controllers.push(controller)
    return controller.signal
  })

  return { controllers, timeoutSpy }
}

function createAbortableFetchMock() {
  let resolveStarted!: (call: { input: string | URL | Request; init?: RequestInit }) => void
  const started = new Promise<{ input: string | URL | Request; init?: RequestInit }>(resolve => {
    resolveStarted = resolve
  })
  const fetchMock = mock((input: string | URL | Request, init?: RequestInit) => {
    resolveStarted({ input, init })
    return new Promise<Response>((_resolve, reject) => {
      const signal = init?.signal
      if (!signal) return
      const rejectOnAbort = () => reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
      if (signal.aborted) rejectOnAbort()
      else signal.addEventListener('abort', rejectOnAbort, { once: true })
    })
  })
  globalThis.fetch = fetchMock as unknown as typeof fetch
  return { fetchMock, started }
}

function mockRoutes(routes: Record<string, Route>) {
  const fetchMock = mock((input: string | URL | Request, _init?: RequestInit) => {
    const route = routes[String(input)]
    if (!route || route === 'network-error') {
      return Promise.reject(new TypeError('Failed to fetch'))
    }
    return Promise.resolve(new Response(JSON.stringify(route.body ?? {}), { status: route.status }))
  })
  globalThis.fetch = fetchMock as unknown as typeof fetch
  return fetchMock
}

const calledPaths = (fetchMock: ReturnType<typeof mockRoutes>) => fetchMock.mock.calls.map(([input]) => String(input))

async function waitForSessionCheck() {
  await new Promise(resolve => setTimeout(resolve, 0))
  await new Promise(resolve => setTimeout(resolve, 0))
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(resolvePromise => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

function withoutNavigatorLocks() {
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const originalNavigator = globalThis.navigator
  const fakeNavigator = Object.create(originalNavigator) as Navigator
  Object.defineProperty(fakeNavigator, 'locks', { configurable: true, value: undefined })
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: fakeNavigator })

  return () => {
    if (navigatorDescriptor) Object.defineProperty(globalThis, 'navigator', navigatorDescriptor)
    else Reflect.deleteProperty(globalThis, 'navigator')
  }
}

beforeEach(() => {
  authActions.setAuthenticated(testUser)
})

afterEach(() => {
  const stopSessionSync = startSessionSync()
  stopSessionSync()
  globalThis.fetch = originalFetch
  authActions.setGuest()
})

describe('refreshAccessToken', () => {
  test('renueva con éxito usando el timeout de sesión y realiza una sola petición', async () => {
    const { controllers, timeoutSpy } = controlTimeoutSignals()
    const updatedRole = { id: 'role-supervisor', code: 'SUPERVISOR', name: 'Supervisor' }
    const updatedUser = { ...testUser, roles: [updatedRole], activeRole: updatedRole, permissions: ['reports:read'] }
    const expiresAt = Math.floor(Date.now() / 1000) + 120
    const fetchMock = mockRoutes({
      '/api/auth/refresh-token': { status: 200, body: { status: 'success', user: updatedUser, newExp: expiresAt } },
      '/api/auth/clear-cookie': { status: 200 },
    })

    try {
      expect(await refreshAccessToken()).toBe('refreshed')
      expect(timeoutSpy).toHaveBeenCalledWith(30_000)
      expect(calledPaths(fetchMock)).toEqual(['/api/auth/refresh-token'])
      expect(fetchMock.mock.calls[0]?.[1]?.signal).toBe(controllers[0].signal)
      expect(getAuthSnapshot()).toMatchObject({
        status: 'authenticated',
        user: updatedUser,
        role: 'SUPERVISOR',
        permissions: ['reports:read'],
      })
    } finally {
      await clearSession()
      timeoutSpy.mockRestore()
    }
  })

  test('distingue una sesión rechazada de un backend no disponible', async () => {
    mockRoutes({ '/api/auth/refresh-token': { status: 401 } })
    expect(await refreshAccessToken()).toBe('rejected')

    mockRoutes({ '/api/auth/refresh-token': { status: 503 } })
    expect(await refreshAccessToken()).toBe('unavailable')

    mockRoutes({ '/api/auth/refresh-token': 'network-error' })
    expect(await refreshAccessToken()).toBe('unavailable')
  })

  const accessChanges = [
    ['identidad', { ...testUser, id: 'user-new-identity' }],
    [
      'rol',
      {
        ...testUser,
        roles: [{ id: 'role-supervisor', code: 'SUPERVISOR', name: 'Supervisor' }],
        activeRole: { id: 'role-supervisor', code: 'SUPERVISOR', name: 'Supervisor' },
      },
    ],
    ['permisos', { ...testUser, permissions: ['reports:read'] }],
  ] as const

  for (const [change, updatedUser] of accessChanges) {
    test(`revalida la caché SWR cuando la renovación cambia ${change}`, async () => {
      const expiresAt = Math.floor(Date.now() / 1000) + 120
      const fetchMock = mockRoutes({
        '/api/auth/refresh-token': { status: 200, body: { status: 'success', user: updatedUser, newExp: expiresAt } },
        '/api/auth/clear-cookie': { status: 200 },
      })
      const cacheKey = `session-access-cache-${crypto.randomUUID()}`
      let requests = 0
      const cachedData = renderHook(() => useSWR(cacheKey, async () => `request-${++requests}`))

      try {
        await waitFor(() => expect(requests).toBe(1))
        const requestsBeforeRefresh = requests

        expect(await refreshAccessToken()).toBe('refreshed')
        await waitFor(() => expect(requests).toBe(requestsBeforeRefresh + 1))
        expect(calledPaths(fetchMock)).toEqual(['/api/auth/refresh-token'])
      } finally {
        cachedData.unmount()
        await mutate(cacheKey, undefined, { revalidate: false })
        await clearSession()
      }
    })
  }

  test('un timeout de la petición devuelve unavailable y conserva la sesión local', async () => {
    const { controllers, timeoutSpy } = controlTimeoutSignals()
    const { started } = createAbortableFetchMock()

    try {
      const pending = refreshAccessToken()
      const call = await started

      expect(timeoutSpy).toHaveBeenCalledWith(30_000)
      expect(call.input).toBe('/api/auth/refresh-token')
      expect(call.init?.signal).toBe(controllers[0].signal)
      controllers[0].abort(new DOMException('Timed out', 'TimeoutError'))

      expect(await pending).toBe('unavailable')
      expect(getAuthSnapshot().status).toBe('authenticated')
    } finally {
      timeoutSpy.mockRestore()
    }
  })

  test('el timeout también cubre la espera por el bloqueo entre pestañas', async () => {
    const { controllers, timeoutSpy } = controlTimeoutSignals()
    const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
    const originalNavigator = globalThis.navigator
    const requestSpy = mock(
      (_name: string, options: { signal: AbortSignal }, _task: () => Promise<Response>) =>
        new Promise<Response>((_resolve, reject) => {
          options.signal.addEventListener('abort', () => reject(options.signal.reason), { once: true })
        })
    )
    const fakeNavigator = Object.create(originalNavigator) as Navigator
    Object.defineProperty(fakeNavigator, 'locks', { configurable: true, value: { request: requestSpy } })
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: fakeNavigator })

    try {
      const pending = refreshAccessToken()
      await Promise.resolve()

      expect(timeoutSpy).toHaveBeenCalledWith(30_000)
      expect(requestSpy).toHaveBeenCalledTimes(1)
      expect(requestSpy.mock.calls[0][1].signal).toBe(controllers[0].signal)
      controllers[0].abort(new DOMException('Timed out', 'TimeoutError'))

      expect(await pending).toBe('unavailable')
      expect(getAuthSnapshot().status).toBe('authenticated')
    } finally {
      timeoutSpy.mockRestore()
      if (navigatorDescriptor) Object.defineProperty(globalThis, 'navigator', navigatorDescriptor)
      else Reflect.deleteProperty(globalThis, 'navigator')
    }
  })
})

describe('verifySession', () => {
  test('devuelve la sesión autenticada en una consulta exitosa con timeout', async () => {
    const { controllers, timeoutSpy } = controlTimeoutSignals()
    const expiresAt = Math.floor(Date.now() / 1000) + 600
    const fetchMock = mockRoutes({
      '/api/auth/verify': { status: 200, body: { isAuthenticated: true, user: testUser, expiresAt } },
    })

    try {
      expect(await verifySession()).toEqual({ canRefresh: true, session: { user: testUser, expiresAt } })
      expect(timeoutSpy).toHaveBeenCalledWith(30_000)
      expect(fetchMock.mock.calls[0]?.[1]?.signal).toBe(controllers[0].signal)
    } finally {
      timeoutSpy.mockRestore()
    }
  })

  test('ante un fallo de red indica indisponibilidad sin descartar la renovación', async () => {
    mockRoutes({ '/api/auth/verify': 'network-error' })
    expect(await verifySession()).toEqual({ canRefresh: true, session: null, unavailable: true })
  })

  test('ante un 503 indica indisponibilidad aunque la respuesta sugiera que no hay sesión', async () => {
    mockRoutes({ '/api/auth/verify': { status: 503, body: { isAuthenticated: false, canRefresh: false } } })

    expect(await verifySession()).toEqual({ canRefresh: true, session: null, unavailable: true })
  })

  test('sin cookie de refresco indica que no vale la pena renovar', async () => {
    mockRoutes({ '/api/auth/verify': { status: 200, body: { isAuthenticated: false, canRefresh: false } } })
    expect(await verifySession()).toEqual({ canRefresh: false, session: null })
  })

  test('deja de esperar cuando vence el timeout de verificación', async () => {
    const { controllers, timeoutSpy } = controlTimeoutSignals()
    const { started } = createAbortableFetchMock()

    try {
      const pending = verifySession()
      const call = await started

      expect(timeoutSpy).toHaveBeenCalledWith(30_000)
      expect(call.input).toBe('/api/auth/verify')
      expect(call.init?.signal).toBe(controllers[0].signal)
      controllers[0].abort(new DOMException('Timed out', 'TimeoutError'))

      expect(await pending).toEqual({ canRefresh: true, session: null, unavailable: true })
    } finally {
      timeoutSpy.mockRestore()
    }
  })
})

describe('clearSession', () => {
  test('borra la cookie del BFF en una solicitud acotada y cierra la sesión local', async () => {
    const { controllers, timeoutSpy } = controlTimeoutSignals()
    const fetchMock = mockRoutes({ '/api/auth/clear-cookie': { status: 200 } })

    try {
      await clearSession()

      expect(timeoutSpy).toHaveBeenCalledWith(30_000)
      expect(calledPaths(fetchMock)).toEqual(['/api/auth/clear-cookie'])
      expect(fetchMock.mock.calls[0]?.[1]?.signal).toBe(controllers[0].signal)
      expect(getAuthSnapshot().status).toBe('guest')
    } finally {
      timeoutSpy.mockRestore()
    }
  })

  test('completa el cierre local aunque venza el timeout al limpiar la cookie', async () => {
    const { controllers, timeoutSpy } = controlTimeoutSignals()
    const { started } = createAbortableFetchMock()

    try {
      const pending = clearSession()
      const call = await started

      expect(timeoutSpy).toHaveBeenCalledWith(30_000)
      expect(call.input).toBe('/api/auth/clear-cookie')
      expect(call.init?.signal).toBe(controllers[0].signal)
      controllers[0].abort(new DOMException('Timed out', 'TimeoutError'))

      await pending
      expect(getAuthSnapshot().status).toBe('guest')
    } finally {
      timeoutSpy.mockRestore()
    }
  })

  test('vacía la clave agregada de SWR Infinite al cerrar sesión', async () => {
    mockRoutes({ '/api/auth/clear-cookie': { status: 200 } })
    const cachePrefix = `session-infinite-${crypto.randomUUID()}`
    const getKey = (pageIndex: number) => `${cachePrefix}:${pageIndex}`
    const infiniteCacheKey = unstable_serialize(getKey)
    const config = renderHook(() => useSWRConfig())
    const infiniteData = renderHook(() => useSWRInfinite(getKey, async key => ({ key })))

    try {
      expect(infiniteCacheKey.startsWith('$inf$')).toBe(true)
      await waitFor(() => expect(infiniteData.result.current.data).toEqual([{ key: `${cachePrefix}:0` }]))
      expect(config.result.current.cache.get(infiniteCacheKey)).toBeDefined()

      await act(async () => {
        await clearSession()
      })

      await waitFor(() => expect(config.result.current.cache.get(infiniteCacheKey)).toBeUndefined())
      expect(infiniteData.result.current.data).toBeUndefined()
    } finally {
      infiniteData.unmount()
      config.unmount()
      await mutate(infiniteCacheKey, undefined, { revalidate: false })
    }
  })
})

describe('startSessionSync', () => {
  test('usa el evento storage solo como señal y adopta el rol que devuelve el BFF', async () => {
    const currentRole = { id: 'role-supervisor', code: 'SUPERVISOR', name: 'Supervisor' }
    const currentUser = { ...testUser, roles: [currentRole], activeRole: currentRole, permissions: ['reports:read'] }
    const untrustedRole = { id: 'role-untrusted', code: 'ADMINISTRADOR', name: 'Administrador' }
    const untrustedUser = { ...testUser, roles: [untrustedRole], activeRole: untrustedRole, permissions: ['users:manage'] }
    const fetchMock = mockRoutes({
      '/api/auth/verify': {
        status: 200,
        body: { isAuthenticated: true, user: currentUser, expiresAt: Math.floor(Date.now() / 1000) + 600 },
      },
    })
    const stopSync = startSessionSync()

    try {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'adas-session-changed',
          newValue: JSON.stringify({ user: untrustedUser, expiresAt: 1 }),
        })
      )
      await waitForSessionCheck()

      expect(calledPaths(fetchMock)).toEqual(['/api/auth/verify'])
      expect(getAuthSnapshot()).toMatchObject({
        status: 'authenticated',
        user: currentUser,
        role: 'SUPERVISOR',
        permissions: ['reports:read'],
      })
    } finally {
      stopSync()
    }
  })
})

describe('serialización de operaciones de sesión', () => {
  const operations: Array<{ name: string; path: string; run: () => Promise<unknown>; clearsSession?: boolean }> = [
    { name: 'cambio de rol', path: '/call/auth.changeRole', run: () => changeRole('role-next') },
    {
      name: 'cambio de contraseña',
      path: '/call/auth.recoverPassword',
      run: () => changePassword({ oldPassword: 'Anterior1!', newPassword: 'Nueva123!', confirmPassword: 'Nueva123!' }),
    },
    { name: 'cierre de sesión', path: '/call/auth.logout', run: () => logout(), clearsSession: true },
  ]

  for (const operation of operations) {
    test(`${operation.name} espera a que termine un refresh incluso sin Web Locks`, async () => {
      const restoreNavigator = withoutNavigatorLocks()
      const refreshStarted = deferred<void>()
      const refreshResponse = deferred<Response>()
      const expiresAt = Math.floor(Date.now() / 1000) + 600
      const updatedRole = { id: 'role-current', code: 'SUPERVISOR', name: 'Supervisor' }
      const updatedUser = { ...testUser, roles: [updatedRole], activeRole: updatedRole, permissions: ['reports:read'] }
      const refreshBody = { status: 'success', user: updatedUser, newExp: expiresAt }
      const paths: string[] = []
      let pendingOperation: Promise<unknown> | undefined
      globalThis.fetch = mock((input: string | URL | Request) => {
        const path = String(input)
        paths.push(path)
        if (path === '/api/auth/refresh-token') {
          refreshStarted.resolve()
          return refreshResponse.promise
        }
        if (path === '/api/auth/clear-cookie') return Promise.resolve(new Response('{}', { status: 200 }))
        const body =
          path === '/call/auth.logout'
            ? { status: 'success', message: 'Sesión cerrada' }
            : { status: 'success', message: 'Sesión actualizada', data: updatedUser, sessionExpiresAt: expiresAt }
        return Promise.resolve(new Response(JSON.stringify(body), { status: 200 }))
      }) as unknown as typeof fetch

      try {
        const refresh = refreshAccessToken()
        await refreshStarted.promise
        pendingOperation = operation.run()
        await waitForSessionCheck()

        expect(paths).toEqual(['/api/auth/refresh-token'])

        refreshResponse.resolve(new Response(JSON.stringify(refreshBody), { status: 200 }))

        expect(await refresh).toBe('refreshed')
        expect(await pendingOperation).toMatchObject({ status: 'success' })
        expect(paths).toEqual(['/api/auth/refresh-token', operation.path, ...(operation.clearsSession ? ['/api/auth/clear-cookie'] : [])])
      } finally {
        refreshResponse.resolve(new Response(JSON.stringify(refreshBody), { status: 200 }))
        await pendingOperation?.catch(() => undefined)
        await clearSession()
        restoreNavigator()
      }
    })
  }
})

describe('handleUnauthorized', () => {
  test('cierra la sesión si no se puede verificar ni renovar', async () => {
    const fetchMock = mockRoutes({
      '/api/auth/verify': { status: 200, body: { isAuthenticated: false } },
      '/api/auth/refresh-token': { status: 401 },
      '/api/auth/clear-cookie': { status: 200 },
    })

    handleUnauthorized()
    await waitForSessionCheck()

    expect(calledPaths(fetchMock)).toContain('/api/auth/clear-cookie')
    expect(getAuthSnapshot().status).toBe('guest')
  })

  test('sin cookie de refresco cierra la sesión sin intentar renovarla', async () => {
    const fetchMock = mockRoutes({
      '/api/auth/verify': { status: 200, body: { isAuthenticated: false, canRefresh: false } },
      '/api/auth/clear-cookie': { status: 200 },
    })

    handleUnauthorized()
    await waitForSessionCheck()

    expect(calledPaths(fetchMock)).toEqual(['/api/auth/verify', '/api/auth/clear-cookie'])
    expect(getAuthSnapshot().status).toBe('guest')
  })

  test('conserva la sesión si el 401 era un error propio de la acción', async () => {
    const fetchMock = mockRoutes({
      '/api/auth/verify': { status: 200, body: { isAuthenticated: true, user: testUser } },
    })

    handleUnauthorized()
    await waitForSessionCheck()

    expect(calledPaths(fetchMock)).toEqual(['/api/auth/verify'])
    expect(getAuthSnapshot().status).toBe('authenticated')
  })

  test('conserva la sesión si el backend no está disponible', async () => {
    mockRoutes({
      '/api/auth/verify': { status: 503, body: { isAuthenticated: false } },
      '/api/auth/refresh-token': { status: 503 },
    })

    handleUnauthorized()
    await waitForSessionCheck()

    expect(getAuthSnapshot().status).toBe('authenticated')
  })
})

describe('initializeAuth', () => {
  test('un visitante sin cookie de refresco queda como invitado sin pedir la renovación', async () => {
    const fetchMock = mockRoutes({ '/api/auth/verify': { status: 200, body: { isAuthenticated: false, canRefresh: false } } })

    await initializeAuth()

    expect(calledPaths(fetchMock)).toEqual(['/api/auth/verify'])
    expect(getAuthSnapshot().status).toBe('guest')
  })

  test('usa el usuario que devuelve el refresh y evita una segunda consulta de verificación', async () => {
    const expiresAt = Math.floor(Date.now() / 1000) + 600
    const role = { id: 'role-auditor', code: 'AUDITOR', name: 'Auditor' }
    const refreshedUser = { ...testUser, roles: [role], activeRole: role, permissions: ['audit:read'] }
    const fetchMock = mock((input: string | URL | Request) => {
      const path = String(input)
      if (path === '/api/auth/refresh-token') {
        return Promise.resolve(new Response(JSON.stringify({ status: 'success', user: refreshedUser, newExp: expiresAt }), { status: 200 }))
      }
      const body = { isAuthenticated: false, canRefresh: true }
      return Promise.resolve(new Response(JSON.stringify(body), { status: 200 }))
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch

    await initializeAuth()

    expect(calledPaths(fetchMock as unknown as ReturnType<typeof mockRoutes>)).toEqual(['/api/auth/verify', '/api/auth/refresh-token'])
    expect(getAuthSnapshot()).toMatchObject({ status: 'authenticated', user: refreshedUser, role: 'AUDITOR', permissions: ['audit:read'] })
    await clearSession()
  })

  test('mantiene el estado unavailable ante indisponibilidad y recupera la sesión al reintentar', async () => {
    let verifications = 0
    const stopSync = startSessionSync()
    const fetchMock = mock((input: string | URL | Request) => {
      expect(String(input)).toBe('/api/auth/verify')
      verifications++
      const response =
        verifications === 1
          ? new Response(JSON.stringify({ isAuthenticated: false, canRefresh: false }), { status: 503 })
          : new Response(JSON.stringify({ isAuthenticated: true, user: testUser, expiresAt: Math.floor(Date.now() / 1000) + 600 }), {
              status: 200,
            })
      return Promise.resolve(response)
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch

    try {
      await initializeAuth()
      expect(getAuthSnapshot().status).toBe('unavailable')

      await initializeAuth()

      expect(verifications).toBe(2)
      expect(getAuthSnapshot().status).toBe('authenticated')
    } finally {
      stopSync()
    }
  })

  test('ejecuta el reintento automático tras un 503 y recupera la sesión sin esperar el timer real', async () => {
    let verifications = 0
    const stopSync = startSessionSync()
    const fetchMock = mock(() => {
      verifications++
      const response =
        verifications === 1
          ? new Response(JSON.stringify({ isAuthenticated: false, canRefresh: false }), { status: 503 })
          : new Response(JSON.stringify({ isAuthenticated: true, user: testUser, expiresAt: Math.floor(Date.now() / 1000) + 600 }), {
              status: 200,
            })
      return Promise.resolve(response)
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch
    const scheduled: Array<{ callback: () => void; delay: number }> = []
    const timeoutSpy = spyOn(globalThis, 'setTimeout')
    timeoutSpy.mockImplementation(((callback: Bun.TimerHandler, timeout?: number, ..._args: unknown[]) => {
      if (typeof callback === 'function') scheduled.push({ callback: callback as () => void, delay: Number(timeout) })
      return 1 as unknown as ReturnType<typeof setTimeout>
    }) as typeof setTimeout)

    try {
      await initializeAuth()

      expect(getAuthSnapshot().status).toBe('unavailable')
      const retry = scheduled.find(timer => timer.delay === 30_000)
      expect(retry).toBeDefined()
      timeoutSpy.mockRestore()
      retry?.callback()
      await waitForSessionCheck()

      expect(fetchMock).toHaveBeenCalledTimes(2)
      expect(getAuthSnapshot()).toMatchObject({ status: 'authenticated', user: testUser })
    } finally {
      timeoutSpy.mockRestore()
      stopSync()
    }
  })

  test('una sesión realmente rechazada termina como guest', async () => {
    const fetchMock = mockRoutes({
      '/api/auth/verify': { status: 200, body: { isAuthenticated: false, canRefresh: true } },
      '/api/auth/refresh-token': { status: 401 },
      '/api/auth/clear-cookie': { status: 200 },
    })

    await initializeAuth()

    expect(calledPaths(fetchMock)).toEqual(['/api/auth/verify', '/api/auth/refresh-token', '/api/auth/clear-cookie'])
    expect(getAuthSnapshot().status).toBe('guest')
  })
})
