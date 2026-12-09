import { getFormGridSpanClassName } from '../../../shared/ui/form/form-grid-span'

// Los anchos de los campos se basan en el ancho del contenedor del formulario (container queries), no en el
// viewport: así el mismo formulario se adapta dentro de una página, un panel o un modal.

export const layoutTiers = ['base', 'md', 'lg'] as const

export type LayoutTier = (typeof layoutTiers)[number]

export type FieldSpan = {
  base: number
  lg?: number
  md?: number
}

export const layoutTierMeta: Record<LayoutTier, { description: string; label: string; previewWidth: number }> = {
  base: { description: 'Menos de 576 px: móvil y modales estrechos.', label: 'Compacto', previewWidth: 400 },
  md: { description: 'Desde 576 px: tablet y paneles.', label: 'Medio', previewWidth: 720 },
  lg: { description: 'Desde 896 px: escritorio.', label: 'Amplio', previewWidth: 1040 },
}

export function resolveSpan(span: FieldSpan, tier: LayoutTier) {
  if (tier === 'base') return span.base
  if (tier === 'md') return span.md ?? span.base
  return span.lg ?? span.md ?? span.base
}

export function getPreviousTier(tier: LayoutTier): LayoutTier | null {
  const index = layoutTiers.indexOf(tier)
  return index > 0 ? layoutTiers[index - 1] : null
}

export function getSpanClassName(span: FieldSpan) {
  return getFormGridSpanClassName(span)
}

export const fullWidthClassName = getFormGridSpanClassName({ base: 12 })
