const lowercaseParticles = new Set(['de', 'del', 'la', 'las', 'los', 'y'])

export function formatPersonName(value?: string | null) {
  if (!value) {
    return ''
  }

  return value
    .toLocaleLowerCase('es')
    .split(/\s+/)
    .filter(Boolean)
    .map((part, index) => (index > 0 && lowercaseParticles.has(part) ? part : part.charAt(0).toLocaleUpperCase('es') + part.slice(1)))
    .join(' ')
}

export function getPersonInitials(firstName?: string | null, lastName?: string | null) {
  const initials = `${firstName?.trim().charAt(0) ?? ''}${lastName?.trim().charAt(0) ?? ''}`
  return initials.toLocaleUpperCase('es') || 'U'
}
