import { Button, Description, ErrorMessage, Label, Typography } from '@heroui/react'
import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'
import { TextContext } from 'react-aria-components/Text'
import { useDropzone } from 'react-dropzone'
import { type FieldPath, type FieldValues, useController, useFormContext } from 'react-hook-form'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import {
  describeFileRejection,
  type FileAttachment,
  FileAttachmentList,
  formatAcceptedFileTypes,
  formatFileSize,
} from './file-attachment-list'
import type { FormFieldHelpers } from './form.types'

/** @public */
export type FormFileValue = File | File[] | null

type FormFileFieldProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  description?: ReactNode
  hideErrorMessage?: boolean
  accept?: readonly string[]
  multiple?: boolean
  maxFiles?: number
  maxSize?: number
  existingFiles?: readonly FileAttachment[]
  onValueChange?: (value: FormFileValue, helpers: FormFieldHelpers<TValues, TName>) => void
}

function normalizeFiles(value: unknown): File[] {
  if (value instanceof File) {
    return [value]
  }

  if (Array.isArray(value)) {
    return value.filter((item): item is File => item instanceof File)
  }

  return []
}

function buildAcceptMap(accept?: readonly string[]) {
  if (!accept?.length) {
    return undefined
  }

  return Object.fromEntries(accept.map(type => [type, [] as string[]]))
}

export function FormFileField<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  accept,
  description,
  hideErrorMessage = false,
  label,
  maxFiles,
  maxSize,
  multiple = false,
  name,
  existingFiles = [],
  onValueChange,
}: FormFileFieldProps<TValues, TName>) {
  const form = useFormContext<TValues>()
  const { clearErrors, control, formState, getFieldState } = form
  const [rejectionMessage, setRejectionMessage] = useState<string | null>(null)
  const { field } = useController<TValues>({
    control,
    name,
  })
  const { error } = getFieldState(name, formState)
  const errorMessage = error?.message ?? rejectionMessage
  const helpers: FormFieldHelpers<TValues, TName> = {
    form,
    name,
  }
  const files = normalizeFiles(field.value)
  const acceptMap = useMemo(() => buildAcceptMap(accept), [accept])
  const hint = [
    accept?.length ? formatAcceptedFileTypes(accept) : null,
    maxSize ? `hasta ${formatFileSize(maxSize)}` : null,
    multiple && maxFiles ? `máximo ${maxFiles} archivos` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const handleFilesChange = (nextFiles: File[]) => {
    const finalFiles = multiple ? nextFiles : nextFiles.slice(0, 1)
    const nextValue = (multiple ? finalFiles : (finalFiles[0] ?? null)) as TValues[TName]

    setRejectionMessage(null)
    clearErrors(name)
    field.onChange(nextValue)
    onValueChange?.(multiple ? finalFiles : (finalFiles[0] ?? null), helpers)
  }

  const attachments: FileAttachment[] = [
    ...existingFiles,
    ...files.map((file, index) => ({
      file,
      id: `selected-${file.name}-${file.lastModified}-${file.size}-${index}`,
      name: file.name,
      onRemove: () => handleFilesChange(files.filter((_candidate, fileIndex) => fileIndex !== index)),
      size: file.size,
      type: file.type,
    })),
  ]

  const { getInputProps, getRootProps, isDragActive, open } = useDropzone({
    accept: acceptMap,
    maxFiles: multiple ? maxFiles : 1,
    maxSize,
    multiple,
    noClick: true,
    noKeyboard: true,
    onDrop: (droppedFiles, rejections) => {
      const mergedFiles = multiple ? [...files, ...droppedFiles] : droppedFiles
      const limitedFiles = multiple && maxFiles ? mergedFiles.slice(0, maxFiles) : mergedFiles
      if (droppedFiles.length > 0) handleFilesChange(limitedFiles)
      setRejectionMessage(
        rejections.length > 0
          ? describeFileRejection(rejections, maxFiles, maxSize)
          : limitedFiles.length < mergedFiles.length
            ? `Solo se permiten ${maxFiles} archivos.`
            : null
      )
    },
  })

  const zoneClassName = isDragActive
    ? 'border-primary bg-primary/6'
    : errorMessage
      ? 'border-danger/60 bg-(--field-background)'
      : 'border-(--field-border) bg-(--field-background)'

  return (
    <TextContext value={null}>
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <Label>{label}</Label>
          {description ? <Description>{description}</Description> : null}
        </div>

        <div
          {...getRootProps({
            className: `group flex flex-col items-center gap-3 rounded-(--field-radius) border-[1.5px] border-dashed px-4 py-6 text-center transition-colors duration-200 ${zoneClassName}`,
          })}
          data-drag-active={isDragActive || undefined}
        >
          <input
            {...getInputProps({
              name: field.name,
              onBlur: field.onBlur,
            })}
          />

          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary ring-6 ring-primary/5 transition-transform duration-300 ease-out group-data-drag-active:-translate-y-1 group-data-drag-active:scale-110 motion-reduce:transition-none">
            <AppIcon icon={appIcons.action.upload} size={24} />
          </span>

          <div className="flex flex-col gap-0.5">
            <Typography.Paragraph size="sm" weight="medium">
              {isDragActive
                ? multiple
                  ? 'Suelta los archivos para agregarlos'
                  : 'Suelta el archivo para agregarlo'
                : multiple
                  ? 'Arrastra archivos aquí'
                  : 'Arrastra un archivo aquí'}
            </Typography.Paragraph>
            {hint ? (
              <Typography.Paragraph color="muted" size="xs">
                {hint}
              </Typography.Paragraph>
            ) : null}
          </div>

          <Button onPress={open} size="sm" type="button" variant="secondary">
            {multiple ? 'Seleccionar archivos' : files.length > 0 ? 'Cambiar archivo' : 'Seleccionar archivo'}
          </Button>
        </div>

        <FileAttachmentList items={attachments} />

        {!hideErrorMessage && errorMessage ? <ErrorMessage>{errorMessage}</ErrorMessage> : null}
      </div>
    </TextContext>
  )
}

export type { FormFileFieldProps }
