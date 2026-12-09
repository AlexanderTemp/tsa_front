import { ToggleButton, ToggleButtonGroup, Typography } from '@heroui/react'
import type { CSSProperties } from 'react'
import {
  getThemeFamily,
  getThemeMode,
  type ResolvedAppTheme,
  type ThemeFamily,
  type ThemeMode,
  type ThemeModePreference,
  themeFamilies,
} from '@/shared/config/theme'
import { useAppTheme } from '@/shared/hooks/use-app-theme'
import AppIcon from '@/shared/ui/icon/app-icon'
import { themeModeOptions } from '@/shared/ui/theme/theme-mode-menu'

type ThemePreviewStyle = CSSProperties &
  Record<
    | '--theme-preview-accent'
    | '--theme-preview-active'
    | '--theme-preview-bg'
    | '--theme-preview-border'
    | '--theme-preview-card'
    | '--theme-preview-headbar'
    | '--theme-preview-muted'
    | '--theme-preview-rail'
    | '--theme-preview-secondary'
    | '--theme-preview-soft'
    | '--theme-preview-text',
    string
  >

function getThemePreviewStyle(theme: ResolvedAppTheme): ThemePreviewStyle {
  const mode = getThemeMode(theme)
  const accents = getThemeFamily(theme).preview[mode]

  if (mode === 'light') {
    return {
      '--theme-preview-accent': accents.accent,
      '--theme-preview-active': `${accents.accent}22`,
      '--theme-preview-bg': '#eff1f5',
      '--theme-preview-border': 'rgba(17, 19, 24, 0.12)',
      '--theme-preview-card': '#fbfcfd',
      '--theme-preview-headbar': 'rgba(255, 255, 255, 0.9)',
      '--theme-preview-muted': '#747b87',
      '--theme-preview-rail': '#111722',
      '--theme-preview-secondary': accents.secondary,
      '--theme-preview-soft': '#e2e6ec',
      '--theme-preview-text': '#161a22',
    }
  }

  return {
    '--theme-preview-accent': accents.accent,
    '--theme-preview-active': `${accents.accent}30`,
    '--theme-preview-bg': '#0d1018',
    '--theme-preview-border': 'rgba(255, 255, 255, 0.11)',
    '--theme-preview-card': '#171923',
    '--theme-preview-headbar': 'rgba(18, 21, 31, 0.92)',
    '--theme-preview-muted': '#949ba8',
    '--theme-preview-rail': '#080b12',
    '--theme-preview-secondary': accents.secondary,
    '--theme-preview-soft': '#202330',
    '--theme-preview-text': '#f1f3f7',
  }
}

function ThemeInterfacePreview({ theme }: { theme: ResolvedAppTheme }) {
  return (
    <div
      aria-hidden="true"
      className="relative h-full w-full overflow-hidden rounded-xl border border-(--theme-preview-border) bg-(--theme-preview-bg) shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
      style={getThemePreviewStyle(theme)}
    >
      <div className="absolute inset-0 flex">
        <div className="flex w-[19%] flex-col items-center gap-2 overflow-hidden border-r border-(--theme-preview-border) bg-(--theme-preview-rail) p-2">
          <div className="h-4 w-4 rounded-sm bg-(--theme-preview-accent)" />
          <div className="mt-2 h-5 w-5 rounded-md border border-(--theme-preview-border) bg-(--theme-preview-active)" />
          <div className="h-5 w-5 rounded-md border border-transparent bg-(--theme-preview-soft) opacity-55" />
          <div className="mt-auto h-1 w-7 max-w-full rounded-full bg-(--theme-preview-muted) opacity-25" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-[23%] min-w-0 items-center gap-2 overflow-hidden border-b border-(--theme-preview-border) bg-(--theme-preview-headbar) px-3">
            <div className="h-1.5 w-14 max-w-[42%] shrink rounded-full bg-(--theme-preview-text) opacity-75" />
            <div className="ml-auto h-5 w-5 rounded-full border border-(--theme-preview-border) bg-(--theme-preview-card)" />
            <div className="h-5 w-5 rounded-full bg-(--theme-preview-accent) opacity-65" />
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-[28%_1fr]">
            <div className="overflow-hidden border-r border-(--theme-preview-border) bg-(--theme-preview-card)/85 p-2">
              <div className="h-2 w-10 max-w-full rounded-full bg-(--theme-preview-text) opacity-85" />
              <div className="mt-3 space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-(--theme-preview-muted) opacity-42" />
                <div className="h-1.5 w-4/5 rounded-full bg-(--theme-preview-muted) opacity-32" />
                <div className="h-1.5 w-3/5 rounded-full bg-(--theme-preview-muted) opacity-26" />
              </div>
              <div className="mt-4 h-px w-full bg-(--theme-preview-border)" />
              <div className="mt-2 h-0.5 w-5 rounded-full bg-(--theme-preview-accent)" />
            </div>

            <div className="grid min-h-0 grid-cols-2 gap-1.5 overflow-hidden p-2">
              <div className="overflow-hidden rounded-lg border border-(--theme-preview-border) bg-(--theme-preview-card) p-1.5">
                <div className="h-2 w-9 max-w-full rounded-full bg-(--theme-preview-text) opacity-85" />
                <div className="mt-5 flex h-8 items-end gap-1">
                  <div className="w-full rounded-t-sm bg-(--theme-preview-accent) opacity-35" style={{ height: '42%' }} />
                  <div className="w-full rounded-t-sm bg-(--theme-preview-accent) opacity-75" style={{ height: '78%' }} />
                  <div className="w-full rounded-t-sm bg-(--theme-preview-secondary) opacity-55" style={{ height: '58%' }} />
                  <div className="w-full rounded-t-sm bg-(--theme-preview-accent) opacity-95" style={{ height: '92%' }} />
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-(--theme-preview-border) bg-(--theme-preview-card) p-1.5">
                <div className="h-2 w-8 max-w-full rounded-full bg-(--theme-preview-text) opacity-75" />
                <div className="mt-3 space-y-1.5">
                  <div className="h-1.5 w-full rounded-full bg-(--theme-preview-muted) opacity-42" />
                  <div className="h-1.5 w-4/5 rounded-full bg-(--theme-preview-muted) opacity-32" />
                  <div className="h-5 w-full rounded-md border border-(--theme-preview-border) bg-(--theme-preview-active)" />
                </div>
              </div>

              <div className="col-span-2 overflow-hidden rounded-lg border border-(--theme-preview-border) bg-(--theme-preview-card) p-1.5">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 rounded-md bg-(--theme-preview-active)" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="h-1.5 w-2/3 rounded-full bg-(--theme-preview-text) opacity-75" />
                    <div className="h-1.5 w-full rounded-full bg-(--theme-preview-muted) opacity-28" />
                  </div>
                  <div className="h-4 w-8 shrink-0 rounded-full bg-(--theme-preview-accent) opacity-85" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function SystemThemeInterfacePreview({ darkTheme, lightTheme }: { darkTheme: ResolvedAppTheme; lightTheme: ResolvedAppTheme }) {
  return (
    <div aria-hidden="true" className="relative h-full w-full overflow-hidden rounded-xl">
      <div className="absolute inset-0" style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}>
        <ThemeInterfacePreview theme={lightTheme} />
      </div>
      <div className="absolute inset-0" style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}>
        <ThemeInterfacePreview theme={darkTheme} />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom_right,transparent_49.7%,var(--border)_50%,transparent_50.3%)] opacity-70" />
    </div>
  )
}

function FamilySwatch({ family, mode }: { family: ThemeFamily; mode: ThemeMode }) {
  const colors = family.preview[mode]

  return (
    <span aria-hidden className="flex -space-x-1">
      <span className="size-3.5 rounded-full ring-2 ring-content1" style={{ backgroundColor: colors.accent }} />
      <span className="size-3.5 rounded-full ring-2 ring-content1" style={{ backgroundColor: colors.secondary }} />
    </span>
  )
}

function themeFor(family: ThemeFamily, mode: ThemeMode) {
  return mode === 'dark' ? family.dark : family.light
}

export function ThemeSelector() {
  const { changeTheme, getThemePair, resolvedTheme, setThemeMode, theme, themeMode } = useAppTheme()
  const activeFamily = getThemeFamily(resolvedTheme)
  const resolvedMode = getThemeMode(resolvedTheme)
  const [systemLightTheme, systemDarkTheme] = getThemePair('system')

  const selectFamily = (familyId: string) => {
    const family = themeFamilies.find(item => item.id === familyId)
    if (!family) {
      return
    }

    changeTheme(themeFor(family, resolvedMode))

    // En modo sistema se conserva la preferencia; la familia queda como último tema elegido.
    if (theme === 'system') {
      changeTheme('system')
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)] lg:items-start">
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Typography.Paragraph size="sm" weight="medium">
            Modo
          </Typography.Paragraph>
          <ToggleButtonGroup
            aria-label="Modo de color"
            disallowEmptySelection
            onSelectionChange={keys => {
              const [key] = [...keys]
              if (key) {
                setThemeMode(key as ThemeModePreference)
              }
            }}
            selectedKeys={[themeMode]}
            selectionMode="single"
            size="sm"
          >
            {themeModeOptions.map((option, index) => (
              <ToggleButton id={option.id} key={option.id}>
                {index > 0 ? <ToggleButtonGroup.Separator /> : null}
                <AppIcon icon={option.icon} size={15} />
                {option.label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          {theme === 'system' ? (
            <Typography.Paragraph color="muted" size="xs">
              Sigue la preferencia del sistema operativo. Ahora se muestra en modo {resolvedMode === 'dark' ? 'oscuro' : 'claro'}.
            </Typography.Paragraph>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Typography.Paragraph size="sm" weight="medium">
            Color
          </Typography.Paragraph>
          <ToggleButtonGroup
            aria-label="Familia de color"
            className="grid w-full grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2"
            disallowEmptySelection
            isDetached
            onSelectionChange={keys => {
              const [key] = [...keys]
              if (key) {
                selectFamily(String(key))
              }
            }}
            selectedKeys={[activeFamily.id]}
            selectionMode="single"
          >
            {themeFamilies.map(family => (
              <ToggleButton className="h-10 w-full justify-start gap-2.5 px-3" id={family.id} key={family.id}>
                <FamilySwatch family={family} mode={resolvedMode} />
                <span className="truncate text-sm">{family.label}</span>
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Typography.Paragraph size="sm" weight="medium">
          Vista previa
        </Typography.Paragraph>
        <div className="aspect-16/10 overflow-hidden rounded-(--radius) border border-default/45 bg-background/55 p-1">
          {theme === 'system' ? (
            <SystemThemeInterfacePreview darkTheme={systemDarkTheme} lightTheme={systemLightTheme} />
          ) : (
            <ThemeInterfacePreview theme={resolvedTheme} />
          )}
        </div>
      </div>
    </div>
  )
}
