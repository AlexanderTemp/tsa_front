import { GlobalRegistrator } from '@happy-dom/global-registrator'

process.env.VITE_ENABLE_CLIENT_LOG_SYNC = 'false'
process.env.VITE_ENABLE_CLIENT_CONSOLE = 'false'
// Bun carga el `.env` local: sin esto, una firma activada ahí rechaza con 401 las rutas del BFF en los tests.
process.env.VITE_SIGN_ACTION = 'false'

GlobalRegistrator.register({ url: 'http://localhost' })
