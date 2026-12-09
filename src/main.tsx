import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { startPwaUpdates } from './app/pwa-updates'
import { initializeAuth } from './shared/lib/auth-client'
import { startPreferencesSync } from './shared/lib/preferences-sync'
import { startSessionSync } from './shared/lib/session'
import { startNotificationSync } from './shared/stores/notification.store'
import './styles/globals.css'

// Las sincronizaciones se inician antes de verificar la sesión para cargar las notificaciones y las preferencias en cuanto
// se conozca el usuario.
startNotificationSync()
startPreferencesSync()
startSessionSync()

void initializeAuth()

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element not found')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
)

startPwaUpdates()
