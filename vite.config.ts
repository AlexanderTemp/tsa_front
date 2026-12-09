import path from 'node:path'
import * as zlib from 'node:zlib'
import MarkdownImport from '@goodforyou/vite-plugin-markdown-import'
import ImportMetaEnv from '@import-meta-env/unplugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import obfuscator from 'vite-plugin-bundle-obfuscator'
import { compression, defineAlgorithm } from 'vite-plugin-compression2'
import ConditionalCompile from 'vite-plugin-conditional-compiler'
import { VitePWA } from 'vite-plugin-pwa'
import removeConsole from 'vite-plugin-remove-console'
import { devToolsServer, excludeDevToolsFromTailwind } from './scripts/vite/dev-tools-plugins.ts'

const signingChunkName = 'client-signing'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const isBuild = command === 'build'
  const isPwaEnabled = env.PWA_ENABLED !== 'false'
  const serverPort = Number.parseInt(env.SERVER_PORT || '7311', 10)
  const clientPort = Number.parseInt(env.CLIENT_PORT || '7310', 10)

  return {
    plugins: [
      excludeDevToolsFromTailwind(),
      tailwindcss(),
      MarkdownImport(),
      ImportMetaEnv.vite({
        env: '.env',
        example: '.env.frontend',
      }),
      ConditionalCompile({
        include: ['src/**/*.{js,jsx,ts,tsx}', 'shared/**/*.{js,jsx,ts,tsx}'],
      }),
      react(),
      devToolsServer(),
      VitePWA({
        // Usa el public/manifest.webmanifest existente
        manifest: false,
        // La versión nueva espera a que la persona acepte el aviso, recargar sola podría perder lo que está editando
        registerType: 'prompt',
        injectRegister: false,
        // Con PWA_ENABLED=false se publica un service worker que se desinstala y borra su caché donde ya estaba instalado
        selfDestroying: !isPwaEnabled,
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,woff2}'],
          // El editor opcional de documentos se descarga al abrir su pantalla
          globIgnores: ['**/node_modules/**/*', 'assets/document-template-editor-page-*.js'],
          navigateFallback: '/index.html',
          // Nunca interceptar el API ni las server actions
          navigateFallbackDenylist: [/^\/api\//, /^\/call\//],
          cleanupOutdatedCaches: true,
        },
        devOptions: {
          enabled: false,
        },
      }),
      isBuild &&
        removeConsole({
          // 'error' se conserva en producción
          includes: ['log', 'warn', 'debug', 'info', 'trace'],
        }),
      isBuild &&
        obfuscator({
          excludes: [new RegExp(`^(?!.*${signingChunkName}).*\\.js$`)],
          log: true,
          options: {
            compact: true,
            controlFlowFlattening: false,
            selfDefending: true,
            simplify: false,
            stringArray: true,
            stringArrayRotate: true,
          },
        }),
      isBuild &&
        compression({
          include: /\.(html|xml|css|json|js|mjs|svg|txt|map|wasm|webmanifest)$/i,
          threshold: 1024,
          algorithms: [
            defineAlgorithm('brotliCompress', {
              params: {
                [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
              },
            }),
            defineAlgorithm('gzip', { level: 9 }),
          ],
          deleteOriginalAssets: false,
        }),
    ].filter(Boolean),
    build: {
      rolldownOptions: {
        output: {
          // Solo se fijan el chunk de firma y los vendors que toda pantalla usa
          codeSplitting: {
            groups: [
              { name: signingChunkName, test: /[\\/]src[\\/]shared[\\/]lib[\\/]signing[\\/]/ },
              { name: 'vendor-react', test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
              { name: 'vendor-router', test: /[\\/]node_modules[\\/](react-router|react-router-dom)[\\/]/ },
            ],
          },
        },
      },
      chunkSizeWarningLimit: 1024,
    },
    server: {
      host: env.CLIENT_HOST?.trim() || 'localhost',
      port: clientPort,
      proxy: {
        '/api': {
          target: `http://localhost:${serverPort}`,
          changeOrigin: false,
          secure: false,
          cookieDomainRewrite: {
            localhost: '',
          },
        },
        '/call': {
          target: `http://localhost:${serverPort}`,
          changeOrigin: false,
          secure: false,
        },
      },
    },
    resolve: {
      preserveSymlinks: true,
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
        '@shared': path.resolve(import.meta.dirname, './shared'),
      },
    },
  }
})
