import { Button, ToggleButton, ToggleButtonGroup } from '@heroui/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatRelativeTime } from '@/shared/lib/relative-time'
import {
  type AppNotification,
  type NotificationTone,
  notificationActions,
  useNotificationSelector,
} from '@/shared/stores/notification.store'
import { DropdownResponsive } from '@/shared/ui/dropdown/dropdown-responsive'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'

type NotificationFilter = 'all' | 'unread'

const toneStyles: Record<NotificationTone, { className: string; icon: AppIconName }> = {
  info: { className: 'bg-content2 text-muted', icon: appIcons.status.info },
  success: { className: 'bg-success/12 text-success', icon: appIcons.status.success },
  warning: { className: 'bg-warning/14 text-warning', icon: appIcons.status.warning },
  danger: { className: 'bg-danger/12 text-danger', icon: appIcons.status.danger },
}

const itemMainClassName =
  'min-w-0 flex-1 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-overlay'

function useNow() {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(intervalId)
  }, [])

  return now
}

function formatUnreadLabel(count: number) {
  return count === 1 ? '1 notificación sin leer' : `${count} notificaciones sin leer`
}

function NotificationContent({ notification, now }: { notification: AppNotification; now: number }) {
  return (
    <>
      {notification.read ? null : <span className="sr-only">Sin leer: </span>}
      <span className={`block text-[13px] leading-snug ${notification.read ? 'text-foreground/80' : 'font-semibold text-foreground'}`}>
        {notification.title}
      </span>
      {notification.description ? (
        <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted">{notification.description}</span>
      ) : null}
      <time className="mt-1 block text-[11px] text-muted" dateTime={new Date(notification.createdAt).toISOString()}>
        {formatRelativeTime(notification.createdAt, now)}
      </time>
    </>
  )
}

function NotificationItem({
  notification,
  now,
  onNavigate,
}: {
  notification: AppNotification
  now: number
  onNavigate: (notification: AppNotification) => void
}) {
  const tone = toneStyles[notification.tone]
  const content = <NotificationContent notification={notification} now={now} />

  return (
    <li
      className={`group relative flex items-start gap-3 px-4 py-3 transition-colors hover:bg-foreground/5 ${
        notification.read ? '' : 'bg-accent/4'
      }`}
    >
      {notification.read ? null : <span aria-hidden="true" className="absolute top-[1.4rem] left-1.5 size-1.5 rounded-full bg-accent" />}
      <span aria-hidden="true" className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${tone.className}`}>
        <AppIcon icon={tone.icon} size={16} />
      </span>

      {notification.to ? (
        <Link className={itemMainClassName} onClick={() => onNavigate(notification)} to={notification.to}>
          {content}
        </Link>
      ) : notification.read ? (
        <div className="min-w-0 flex-1">{content}</div>
      ) : (
        <button className={itemMainClassName} onClick={() => notificationActions.setRead(notification.id)} type="button">
          {content}
        </button>
      )}

      <div className="flex shrink-0 items-center opacity-100 transition-opacity group-focus-within:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100">
        <AppTooltip content={notification.read ? 'Marcar como no leída' : 'Marcar como leída'} placement="top">
          <Button
            aria-label={`${notification.read ? 'Marcar como no leída' : 'Marcar como leída'}: ${notification.title}`}
            className="text-muted"
            isIconOnly
            onPress={() => notificationActions.setRead(notification.id, !notification.read)}
            size="sm"
            variant="ghost"
          >
            <AppIcon icon={notification.read ? appIcons.notification.markUnread : appIcons.notification.markRead} size={16} />
          </Button>
        </AppTooltip>
        <AppTooltip content="Eliminar" placement="top">
          <Button
            aria-label={`Eliminar: ${notification.title}`}
            className="text-muted hover:text-danger"
            isIconOnly
            onPress={() => notificationActions.remove(notification.id)}
            size="sm"
            variant="ghost"
          >
            <AppIcon icon={appIcons.action.remove} size={16} />
          </Button>
        </AppTooltip>
      </div>
    </li>
  )
}

function EmptyNotifications({ filter }: { filter: NotificationFilter }) {
  const isUnreadFilter = filter === 'unread'

  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-content2 text-muted">
        <AppIcon icon={isUnreadFilter ? appIcons.notification.markRead : appIcons.notification.empty} size={20} />
      </span>
      <p className="mt-3 text-sm font-medium text-foreground">{isUnreadFilter ? 'Estás al día' : 'No tienes notificaciones'}</p>
      <p className="mt-1 text-xs text-muted">
        {isUnreadFilter ? 'No hay notificaciones sin leer.' : 'Aquí aparecerán los avisos de los módulos.'}
      </p>
    </div>
  )
}

function NotificationsPanel({ onClose }: { onClose: () => void }) {
  const items = useNotificationSelector(snapshot => snapshot.items)
  const [filter, setFilter] = useState<NotificationFilter>('all')
  const [isConfirmingClear, setIsConfirmingClear] = useState(false)
  const now = useNow()
  const unreadCount = items.filter(item => !item.read).length
  const visibleItems = filter === 'unread' ? items.filter(item => !item.read) : items

  const openNotification = (notification: AppNotification) => {
    notificationActions.setRead(notification.id)
    onClose()
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-2 py-2 pr-2 pl-4">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="text-[14px] font-semibold text-foreground">Notificaciones</h2>
          {unreadCount > 0 ? (
            <span className="rounded-full bg-accent/15 px-1.5 text-[10.5px] leading-5 font-medium text-accent">{unreadCount} sin leer</span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center">
          <AppTooltip content="Marcar todas como leídas" placement="top">
            <Button
              aria-label="Marcar todas como leídas"
              className="text-muted"
              isDisabled={unreadCount === 0}
              isIconOnly
              onPress={() => notificationActions.markAllAsRead()}
              size="sm"
              variant="ghost"
            >
              <AppIcon icon={appIcons.notification.markRead} size={17} />
            </Button>
          </AppTooltip>
          <AppTooltip content="Eliminar todas" placement="top">
            <Button
              aria-label="Eliminar todas"
              className="text-muted"
              isDisabled={items.length === 0}
              isIconOnly
              onPress={() => setIsConfirmingClear(true)}
              size="sm"
              variant="ghost"
            >
              <AppIcon icon={appIcons.notification.clear} size={17} />
            </Button>
          </AppTooltip>
        </div>
      </div>

      <div className="border-b border-separator px-4 pb-3">
        {isConfirmingClear ? (
          <div className="flex items-center justify-between gap-3 rounded-(--radius) bg-danger/8 py-1.5 pr-1.5 pl-3" role="alert">
            <span className="text-xs text-foreground">
              ¿Eliminar {items.length === 1 ? 'la notificación' : `las ${items.length} notificaciones`}?
            </span>
            <div className="flex shrink-0 gap-1">
              <Button onPress={() => setIsConfirmingClear(false)} size="sm" variant="ghost">
                Cancelar
              </Button>
              <Button
                onPress={() => {
                  notificationActions.clear()
                  setIsConfirmingClear(false)
                }}
                size="sm"
                variant="danger"
              >
                Eliminar
              </Button>
            </div>
          </div>
        ) : (
          <ToggleButtonGroup
            aria-label="Filtrar notificaciones"
            className="w-full"
            disallowEmptySelection
            onSelectionChange={keys => {
              const [key] = [...keys]
              if (key) {
                setFilter(key as NotificationFilter)
              }
            }}
            selectedKeys={[filter]}
            selectionMode="single"
            size="sm"
          >
            <ToggleButton className="flex-1" id="all">
              Todas
            </ToggleButton>
            <ToggleButton className="flex-1" id="unread">
              <ToggleButtonGroup.Separator />
              No leídas{unreadCount > 0 ? ` (${unreadCount})` : ''}
            </ToggleButton>
          </ToggleButtonGroup>
        )}
      </div>

      {visibleItems.length === 0 ? (
        <EmptyNotifications filter={filter} />
      ) : (
        <ul
          aria-label={filter === 'unread' ? 'Notificaciones sin leer' : 'Todas las notificaciones'}
          className="max-h-[min(26rem,60dvh)] divide-y divide-separator overflow-y-auto"
        >
          {visibleItems.map(notification => (
            <NotificationItem key={notification.id} notification={notification} now={now} onNavigate={openNotification} />
          ))}
        </ul>
      )}
    </div>
  )
}

export function HeadbarNotifications() {
  const unreadCount = useNotificationSelector(snapshot => snapshot.items.filter(item => !item.read).length)

  return (
    <DropdownResponsive
      ariaLabel={unreadCount > 0 ? formatUnreadLabel(unreadCount) : 'Notificaciones'}
      dialogLabel="Notificaciones"
      panelClassName="w-[min(24rem,calc(100vw-1.5rem))]"
      renderTrigger={() => (
        <>
          <AppIcon icon={appIcons.object.bell} size={20} />
          {unreadCount > 0 ? (
            <span className="headbar-notification-count absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] leading-none font-semibold text-primary-foreground ring-2 ring-background">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          ) : null}
        </>
      )}
      sections={[{ items: [{ content: ({ close }) => <NotificationsPanel onClose={close} />, key: 'panel' }], key: 'notifications' }]}
      triggerClassName="headbar-action relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:text-foreground"
    />
  )
}
