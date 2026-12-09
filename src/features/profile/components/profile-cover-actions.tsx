import { Button } from '@heroui/react'
import type { ActionResult } from '@shared/core/types/action.types'
import { type ProfileCoverState, profileImageAccept } from '@shared/schemas/auth/profile-image.schema'
import { useRef, useState } from 'react'
import { authActions } from '@/shared/stores/auth.store'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { appToast } from '@/shared/ui/toast/app-toast'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'
import { refreshActivity } from '../lib/activity-cache'
import { removeProfileCoverAction, setProfileCoverAction } from '../lib/profile.actions'

export function ProfileCoverActions({ className = '', hasCover }: { className?: string; hasCover: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isPending, setIsPending] = useState(false)

  const run = async (task: () => Promise<ActionResult<{ data: ProfileCoverState }>>) => {
    setIsPending(true)
    const result = await task()
    setIsPending(false)
    appToast.fromActionResult(result)
    if (result.status === 'success') {
      authActions.updateUser(result.data)
      void refreshActivity()
    }
  }

  return (
    <div className={`flex gap-2 ${className}`}>
      <Button isPending={isPending} onPress={() => inputRef.current?.click()} size="sm" variant="secondary">
        <AppIcon icon={appIcons.activity.cover} size={16} />
        {hasCover ? 'Cambiar portada' : 'Agregar portada'}
      </Button>
      {hasCover ? (
        <AppTooltip content="Quitar portada" placement="bottom">
          <Button
            aria-label="Quitar portada"
            isDisabled={isPending}
            isIconOnly
            onPress={() => void run(() => removeProfileCoverAction())}
            size="sm"
            variant="secondary"
          >
            <AppIcon icon={appIcons.action.remove} size={16} />
          </Button>
        </AppTooltip>
      ) : null}
      <input
        accept={profileImageAccept.join(',')}
        hidden
        onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void run(() => setProfileCoverAction({ file }))
        }}
        ref={inputRef}
        type="file"
      />
    </div>
  )
}
