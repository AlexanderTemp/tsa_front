import type { AuthSnapshot } from '@shared/core/types/auth.types'
import { createStore } from '@xstate/store'
import { useSelector } from '@xstate/store-react'
import type { ModalEntrySnapshot, ModalPresentationOptions } from '@/shared/types/modal.types'
import { authStore, getAuthSnapshot } from './auth.store'

export type ModalOpenOptions = ModalPresentationOptions

export type ModalSnapshot = {
  entries: ModalEntrySnapshot[]
}

type ModalEvents = {
  open: {
    entry: ModalEntrySnapshot
  }
  close: {
    id: string
  }
  closeByKey: {
    key: string
  }
  clear: undefined
}

const initialModalSnapshot: ModalSnapshot = {
  entries: [],
}

function createModalId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `modal-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/** @public */
export const modalStore = createStore<ModalSnapshot, ModalEvents, Record<string, never>>({
  context: initialModalSnapshot,
  on: {
    open: (context, event) => ({
      ...context,
      entries: [event.entry],
    }),
    close: (context, event) => ({
      ...context,
      entries: context.entries.filter(entry => entry.id !== event.id),
    }),
    closeByKey: (context, event) => {
      const nextEntries = [...context.entries]
      const targetIndex = nextEntries.findLastIndex(entry => entry.key === event.key)

      if (targetIndex === -1) {
        return context
      }

      nextEntries.splice(targetIndex, 1)

      return {
        ...context,
        entries: nextEntries,
      }
    },
    clear: context => ({ ...context, entries: [] }),
  },
})

export function modalAccessKey(auth: AuthSnapshot) {
  return auth.isAuthenticated && auth.user ? JSON.stringify([auth.user.id, auth.user.activeRole.id, auth.permissions]) : null
}

let currentAccessKey = modalAccessKey(getAuthSnapshot())

authStore.subscribe(({ context }) => {
  const nextAccessKey = modalAccessKey(context)
  if ((nextAccessKey === null || nextAccessKey !== currentAccessKey) && modalStore.getSnapshot().context.entries.length > 0) {
    modalStore.trigger.clear()
  }
  currentAccessKey = nextAccessKey
})

export const modalActions = {
  open(key: string, props: unknown = {}, options?: ModalOpenOptions) {
    if (!modalAccessKey(getAuthSnapshot())) return null

    const entry: ModalEntrySnapshot = {
      id: createModalId(),
      key,
      options,
      props,
    }

    modalStore.trigger.open({ entry })
    return entry.id
  },
  close(id: string) {
    modalStore.trigger.close({ id })
  },
  closeByKey(key: string) {
    modalStore.trigger.closeByKey({ key })
  },
}

export function getModalSnapshot() {
  return modalStore.getSnapshot().context
}

export function useModalSelector<Result>(selector: (snapshot: ModalSnapshot) => Result) {
  return useSelector(modalStore, snapshot => selector(snapshot.context))
}
