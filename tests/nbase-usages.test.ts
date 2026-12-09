import { describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { readUsedNbaseOperations } from '../scripts/_shared/nbase-operations'
import { scanNbaseUsages } from '../scripts/_shared/nbase-usages'

const projectRoot = path.join(import.meta.dir, '..')

describe('uso de los endpoints del backend', () => {
  const usages = new Map(scanNbaseUsages(projectRoot).map(usage => [usage.operation, usage]))

  test('cubre los mismos endpoints que verifica el contrato', () => {
    expect(new Set(usages.keys())).toEqual(readUsedNbaseOperations(projectRoot))
  })

  test('llega a las server actions a través de los servicios', () => {
    expect(usages.get('GET /api/v1/users')).toEqual({ actions: ['admin.loadUsers'], entries: [], operation: 'GET /api/v1/users' })
    expect(usages.get('PATCH /api/v1/users/{id}')?.actions).toEqual(['admin.saveUser', 'admin.setUserActive'])
    // nbaseReopenSession (nbase-backend) inicia sesión de nuevo tras cambiar la contraseña.
    expect(usages.get('POST /api/v1/auth/login')?.actions).toEqual(['auth.login', 'auth.recoverPassword'])
  })

  test('identifica las rutas del BFF y la validación de sesión de las actions protegidas', () => {
    expect(usages.get('GET /api/v1/users/{id}/photo')?.entries).toEqual(['server.ts › GET /api/users/:id/:image{photo|cover}'])
    expect(usages.get('GET /api/v1/users/{id}/cover')?.entries).toEqual(['server.ts › GET /api/users/:id/:image{photo|cover}'])
    expect(usages.get('GET /api/v1/auth/me')?.entries).toContain('Todas las actions protegidas (protectedAction)')
  })

  test('resuelve grupos con claves locales repetidas por sus imports y nombres completos', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'nbase-usages-'))
    const write = (relativePath: string, content: string) => {
      const absolutePath = path.join(root, relativePath)
      mkdirSync(path.dirname(absolutePath), { recursive: true })
      writeFileSync(absolutePath, content)
    }

    try {
      write('server.ts', '')
      write('tsconfig.json', JSON.stringify({ compilerOptions: { baseUrl: '.', paths: { '@shared/*': ['shared/*'] } } }))
      write(
        'shared/contracts/accounts.contracts.ts',
        `const accountsActionContracts = {
  load: defineProtectedActionContract<{ data: Array<{ id: string }> }>()({ name: \`accounts.load\` }),
}
export default accountsActionContracts
`
      )
      write(
        'shared/contracts/reports.contracts.ts',
        `const reportsActionContracts = {
  load: defineProtectedActionContract<{ data: Array<{ id: string }> }>()({ name: 'reports.load' }),
}
export { reportsActionContracts }
`
      )
      write(
        'server/actions/accounts/accounts.actions.ts',
        `import accounts from '../../../shared/contracts/accounts.contracts'

const load = protectedAction(accounts.load, async (_input, token) =>
  nbaseRequest(token, { method: 'GET', path: '/accounts' })
)
`
      )
      write(
        'server/actions/reports/reports.actions.ts',
        `import { reportsActionContracts as reportContracts } from '@shared/contracts/reports.contracts'

const load = protectedAction(reportContracts.load, async (_input, token) =>
  nbaseRequest(token, { method: 'GET', path: '/reports' })
)
`
      )

      const fixtureUsages = scanNbaseUsages(root)

      expect(fixtureUsages).toContainEqual({ actions: ['accounts.load'], entries: [], operation: 'GET /api/v1/accounts' })
      expect(fixtureUsages).toContainEqual({ actions: ['reports.load'], entries: [], operation: 'GET /api/v1/reports' })
    } finally {
      rmSync(root, { force: true, recursive: true })
    }
  })
})
