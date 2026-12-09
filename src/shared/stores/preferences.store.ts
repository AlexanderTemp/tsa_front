import { createStore } from '@xstate/store'
import { useSelector } from '@xstate/store-react'
import { z } from 'zod'
import { parseThemePreference, type StoredThemePreference } from '@/shared/config/theme'
import { type VisualStyle, visualStyles } from '@/shared/config/visual-style'
import { readStorage, removeStorage, writeStorage } from '@/shared/lib/browser-storage'

export type TableColumnsPreference = {
  hidden: string[]
  order: string[]
}

export type UserPreferences = {
  sidebarCollapsed?: boolean
  tableColumns?: Record<string, TableColumnsPreference>
  tags: Record<string, string[]>
  theme?: StoredThemePreference
  visualStyle?: VisualStyle
}

export type PreferencesSnapshot = {
  ownerId: string | null
  preferences: UserPreferences
}

export const maxTagsPerItem = 5
export const maxTagLength = 24
const storageKeyPrefix = 'app_preferences_v1:'
/** Marca un cambio local que el backend todavía no confirmó: en el próximo ingreso se sube en lugar de bajar. */
const pendingKeyPrefix = 'app_preferences_pending_v1:'

const emptyPreferences: UserPreferences = { tags: {} }

export function normalizeTag(value: string) {
  const tag = value.trim().replace(/\s+/g, ' ')
  return tag.length > 0 && tag.length <= maxTagLength ? tag : null
}

function normalizeTags(values: readonly string[]) {
  const tags = new Map<string, string>()

  for (const value of values) {
    const tag = normalizeTag(value)
    if (tag && !tags.has(tag.toLowerCase())) tags.set(tag.toLowerCase(), tag)
  }

  return [...tags.values()].slice(0, maxTagsPerItem)
}

const routePathSchema = z.string().regex(/^\//).max(300)
const columnIdsSchema = z.array(z.string().max(60)).max(40)

// localStorage es editable por cualquiera con acceso al navegador: cada campo se valida por separado y uno
// inválido vuelve a su valor por defecto sin descartar el resto.
const storedPreferencesSchema = z.object({
  sidebarCollapsed: z.boolean().optional().catch(undefined),
  tableColumns: z
    .record(z.string().min(1).max(100), z.object({ hidden: columnIdsSchema, order: columnIdsSchema }))
    .optional()
    .catch(undefined),
  tags: z
    .record(routePathSchema, z.array(z.string()))
    .transform(entries =>
      Object.fromEntries(
        Object.entries(entries)
          .map(([path, tags]) => [path, normalizeTags(tags)] as const)
          .filter(([, tags]) => tags.length > 0)
      )
    )
    .catch({}),
  theme: z
    .unknown()
    .transform(value => parseThemePreference(value) ?? undefined)
    .optional(),
  visualStyle: z.enum(visualStyles).optional().catch(undefined),
})

function getStorageKey(ownerId: string) {
  return `${storageKeyPrefix}${ownerId}`
}

function parsePreferences(value: unknown): UserPreferences {
  const result = storedPreferencesSchema.safeParse(value)
  return result.success ? result.data : emptyPreferences
}

function readStoredPreferences(ownerId: string): UserPreferences {
  try {
    return parsePreferences(JSON.parse(readStorage(getStorageKey(ownerId)) ?? '{}'))
  } catch {
    return emptyPreferences
  }
}

const localChangeListeners = new Set<(ownerId: string) => void>()

/** Avisa de cada cambio hecho en esta pestaña; los que llegan del backend o de otra pestaña no cuentan. */
export function subscribeToLocalChanges(listener: (ownerId: string) => void) {
  localChangeListeners.add(listener)
  return () => {
    localChangeListeners.delete(listener)
  }
}

export function hasPendingRemoteSave(ownerId: string) {
  return readStorage(`${pendingKeyPrefix}${ownerId}`) !== null
}

export function markPendingRemoteSave(ownerId: string) {
  writeStorage(`${pendingKeyPrefix}${ownerId}`, '1')
}

export function clearPendingRemoteSave(ownerId: string) {
  removeStorage(`${pendingKeyPrefix}${ownerId}`)
}

export function applyRemotePreferences(ownerId: string, data: unknown) {
  const preferences = parsePreferences(data)
  writeStorage(getStorageKey(ownerId), JSON.stringify(preferences))

  if (preferencesStore.getSnapshot().context.ownerId === ownerId) {
    preferencesStore.trigger.load({ ownerId, preferences })
  }
}

type PreferencesEvents = {
  load: { ownerId: string | null; preferences: UserPreferences }
  update: { patch: Partial<UserPreferences> }
}

const preferencesStore = createStore<PreferencesSnapshot, PreferencesEvents, Record<string, never>>({
  context: { ownerId: null, preferences: emptyPreferences },
  on: {
    load: (_context, event) => ({ ownerId: event.ownerId, preferences: event.preferences }),
    update: (context, event) => ({ ...context, preferences: { ...context.preferences, ...event.patch } }),
  },
})

function update(patch: Partial<UserPreferences>) {
  const { ownerId, preferences } = preferencesStore.getSnapshot().context
  if (!ownerId || JSON.stringify({ ...preferences, ...patch }) === JSON.stringify(preferences)) return

  preferencesStore.trigger.update({ patch })
  writeStorage(getStorageKey(ownerId), JSON.stringify(preferencesStore.getSnapshot().context.preferences))
  markPendingRemoteSave(ownerId)
  for (const listener of localChangeListeners) listener(ownerId)
}

export const preferencesActions = {
  setOwner(ownerId: string | null) {
    preferencesStore.trigger.load({ ownerId, preferences: ownerId ? readStoredPreferences(ownerId) : emptyPreferences })
  },
  setTags(path: string, tags: readonly string[]) {
    const { [path]: _previous, ...others } = preferencesStore.getSnapshot().context.preferences.tags
    const nextTags = normalizeTags(tags)
    update({ tags: nextTags.length > 0 ? { ...others, [path]: nextTags } : others })
  },
  setTableColumns(tableId: string, columns: TableColumnsPreference | null) {
    const { [tableId]: _previous, ...others } = preferencesStore.getSnapshot().context.preferences.tableColumns ?? {}
    update({ tableColumns: columns ? { ...others, [tableId]: columns } : others })
  },
  setSidebarCollapsed(sidebarCollapsed: boolean) {
    update({ sidebarCollapsed })
  },
  setTheme(theme: StoredThemePreference) {
    update({ theme })
  },
  setVisualStyle(visualStyle: VisualStyle) {
    update({ visualStyle })
  },
}

export function isPreferencesStorageKey(key: string | null, ownerId: string) {
  return key === getStorageKey(ownerId)
}

export function getPreferencesSnapshot() {
  return preferencesStore.getSnapshot().context
}

export function usePreferencesSelector<Result>(selector: (snapshot: PreferencesSnapshot) => Result) {
  return useSelector(preferencesStore, snapshot => selector(snapshot.context))
}

export function getAllTags(tags: Record<string, string[]>) {
  const unique = new Map<string, string>()

  for (const tag of Object.values(tags).flat()) {
    if (!unique.has(tag.toLowerCase())) unique.set(tag.toLowerCase(), tag)
  }

  return [...unique.values()].sort((left, right) => left.localeCompare(right, 'es'))
}
