import { devToolsPaths } from './paths'

export function readMapReturn(value: string | null) {
  if (!value) return null
  return value === devToolsPaths.flowMap || value.startsWith(`${devToolsPaths.flowMap}?`) ? value : null
}

export function withMapReturn(path: string, params: Record<string, string>, mapUrl: string) {
  return `${path}?${new URLSearchParams({ ...params, volver: mapUrl })}`
}
