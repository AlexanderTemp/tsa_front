import type { TableColumnsPreference } from '@/shared/stores/preferences.store'

export function resolveTableColumns(
  ids: readonly string[],
  preference: TableColumnsPreference | undefined,
  lockedIds: ReadonlySet<string>
) {
  const known = new Set(ids)
  const order = [...new Set([...(preference?.order ?? []).filter(id => known.has(id)), ...ids])]
  const hidden = new Set((preference?.hidden ?? []).filter(id => known.has(id) && !lockedIds.has(id)))
  return { order, hidden }
}

export function moveColumns(order: readonly string[], keys: readonly string[], targetId: string, position: 'before' | 'after') {
  const moving = new Set(keys)
  if (moving.has(targetId)) return [...order]
  const rest = order.filter(id => !moving.has(id))
  const index = rest.indexOf(targetId) + (position === 'after' ? 1 : 0)
  return [...rest.slice(0, index), ...order.filter(id => moving.has(id)), ...rest.slice(index)]
}
