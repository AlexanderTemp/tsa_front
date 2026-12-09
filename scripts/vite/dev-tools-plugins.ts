import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createRequire } from 'node:module'
import type { IconifyJSON } from '@iconify/types'
import { getIcons } from '@iconify/utils'
import type { Plugin, ViteDevServer } from 'vite'
import type { DevToolsEndpoint } from './dev-tools-handlers.ts'

// La configuración de Vite solo importa este archivo, con dependencias de Node y tipos. Los editores y
// generadores se cargan con ssrLoadModule al recibir una petición, resueltos por el propio Vite.
const handlersModule = '/scripts/vite/dev-tools-handlers.ts'
const iconNamesModule = '/src/dev/form-builder/core/icon-names.ts'

const formBuilderEndpoint = '/__form-builder'
const featureBuilderEndpoint = '/__feature-builder'
const contractCheckerEndpoint = '/__nbase-contract'
const flowMapEndpoint = '/__flow-map'

const iconsModuleId = 'virtual:form-builder-icons'
const resolvedIconsModuleId = `\0${iconsModuleId}`

/** Solo se incluyen los iconos del editor para no cargar el paquete completo de Solar (11 MB) en el navegador. */
async function loadIconsModule(server: ViteDevServer) {
  const { formBuilderIcons } = (await server.ssrLoadModule(iconNamesModule)) as typeof import('../../src/dev/form-builder/core/icon-names')
  const require = createRequire(import.meta.url)
  const solar = JSON.parse(readFileSync(require.resolve('@iconify-json/solar/icons.json'), 'utf8')) as IconifyJSON
  const names = Object.values(formBuilderIcons).map(icon => icon.slice('solar:'.length))
  return `export default ${JSON.stringify(getIcons(solar, names))}`
}

const loopbackAddresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const loopbackHostnames = new Set(['localhost', '127.0.0.1', '[::1]'])

function isLoopbackUrlHost(host: string | undefined) {
  if (!host) {
    return false
  }

  try {
    return loopbackHostnames.has(new URL(`http://${host}`).hostname)
  } catch {
    return false
  }
}

function isSameOrigin(origin: string | undefined, host: string | undefined) {
  try {
    return Boolean(origin && host) && new URL(origin as string).host === host
  } catch {
    return false
  }
}

/**
 * `bun run dev` expone Vite en la red local (`--host`), así que el endpoint solo atiende al propio equipo:
 * conexión desde loopback, `Host` de loopback contra DNS rebinding y, en escrituras, `Origin` del mismo
 * servidor y JSON, que fuerza preflight CORS si otra página intenta la petición.
 */
function getRejectionReason(request: IncomingMessage) {
  if (!loopbackAddresses.has(request.socket.remoteAddress ?? '')) {
    return 'Las herramientas de desarrollo solo aceptan peticiones desde este equipo.'
  }

  if (!isLoopbackUrlHost(request.headers.host)) {
    return 'Host no permitido.'
  }

  if (request.method === 'POST') {
    if (!isSameOrigin(request.headers.origin, request.headers.host)) {
      return 'Origen no permitido.'
    }

    if (!request.headers['content-type']?.startsWith('application/json')) {
      return 'Se esperaba JSON.'
    }
  }

  return null
}

function sendJson(response: ServerResponse, status: number, payload: unknown) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.end(JSON.stringify(payload))
}

export function devToolsServer(): Plugin {
  let devServer: ViteDevServer | undefined

  return {
    name: 'adas:dev-tools-server',
    apply: 'serve',
    resolveId(id) {
      return id === iconsModuleId ? resolvedIconsModuleId : undefined
    },
    load(id) {
      return id === resolvedIconsModuleId && devServer ? loadIconsModule(devServer) : undefined
    },
    configureServer(server) {
      devServer = server
      const repositoryRoot = server.config.root

      // El módulo virtual se arma una vez; al cambiar los nombres de los iconos se vuelve a armar y se recarga la página.
      const iconNamesFile = `${repositoryRoot}${iconNamesModule}`
      server.watcher.on('change', file => {
        if (file !== iconNamesFile) return
        const { hot, moduleGraph } = server.environments.client
        const iconsModule = moduleGraph.getModuleById(resolvedIconsModuleId)
        if (iconsModule) moduleGraph.invalidateModule(iconsModule)
        hot.send({ type: 'full-reload' })
      })
      const logError = (message: string) => server.config.logger.error(`[dev-tools] ${message}`)

      const mount = (path: string, endpoint: DevToolsEndpoint) => {
        server.middlewares.use(path, (request, response) => {
          const rejection = getRejectionReason(request)

          if (rejection) {
            sendJson(response, 403, { message: rejection })
            return
          }

          server
            .ssrLoadModule(handlersModule)
            .then(module =>
              (module as typeof import('./dev-tools-handlers')).handleDevToolsRequest(endpoint, repositoryRoot, request, response, logError)
            )
            .catch((error: unknown) => {
              const message = error instanceof Error ? error.message : 'No se pudieron cargar las herramientas de desarrollo.'
              logError(message)
              sendJson(response, 500, { message })
            })
        })
      }

      mount(formBuilderEndpoint, 'form')
      mount(featureBuilderEndpoint, 'feature')
      mount(contractCheckerEndpoint, 'contract')
      mount(flowMapEndpoint, 'flow')
    },
  }
}

/**
 * Tailwind escanea todo `src`, así que sin esto el CSS de producción incluiría las clases que solo usa
 * el editor. En el build se excluye `src/dev`; en desarrollo se mantiene para que el editor tenga estilos.
 */
export function excludeDevToolsFromTailwind(): Plugin {
  const tailwindImport = '@import "tailwindcss";'

  return {
    name: 'adas:exclude-dev-tools-from-tailwind',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/src/styles/globals.css') || !code.includes(tailwindImport)) {
        return undefined
      }

      return code.replace(tailwindImport, `${tailwindImport}\n@source not "../dev";`)
    },
  }
}
