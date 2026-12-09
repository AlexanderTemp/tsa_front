import { z } from 'zod'
import { createTableDescriptorSchema } from '../core/table.schema'

const inboxFolders = ['inbox', 'starred', 'sent', 'archive', 'trash'] as const

export type InboxFolderId = (typeof inboxFolders)[number]

export type InboxMessageRow = {
  id: string
  folder: InboxFolderId
  sender: { name: string; email: string }
  subject: string
  preview: string
  body: string
  receivedAt: string
  isUnread: boolean
  labels: string[]
}

export type InboxExtraData = { unreadByFolder: Partial<Record<InboxFolderId, number>> }

export const loadInboxSchema = createTableDescriptorSchema(z.object({ folder: z.enum(inboxFolders) }))
const inboxMessageIdSchema = z.object({ id: z.string().regex(/^msg-\d+$/) })
export const setInboxReadSchema = inboxMessageIdSchema.extend({ isUnread: z.boolean() })
export const moveInboxMessageSchema = inboxMessageIdSchema.extend({ folder: z.enum(inboxFolders) })

export type LoadInboxInput = z.infer<typeof loadInboxSchema>
