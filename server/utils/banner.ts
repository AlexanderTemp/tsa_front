import { getBackendBaseUrl } from './backend-client'
import { logger } from './logger'

export function showBanner() {
  logger.info('Frontend ADAS 3 server ready', {
    serverPort: Number.parseInt(process.env.SERVER_PORT || '7311', 10),
    clientPort: Number.parseInt(process.env.CLIENT_PORT || '7310', 10),
    backendBaseUrl: getBackendBaseUrl(),
  })
}
