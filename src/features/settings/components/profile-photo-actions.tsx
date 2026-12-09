import { Button } from '@heroui/react'
import type { ActionResult } from '@shared/core/types/action.types'
import { type ProfilePhotoState, profileImageAccept } from '@shared/schemas/auth/profile-image.schema'
import { useRef, useState } from 'react'
import { authActions } from '@/shared/stores/auth.store'
import { appToast } from '@/shared/ui/toast/app-toast'
import { removeProfilePhotoAction, setProfilePhotoAction } from '../lib/settings.actions'

export function ProfilePhotoActions({ hasPhoto }: { hasPhoto: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isPending, setIsPending] = useState(false)

  const run = async (task: () => Promise<ActionResult<{ data: ProfilePhotoState }>>) => {
    setIsPending(true)
    const result = await task()
    setIsPending(false)
    appToast.fromActionResult(result)
    if (result.status === 'success') authActions.updateUser(result.data)
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap gap-2">
        <Button isDisabled={isPending} onPress={() => inputRef.current?.click()} size="sm" variant="secondary">
          {hasPhoto ? 'Cambiar foto' : 'Subir foto'}
        </Button>
        {hasPhoto ? (
          <Button isDisabled={isPending} onPress={() => void run(() => removeProfilePhotoAction())} size="sm" variant="ghost">
            Quitar foto
          </Button>
        ) : null}
      </div>
      <span className="text-xs text-muted">JPEG, PNG o WebP de hasta 5 MB.</span>
      <input
        accept={profileImageAccept.join(',')}
        hidden
        onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void run(() => setProfilePhotoAction({ file }))
        }}
        ref={inputRef}
        type="file"
      />
    </div>
  )
}
