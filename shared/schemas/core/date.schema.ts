import type { DateValue, Time } from '@internationalized/date'
import { z } from 'zod'

type DateParts = Pick<DateValue, 'day' | 'month' | 'year'>

function isDateParts(value: unknown): value is DateParts {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const { day, month, year } = value as Record<string, unknown>
  return Number.isInteger(day) && Number.isInteger(month) && Number.isInteger(year)
}

/** En el servidor el `DateValue` llega como objeto plano tras la serialización JSON: se comprueban año, mes y día, no la instancia. */
export const dateValueSchema = z.custom<DateValue>(isDateParts, 'Ingresa una fecha válida.')

export function toIsoDate({ day, month, year }: DateParts) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export const dateRangeValueSchema = z
  .object({ end: dateValueSchema, start: dateValueSchema })
  .refine(range => toIsoDate(range.start) <= toIsoDate(range.end), 'La fecha de inicio debe ser igual o anterior a la de fin.')

type TimeParts = Pick<Time, 'hour' | 'minute'>

function isTimeParts(value: unknown): value is TimeParts {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const { hour, minute } = value as Record<string, unknown>
  return Number.isInteger(hour) && Number.isInteger(minute)
}

/** En el servidor el `Time` llega como objeto plano tras la serialización JSON: se comprueban sus campos, no la instancia. */
export const timeValueSchema = z.custom<Time>(isTimeParts, 'Ingresa una hora válida.')

export function toIsoTime({ hour, minute }: TimeParts) {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}
