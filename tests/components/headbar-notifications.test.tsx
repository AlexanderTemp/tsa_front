import { beforeEach, describe, expect, test } from 'bun:test'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { HeadbarNotifications } from '@/app/layouts/headbar-notifications'
import { notificationActions } from '@/shared/stores/notification.store'

describe('HeadbarNotifications', () => {
  beforeEach(() => {
    localStorage.clear()
    notificationActions.setOwner('user-1')
  })

  test('muestra el conteo, marca como leídas y vacía la lista con confirmación', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <HeadbarNotifications />
      </MemoryRouter>
    )

    act(() => {
      notificationActions.add({ title: 'Exportación lista', tone: 'success' })
      notificationActions.add({ title: 'Sensor sin lecturas', tone: 'warning', to: '/demo/stats' })
    })

    await user.click(screen.getByRole('button', { name: '2 notificaciones sin leer' }))
    expect(await screen.findByRole('link', { name: /Sensor sin lecturas/ })).toHaveAttribute('href', '/demo/stats')

    await user.click(screen.getByRole('button', { name: 'Marcar como leída: Exportación lista' }))
    expect(screen.getByRole('button', { name: '1 notificación sin leer' })).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: /No leídas/ }))
    expect(screen.queryByText('Exportación lista')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Eliminar todas' }))
    await user.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(screen.getByText('Estás al día')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Notificaciones' })).toBeInTheDocument()
  })
})
