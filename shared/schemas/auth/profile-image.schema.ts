import { z } from 'zod'
import { createFileSchema } from '../core/file.schema'

/** Formatos y tamaño que acepta el backend; allí se reprocesa a WebP sin metadatos (foto de 512×512, portada de 1500×500). */
export const profileImageAccept = ['image/jpeg', 'image/png', 'image/webp'] as const

export const profileImageSchema = z.object({
  file: createFileSchema({ accept: profileImageAccept, maxSize: 5 * 1024 * 1024 }),
})

export type ProfilePhotoState = {
  hasPhoto: boolean
  photoUpdatedAt: string | null
}

export type ProfileCoverState = {
  hasCover: boolean
  coverUpdatedAt: string | null
}
