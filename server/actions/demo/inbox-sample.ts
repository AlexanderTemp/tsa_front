import type { TableResult } from '../../../shared/core/types/table.types'
import type { InboxExtraData, InboxFolderId, InboxMessageRow, LoadInboxInput } from '../../../shared/schemas/demo/inbox.schema'

const senders = [
  { name: 'Mesa de ayuda', email: 'soporte@example.com' },
  { name: 'Ana Quispe', email: 'ana.quispe@example.com' },
  { name: 'Sistema de trámites', email: 'tramites@example.com' },
  { name: 'Luis Mamani', email: 'luis.mamani@example.com' },
  { name: 'Recursos humanos', email: 'rrhh@example.com' },
]

const subjects = [
  ['Solicitud aprobada', 'Tu solicitud de acceso al módulo de reportes fue aprobada.', ['Trámite']],
  ['Reunión de seguimiento', 'Propongo revisar el avance del proyecto el jueves a las 10:00.', ['Equipo']],
  ['Nuevo documento para firmar', 'Hay un documento pendiente de firma digital en tu bandeja de trámites.', ['Firma', 'Urgente']],
  ['Cambio de contraseña', 'La contraseña de tu cuenta se cambió correctamente.', ['Seguridad']],
  ['Recordatorio de vacaciones', 'Recuerda registrar tus vacaciones del próximo trimestre.', []],
  ['Observación en el trámite 1024', 'El trámite tiene una observación en la sección de documentos adjuntos.', ['Trámite']],
  ['Informe mensual', 'Adjunto el informe de actividades del mes para tu revisión.', ['Equipo']],
] as const

const folderCycle: InboxFolderId[] = ['inbox', 'inbox', 'inbox', 'starred', 'inbox', 'sent', 'archive', 'inbox', 'trash']

const messages: InboxMessageRow[] = Array.from({ length: 42 }, (_value, index) => {
  const sender = senders[index % senders.length] ?? senders[0]
  const [subject, preview, labels] = subjects[index % subjects.length] ?? subjects[0]

  return {
    id: `msg-${index + 1}`,
    folder: folderCycle[index % folderCycle.length] ?? 'inbox',
    sender,
    subject,
    preview,
    body: `${preview}\n\nEste es un mensaje de ejemplo número ${index + 1}. El contenido completo se muestra en el panel de detalle y puede incluir texto con varios párrafos, enlaces o adjuntos según la pantalla.\n\nSaludos,\n${sender.name}`,
    receivedAt: new Date(Date.UTC(2026, 9, 4, 15) - index * 5.5 * 60 * 60 * 1000).toISOString(),
    isUnread: index % 3 === 0,
    labels: [...labels],
  }
})

function findMessage(id: string) {
  return messages.find(message => message.id === id) ?? null
}

export function listInboxMessages({
  fetchData,
  filterValue,
  page,
  rowsPerPage,
}: LoadInboxInput): TableResult<InboxMessageRow, InboxExtraData> {
  const search = filterValue.trim().toLowerCase()
  const matches = messages.filter(
    message =>
      message.folder === fetchData?.folder &&
      (!search || `${message.sender.name} ${message.subject} ${message.preview}`.toLowerCase().includes(search))
  )
  const unreadByFolder: InboxExtraData['unreadByFolder'] = {}
  for (const message of messages) {
    if (message.isUnread) unreadByFolder[message.folder] = (unreadByFolder[message.folder] ?? 0) + 1
  }

  const start = (page - 1) * rowsPerPage
  return { items: matches.slice(start, start + rowsPerPage), total: matches.length, extraData: { unreadByFolder } }
}

export function updateInboxMessage(id: string, patch: Partial<Pick<InboxMessageRow, 'folder' | 'isUnread'>>) {
  const message = findMessage(id)
  if (message) Object.assign(message, patch)
  return message
}
