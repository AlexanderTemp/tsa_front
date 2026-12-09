import type { ThemeModePreference } from '@/shared/config/theme'
import { useAppTheme } from '@/shared/hooks/use-app-theme'
import { DropdownResponsive } from '@/shared/ui/dropdown/dropdown-responsive'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'

export const themeModeOptions: Array<{ icon: AppIconName; id: ThemeModePreference; label: string }> = [
  { id: 'light', icon: appIcons.action.themeLight, label: 'Claro' },
  { id: 'dark', icon: appIcons.action.themeDark, label: 'Oscuro' },
  { id: 'system', icon: appIcons.action.themeSystem, label: 'Sistema' },
]

type ThemeModeMenuProps = {
  className?: string
  iconSize?: number
}

export function ThemeModeMenu({ className, iconSize = 18 }: ThemeModeMenuProps) {
  const { setThemeMode, themeMode } = useAppTheme()
  const current = themeModeOptions.find(option => option.id === themeMode) ?? themeModeOptions[0]
  const label = `Modo de color: ${current.label.toLowerCase()}`

  return (
    <DropdownResponsive
      ariaLabel={label}
      desktopPlacement="bottom end"
      panelClassName="w-44 p-1.5"
      renderTrigger={() => <AppIcon icon={current.icon} size={iconSize} />}
      sections={[
        {
          key: 'mode',
          items: themeModeOptions.map(option => ({
            icon: option.icon,
            iconSize: 16,
            isSelected: option.id === themeMode,
            key: option.id,
            label: option.label,
            onPress: () => setThemeMode(option.id),
          })),
        },
      ]}
      size="sm"
      triggerClassName={className}
      triggerTooltip={label}
      triggerTooltipPlacement="bottom"
    />
  )
}
