import { Button, Typography } from '@heroui/react'
import { useEffect, useState } from 'react'
import type { FileRejection } from 'react-dropzone'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'

export type FileAttachment = {
  id: string
  name: string
  type?: string
  size?: number
  file?: File
  isDisabled?: boolean
  isPending?: boolean
  onDownload?: () => void
  onRemove?: () => void
}

const sizeFormat = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 1 })
const typeListFormat = new Intl.ListFormat('es-BO', { type: 'disjunction' })

export function formatFileSize(bytes: number) {
  const megabytes = bytes / 1024 / 1024

  return megabytes >= 1 ? `${sizeFormat.format(megabytes)} MB` : `${sizeFormat.format(Math.max(bytes / 1024, 0.1))} KB`
}

function formatFileType(type: string) {
  return type.slice(type.indexOf('/') + 1).toUpperCase()
}

export function formatAcceptedFileTypes(types: readonly string[]) {
  return typeListFormat.format(types.map(formatFileType))
}

export function describeFileRejection([rejection]: FileRejection[], maxFiles?: number, maxSize?: number) {
  const fileName = rejection?.file.name

  switch (rejection?.errors[0]?.code) {
    case 'file-too-large':
      return maxSize ? `«${fileName}» supera el límite de ${formatFileSize(maxSize)}.` : `«${fileName}» es demasiado grande.`
    case 'file-invalid-type':
      return `«${fileName}» no es de un tipo permitido.`
    case 'too-many-files':
      return `Solo se permiten ${maxFiles} archivos.`
    default:
      return 'No se pudo agregar el archivo.'
  }
}

function FileThumbnail({ file }: { file?: File }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!file?.type.startsWith('image/')) return

    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => {
      URL.revokeObjectURL(url)
      setPreviewUrl(null)
    }
  }, [file])

  if (previewUrl) {
    return <img alt="" className="size-10 shrink-0 rounded-(--radius) object-cover" src={previewUrl} />
  }

  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-(--radius) bg-primary/10 text-primary">
      <AppIcon icon={appIcons.object.file} size={20} />
    </span>
  )
}

export function FileAttachmentList({ items }: { items: readonly FileAttachment[] }) {
  if (items.length === 0) return null

  return (
    <ul className="flex flex-col gap-2">
      {items.map(item => {
        const details = [
          item.type ? formatFileType(item.type) : null,
          item.size === undefined ? (item.file ? null : 'Guardado') : formatFileSize(item.size),
        ]
          .filter(Boolean)
          .join(' · ')

        return (
          <li
            className="flex animate-in items-center gap-3 rounded-(--field-radius) border border-(--field-border) bg-(--field-background) py-2 ps-2 pe-1.5 duration-200 fade-in-0 slide-in-from-top-1 motion-reduce:animate-none"
            key={item.id}
          >
            <FileThumbnail file={item.file} />

            <div className="min-w-0 flex-1">
              <Typography.Paragraph size="sm" truncate weight="medium">
                {item.name}
              </Typography.Paragraph>
              {details ? (
                <Typography.Paragraph color="muted" size="xs">
                  {details}
                </Typography.Paragraph>
              ) : null}
            </div>

            {item.onDownload ? (
              <Button
                aria-label={`Descargar ${item.name}`}
                isDisabled={item.isDisabled}
                isPending={item.isPending}
                onPress={item.onDownload}
                size="sm"
                type="button"
                variant="secondary"
              >
                Descargar
              </Button>
            ) : null}
            {item.onRemove ? (
              <Button
                aria-label={`Quitar ${item.name}`}
                isDisabled={item.isDisabled}
                isIconOnly
                onPress={item.onRemove}
                size="sm"
                type="button"
                variant="ghost"
              >
                <AppIcon icon={appIcons.action.remove} size={16} />
              </Button>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
