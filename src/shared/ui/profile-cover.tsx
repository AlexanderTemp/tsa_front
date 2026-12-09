import type { SessionUser } from '@shared/core/types/auth.types'
import { useState } from 'react'

type CoverUser = Pick<SessionUser, 'coverUpdatedAt' | 'hasCover' | 'id'>

/** La fecha de la portada en la URL evita mostrar una versión en caché. */
function getUserCoverUrl(user: CoverUser) {
  return `/api/users/${encodeURIComponent(user.id)}/cover?v=${encodeURIComponent(user.coverUpdatedAt ?? '')}`
}

/** Portada del perfil; sin imagen, o si no carga, un fondo con los colores del tema. */
export function ProfileCover({ className = '', user }: { className?: string; user: CoverUser | null }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const coverUrl = user?.hasCover ? getUserCoverUrl(user) : null
  const showsImage = coverUrl !== null && failedUrl !== coverUrl

  return (
    <div className={`app-profile-cover relative overflow-hidden ${className}`} data-empty={showsImage ? undefined : ''}>
      {showsImage ? <img alt="" className="size-full object-cover" onError={() => setFailedUrl(coverUrl)} src={coverUrl} /> : null}
    </div>
  )
}
