import { ToggleButton, ToggleButtonGroup } from '@heroui/react'
import { useEffect, useState } from 'react'
import { type LayoutTier, layoutTierMeta, layoutTiers } from '../core/layout'
import { builderActions, useBuilderSelector } from '../state/form-builder.store'
import { DevIcon } from './dev-icon'

/** Tamaño de contenedor que resolvería CSS para un ancho dado; replica los umbrales `@xl` y `@4xl`. */
export function getTierForWidth(width: number): LayoutTier {
  if (width >= 896) return 'lg'
  if (width >= 576) return 'md'
  return 'base'
}

export function useElementWidth(element: HTMLElement | null) {
  const [width, setWidth] = useState(0)

  useEffect(() => {
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  return width
}

export function TierBar({ note }: { note?: string | null }) {
  const tier = useBuilderSelector(context => context.tier)

  return (
    <div className="sticky top-0 z-20 -mx-3 mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-separator bg-background/90 px-3 py-2 backdrop-blur sm:-mx-6 sm:px-6 md:-mx-8 md:px-8">
      <ToggleButtonGroup
        aria-label="Tamaño del contenedor"
        disallowEmptySelection
        onSelectionChange={keys => {
          const [key] = [...keys]
          if (key) builderActions.setTier(key as LayoutTier)
        }}
        selectedKeys={[tier]}
        selectionMode="single"
        size="sm"
      >
        {layoutTiers.map((current, index) => (
          <ToggleButton aria-label={layoutTierMeta[current].label} id={current} key={current}>
            {index > 0 ? <ToggleButtonGroup.Separator /> : null}
            <DevIcon name={`tier:${current}`} size={15} />
            <span className="hidden sm:inline">{layoutTierMeta[current].label}</span>
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <span className="text-[12px] text-muted">{note ?? layoutTierMeta[tier].description}</span>
    </div>
  )
}
