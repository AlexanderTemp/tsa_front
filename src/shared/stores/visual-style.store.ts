import { createStore } from '@xstate/store'
import { useSelector } from '@xstate/store-react'
import { defaultVisualStyle, type VisualStyle } from '@/shared/config/visual-style'
import { preferencesActions } from './preferences.store'

export type VisualStyleSnapshot = {
  style: VisualStyle
  isInitialized: boolean
}

type VisualStyleEvents = {
  initialize: { style: VisualStyle }
  setStyle: { style: VisualStyle }
}

const initialSnapshot: VisualStyleSnapshot = {
  style: defaultVisualStyle,
  isInitialized: false,
}

const visualStyleStore = createStore<VisualStyleSnapshot, VisualStyleEvents, Record<string, never>>({
  context: initialSnapshot,
  on: {
    initialize: (_context, event) => ({ style: event.style, isInitialized: true }),
    setStyle: (_context, event) => ({ style: event.style, isInitialized: true }),
  },
})

export const visualStyleActions = {
  initialize(style: VisualStyle) {
    visualStyleStore.trigger.initialize({ style })
  },
  setStyle(style: VisualStyle) {
    visualStyleStore.trigger.setStyle({ style })
    preferencesActions.setVisualStyle(style)
  },
}

export function useVisualStyleSelector<Result>(selector: (snapshot: VisualStyleSnapshot) => Result) {
  return useSelector(visualStyleStore, snapshot => selector(snapshot.context))
}
