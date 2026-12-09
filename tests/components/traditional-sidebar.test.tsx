import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { TraditionalSidebar } from '@/app/layouts/traditional-sidebar'
import { authActions } from '@/shared/stores/auth.store'
import { getModalSnapshot, modalActions } from '@/shared/stores/modal.store'
import { navigationActions, useNavigationSelector } from '@/shared/stores/navigation.store'
import { preferencesActions } from '@/shared/stores/preferences.store'
import { testUser } from '../server/test-auth-data'

type HappyDomWindow = { happyDOM: { setViewport(viewport: { width: number; height: number }): void } }
const happyDom = (globalThis as unknown as HappyDomWindow).happyDOM

function MobileShell({ footer }: { footer?: ReactNode }) {
  const isMobileOpen = useNavigationSelector(snapshot => snapshot.isMobileOpen)

  return (
    <MemoryRouter>
      <button onClick={() => navigationActions.openMobile()} type="button">
        Abrir menú
      </button>
      <TraditionalSidebar categories={[]} isMobileOpen={isMobileOpen} renderFooter={footer ? () => footer : undefined} />
    </MemoryRouter>
  )
}

describe('TraditionalSidebar como drawer móvil', () => {
  // Por debajo de 1024 px el sidebar es un drawer; happy-dom arranca con 1024 × 768.
  beforeAll(() => {
    happyDom.setViewport({ width: 390, height: 800 })
  })

  afterAll(() => {
    happyDom.setViewport({ width: 1024, height: 768 })
  })

  afterEach(() => {
    navigationActions.closeMobile()
  })

  test('el pie del drawer se monta al abrirlo por primera vez y se conserva al cerrarlo', async () => {
    const user = userEvent.setup()
    render(<MobileShell footer={<p>Pie del menú</p>} />)
    expect(screen.queryByText('Pie del menú')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))
    expect(screen.getByText('Pie del menú')).toBeDefined()

    await user.keyboard('{Escape}')
    expect(screen.queryByText('Pie del menú')).not.toBeNull()
  })

  test('lleva el foco al menú, se cierra con Escape y devuelve el foco al control', async () => {
    const user = userEvent.setup()
    render(<MobileShell />)
    const toggle = screen.getByRole('button', { name: 'Abrir menú' })

    await user.click(toggle)
    expect(screen.getByRole('complementary', { name: 'Menú' })).toContainElement(document.activeElement as HTMLElement)

    await user.keyboard('{Escape}')
    expect(document.activeElement).toBe(toggle)
    expect(screen.queryByRole('complementary', { name: 'Menú' })).toBeNull()
  })
})

describe('TraditionalSidebar con preferencias', () => {
  beforeEach(() => {
    authActions.setAuthenticated(testUser)
  })

  afterEach(() => {
    act(() => {
      preferencesActions.setOwner(null)
      authActions.setGuest()
      modalActions.closeByKey('settings.navigationTags')
    })
    localStorage.clear()
  })

  test('el botón de etiquetas de una opción abre su editor', async () => {
    const user = userEvent.setup()
    const item = { id: 'admin.users', label: 'Usuarios', matchPaths: ['/admin/usuarios'], section: 'Administración', to: '/admin/usuarios' }
    preferencesActions.setOwner('ana')

    render(
      <MemoryRouter>
        <TraditionalSidebar categories={[{ id: 'Administración', items: [item], label: 'Administración' }]} isMobileOpen={false} />
      </MemoryRouter>
    )

    await user.click(screen.getByRole('button', { name: 'Etiquetas de Usuarios' }))

    expect(getModalSnapshot().entries).toMatchObject([
      { key: 'settings.navigationTags', props: { label: 'Usuarios', path: '/admin/usuarios' } },
    ])
    modalActions.closeByKey('settings.navigationTags')
  })
})

describe('TraditionalSidebar con secciones', () => {
  test('una sección con una sola opción muestra su título', () => {
    const item = { id: 'settings.help', label: 'Ayuda', matchPaths: ['/settings/help'], section: 'Soporte', to: '/settings/help' }

    render(
      <MemoryRouter>
        <TraditionalSidebar categories={[{ id: 'Soporte', items: [item], label: 'Soporte' }]} isMobileOpen={false} />
      </MemoryRouter>
    )

    expect(screen.getByRole('button', { name: 'Soporte' })).toBeDefined()
    expect(screen.getByRole('link', { name: /Ayuda/ })).toBeDefined()
  })

  test('las opciones sin sección se muestran sin título', () => {
    const item = { id: 'dashboard.home', label: 'Pantalla de inicio', matchPaths: ['/'], to: '/' }

    render(
      <MemoryRouter>
        <TraditionalSidebar categories={[{ id: '', items: [item], label: '' }]} isMobileOpen={false} />
      </MemoryRouter>
    )

    expect(screen.getByRole('link', { name: /Pantalla de inicio/ })).toBeDefined()
    expect(screen.queryByRole('button', { expanded: true })).toBeNull()
  })
})
