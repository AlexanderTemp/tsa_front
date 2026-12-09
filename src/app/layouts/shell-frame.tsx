import { Button, Typography } from '@heroui/react'
import type { ComponentProps, ReactNode } from 'react'
import { useMatches, useNavigate } from 'react-router-dom'
import type { FeatureRouteHandle, RouteLayout, ShellPanelActionItem, ShellPanelConfig } from '@/app/router/feature-manifest'
import { useMediaQuery } from '@/shared/hooks/use-media-query'
import { navigationActions, useNavigationSelector } from '@/shared/stores/navigation.store'
import { mainContentId } from '@/shared/ui/a11y/skip-link'
import AppIcon from '@/shared/ui/icon/app-icon'
import { AppSearch } from '@/shared/ui/search/app-search'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'
import { AppUserMenu } from './app-user-menu'
import { TraditionalSidebar } from './traditional-sidebar'

export type ResolvedShellPanel = {
  actionItems: ShellPanelActionItem[]
  actions?: ShellPanelConfig['actions']
  content?: ShellPanelConfig['content']
  description?: ShellPanelConfig['description']
  eyebrow?: string
  meta?: ShellPanelConfig['meta']
  title?: ShellPanelConfig['title']
}

export function useRouteLayout(): RouteLayout {
  const matches = useMatches()
  const page = matches.findLast(match => (match.handle as FeatureRouteHandle | undefined)?.title)
  return (page?.handle as FeatureRouteHandle | undefined)?.layout ?? 'contained'
}

/** Un id repetido por error no debe compartir key: React dejaría botones huérfanos que se acumulan al navegar. */
function withUniqueKeys(actions: ShellPanelActionItem[]) {
  const occurrences = new Map<string, number>()

  return actions.map(action => {
    const occurrence = occurrences.get(action.id) ?? 0
    occurrences.set(action.id, occurrence + 1)
    return { action, key: occurrence === 0 ? action.id : `${action.id}#${occurrence}` }
  })
}

function runShellPanelActionItem(action: ShellPanelActionItem, navigate: (to: string) => void) {
  if (action.onPress) {
    action.onPress()
    return
  }

  if (action.to) {
    navigate(action.to)
  }
}

function ShellPageHeaderAction({ action, onAction }: { action: ShellPanelActionItem; onAction: (action: ShellPanelActionItem) => void }) {
  const button = (
    <Button onPress={() => onAction(action)} size="sm" variant="outline">
      <AppIcon icon={action.icon} size={16} />
      {action.label}
    </Button>
  )

  if (!action.description) {
    return button
  }

  return (
    <AppTooltip content={action.description} contentClassName="max-w-65" delay={400} placement="bottom">
      {button}
    </AppTooltip>
  )
}

function ShellPageHeader({ onAction, panel }: { onAction: (action: ShellPanelActionItem) => void; panel: ResolvedShellPanel }) {
  const hasActions = Boolean(panel.actions) || panel.actionItems.length > 0

  return (
    <header className="page-header mb-6 flex flex-col gap-4 md:mb-8 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
      <div className="min-w-0 flex-1">
        {panel.eyebrow ? <p className="sr-only">{panel.eyebrow}</p> : null}
        {panel.title || panel.meta ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {panel.title ? (
              <Typography.Heading className="page-header__title" level={1}>
                {panel.title}
              </Typography.Heading>
            ) : null}
            {typeof panel.meta === 'string' ? (
              <span className="inline-flex h-6 items-center rounded-full border border-border px-2.5 text-[11.5px] font-medium text-muted">
                {panel.meta}
              </span>
            ) : (
              panel.meta
            )}
          </div>
        ) : null}
        {panel.description ? <div className="page-header__description mt-1 max-w-[70ch]">{panel.description}</div> : null}
        {panel.content ? <div className={panel.title || panel.description ? 'mt-4' : ''}>{panel.content}</div> : null}
      </div>

      {hasActions ? (
        <div className="flex flex-wrap items-center gap-2 lg:max-w-[50%] lg:justify-end">
          {withUniqueKeys(panel.actionItems).map(({ action, key }) => (
            <ShellPageHeaderAction action={action} key={key} onAction={onAction} />
          ))}
          {panel.actions}
        </div>
      ) : null}
    </header>
  )
}

type ShellFrameProps = {
  activeItemId?: string
  categories: ComponentProps<typeof TraditionalSidebar>['categories']
  children: ReactNode
  headbar: ReactNode
  layout?: RouteLayout
  panel: ResolvedShellPanel | null
}

export function ShellFrame({ activeItemId, categories, children, headbar, layout = 'contained', panel }: ShellFrameProps) {
  const navigate = useNavigate()
  const isMobileOpen = useNavigationSelector(snapshot => snapshot.isMobileOpen)
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const isFullLayout = layout === 'full'
  const handleAction = (action: ShellPanelActionItem) => runShellPanelActionItem(action, navigate)
  const mobileBackdrop = (
    <button
      aria-hidden={!isMobileOpen}
      className={`fixed inset-0 z-30 bg-black/60 transition-opacity duration-300 ease-out-quint motion-reduce:transition-none lg:hidden ${
        isMobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
      onClick={() => navigationActions.closeMobile()}
      tabIndex={-1}
      type="button"
    />
  )

  return (
    <div className="app-shell h-dvh w-full overflow-hidden">
      <div className="flex h-full w-full overflow-hidden">
        {mobileBackdrop}

        <TraditionalSidebar
          activeItemId={activeItemId}
          autoCollapseWhenCompact
          categories={categories}
          isMobileOpen={isMobileOpen}
          renderFooter={({ isCollapsed }) => <AppUserMenu isCollapsed={isCollapsed} variant="sidebar" />}
        />

        <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden lg:py-2 lg:pr-2" inert={isMobileOpen && !isDesktop}>
          <div className="app-panel flex min-h-0 flex-1 flex-col overflow-hidden">
            {headbar}

            <main
              className={`relative min-w-0 flex-1 overflow-y-auto ${isFullLayout ? 'flex flex-col' : 'px-4 pb-8 pt-5 sm:px-6 md:pt-7 xl:px-8'}`}
              id={mainContentId}
              tabIndex={-1}
            >
              {isFullLayout ? (
                <>
                  {panel ? <ShellPageHeader onAction={handleAction} panel={panel} /> : null}
                  {children}
                </>
              ) : (
                <div className="mx-auto w-full max-w-[1600px]">
                  {panel ? <ShellPageHeader onAction={handleAction} panel={panel} /> : null}
                  {children}
                </div>
              )}
            </main>
          </div>

          <AppSearch />
        </div>
      </div>
    </div>
  )
}
