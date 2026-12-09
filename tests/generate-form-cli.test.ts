import { describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { sampleSpec } from './fixtures/form-builder-sample'

const projectRoot = path.join(import.meta.dir, '..')
const componentPath = 'src/features/dashboard/components/solicitud-form.tsx'
const schemaPath = 'shared/schemas/dashboard/solicitud-form.schema.ts'
const contractsPath = 'shared/contracts/dashboard.contracts.ts'
const serverActionsPath = 'server/actions/dashboard/dashboard.actions.ts'
const clientActionsPath = 'src/features/dashboard/lib/dashboard.actions.ts'

function createFixture() {
  const root = mkdtempSync(path.join(tmpdir(), 'generate-form-cli-'))
  const write = (relativePath: string, content: string) => {
    const absolutePath = path.join(root, relativePath)
    mkdirSync(path.dirname(absolutePath), { recursive: true })
    writeFileSync(absolutePath, content)
  }

  write('scripts/generate-form.ts', readFileSync(path.join(projectRoot, 'scripts/generate-form.ts'), 'utf8'))
  mkdirSync(path.join(root, 'scripts'), { recursive: true })
  symlinkSync(path.join(projectRoot, 'scripts/_shared'), path.join(root, 'scripts/_shared'), 'dir')
  symlinkSync(path.join(projectRoot, 'node_modules'), path.join(root, 'node_modules'), 'dir')
  mkdirSync(path.join(root, 'src'), { recursive: true })
  symlinkSync(path.join(projectRoot, 'src/dev'), path.join(root, 'src/dev'), 'dir')
  write('src/features/dashboard/manifest.tsx', 'export default {}\n')

  const originalContracts = `const dashboardActionContracts = {
  submitSolicitud: defineProtectedActionContract<{ accepted: true }>()({ name: 'dashboard.submitSolicitud' }),
}
`
  write(contractsPath, originalContracts)

  return { originalContracts, root }
}

function expectCollisionWithoutPartialFiles(dryRun: boolean) {
  const fixture = createFixture()
  try {
    const result = spawnSync(
      'bun',
      [
        path.join(fixture.root, 'scripts/generate-form.ts'),
        '--feature',
        'dashboard',
        '--name',
        'solicitud',
        '--with-action',
        ...(dryRun ? ['--dry-run'] : []),
      ],
      { cwd: fixture.root, encoding: 'utf8', timeout: 30_000 }
    )
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`

    expect(result.error).toBeUndefined()
    expect(result.status).not.toBe(0)
    expect(output).toContain('submitSolicitud')
    expect(existsSync(path.join(fixture.root, componentPath))).toBe(false)
    expect(existsSync(path.join(fixture.root, schemaPath))).toBe(false)
    expect(existsSync(path.join(fixture.root, serverActionsPath))).toBe(false)
    expect(existsSync(path.join(fixture.root, clientActionsPath))).toBe(false)
    expect(readFileSync(path.join(fixture.root, contractsPath), 'utf8')).toBe(fixture.originalContracts)
  } finally {
    rmSync(fixture.root, { force: true, recursive: true })
  }
}

describe('generate-form CLI clásico', () => {
  test('rechaza un formulario del editor y conserva el spec sugiriendo --spec', () => {
    const fixture = createFixture()
    try {
      const specPath = path.join(fixture.root, 'src/features/dashboard/forms/solicitud.form.json')
      const editorSpec = `${JSON.stringify(
        {
          ...sampleSpec,
          action: { ...sampleSpec.action, name: 'submit-solicitud' },
          feature: 'dashboard',
          name: 'solicitud',
        },
        null,
        2
      )}\n`
      mkdirSync(path.dirname(specPath), { recursive: true })
      writeFileSync(specPath, editorSpec)

      const result = spawnSync(
        'bun',
        [path.join(fixture.root, 'scripts/generate-form.ts'), '--feature', 'dashboard', '--name', 'solicitud'],
        { cwd: fixture.root, encoding: 'utf8', timeout: 30_000 }
      )
      const output = `${result.stdout ?? ''}${result.stderr ?? ''}`

      expect(result.error).toBeUndefined()
      expect({
        recommendsSpec: output.includes('--spec'),
        componentWritten: existsSync(path.join(fixture.root, componentPath)),
        schemaWritten: existsSync(path.join(fixture.root, schemaPath)),
        spec: readFileSync(specPath, 'utf8'),
        status: result.status,
      }).toEqual({
        recommendsSpec: true,
        componentWritten: false,
        schemaWritten: false,
        spec: editorSpec,
        status: 1,
      })
    } finally {
      rmSync(fixture.root, { force: true, recursive: true })
    }
  })

  test('rechaza una colisión de action antes de escribir archivos', () => {
    expectCollisionWithoutPartialFiles(false)
  })

  test('valida la colisión de action también durante dry-run', () => {
    expectCollisionWithoutPartialFiles(true)
  })
})
