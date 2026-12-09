import { beforeEach, describe, expect, test } from 'bun:test'
import {
  type AppNotification,
  getNotificationSnapshot,
  maxNotifications,
  notificationActions,
} from '../src/shared/stores/notification.store'

const storageKey = 'app_notifications_v1:user-1'

describe('notification.store', () => {
  beforeEach(() => {
    localStorage.clear()
    notificationActions.setOwner('user-1')
  })

  test('agrega notificaciones sin leer al inicio y las guarda para el usuario', () => {
    notificationActions.add({ title: 'Primera' })
    const id = notificationActions.add({ title: '  Segunda  ', description: ' Detalle ', tone: 'warning', to: '/demo/stats' })

    const [latest, previous] = getNotificationSnapshot().items
    expect(latest).toMatchObject({ id, title: 'Segunda', description: 'Detalle', tone: 'warning', to: '/demo/stats', read: false })
    expect(previous).toMatchObject({ title: 'Primera', tone: 'info' })
    expect(JSON.parse(localStorage.getItem(storageKey) ?? '[]')).toHaveLength(2)
  })

  test('descarta rutas externas y conserva solo las más recientes', () => {
    notificationActions.add({ title: 'Externa', to: 'https://ejemplo.com' })
    notificationActions.add({ title: 'Protocolo relativo', to: '//ejemplo.com' })
    expect(getNotificationSnapshot().items.every(item => item.to === undefined)).toBe(true)

    for (let index = 0; index < maxNotifications + 5; index++) {
      notificationActions.add({ title: `Aviso ${index}` })
    }

    const { items } = getNotificationSnapshot()
    expect(items).toHaveLength(maxNotifications)
    expect(items[0]?.title).toBe(`Aviso ${maxNotifications + 4}`)
  })

  test('marca como leídas, elimina y vacía la lista', () => {
    const first = notificationActions.add({ title: 'Uno' })
    const second = notificationActions.add({ title: 'Dos' })

    notificationActions.setRead(first)
    expect(getNotificationSnapshot().items.find(item => item.id === first)?.read).toBe(true)

    notificationActions.setRead(first, false)
    notificationActions.markAllAsRead()
    expect(getNotificationSnapshot().items.every(item => item.read)).toBe(true)

    notificationActions.remove(second)
    expect(getNotificationSnapshot().items.map(item => item.id)).toEqual([first])

    notificationActions.clear()
    expect(getNotificationSnapshot().items).toEqual([])
    expect(localStorage.getItem(storageKey)).toBe('[]')
  })

  test('cada usuario ve su propia lista y sin sesión no se borra lo guardado', () => {
    notificationActions.add({ title: 'De user-1' })

    notificationActions.setOwner('user-2')
    expect(getNotificationSnapshot().items).toEqual([])

    notificationActions.setOwner(null)
    expect(getNotificationSnapshot().items).toEqual([])
    expect(localStorage.getItem(storageKey)).not.toBeNull()

    notificationActions.setOwner('user-1')
    expect(getNotificationSnapshot().items.map(item => item.title)).toEqual(['De user-1'])
  })

  test('al cargar descarta las entradas guardadas inválidas sin perder las demás', () => {
    const valid: AppNotification = { id: 'a', title: 'Válida', tone: 'success', createdAt: 1, read: false }
    localStorage.setItem(
      storageKey,
      JSON.stringify([valid, { ...valid, id: 'b', to: 'javascript:alert(1)' }, { id: 'c', title: '' }, 'texto', null])
    )

    notificationActions.setOwner('user-1')
    expect(getNotificationSnapshot().items).toEqual([valid])

    localStorage.setItem(storageKey, '{no es json')
    notificationActions.setOwner('user-1')
    expect(getNotificationSnapshot().items).toEqual([])
  })
})
