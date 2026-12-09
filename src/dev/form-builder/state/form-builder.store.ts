import { createStore } from '@xstate/store'
import { useSelector } from '@xstate/store-react'
import { createEmptyFormSpec } from '../core/field-catalog'
import type { FormSpec } from '../core/form-spec'
import type { LayoutTier } from '../core/layout'

export type BuilderView = 'design' | 'preview' | 'code'

export type SpecSource = { feature: string; name: string }

export type BuilderPanel = 'catalog' | 'inspector' | null

type FormBuilderContext = {
  future: FormSpec[]
  /** Clave de la última edición; las ediciones seguidas con la misma clave (escribir en un campo) forman un solo paso de deshacer. */
  lastCoalesceKey: string | null
  openPanel: BuilderPanel
  past: FormSpec[]
  savedSpec: FormSpec | null
  selectedId: string | null
  /** Regla elegida en la pestaña Reglas: el lienzo resalta los campos que usa. */
  selectedRuleId: string | null
  source: SpecSource | null
  spec: FormSpec
  tier: LayoutTier
  view: BuilderView
}

type FormBuilderEvents = {
  edit: { coalesceKey?: string; recipe: (spec: FormSpec) => FormSpec; selectedId?: string | null }
  load: { savedSpec?: FormSpec | null; source: SpecSource | null; spec: FormSpec }
  markSaved: { source: SpecSource; spec: FormSpec }
  redo: undefined
  select: { id: string | null }
  selectRule: { id: string | null }
  setOpenPanel: { panel: BuilderPanel }
  setTier: { tier: LayoutTier }
  setView: { view: BuilderView }
  undo: undefined
}

const historyLimit = 100

export const formBuilderStore = createStore<FormBuilderContext, FormBuilderEvents, Record<string, never>>({
  context: {
    future: [],
    lastCoalesceKey: null,
    openPanel: null,
    past: [],
    savedSpec: null,
    selectedId: null,
    selectedRuleId: null,
    source: null,
    spec: createEmptyFormSpec('demo'),
    tier: 'lg',
    view: 'design',
  },
  on: {
    edit: (context, event) => {
      const spec = event.recipe(context.spec)

      if (spec === context.spec) {
        return event.selectedId === undefined ? context : { ...context, selectedId: event.selectedId }
      }

      const isCoalesced = event.coalesceKey !== undefined && event.coalesceKey === context.lastCoalesceKey

      return {
        ...context,
        future: [],
        lastCoalesceKey: event.coalesceKey ?? null,
        past: isCoalesced ? context.past : [...context.past, context.spec].slice(-historyLimit),
        selectedId: event.selectedId === undefined ? context.selectedId : event.selectedId,
        spec,
      }
    },
    load: (context, event) => ({
      ...context,
      future: [],
      lastCoalesceKey: null,
      past: [],
      savedSpec: event.savedSpec === undefined ? (event.source ? event.spec : null) : event.savedSpec,
      selectedId: null,
      selectedRuleId: null,
      source: event.source,
      spec: event.spec,
      view: 'design',
    }),
    markSaved: (context, event) => ({ ...context, savedSpec: event.spec, source: event.source }),
    redo: context => {
      const [next, ...future] = context.future

      if (!next) {
        return context
      }

      return { ...context, future, lastCoalesceKey: null, past: [...context.past, context.spec], spec: next }
    },
    select: (context, event) => ({ ...context, lastCoalesceKey: null, selectedId: event.id, selectedRuleId: null }),
    selectRule: (context, event) => ({ ...context, selectedRuleId: event.id }),
    setOpenPanel: (context, event) => ({ ...context, openPanel: event.panel }),
    setTier: (context, event) => ({ ...context, tier: event.tier }),
    setView: (context, event) => ({ ...context, openPanel: null, view: event.view }),
    undo: context => {
      const previous = context.past.at(-1)

      if (!previous) {
        return context
      }

      return {
        ...context,
        future: [context.spec, ...context.future],
        lastCoalesceKey: null,
        past: context.past.slice(0, -1),
        spec: previous,
      }
    },
  },
})

export const builderActions = {
  edit(recipe: (spec: FormSpec) => FormSpec, options: { coalesceKey?: string; selectedId?: string | null } = {}) {
    formBuilderStore.trigger.edit({ recipe, ...options })
  },
  load(spec: FormSpec, source: SpecSource | null, savedSpec?: FormSpec | null) {
    formBuilderStore.trigger.load({ savedSpec, source, spec })
  },
  markSaved(spec: FormSpec, source: SpecSource) {
    formBuilderStore.trigger.markSaved({ source, spec })
  },
  redo() {
    formBuilderStore.trigger.redo()
  },
  select(id: string | null) {
    formBuilderStore.trigger.select({ id })
  },
  selectRule(id: string | null) {
    formBuilderStore.trigger.selectRule({ id })
  },
  setOpenPanel(panel: BuilderPanel) {
    formBuilderStore.trigger.setOpenPanel({ panel })
  },
  setTier(tier: LayoutTier) {
    formBuilderStore.trigger.setTier({ tier })
  },
  setView(view: BuilderView) {
    formBuilderStore.trigger.setView({ view })
  },
  undo() {
    formBuilderStore.trigger.undo()
  },
}

export function useBuilderSelector<Result>(selector: (context: FormBuilderContext) => Result) {
  return useSelector(formBuilderStore, snapshot => selector(snapshot.context))
}

export function createItemId() {
  return crypto.randomUUID()
}
