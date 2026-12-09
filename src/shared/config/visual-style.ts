import { readStorage } from '@/shared/lib/browser-storage'

export const visualStyleStorageKey = 'app_visual_style_v1'

export const visualStyles = ['relieve', 'minimal', 'precision', 'escenario', 'galeria', 'terminal', 'comunidad', 'estudio'] as const

export type VisualStyle = (typeof visualStyles)[number]

export const defaultVisualStyle: VisualStyle = 'escenario'

export type StoredVisualStylePreference = {
  style: VisualStyle
}

export const visualStyleMeta: Record<VisualStyle, { label: string; description: string }> = {
  relieve: {
    label: 'Relieve',
    description: 'Superficies con profundidad, sombras marcadas y acentos con brillo sobre degradados del tema.',
  },
  minimal: {
    label: 'Minimal',
    description: 'Superficies planas separadas por bordes finos y neutros teñidos por el color del tema.',
  },
  precision: {
    label: 'Precisión',
    description: 'Inspirado en Vercel: grises de Geist, bordes finos, Geist con etiquetas monoespaciadas y botón primario en tinta.',
  },
  escenario: {
    label: 'Escenario',
    description: 'Inspirado en Framer: lienzo negro, superficies rellenas sin borde, botones de píldora y titulares grandes y compactos.',
  },
  galeria: {
    label: 'Galería',
    description:
      'Inspirado en Apple: fuente del sistema, título grande, botones de píldora y el color del tema en botones, selección y menús.',
  },
  terminal: {
    label: 'Terminal',
    description: 'Inspirado en OpenCode: todo en monoespaciada, marcadores [-] y [+], estados entre corchetes y ninguna sombra.',
  },
  comunidad: {
    label: 'Comunidad',
    description: 'Inspirado en Discord: sus grises, categorías en mayúsculas, panel de usuario y menús casi negros con el color del tema.',
  },
  estudio: {
    label: 'Estudio',
    description:
      'Inspirado en VS Code: sus grises, paneles separados por líneas, esquinas casi rectas, explorador compacto y pestañas de editor.',
  },
}

function isVisualStyle(value: unknown): value is VisualStyle {
  return typeof value === 'string' && (visualStyles as readonly string[]).includes(value)
}

export function readDeviceVisualStyle(): VisualStyle {
  try {
    const stored = JSON.parse(readStorage(visualStyleStorageKey) ?? 'null') as Partial<StoredVisualStylePreference> | null
    return isVisualStyle(stored?.style) ? stored.style : defaultVisualStyle
  } catch {
    return defaultVisualStyle
  }
}
