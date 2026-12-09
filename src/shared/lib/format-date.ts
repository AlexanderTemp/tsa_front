const dateFormat = new Intl.DateTimeFormat('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' })
const dateTimeFormat = new Intl.DateTimeFormat('es-BO', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

// `new Date('2026-04-14')` se interpreta en UTC y en Bolivia mostraría el día anterior.
function parseDate(value: string | Date) {
  if (value instanceof Date) {
    return value
  }

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  return dateOnly ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])) : new Date(value)
}

export function formatDate(value: string | Date | null | undefined, options: { withTime?: boolean } = {}) {
  if (value === null || value === undefined || value === '') {
    return null
  }

  const date = parseDate(value)
  if (Number.isNaN(date.getTime())) {
    return String(value)
  }

  return (options.withTime ? dateTimeFormat : dateFormat).format(date)
}
