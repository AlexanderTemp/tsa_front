import { defineConfig, devices } from '@playwright/test'

// Puertos propios para no chocar con `bun run dev` ni con su limpieza de procesos.
const clientPort = Number(process.env.E2E_CLIENT_PORT || 5191)
const serverPort = Number(process.env.E2E_SERVER_PORT || 5091)
const appEnv: Record<string, string> = Object.fromEntries([
  ['CLIENT_PORT', String(clientPort)],
  ['SERVER_PORT', String(serverPort)],
  ['VITE_SKIP_AUTH', 'false'],
  ['VITE_USE_LOCAL_AUTH', 'true'],
])

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${clientPort}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'bun server.ts',
      env: appEnv,
      reuseExistingServer: false,
      // Sin sesión responde 401, que Playwright acepta como servidor listo.
      url: `http://localhost:${serverPort}/api/auth/verify`,
    },
    {
      command: `bun run generate:env-client && bun run generate:icons && vite --port ${clientPort} --strictPort`,
      env: appEnv,
      reuseExistingServer: false,
      url: `http://localhost:${clientPort}`,
    },
  ],
})
