// Sin dependencias de React: también lo usan el editor de formularios y los generadores en Node.

/** Ancho de un campo en columnas de 12, por tamaño del formulario. Cada tamaño hereda el del anterior. */
export type FormGridSpan = {
  /** Menos de 576 px (móvil, modales estrechos). Por defecto, 12: todo el ancho. */
  base?: number
  /** Desde 576 px (tablet, paneles). */
  md?: number
  /** Desde 896 px (escritorio). */
  lg?: number
}

// Clases escritas completas para que Tailwind las detecte. Los tamaños son del contenedor del formulario
// (container queries), no del viewport: el mismo formulario se adapta en una página, un panel o un modal.
const spanClasses = {
  base: {
    1: 'col-span-1',
    2: 'col-span-2',
    3: 'col-span-3',
    4: 'col-span-4',
    5: 'col-span-5',
    6: 'col-span-6',
    7: 'col-span-7',
    8: 'col-span-8',
    9: 'col-span-9',
    10: 'col-span-10',
    11: 'col-span-11',
    12: 'col-span-12',
  },
  md: {
    1: '@xl:col-span-1',
    2: '@xl:col-span-2',
    3: '@xl:col-span-3',
    4: '@xl:col-span-4',
    5: '@xl:col-span-5',
    6: '@xl:col-span-6',
    7: '@xl:col-span-7',
    8: '@xl:col-span-8',
    9: '@xl:col-span-9',
    10: '@xl:col-span-10',
    11: '@xl:col-span-11',
    12: '@xl:col-span-12',
  },
  lg: {
    1: '@4xl:col-span-1',
    2: '@4xl:col-span-2',
    3: '@4xl:col-span-3',
    4: '@4xl:col-span-4',
    5: '@4xl:col-span-5',
    6: '@4xl:col-span-6',
    7: '@4xl:col-span-7',
    8: '@4xl:col-span-8',
    9: '@4xl:col-span-9',
    10: '@4xl:col-span-10',
    11: '@4xl:col-span-11',
    12: '@4xl:col-span-12',
  },
} as const satisfies Record<keyof FormGridSpan, Record<number, string>>

type Columns = keyof (typeof spanClasses)['base']

export function getFormGridSpanClassName({ base = 12, lg, md }: FormGridSpan) {
  const resolvedMd = md ?? base
  const resolvedLg = lg ?? resolvedMd
  const classes: string[] = [spanClasses.base[base as Columns]]

  if (resolvedMd !== base) classes.push(spanClasses.md[resolvedMd as Columns])
  if (resolvedLg !== resolvedMd) classes.push(spanClasses.lg[resolvedLg as Columns])

  return classes.join(' ')
}
