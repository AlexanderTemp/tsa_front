import { appIcons } from '../../src/shared/ui/icon/catalog'

type IconNode = {
  readonly [key: string]: string | IconNode
}

export function resolveAppIconAccessor(rawValue: string) {
  const normalizedPath = rawValue.trim().replace(/^appIcons\./, '')
  const segments = normalizedPath.split('.').filter(Boolean)

  if (segments.length === 0) {
    throw new Error('El icono no puede estar vacío.')
  }

  let currentValue: string | IconNode = appIcons

  for (const segment of segments) {
    if (typeof currentValue === 'string' || !(segment in currentValue)) {
      throw new Error(`El icono "${rawValue}" no existe en appIcons.`)
    }

    currentValue = currentValue[segment]
  }

  if (typeof currentValue !== 'string') {
    throw new Error(`El valor "${rawValue}" apunta a un grupo de iconos, no a un icono final.`)
  }

  return {
    accessor: `appIcons.${segments.join('.')}`,
    iconName: currentValue,
    path: segments.join('.'),
  }
}
