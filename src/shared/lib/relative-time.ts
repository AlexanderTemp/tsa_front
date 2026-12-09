const formatter = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })

const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
]

export function formatRelativeTime(timestamp: number, now = Date.now()) {
  const seconds = (timestamp - now) / 1000

  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) {
      const text = formatter.format(Math.trunc(seconds / size), unit)
      return text.charAt(0).toUpperCase() + text.slice(1)
    }
  }

  return 'Ahora'
}
