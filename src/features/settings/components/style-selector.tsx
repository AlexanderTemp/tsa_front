import { Card, Chip } from '@heroui/react'
import type { CSSProperties } from 'react'
import { type VisualStyle, visualStyleMeta, visualStyles } from '@/shared/config/visual-style'
import { useAppTheme } from '@/shared/hooks/use-app-theme'
import { useVisualStyle } from '@/shared/hooks/use-visual-style'
import { PressableCard } from '@/shared/ui/pressable/pressable-card'

const cardStyle: CSSProperties = {
  background: 'var(--content1)',
  borderColor: 'var(--card-border)',
  borderRadius: 'calc(var(--card-radius) * 0.5)',
  boxShadow: 'var(--surface-shadow-0)',
}

/** Repite el tema del documento y fija el estilo en su raíz: los tokens del estilo se resuelven solo dentro de la vista previa. */
function StylePreview({ style }: { style: VisualStyle }) {
  const { isDarkMode, resolvedTheme } = useAppTheme()

  return (
    <div
      aria-hidden="true"
      className={`${isDarkMode ? 'dark' : 'light'} flex size-full gap-2 overflow-hidden rounded-xl p-1.5 pl-2.5 text-foreground`}
      data-style={style}
      data-theme={resolvedTheme}
      style={{
        background: 'var(--shell-background)',
        fontFamily: 'var(--app-font-sans)',
        fontFeatureSettings: 'var(--app-font-features)',
        letterSpacing: 'var(--app-tracking)',
      }}
    >
      <div className="flex w-[18%] shrink-0 flex-col gap-1.5 pt-1">
        <div className="mb-0.5 size-2.5 rounded-sm bg-primary" />
        <div className="h-2.5 rounded-sm" style={{ background: 'color-mix(in oklab, var(--accent) 18%, transparent)' }} />
        <div className="h-1.5 w-4/5 rounded-full bg-foreground/15" />
        <div className="h-1.5 w-3/5 rounded-full bg-foreground/15" />
        <div className="h-1.5 w-2/3 rounded-full bg-foreground/15" />
      </div>

      <div
        className="flex min-w-0 flex-1 flex-col gap-2 overflow-hidden border p-2"
        style={{
          background: 'var(--panel-background)',
          borderColor: 'var(--panel-border)',
          borderRadius: 'calc(var(--panel-radius) * 0.6)',
          boxShadow: 'var(--panel-shadow)',
        }}
      >
        <span
          className="truncate text-[15px] leading-5"
          style={{ fontFamily: 'var(--heading-font)', fontWeight: 'var(--heading-weight)', letterSpacing: 'var(--heading-tracking)' }}
        >
          Resumen
        </span>
        <div className="flex gap-1.5">
          <div className="h-8 flex-1 border p-1.5" style={cardStyle}>
            <div className="h-1.5 w-3/5 rounded-full bg-foreground/20" />
          </div>
          <div className="h-8 flex-1 border p-1.5" style={cardStyle}>
            <div className="h-1.5 w-2/5 rounded-full bg-primary" />
          </div>
        </div>
        <div className="mt-auto flex items-center justify-end gap-1.5">
          <div className="h-4 w-9" style={{ background: 'var(--default)', borderRadius: 'calc(var(--button-radius) * 0.6)' }} />
          <div
            className="h-4 w-11"
            style={{ background: 'var(--primary-button, var(--accent))', borderRadius: 'calc(var(--button-radius) * 0.6)' }}
          />
        </div>
      </div>
    </div>
  )
}

export function StyleSelector() {
  const { changeStyle, style } = useVisualStyle()

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {visualStyles.map(option => {
        const isSelected = style === option
        const meta = visualStyleMeta[option]

        return (
          <PressableCard
            aria-label={`Seleccionar estilo ${meta.label}`}
            className="relative min-h-52 overflow-hidden"
            isSelected={isSelected}
            key={option}
            onPress={() => changeStyle(option)}
            variant="transparent"
          >
            <Card.Content className="flex h-full flex-col gap-3 p-3">
              {isSelected ? (
                <Chip className="absolute right-4 top-4 z-10 shadow-surface" size="sm" variant="secondary">
                  Activo
                </Chip>
              ) : null}

              <div className="h-30 overflow-hidden rounded-xl border border-default/45 bg-background/55 p-1">
                <StylePreview style={option} />
              </div>

              <span className="min-w-0 px-0.5">
                <span className="block truncate text-sm font-semibold text-foreground">{meta.label}</span>
                <span className="mt-1 block text-xs text-muted">{meta.description}</span>
              </span>
            </Card.Content>
          </PressableCard>
        )
      })}
    </div>
  )
}
