import { demoActionContracts } from '../../../shared/contracts/demo.contracts'
import { protectedAction } from '../../utils/server-action.utils'
import { listInboxMessages, updateInboxMessage } from './inbox-sample'

const loadInbox = protectedAction(demoActionContracts.demoLoadInbox, async input => ({
  status: 'success' as const,
  message: 'Bandeja cargada.',
  data: listInboxMessages(input),
}))

function messageResult(message: ReturnType<typeof updateInboxMessage>, text: string) {
  return message
    ? { status: 'success' as const, message: text, data: message }
    : { status: 'error' as const, code: 404, message: 'El mensaje no existe.' }
}

const setInboxRead = protectedAction(demoActionContracts.demoSetInboxRead, async input =>
  messageResult(
    updateInboxMessage(input.id, { isUnread: input.isUnread }),
    input.isUnread ? 'Marcado como no leído.' : 'Marcado como leído.'
  )
)

const moveInboxMessage = protectedAction(demoActionContracts.demoMoveInboxMessage, async input =>
  messageResult(updateInboxMessage(input.id, { folder: input.folder }), input.folder === 'trash' ? 'Mensaje eliminado.' : 'Mensaje movido.')
)

const demoServerActions = {
  [demoActionContracts.demoLoadInbox.name]: loadInbox,
  [demoActionContracts.demoSetInboxRead.name]: setInboxRead,
  [demoActionContracts.demoMoveInboxMessage.name]: moveInboxMessage,
} as const

export default demoServerActions
