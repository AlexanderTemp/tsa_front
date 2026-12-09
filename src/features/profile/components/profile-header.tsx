import { buttonVariants, Card } from '@heroui/react'
import type { SessionUser } from '@shared/core/types/auth.types'
import { Link } from 'react-router-dom'
import { paths } from '@/shared/config/paths'
import { formatPersonName } from '@/shared/lib/person-name'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { ProfileCover } from '@/shared/ui/profile-cover'
import { UserAvatar } from '@/shared/ui/user-avatar'
import { ProfileCoverActions } from './profile-cover-actions'

export function ProfileHeader({ user }: { user: SessionUser }) {
  const fullName = formatPersonName([user.givenNames, user.firstSurname, user.secondSurname].filter(Boolean).join(' ')) || user.email

  return (
    <Card className="overflow-hidden p-0" variant="default">
      <div className="relative">
        <ProfileCover className="h-32 sm:h-44 lg:h-52" user={user} />
        <ProfileCoverActions className="absolute top-3 right-3" hasCover={user.hasCover} />
      </div>
      <div className="flex flex-col gap-3 px-4 pb-4 sm:flex-row sm:items-end sm:gap-5 sm:px-6 sm:pb-5">
        <UserAvatar className="relative -mt-12 shadow-surface ring-4 ring-background sm:-mt-10" size="2xl" user={user} />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold text-balance text-foreground">{fullName}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <AppIcon className="text-primary" icon={appIcons.action.role} size={15} />
              {user.activeRole.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="break-all">{user.email}</span>
          </p>
        </div>
        <Link className={`${buttonVariants({ size: 'sm', variant: 'secondary' })} self-start sm:self-end`} to={paths.settings.account}>
          <AppIcon icon={appIcons.action.edit} size={16} />
          Editar cuenta
        </Link>
      </div>
    </Card>
  )
}
