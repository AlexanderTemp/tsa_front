import { Button } from '@heroui/react'
import { useEffect, useState } from 'react'
import { appToast } from '@/shared/ui/toast/app-toast'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'
import type { FormBuilderIconName } from './form-builder/core/icon-names'
import { DevIcon } from './form-builder/ui/dev-icon'

export function CopyButton({ icon = 'copy', label, value }: { icon?: FormBuilderIconName; label: string; value: string }) {
  const [isCopied, setIsCopied] = useState(false)

  useEffect(() => {
    if (!isCopied) return
    const timer = window.setTimeout(() => setIsCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [isCopied])

  const copy = () => {
    navigator.clipboard
      .writeText(value)
      .then(() => setIsCopied(true))
      .catch(() => appToast.error('No se pudo copiar; selecciona el texto y cópialo a mano.'))
  }

  return (
    <AppTooltip content={isCopied ? 'Copiado' : `Copiar ${label}`} placement="top">
      <Button
        aria-label={isCopied ? 'Copiado' : `Copiar ${label}`}
        className={isCopied ? 'text-success' : 'text-muted hover:text-foreground'}
        isIconOnly
        onPress={copy}
        size="sm"
        variant="ghost"
      >
        <DevIcon name={isCopied ? 'apply' : icon} size={15} />
      </Button>
    </AppTooltip>
  )
}
