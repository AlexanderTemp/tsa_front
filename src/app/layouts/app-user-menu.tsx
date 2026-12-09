import { Typography } from '@heroui/react'
import type { SessionRole, SessionUser } from '@shared/core/types/auth.types'
import { startTransition, useState } from 'react'
import { useMatches, useNavigate } from 'react-router-dom'
import type { FeatureRouteHandle } from '@/app/router/feature-manifest'
import { paths } from '@/shared/config/paths'
import { changeRole, logout } from '@/shared/lib/auth-client'
import { devSourceActions, openInEditor, useDevSourceLinks } from '@/shared/lib/dev-source'
import { formatPersonName } from '@/shared/lib/person-name'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { DropdownResponsive, type DropdownResponsiveSection } from '@/shared/ui/dropdown/dropdown-responsive'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'
import { appToast } from '@/shared/ui/toast/app-toast'
import { UserAvatar } from '@/shared/ui/user-avatar'

type UserMenuHeaderProps = {
  fullName: string
  handle: string
  role: string
  user: SessionUser | null
}

function UserMenuHeader({ fullName, handle, role, user }: UserMenuHeaderProps) {
  return (
    <div className="flex items-center gap-3 px-1.5 py-1">
      <UserAvatar className="shadow-surface" size="lg" user={user} />
      <div className="min-w-0 flex-1">
        <Typography.Paragraph size="sm" weight="semibold" truncate={true}>
          {fullName}
        </Typography.Paragraph>
        <Typography.Paragraph size="xs" color="muted" truncate={true}>
          {handle}
        </Typography.Paragraph>
        {role ? (
          <div className="mt-0.5 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
            <Typography.Paragraph size="xs" weight="medium" truncate={true}>
              {role}
            </Typography.Paragraph>
          </div>
        ) : null}
      </div>
    </div>
  )
}

type RoleSwitcherProps = {
  availableRoles: SessionRole[]
  currentRole: string
  onRoleChanged: () => void
}

function RoleSwitcher({ availableRoles, currentRole, onRoleChanged }: RoleSwitcherProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [pendingRoleId, setPendingRoleId] = useState<string | null>(null)

  const canSwitch = availableRoles.length > 1

  const handleChangeRole = async (idRol: string) => {
    setPendingRoleId(idRol)

    try {
      const result = await changeRole(idRol)

      if (result.status === 'error') {
        appToast.error(result.message || 'No se pudo cambiar el rol.')
        return
      }

      appToast.success(result.message || 'Rol actualizado correctamente.')
      setIsExpanded(false)
      onRoleChanged()
    } finally {
      setPendingRoleId(null)
    }
  }

  if (!canSwitch) {
    return null
  }

  return (
    <div className="flex flex-col gap-0.5">
      <button
        aria-expanded={isExpanded}
        className="dropdown-item flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-foreground transition-colors"
        onClick={() => setIsExpanded(previous => !previous)}
        type="button"
      >
        <AppIcon className="shrink-0 text-muted" icon={appIcons.action.role} size={16} />
        <span className="flex-1">Cambiar rol</span>
        <AppIcon
          className={`shrink-0 text-muted transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
          icon={appIcons.layout.chevronRight}
          size={14}
        />
      </button>

      <div
        aria-hidden={!isExpanded}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="flex max-h-55 flex-col gap-0.5 overflow-y-auto pl-5.5 pr-0.5 pt-0.5">
            {availableRoles.map(roleItem => {
              const isCurrentRole = roleItem.code === currentRole
              const isPending = pendingRoleId === roleItem.id

              return (
                <button
                  className={`dropdown-item flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors disabled:opacity-60 ${
                    isCurrentRole ? 'text-primary' : 'text-muted hover:text-foreground'
                  }`}
                  disabled={pendingRoleId !== null}
                  key={roleItem.id}
                  onClick={() => {
                    void handleChangeRole(roleItem.id)
                  }}
                  tabIndex={isExpanded ? 0 : -1}
                  type="button"
                >
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${isCurrentRole ? 'bg-primary' : 'bg-muted/40'}`} />
                  <span className="flex-1 truncate">{isPending ? 'Cambiando rol...' : roleItem.name}</span>
                  {isCurrentRole && !isPending ? (
                    <AppIcon className="shrink-0 text-primary" icon={appIcons.status.success} size={14} />
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

type MenuRowProps = {
  description?: string
  icon: AppIconName
  isPressed?: boolean
  label: string
  onSelect: () => void
  tone?: 'default' | 'danger'
}

function MenuRow({ description, icon, isPressed, label, onSelect, tone = 'default' }: MenuRowProps) {
  const isDanger = tone === 'danger'

  return (
    <button
      aria-pressed={isPressed}
      className={`dropdown-item flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors ${isDanger ? 'text-danger' : 'text-foreground'}`}
      data-danger={isDanger || undefined}
      onClick={onSelect}
      type="button"
    >
      <AppIcon className={`shrink-0 ${isDanger ? 'text-danger' : 'text-muted'}`} icon={icon} size={16} />
      <span className="flex min-w-0 flex-1 flex-col">
        {label}
        {description ? <span className="truncate font-mono text-[11px] text-muted">{description}</span> : null}
      </span>
      {isPressed ? <AppIcon className="shrink-0 text-primary" icon={appIcons.status.success} size={14} /> : null}
    </button>
  )
}

function DevMenuSection({ onClose }: { onClose: () => void }) {
  const isSourceLinksVisible = useDevSourceLinks()
  const pageSource = useMatches()
    .map(match => (match.handle as FeatureRouteHandle | undefined)?.devSource)
    .findLast(Boolean)

  return (
    <>
      <div className="my-2 h-px bg-separator" />
      <p className="px-2.5 pb-1 text-[11.5px] font-medium text-muted">Desarrollo</p>
      <div className="flex flex-col gap-0.5">
        <MenuRow
          icon={appIcons.action.code}
          isPressed={isSourceLinksVisible}
          label="Accesos al código"
          onSelect={devSourceActions.toggle}
        />
        {pageSource ? (
          <MenuRow
            description={pageSource}
            icon={appIcons.object.file}
            label="Abrir la página en el editor"
            onSelect={() => {
              onClose()
              void openInEditor(pageSource)
            }}
          />
        ) : null}
      </div>
    </>
  )
}

type UserMenuPanelProps = {
  availableRoles: SessionRole[]
  currentRole: string
  fullName: string
  handle: string
  onClose: () => void
  onGoAppearance: () => void
  onGoHelp: () => void
  onGoHome: () => void
  onGoProfile: () => void
  onGoSettings: () => void
  onLogout: () => Promise<void>
  user: SessionUser | null
}

function UserMenuPanel({
  availableRoles,
  currentRole,
  fullName,
  handle,
  onClose,
  onGoAppearance,
  onGoHelp,
  onGoHome,
  onGoProfile,
  onGoSettings,
  onLogout,
  user,
}: UserMenuPanelProps) {
  const canSwitchRole = availableRoles.length > 1

  return (
    <div className="flex flex-col">
      <UserMenuHeader
        fullName={fullName}
        handle={handle}
        role={availableRoles.find(item => item.code === currentRole)?.name ?? currentRole}
        user={user}
      />

      {canSwitchRole ? (
        <>
          <div className="my-2 h-px bg-separator" />
          <RoleSwitcher availableRoles={availableRoles} currentRole={currentRole} onRoleChanged={onClose} />
        </>
      ) : null}

      <div className="my-2 h-px bg-separator" />

      <div className="flex flex-col gap-0.5">
        <MenuRow icon={appIcons.userMenu.home} label="Ir al inicio" onSelect={onGoHome} />
        <MenuRow icon={appIcons.userMenu.profile} label="Ver mi perfil" onSelect={onGoProfile} />
        <MenuRow icon={appIcons.userMenu.settings} label="Configurar mi cuenta" onSelect={onGoSettings} />
        <MenuRow icon={appIcons.userMenu.appearance} label="Personalizar la aplicación" onSelect={onGoAppearance} />
        <MenuRow icon={appIcons.userMenu.help} label="Información de ayuda" onSelect={onGoHelp} />
      </div>

      {import.meta.env.DEV ? <DevMenuSection onClose={onClose} /> : null}

      <div className="my-2 h-px bg-separator" />

      <MenuRow
        icon={appIcons.userMenu.logout}
        label="Cerrar sesión"
        onSelect={() => {
          void onLogout()
        }}
        tone="danger"
      />
    </div>
  )
}

type AppUserMenuProps = {
  variant?: 'avatar' | 'sidebar'
  isCollapsed?: boolean
  className?: string
}

export function AppUserMenu({ variant = 'avatar', isCollapsed = false, className = '' }: AppUserMenuProps) {
  const navigate = useNavigate()
  const user = useAuthSelector(snapshot => snapshot.user)
  const role = useAuthSelector(snapshot => snapshot.role)

  const availableRoles = user?.roles ?? []
  const fullName = formatPersonName([user?.givenNames, user?.firstSurname].filter(Boolean).join(' ')) || user?.email || 'Usuario'
  const handle = user?.email ?? 'Sesión invitado'

  const handleLogout = async () => {
    const result = await logout()
    if ('redirecting' in result) {
      return
    }
    startTransition(() => {
      navigate(paths.auth.login, { replace: true })
    })
  }

  const sections: DropdownResponsiveSection[] = [
    {
      key: 'user-menu',
      items: [
        {
          key: 'user-panel',
          content: ({ close }) => (
            <UserMenuPanel
              availableRoles={availableRoles}
              currentRole={role}
              fullName={fullName}
              handle={handle}
              onClose={close}
              onGoHome={() => {
                close()
                startTransition(() => {
                  navigate(paths.dashboard.root)
                })
              }}
              onGoAppearance={() => {
                close()
                startTransition(() => {
                  navigate(paths.settings.appearance)
                })
              }}
              onGoHelp={() => {
                close()
                startTransition(() => {
                  navigate(paths.settings.help)
                })
              }}
              onGoProfile={() => {
                close()
                startTransition(() => {
                  navigate(paths.profile.root)
                })
              }}
              onGoSettings={() => {
                close()
                startTransition(() => {
                  navigate(paths.settings.account)
                })
              }}
              onLogout={async () => {
                close()
                await handleLogout()
              }}
              user={user}
            />
          ),
        },
      ],
    },
  ]

  if (variant === 'sidebar') {
    return (
      <DropdownResponsive
        ariaLabel={`${fullName}, menú de usuario`}
        desktopPlacement="top start"
        panelClassName="w-73 p-2"
        renderTrigger={() => (
          <span aria-hidden="true" className={`flex w-full items-center gap-2.5 ${isCollapsed ? 'justify-center' : ''}`}>
            <UserAvatar size="sm" user={user} />
            {isCollapsed ? null : (
              <>
                <span className="flex min-w-0 flex-1 flex-col text-left">
                  <span className="truncate text-[13px] font-medium leading-4 text-(--sidebar-fg)">{fullName}</span>
                  <span className="truncate text-[11.5px] leading-4 text-(--sidebar-muted)">{user?.activeRole.name ?? handle}</span>
                </span>
                <AppIcon className="shrink-0 text-(--sidebar-muted)" icon={appIcons.layout.chevronUpDown} size={16} />
              </>
            )}
          </span>
        )}
        sections={sections}
        triggerClassName={`sidebar-account-trigger flex w-full items-center rounded-(--sidebar-item-radius) p-1.5 transition-colors hover:bg-(--sidebar-hover-bg) ${className}`}
        triggerTooltip={isCollapsed ? <span aria-hidden="true">{fullName}</span> : undefined}
      />
    )
  }

  return (
    <DropdownResponsive
      ariaLabel={`${fullName}, menú de usuario`}
      panelClassName="w-73 p-2"
      renderTrigger={() => (
        <span
          aria-hidden="true"
          className="flex h-full w-full items-center justify-center rounded-full transition-transform hover:scale-105"
        >
          <UserAvatar className="shadow-surface" user={user} />
        </span>
      )}
      sections={sections}
      triggerClassName={`headbar-action headbar-avatar-trigger flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:text-foreground ${className}`}
    />
  )
}
