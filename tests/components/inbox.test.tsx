import { describe, expect, mock, test } from 'bun:test'
import type { TableFetchAction } from '@shared/core/types/table.types'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { useDataTable } from '@/shared/hooks/use-data-table'
import { appIcons } from '@/shared/ui/icon/catalog'
import { Inbox } from '@/shared/ui/inbox'

type Mensaje = { id: string; carpeta: 'entrada' | 'archivo'; remitente: string; asunto: string; cuerpo: string; noLeido: boolean }

const mensajes: Mensaje[] = [
  { id: 'm1', carpeta: 'entrada', remitente: 'Ana Quispe', asunto: 'Reunión del jueves', cuerpo: 'Nos vemos a las 10.', noLeido: true },
  { id: 'm2', carpeta: 'entrada', remitente: 'Luis Mamani', asunto: 'Informe mensual', cuerpo: 'Adjunto el informe.', noLeido: false },
  { id: 'm3', carpeta: 'archivo', remitente: 'Mesa de ayuda', asunto: 'Ticket cerrado', cuerpo: 'Se cerró el ticket.', noLeido: false },
]

function Bandeja({ onOpen = () => undefined }: { onOpen?: (mensaje: Mensaje) => void }) {
  const [items, setItems] = useState(mensajes)
  const [carpeta, setCarpeta] = useState('entrada')
  const table = useDataTable({ localItems: items.filter(mensaje => mensaje.carpeta === carpeta) })

  return (
    <Inbox
      actions={mensaje => [
        {
          icon: appIcons.inbox.archive,
          id: 'archive',
          label: 'Archivar',
          onAction: () => setItems(current => current.map(item => (item.id === mensaje.id ? { ...item, carpeta: 'archivo' } : item))),
        },
      ]}
      ariaLabel="Mensajes"
      entry={mensaje => ({ sender: mensaje.remitente, subject: mensaje.asunto, date: '2026-01-10T10:00:00Z', isUnread: mensaje.noLeido })}
      folder={carpeta}
      folders={[
        { id: 'entrada', label: 'Entrada', icon: appIcons.inbox.inbox, count: 1 },
        { id: 'archivo', label: 'Archivo', icon: appIcons.inbox.archive },
      ]}
      onFolderChange={setCarpeta}
      onOpen={onOpen}
      renderDetail={mensaje => <p>{mensaje.cuerpo}</p>}
      table={table}
    />
  )
}

describe('Inbox', () => {
  test('lista los elementos de la carpeta y abre el detalle al elegir uno', async () => {
    const onOpen = mock((_mensaje: Mensaje) => undefined)
    render(<Bandeja onOpen={onOpen} />)

    expect(screen.getByRole('option', { name: /Reunión del jueves/ })).toBeInTheDocument()
    expect(screen.queryByText('Ticket cerrado')).toBeNull()
    expect(screen.getByRole('img', { name: 'Sin leer' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Actualizar' })).toBeNull()

    await userEvent.click(screen.getByRole('option', { name: /Informe mensual/ }))

    expect(screen.getByRole('heading', { level: 2, name: 'Informe mensual' })).toBeInTheDocument()
    expect(screen.getByText('Adjunto el informe.')).toBeInTheDocument()
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  test('cierra el detalle si el elemento deja la lista o se cambia de carpeta', async () => {
    render(<Bandeja />)

    await userEvent.click(screen.getByRole('option', { name: /Reunión del jueves/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Archivar' }))

    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
    expect(screen.queryByRole('option', { name: /Reunión del jueves/ })).toBeNull()

    await userEvent.click(screen.getByRole('option', { name: /Informe mensual/ }))
    await userEvent.click(screen.getAllByRole('button', { name: /Archivo/ })[0] as HTMLElement)

    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
    expect(screen.getByRole('option', { name: /Reunión del jueves/ })).toBeInTheDocument()
  })

  test('en una bandeja remota, Actualizar vuelve a pedir los elementos', async () => {
    let requestCount = 0
    const fetchAction: TableFetchAction<Mensaje> = Object.assign(
      async () => {
        requestCount += 1
        return { status: 'success' as const, items: mensajes.slice(0, 1), total: 1 }
      },
      { cacheKey: 'test.inbox-refresh' }
    )

    function BandejaRemota() {
      const table = useDataTable({ fetchAction })
      return (
        <Inbox
          ariaLabel="Mensajes"
          entry={mensaje => ({ sender: mensaje.remitente, subject: mensaje.asunto, date: '2026-01-10T10:00:00Z' })}
          renderDetail={mensaje => <p>{mensaje.cuerpo}</p>}
          table={table}
        />
      )
    }

    render(<BandejaRemota />)

    expect(await screen.findByRole('option', { name: /Reunión del jueves/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Actualizar' }))
    await waitFor(() => expect(requestCount).toBe(2))
  })
})
