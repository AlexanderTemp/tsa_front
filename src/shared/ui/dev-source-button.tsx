import { Button } from '@heroui/react'
import { openInEditor, useDevSourceLinks, useFormEditorUrl } from '@/shared/lib/dev-source'
import { DevFormDataMenu } from '@/shared/ui/form/dev-form-data-menu'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'

type DevSourceButtonProps = {
  className: string
  file: string | undefined
  /** Ofrece también guardar los valores del formulario para aplicarlos después. */
  hasFormData?: boolean
  /** Ofrece también el editor de formularios si el archivo es un formulario generado con él. */
  hasFormEditor?: boolean
  /** Lo que abre, con artículo: "la tabla", "el modal". */
  target: string
}

const buttonClassName =
  'size-6 min-w-6 rounded-full border border-primary/40 bg-content1 text-primary shadow-md hover:bg-primary hover:text-primary-foreground'

export function DevSourceButton({ className, file, hasFormData = false, hasFormEditor = false, target }: DevSourceButtonProps) {
  // #v-ifdef DEV
  const isVisible = useDevSourceLinks()
  const formEditorUrl = useFormEditorUrl(isVisible && hasFormEditor ? file : undefined)
  if (isVisible && file) {
    return (
      <span className={`absolute z-20 flex gap-1 ${className}`}>
        <AppTooltip
          content={
            <span className="flex flex-col gap-0.5">
              <span>Abrir {target} en el editor</span>
              <span className="font-mono text-xs opacity-75">{file}</span>
            </span>
          }
          placement="top"
        >
          <Button
            aria-label={`Abrir ${target} en el editor`}
            className={buttonClassName}
            isIconOnly
            onPress={() => void openInEditor(file)}
            size="sm"
            variant="ghost"
          >
            <AppIcon icon={appIcons.action.code} size={14} />
          </Button>
        </AppTooltip>
        {formEditorUrl ? (
          <AppTooltip content={`Abrir ${target} en el editor de formularios`} placement="top">
            <Button
              aria-label={`Abrir ${target} en el editor de formularios`}
              className={buttonClassName}
              isIconOnly
              onPress={() => window.open(formEditorUrl, '_blank', 'noopener')}
              size="sm"
              variant="ghost"
            >
              <AppIcon icon={appIcons.sidebarPage.forms} size={14} />
            </Button>
          </AppTooltip>
        ) : null}
        {hasFormData ? <DevFormDataMenu className={buttonClassName} file={file} /> : null}
      </span>
    )
  }
  // #v-endif
  return null
}
