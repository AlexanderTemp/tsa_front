import { createStore } from '@xstate/store'
import { useSelector } from '@xstate/store-react'
import { z } from 'zod'
import { authStore } from './auth.store'

export type NotificationTone = 'info' | 'success' | 'warning' | 'danger'

export type AppNotification = {
  id: string
  title: string
  description?: string
  tone: NotificationTone
  to?: string
  createdAt: number
  read: boolean
}

export type NewNotification = {
  title: string
  description?: string
  tone?: NotificationTone
  to?: string
}

export type NotificationSnapshot = {
  ownerId: string | null
  items: AppNotification[]
}

export const maxNotifications = 50

const storageKeyPrefix = 'app_notifications_v1:'
const internalPathPattern = /^\/(?!\/)/

// localStorage es editable por cualquiera con acceso al navegador: solo se aceptan entradas con la forma esperada
// y rutas internas, para que una notificación nunca abra una URL externa ni un esquema como `javascript:`.
const storedNotificationSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  tone: z.enum(['info', 'success', 'warning', 'danger']),
  to: z.string().regex(internalPathPattern).optional(),
  createdAt: z.number().int().nonnegative(),
  read: z.boolean(),
})

type NotificationEvents = {
  load: { ownerId: string | null; items: AppNotification[] }
  add: { notification: AppNotification }
  setRead: { id: string; read: boolean }
  markAllAsRead: undefined
  remove: { id: string }
  clear: undefined
}

const notificationStore = createStore<NotificationSnapshot, NotificationEvents, Record<string, never>>({
  context: { ownerId: null, items: [] },
  on: {
    load: (_context, event) => ({ ownerId: event.ownerId, items: event.items }),
    add: (context, event) => ({ ...context, items: [event.notification, ...context.items].slice(0, maxNotifications) }),
    setRead: (context, event) => ({
      ...context,
      items: context.items.map(item => (item.id === event.id ? { ...item, read: event.read } : item)),
    }),
    markAllAsRead: context => ({ ...context, items: context.items.map(item => (item.read ? item : { ...item, read: true })) }),
    remove: (context, event) => ({ ...context, items: context.items.filter(item => item.id !== event.id) }),
    clear: context => ({ ...context, items: [] }),
  },
})

function getStorageKey(ownerId: string) {
  return `${storageKeyPrefix}${ownerId}`
}

function readStoredNotifications(ownerId: string): AppNotification[] {
  try {
    const raw = localStorage.getItem(getStorageKey(ownerId))
    const parsed: unknown = raw ? JSON.parse(raw) : []

    if (!Array.isArray(parsed)) {
      return []
    }

    // Las entradas inválidas se descartan una a una para no perder el resto de la lista.
    return parsed
      .flatMap(entry => {
        const result = storedNotificationSchema.safeParse(entry)
        return result.success ? [result.data] : []
      })
      .slice(0, maxNotifications)
  } catch {
    return []
  }
}

function persist() {
  const { items, ownerId } = notificationStore.getSnapshot().context

  if (!ownerId) {
    return
  }

  try {
    localStorage.setItem(getStorageKey(ownerId), JSON.stringify(items))
  } catch {
    // Almacenamiento lleno o bloqueado: la lista sigue disponible en memoria durante la sesión.
  }
}

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export const notificationActions = {
  add({ description, title, to, tone = 'info' }: NewNotification) {
    const id = createId()
    const trimmedDescription = description?.trim()

    notificationStore.trigger.add({
      notification: {
        id,
        title: title.trim(),
        tone,
        createdAt: Date.now(),
        read: false,
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
        ...(to && internalPathPattern.test(to) ? { to } : {}),
      },
    })
    persist()

    return id
  },
  setRead(id: string, read = true) {
    notificationStore.trigger.setRead({ id, read })
    persist()
  },
  markAllAsRead() {
    notificationStore.trigger.markAllAsRead()
    persist()
  },
  remove(id: string) {
    notificationStore.trigger.remove({ id })
    persist()
  },
  clear() {
    notificationStore.trigger.clear()
    persist()
  },
  setOwner(ownerId: string | null) {
    notificationStore.trigger.load({ ownerId, items: ownerId ? readStoredNotifications(ownerId) : [] })
  },
}

export function startNotificationSync() {
  let currentOwnerId: string | null | undefined

  const syncOwner = (ownerId: string | null) => {
    if (ownerId !== currentOwnerId) {
      currentOwnerId = ownerId
      notificationActions.setOwner(ownerId)
    }
  }

  syncOwner(authStore.getSnapshot().context.user?.id ?? null)
  const authSubscription = authStore.subscribe(snapshot => syncOwner(snapshot.context.user?.id ?? null))

  const handleStorage = (event: StorageEvent) => {
    const { ownerId } = notificationStore.getSnapshot().context

    if (ownerId && event.key === getStorageKey(ownerId)) {
      notificationActions.setOwner(ownerId)
    }
  }

  window.addEventListener('storage', handleStorage)

  return () => {
    authSubscription.unsubscribe()
    window.removeEventListener('storage', handleStorage)
  }
}

export function getNotificationSnapshot() {
  return notificationStore.getSnapshot().context
}

export function useNotificationSelector<Result>(selector: (snapshot: NotificationSnapshot) => Result) {
  return useSelector(notificationStore, snapshot => selector(snapshot.context))
}
