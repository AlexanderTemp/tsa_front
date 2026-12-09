import type { SessionUser } from '@shared/core/types/auth.types'
import { useState } from 'react'
import { getPersonInitials } from '@/shared/lib/person-name'

type AvatarUser = Pick<SessionUser, 'firstSurname' | 'givenNames' | 'hasPhoto' | 'id' | 'photoUpdatedAt'>

const sizes = {
  sm: 'size-8 text-[12px]',
  md: 'size-9 text-sm',
  lg: 'size-10 text-sm',
  xl: 'size-16 text-lg',
  '2xl': 'size-24 text-2xl',
} as const

/** La fecha de la foto en la URL evita mostrar una versión en caché. */
function getUserPhotoUrl(user: Pick<AvatarUser, 'id' | 'photoUpdatedAt'>) {
  return `/api/users/${encodeURIComponent(user.id)}/photo?v=${encodeURIComponent(user.photoUpdatedAt ?? '')}`
}

export function UserAvatar({
  className = '',
  size = 'md',
  user,
}: {
  className?: string
  size?: keyof typeof sizes
  user: AvatarUser | null
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const photoUrl = user?.hasPhoto ? getUserPhotoUrl(user) : null

  return (
    <span
      className={`app-avatar flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-foreground ${sizes[size]} ${className}`}
    >
      {photoUrl && failedUrl !== photoUrl ? (
        <img alt="" className="size-full object-cover" onError={() => setFailedUrl(photoUrl)} src={photoUrl} />
      ) : (
        getPersonInitials(user?.givenNames, user?.firstSurname)
      )}
    </span>
  )
}
