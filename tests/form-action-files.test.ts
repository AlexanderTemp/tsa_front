import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import {
  appendActionToClientFile,
  appendActionToContractsFile,
  appendActionToServerFile,
  createClientActionFile,
  createContractsFile,
  createServerActionFile,
  type FormActionFileOptions,
  removeActionFromClientFile,
  removeActionFromContractsFile,
  removeActionFromServerFile,
} from '../scripts/_shared/form-action-files'

// `admin` es permanente: los archivos reales de acciones siguen existiendo tras `bun run demo:remove`.
const options: FormActionFileOptions = {
  access: 'protected',
  actionName: 'submit-solicitud',
  featureDirectoryName: 'admin',
  featureKey: 'admin',
  formName: 'solicitud',
  permissions: [],
  roles: [],
  title: 'Solicitud',
}

const compact = (source: string) => source.replace(/\s+/g, ' ').trim()

describe('form action files', () => {
  test('quitar la action deja los archivos de la feature como estaban', () => {
    const cases = [
      ['shared/contracts/admin.contracts.ts', appendActionToContractsFile, removeActionFromContractsFile],
      ['server/actions/admin/admin.actions.ts', appendActionToServerFile, removeActionFromServerFile],
      ['src/features/admin/lib/admin.actions.ts', appendActionToClientFile, removeActionFromClientFile],
    ] as const

    for (const [filePath, append, remove] of cases) {
      const original = readFileSync(filePath, 'utf8')
      const removal = remove(append(original, options), options)

      expect({ filePath, found: removal.found }).toEqual({ filePath, found: true })
      expect(compact(removal.source)).toBe(compact(original))
    }
  })

  test('conserva una action que valida con el schema de otro formulario', () => {
    const contracts = appendActionToContractsFile(readFileSync('shared/contracts/admin.contracts.ts', 'utf8'), {
      ...options,
      formName: 'otro',
    })

    expect(removeActionFromContractsFile(contracts, options)).toEqual({ found: false, source: contracts })
  })

  test('en archivos creados para el formulario quita también los imports que quedan sin uso', () => {
    const contracts = removeActionFromContractsFile(createContractsFile(options), options).source

    expect(contracts).not.toContain('defineProtectedActionContract')
    expect(contracts).not.toContain('solicitud-form.schema')
    expect(contracts).toMatch(/const adminActionContracts = \{\s*\} as const/)
    expect(removeActionFromClientFile(createClientActionFile(options), options).source.trim()).toBe('')
  })

  test('escapa el título en el código generado', () => {
    const source = createServerActionFile({ ...options, title: "Solicitud O'Higgins \\ anexo" })
    const { diagnostics } = ts.transpileModule(source, { reportDiagnostics: true })

    expect(diagnostics ?? []).toHaveLength(0)
    expect(source).toContain("'Solicitud O\\'Higgins \\\\ anexo enviado correctamente.'")
  })
})
