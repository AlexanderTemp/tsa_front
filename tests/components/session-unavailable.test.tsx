import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { RootRedirectPage } from '@/app/router/root-redirect-page'
import { ProtectedRoute } from '@/app/router/route-guards'
import { startSessionSync } from '@/shared/lib/session'
import { authActions } from '@/shared/stores/auth.store'
import { testUser } from '../server/test-auth-data'

const originalFetch = globalThis.fetch
let stopSessionSync = () => {}

beforeEach(() => {
  authActions.initialize()
  stopSessionSync = startSessionSync()
})

afterEach(() => {
  stopSessionSync()
  cleanup()
  globalThis.fetch = originalFetch
  authActions.setGuest()
})

describe('sesión no disponible', () => {
  test('ProtectedRoute muestra el reintento y el botón inicia otra verificación', async () => {
    const expiresAt = Math.floor(Date.now() / 1000) + 600
    let resolveVerification!: (response: Response) => void
    let markVerificationStarted!: () => void
    const verificationStarted = new Promise<void>(resolve => {
      markVerificationStarted = resolve
    })
    const pendingVerification = new Promise<Response>(resolve => {
      resolveVerification = resolve
    })
    const fetchMock = mock((input: string | URL | Request) => {
      expect(String(input)).toBe('/api/auth/verify')
      markVerificationStarted()
      return pendingVerification
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch
    authActions.setUnavailable()
    render(
      <MemoryRouter>
        <ProtectedRoute>
          <p>Contenido protegido</p>
        </ProtectedRoute>
      </MemoryRouter>
    )

    expect(screen.getByRole('heading', { level: 1, name: 'No se pudo conectar' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    await verificationStarted

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('progressbar', { name: 'Cargando' })).toBeInTheDocument()

    // Se desmonta la vista antes de completar la respuesta simulada para que la prueba no dependa de un
    // render pendiente; la recuperación del estado se verifica a nivel de initializeAuth en session.test.ts.
    cleanup()
    resolveVerification(new Response(JSON.stringify({ isAuthenticated: true, user: testUser, expiresAt }), { status: 200 }))
    await new Promise(resolve => setTimeout(resolve, 0))
  })

  test('RootRedirectPage muestra el mismo estado en vez de redirigir a login', () => {
    authActions.setUnavailable()

    render(
      <MemoryRouter>
        <RootRedirectPage />
      </MemoryRouter>
    )

    expect(screen.getByRole('heading', { level: 1, name: 'No se pudo conectar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })
})
