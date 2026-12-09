import { beforeEach, describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ProtectedRoute } from '@/app/router/route-guards'
import { NotFoundPage } from '@/app/router/status-pages'
import { authActions } from '@/shared/stores/auth.store'
import { searchActions, searchStore } from '@/shared/stores/search.store'
import { ErrorFallbackView } from '@/shared/ui/error/error-fallback-view'
import type { SessionUser } from '../../shared/core/types/auth.types'
import { testUser } from '../server/test-auth-data'

const auditorRole = { id: '11', code: 'AUDITOR', name: 'Auditor' }
const auditor: SessionUser = { ...testUser, id: '7', roles: [auditorRole], activeRole: auditorRole, permissions: [] }

describe('pantallas de estado', () => {
  beforeEach(() => {
    searchActions.close()
  })

  test('ProtectedRoute muestra el 403 cuando el rol no tiene acceso', () => {
    authActions.setAuthenticated(auditor)
    render(
      <MemoryRouter>
        <ProtectedRoute accessRule={{ allowedRoles: ['ADMINISTRADOR'] }}>
          <p>Contenido restringido</p>
        </ProtectedRoute>
      </MemoryRouter>
    )

    expect(screen.getByRole('heading', { level: 1, name: 'No tienes acceso a esta pantalla' })).toBeInTheDocument()
    expect(screen.getByText('auditor')).toBeInTheDocument()
    expect(screen.queryByText('Contenido restringido')).not.toBeInTheDocument()
  })

  test('el 404 ofrece volver al inicio y abrir la búsqueda', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver al inicio' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Buscar una pantalla/ }))
    expect(searchStore.getSnapshot().context.isOpen).toBe(true)
  })

  test('el error dentro del shell conserva el título de página y la vuelta al inicio', () => {
    render(<ErrorFallbackView error={new Error('Fallo')} layout="section" />)

    expect(screen.getByRole('heading', { level: 1, name: 'Ocurrió un error inesperado' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver al inicio' })).toBeInTheDocument()
    expect(screen.queryByRole('main')).not.toBeInTheDocument()
  })
})
