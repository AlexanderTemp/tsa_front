import { HeadbarSearchButton, HeadbarSidebarToggle, HeadbarThemeMenu, HeadbarUserMenu } from './headbar-actions'
import { HeadbarNotifications } from './headbar-notifications'
import { ShellBreadcrumb } from './shell-breadcrumb'

type AppHeadbarProps = {
  categoryLabel?: string
  currentTitle: string
}

export function AppHeadbar({ categoryLabel, currentTitle }: AppHeadbarProps) {
  return (
    <header className="app-headbar relative z-20 h-14 shrink-0 border-b">
      <div className="flex h-full items-center gap-2 px-3 sm:px-4">
        <HeadbarSidebarToggle />
        <ShellBreadcrumb items={[{ label: categoryLabel || '' }, { label: currentTitle }]} />

        <div className="flex shrink-0 items-center gap-1">
          <HeadbarSearchButton className="lg:hidden" />
          <HeadbarThemeMenu />
          <HeadbarNotifications />
          <HeadbarUserMenu />
        </div>
      </div>
    </header>
  )
}
