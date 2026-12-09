import { z } from 'zod'

/** @public */
export const DEFAULT_FILE_ACCEPT = ['application/pdf', 'image/png', 'image/jpeg'] as const
/** @public */
export const DEFAULT_FILE_MAX_COUNT = 3
/** @public */
export const DEFAULT_FILE_MAX_SIZE_BYTES = 5 * 1024 * 1024

type FileSchemaOptions = {
  accept?: readonly string[]
  maxSize?: number
}

const fileSignatures: Record<string, readonly number[]> = {
  'application/pdf': [0x25, 0x50, 0x44, 0x46, 0x2d],
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  // Contenedor RIFF: el backend reprocesa la imagen y rechaza lo que no lo sea.
  'image/webp': [0x52, 0x49, 0x46, 0x46],
}

async function matchesFileSignature(file: File) {
  const signature = fileSignatures[file.type]
  if (!signature) {
    return false
  }

  const bytes = new Uint8Array(await file.slice(0, signature.length).arrayBuffer())
  return signature.every((byte, index) => bytes[index] === byte)
}

function hasSafeFileName(file: File) {
  return (
    file.name.length <= 255 &&
    !file.name.includes('/') &&
    !file.name.includes('\\') &&
    ![...file.name].some(character => character.charCodeAt(0) < 32)
  )
}

export function createFileSchema({ accept = DEFAULT_FILE_ACCEPT, maxSize = DEFAULT_FILE_MAX_SIZE_BYTES }: FileSchemaOptions = {}) {
  return z
    .instanceof(File, { error: 'Selecciona un archivo.' })
    .refine(file => file.size > 0, 'El archivo está vacío.')
    .refine(file => file.size <= maxSize, `El archivo supera el límite de ${Math.ceil(maxSize / 1024 / 1024)} MB.`)
    .refine(hasSafeFileName, 'El nombre del archivo no es válido.')
    .refine(file => accept.includes(file.type), 'El tipo de archivo no está permitido.')
    .refine(matchesFileSignature, 'El contenido del archivo no coincide con su tipo declarado.')
}

export const defaultFilesSchema = z
  .array(createFileSchema())
  .max(DEFAULT_FILE_MAX_COUNT, `Solo se permiten ${DEFAULT_FILE_MAX_COUNT} archivos.`)
