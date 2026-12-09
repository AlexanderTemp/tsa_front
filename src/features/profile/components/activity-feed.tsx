import { Button, Chip, ListLayout, Spinner, Virtualizer } from '@heroui/react'
import type { ActivityEvent, ActivityPage } from '@shared/schemas/auth/activity.schema'
import { GridList, GridListHeader, GridListItem, GridListLoadMoreItem, GridListSection } from 'react-aria-components'
import useSWRInfinite from 'swr/infinite'
import { useAuthSelector } from '@/shared/stores/auth.store'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { IconTile } from '@/shared/ui/icon-tile'
import { SectionCard } from '@/shared/ui/section-card'
import { UserAvatar } from '@/shared/ui/user-avatar'
import { getActivityKey } from '../lib/activity-cache'
import {
  type ActivityEntry,
  describeActivity,
  describeDevice,
  formatActivityTime,
  getActivityDayLabel,
  getActivityPersonName,
} from '../lib/activity-format'
import { loadActivityAction } from '../lib/profile.actions'

function useActivity() {
  return useSWRInfinite(
    getActivityKey,
    async ([, page]: [string, number]) => {
      const result = await loadActivityAction({ page })
      if (result.status === 'error') throw new Error(result.message)
      return result.data
    },
    { revalidateFirstPage: false }
  )
}

/** Agrupa por día sin repetir eventos: una página puede traer uno ya mostrado si llegó actividad nueva entre cargas. */
function groupByDay(pages: ActivityPage[]) {
  const seen = new Set<string>()
  const groups: Array<{ label: string; events: ActivityEvent[] }> = []

  for (const event of pages.flatMap(page => page.items)) {
    if (seen.has(event.id)) continue
    seen.add(event.id)
    const label = getActivityDayLabel(new Date(event.occurredAt))
    const group = groups.at(-1)
    if (group?.label === label) group.events.push(event)
    else groups.push({ label, events: [event] })
  }

  return groups
}

function ActivityItem({ entry, event, isLast }: { entry: ActivityEntry; event: ActivityEvent; isLast: boolean }) {
  const occurredAt = new Date(event.occurredAt)
  const meta = [formatActivityTime(occurredAt), describeDevice(event.userAgent)].filter(Boolean).join(' · ')

  return (
    <div className="relative flex gap-3 pb-5">
      {isLast ? null : <span aria-hidden="true" className="absolute top-10 bottom-1 left-4 w-px bg-default" />}
      {entry.author ? (
        <UserAvatar size="sm" user={{ ...entry.author, hasPhoto: false, photoUpdatedAt: null }} />
      ) : (
        <IconTile icon={entry.icon} size="sm" tone={entry.tone} />
      )}
      <div className="min-w-0 flex-1 pt-1.5">
        <p className="text-sm text-foreground">
          {entry.author ? <strong className="font-semibold">{getActivityPersonName(entry.author)} </strong> : null}
          {entry.text}
        </p>
        {entry.detail ? <p className="mt-0.5 text-sm text-muted">{entry.detail}</p> : null}
        <p className="mt-1 text-xs text-muted">
          <time dateTime={event.occurredAt} title={occurredAt.toLocaleString('es-BO')}>
            {meta}
          </time>
        </p>
      </div>
    </div>
  )
}

export function ActivityFeed() {
  const userId = useAuthSelector(snapshot => snapshot.user?.id ?? '')
  const roles = useAuthSelector(snapshot => snapshot.user?.roles)
  const { data, error, isLoading, isValidating, mutate, setSize, size } = useActivity()
  const roleNames = new Map(roles?.map(role => [role.code, role.name]))
  const lastPage = data?.at(-1)
  const hasMore = lastPage ? lastPage.page < lastPage.pageCount : false
  const isLoadingMore = isValidating && size > (data?.length ?? 0)
  const groups = data ? groupByDay(data) : []
  // React Aria puede llamar a onLoadMore otra vez mientras la página anterior sigue cargando.
  const loadMore = () => {
    if (hasMore && !isValidating && size === data?.length) setSize(size + 1)
  }

  return (
    <SectionCard
      aside={
        data?.[0] ? (
          <Chip size="sm" variant="secondary">
            {data[0].total}
          </Chip>
        ) : null
      }
      description="Lo que hiciste en la aplicación y los cambios que otras personas hicieron en tu cuenta."
      title="Actividad"
    >
      {error && !data ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center text-sm" role="alert">
          <span className="text-danger">{error.message}</span>
          <Button onPress={() => mutate()} size="sm" variant="secondary">
            <AppIcon icon={appIcons.action.refresh} size={16} />
            Reintentar
          </Button>
        </div>
      ) : isLoading ? (
        <p className="flex items-center justify-center gap-2 py-6 text-sm text-muted">
          <Spinner color="current" size="sm" />
          Cargando la actividad
        </p>
      ) : groups.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">Todavía no hay actividad registrada.</p>
      ) : (
        <div className="flex flex-col gap-3">
          <Virtualizer layout={ListLayout} layoutOptions={{ estimatedHeadingHeight: 36, estimatedRowHeight: 76, loaderHeight: 40 }}>
            <GridList aria-label="Actividad" className="max-h-128 overflow-y-auto overscroll-contain outline-none">
              {groups.map(group => (
                <GridListSection id={group.label} key={group.label}>
                  <GridListHeader className="pb-3 text-xs font-medium text-muted">{group.label}</GridListHeader>
                  {group.events.map((event, index) => {
                    const entry = describeActivity(event, { roleNames, userId })
                    return (
                      <GridListItem
                        className="rounded-(--radius) outline-none data-focus-visible:ring-2 data-focus-visible:ring-focus"
                        id={event.id}
                        key={event.id}
                        textValue={entry.text}
                      >
                        <ActivityItem entry={entry} event={event} isLast={index === group.events.length - 1} />
                      </GridListItem>
                    )
                  })}
                </GridListSection>
              ))}
              {hasMore && !error ? (
                <GridListLoadMoreItem className="flex items-center justify-center py-2" isLoading={isLoadingMore} onLoadMore={loadMore}>
                  <Spinner color="current" size="sm" />
                </GridListLoadMoreItem>
              ) : null}
            </GridList>
          </Virtualizer>
          {error ? (
            <div className="flex flex-col items-center gap-2 text-center text-sm" role="alert">
              <span className="text-danger">{error.message}</span>
              <Button onPress={() => mutate()} size="sm" variant="secondary">
                <AppIcon icon={appIcons.action.refresh} size={16} />
                Reintentar
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </SectionCard>
  )
}
