import { createStore } from '@xstate/store'
import { useSelector } from '@xstate/store-react'

export type SearchSnapshot = {
  isOpen: boolean
  query: string
}

type SearchEvents = {
  open: undefined
  close: undefined
  setQuery: {
    value: string
  }
  reset: undefined
}

const initialSearchSnapshot: SearchSnapshot = {
  isOpen: false,
  query: '',
}

export const searchStore = createStore<SearchSnapshot, SearchEvents, Record<string, never>>({
  context: initialSearchSnapshot,
  on: {
    open: context => ({
      ...context,
      isOpen: true,
    }),
    close: context => ({
      ...context,
      isOpen: false,
      query: '',
    }),
    setQuery: (context, event) => ({
      ...context,
      query: event.value,
    }),
    reset: () => ({
      ...initialSearchSnapshot,
    }),
  },
})

export const searchActions = {
  open() {
    searchStore.trigger.open()
  },
  close() {
    searchStore.trigger.close()
  },
  setQuery(value: string) {
    searchStore.trigger.setQuery({ value })
  },
  reset() {
    searchStore.trigger.reset()
  },
}

export function useSearchSelector<Result>(selector: (snapshot: SearchSnapshot) => Result) {
  return useSelector(searchStore, snapshot => selector(snapshot.context))
}
