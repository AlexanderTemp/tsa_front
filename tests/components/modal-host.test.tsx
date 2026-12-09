import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { defineFeatureModal } from '@/app/modal/feature-modal'
import { authActions } from '@/shared/stores/auth.store'
import { getModalSnapshot, modalActions } from '@/shared/stores/modal.store'
import { testUser } from '../server/test-auth-data'

const testModal = defineFeatureModal({
  key: 'test.detail',
  title: 'Detalle',
  body: () => (
    <>
      <p>Contenido del detalle</p>
      <input aria-label="Nota" />
    </>
  ),
})

mock.module('@/app/generated/feature-modals.generated', () => ({
  featureModalLoaders: { [testModal.key]: () => Promise.resolve(testModal) },
}))
const { ModalHost } = await import('@/app/modal/modal-host')

type HappyDomWindow = { happyDOM: { setViewport(viewport: { width: number; height: number }): void } }
const happyDom = (globalThis as unknown as HappyDomWindow).happyDOM

describe('ModalHost', () => {
  beforeEach(() => {
    authActions.setAuthenticated(testUser)
  })

  afterEach(() => {
    act(() => {
      modalActions.closeByKey(testModal.key)
      authActions.setGuest()
    })
  })

  test('abre como drawer a la derecha por defecto', async () => {
    render(<ModalHost />)
    act(() => {
      modalActions.open(testModal.key)
    })

    const dialog = await screen.findByRole('dialog', { name: 'Detalle' })
    expect(dialog).toHaveAttribute('data-slot', 'drawer-dialog')
    expect(dialog.closest('[data-slot="drawer-content"]')).toHaveAttribute('data-placement', 'right')
    expect(screen.getByText('Contenido del detalle')).toBeInTheDocument()
  })

  test('abre el mismo modal como ventana centrada con presentation: modal', async () => {
    render(<ModalHost />)
    act(() => {
      modalActions.open(testModal.key, {}, { presentation: 'modal' })
    })

    const dialog = await screen.findByRole('dialog', { name: 'Detalle' })
    expect(dialog).toHaveAttribute('data-slot', 'modal-dialog')
    expect(screen.getByText('Contenido del detalle')).toBeInTheDocument()
  })

  test('desmonta el contenido protegido al perder la sesión y no lo reabre al iniciar sesión de nuevo', async () => {
    render(<ModalHost />)
    act(() => {
      modalActions.open(testModal.key)
    })

    expect(await screen.findByText('Contenido del detalle')).toBeInTheDocument()

    act(() => {
      authActions.setGuest()
    })

    expect(screen.queryByText('Contenido del detalle') === null).toBe(true)
    expect(screen.queryByRole('dialog', { name: 'Detalle' }) === null).toBe(true)
    expect(getModalSnapshot().entries).toHaveLength(0)

    act(() => {
      authActions.setAuthenticated({ ...testUser, id: 'user-after-login' })
    })

    expect(screen.queryByText('Contenido del detalle') === null).toBe(true)
    expect(screen.queryByRole('dialog', { name: 'Detalle' }) === null).toBe(true)
    expect(getModalSnapshot().entries).toHaveLength(0)
  })

  test('desmonta el modal al cambiar la identidad autenticada', async () => {
    render(<ModalHost />)
    act(() => {
      modalActions.open(testModal.key)
    })

    expect(await screen.findByText('Contenido del detalle')).toBeInTheDocument()

    act(() => {
      authActions.setAuthenticated({ ...testUser, id: 'different-user' })
    })

    expect(screen.queryByText('Contenido del detalle') === null).toBe(true)
    expect(screen.queryByRole('dialog', { name: 'Detalle' }) === null).toBe(true)
    expect(getModalSnapshot().entries).toHaveLength(0)
  })

  test('desmonta el modal al cambiar el rol activo', async () => {
    render(<ModalHost />)
    act(() => {
      modalActions.open(testModal.key)
    })

    expect(await screen.findByText('Contenido del detalle')).toBeInTheDocument()
    const auditorRole = { id: 'role-auditor', code: 'AUDITOR', name: 'Auditor' }

    act(() => {
      authActions.setAuthenticated({
        ...testUser,
        roles: [...testUser.roles, auditorRole],
        activeRole: auditorRole,
        permissions: ['audit:read'],
      })
    })

    expect(screen.queryByText('Contenido del detalle') === null).toBe(true)
    expect(screen.queryByRole('dialog', { name: 'Detalle' }) === null).toBe(true)
    expect(getModalSnapshot().entries).toHaveLength(0)
  })

  describe('en pantallas angostas', () => {
    // happy-dom arranca con 1024 × 768.
    afterEach(() => {
      happyDom.setViewport({ width: 1024, height: 768 })
    })

    test('el drawer se abre desde abajo a todo el ancho', async () => {
      happyDom.setViewport({ width: 390, height: 800 })
      render(<ModalHost />)
      act(() => {
        modalActions.open(testModal.key, {}, { drawerPlacement: 'left', size: 'lg' })
      })

      const dialog = await screen.findByRole('dialog', { name: 'Detalle' })
      expect(dialog).toHaveAttribute('data-slot', 'drawer-dialog')
      expect(dialog).not.toHaveClass('sm:w-160')
      expect(dialog.closest('[data-slot="drawer-content"]')).toHaveAttribute('data-placement', 'bottom')
    })

    test('una ventana abierta pasa a abrirse desde abajo sin perder lo escrito', async () => {
      // happy-dom no avisa el cambio a las consultas creadas dentro de un efecto: se simula matchMedia.
      const originalMatchMedia = window.matchMedia
      const listeners = new Set<() => void>()
      let isNarrow = false
      window.matchMedia = ((media: string) => ({
        addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
        get matches() {
          return isNarrow
        },
        media,
        removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
      })) as unknown as typeof window.matchMedia

      try {
        render(<ModalHost />)
        act(() => {
          modalActions.open(testModal.key)
        })
        const dialog = await screen.findByRole('dialog', { name: 'Detalle' })
        expect(dialog.closest('[data-slot="drawer-content"]')).toHaveAttribute('data-placement', 'right')
        const input = screen.getByLabelText('Nota')
        fireEvent.change(input, { target: { value: 'Borrador' } })

        act(() => {
          isNarrow = true
          for (const listener of listeners) listener()
        })
        expect(screen.getByRole('dialog', { name: 'Detalle' }).closest('[data-slot="drawer-content"]')).toHaveAttribute(
          'data-placement',
          'bottom'
        )
        expect(screen.getByLabelText('Nota')).toBe(input)
        expect(input).toHaveValue('Borrador')
      } finally {
        window.matchMedia = originalMatchMedia
      }
    })
  })
})
