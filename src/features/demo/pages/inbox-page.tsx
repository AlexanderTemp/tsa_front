import type { InboxExtraData, InboxFolderId, InboxMessageRow } from '@shared/schemas/demo/inbox.schema'
import { useState } from 'react'
import { useDataTable } from '@/shared/hooks/use-data-table'
import { appIcons } from '@/shared/ui/icon/catalog'
import { Inbox, type InboxFolder } from '@/shared/ui/inbox'
import type { RowAction } from '@/shared/ui/row-actions'
import { appToast } from '@/shared/ui/toast/app-toast'
import { DemoRemovalNotice } from '../components/demo-removal-notice'
import { loadInboxTableAction, moveInboxMessageAction, setInboxReadAction } from '../lib/demo.actions'

const folderDefinitions: Array<Omit<InboxFolder, 'count'> & { id: InboxFolderId }> = [
  { id: 'inbox', label: 'Bandeja de entrada', icon: appIcons.inbox.inbox },
  { id: 'starred', label: 'Destacados', icon: appIcons.inbox.starred },
  { id: 'sent', label: 'Enviados', icon: appIcons.inbox.sent },
  { id: 'archive', label: 'Archivados', icon: appIcons.inbox.archive },
  { id: 'trash', label: 'Papelera', icon: appIcons.inbox.trash },
]

function getActions(message: InboxMessageRow): RowAction[] {
  const move = (folder: InboxFolderId) => async () => appToast.fromActionResult(await moveInboxMessageAction({ id: message.id, folder }))

  return [
    {
      icon: message.isUnread ? appIcons.inbox.markRead : appIcons.inbox.markUnread,
      id: 'read',
      label: message.isUnread ? 'Marcar como leído' : 'Marcar como no leído',
      onAction: async () => appToast.fromActionResult(await setInboxReadAction({ id: message.id, isUnread: !message.isUnread })),
    },
    ...(message.folder === 'archive' || message.folder === 'trash'
      ? [{ icon: appIcons.inbox.inbox, id: 'restore', label: 'Mover a la bandeja de entrada', onAction: move('inbox') }]
      : [{ icon: appIcons.inbox.archive, id: 'archive', label: 'Archivar', onAction: move('archive') }]),
    ...(message.folder === 'trash'
      ? []
      : [{ icon: appIcons.action.remove, id: 'delete', isDanger: true, label: 'Eliminar', onAction: move('trash') }]),
  ]
}

export function InboxPage() {
  const [folder, setFolder] = useState<InboxFolderId>('inbox')
  const table = useDataTable({ fetchAction: loadInboxTableAction, fetchData: { folder }, initialRowsPerPage: 20, pagination: 'infinite' })
  const unreadByFolder = (table.extraData as InboxExtraData | null)?.unreadByFolder ?? {}

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-4 pt-3">
        <DemoRemovalNotice />
      </div>
      <Inbox
        actions={getActions}
        ariaLabel="Mensajes"
        emptyContent="No hay mensajes en esta carpeta."
        entry={message => ({
          sender: message.sender.name,
          subject: message.subject,
          preview: message.preview,
          date: message.receivedAt,
          isUnread: message.isUnread,
          labels: message.labels,
        })}
        folder={folder}
        folders={folderDefinitions.map(definition => ({ ...definition, count: unreadByFolder[definition.id] }))}
        onFolderChange={value => setFolder(value as InboxFolderId)}
        onOpen={message => {
          if (message.isUnread) void setInboxReadAction({ id: message.id, isUnread: false })
        }}
        renderDetail={message => <p className="whitespace-pre-line">{message.body}</p>}
        searchPlaceholder="Remitente o asunto…"
        table={table}
        variant="plain"
      />
    </div>
  )
}
