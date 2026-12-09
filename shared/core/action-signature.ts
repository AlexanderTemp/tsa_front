type ActionSignaturePayload = {
  actionName: string
  body: string
  timestamp: string
}

export function requiresActionSignature(force: boolean, hostname: string) {
  const host = hostname.toLowerCase()
  const isLocal =
    host === 'localhost' || host.endsWith('.localhost') || host === '[::1]' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host)
  return force || (host.length > 0 && !isLocal)
}

// Incluye la acción para que una firma no sea válida contra otra acción.
export function buildActionSignaturePayload({ actionName, body, timestamp }: ActionSignaturePayload) {
  return `${timestamp}\n${actionName}\n${body}`
}
