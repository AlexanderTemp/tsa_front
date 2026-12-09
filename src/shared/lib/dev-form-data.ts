import {
  CalendarDate,
  CalendarDateTime,
  parseDate,
  parseDateTime,
  parseTime,
  parseZonedDateTime,
  Time,
  ZonedDateTime,
} from '@internationalized/date'
import { readStorage, writeStorage } from '@/shared/lib/browser-storage'

export type DevFormDataEntry = { name: string; savedAt: string; values: Record<string, unknown> }

const storagePrefix = 'dev_form_data_v1:'
const parsers = { date: parseDate, datetime: parseDateTime, time: parseTime, zoned: parseZonedDateTime }

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype
}

/** Los archivos no se pueden guardar: se omiten y el campo conserva su valor al aplicar. */
function toStored(value: unknown): unknown {
  if (value instanceof ZonedDateTime) return { $type: 'zoned', value: value.toString() }
  if (value instanceof CalendarDateTime) return { $type: 'datetime', value: value.toString() }
  if (value instanceof CalendarDate) return { $type: 'date', value: value.toString() }
  if (value instanceof Time) return { $type: 'time', value: value.toString() }
  if (value instanceof File) return undefined
  if (Array.isArray(value)) return value.some(item => item instanceof File) ? undefined : value.map(toStored)
  if (isPlainObject(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toStored(item)]))
  return value
}

function fromStored(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(fromStored)
  if (!isPlainObject(value)) return value
  const { $type, value: text } = value
  if (typeof $type === 'string' && $type in parsers && typeof text === 'string') return parsers[$type as keyof typeof parsers](text)
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fromStored(item)]))
}

export function readDevFormData(form: string): DevFormDataEntry[] {
  try {
    const entries: unknown = JSON.parse(readStorage(storagePrefix + form) ?? '[]')
    return Array.isArray(entries) ? (entries as DevFormDataEntry[]) : []
  } catch {
    return []
  }
}

function writeDevFormData(form: string, entries: DevFormDataEntry[]) {
  writeStorage(storagePrefix + form, JSON.stringify(entries))
  return entries
}

export function saveDevFormData(form: string, name: string, values: Record<string, unknown>) {
  const entry = { name, savedAt: new Date().toISOString(), values: toStored(values) as Record<string, unknown> }
  return writeDevFormData(form, [entry, ...readDevFormData(form).filter(current => current.name !== name)])
}

export function removeDevFormData(form: string, name: string) {
  return writeDevFormData(
    form,
    readDevFormData(form).filter(entry => entry.name !== name)
  )
}

export function restoreDevFormValues(entry: DevFormDataEntry) {
  return fromStored(entry.values) as Record<string, unknown>
}
