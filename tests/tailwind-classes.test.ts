import { describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const projectRoot = join(import.meta.dir, '..')
const cliPath = join(projectRoot, 'scripts/check-tailwind-classes.ts')

async function runCheck(root: string, write = false) {
  const child = Bun.spawn([Bun.which('bun') ?? 'bun', 'run', cliPath, ...(write ? ['--write'] : [])], {
    cwd: root,
    stdin: 'ignore',
    stdout: 'pipe',
    stderr: 'pipe',
  })

  const [exitCode, stdout, stderr] = await Promise.all([child.exited, new Response(child.stdout).text(), new Response(child.stderr).text()])

  return { exitCode, stdout, stderr }
}

describe('check:tailwind CLI', () => {
  test('rewrites only class-bearing values and remains idempotent', async () => {
    const root = mkdtempSync(join(tmpdir(), 'tailwind-classes-'))

    try {
      mkdirSync(join(root, 'src/styles'), { recursive: true })
      mkdirSync(join(root, 'scripts'), { recursive: true })
      mkdirSync(join(root, 'shared'), { recursive: true })
      symlinkSync(join(projectRoot, 'node_modules'), join(root, 'node_modules'), 'dir')

      const cssPath = join(root, 'src/styles/globals.css')
      const appPath = join(root, 'src/App.tsx')
      const generatorPath = join(root, 'scripts/generator.ts')
      const sharedPath = join(root, 'shared/style-contract.ts')

      const css = '@import "tailwindcss";\n'
      const app = `// 🌿 Revisión de estilos: acción y ejecución
export function Demo({ active, layout, classCandidate }: { active: boolean; layout: string; classCandidate?: string }) {
  const isFlexLayout = layout === 'flex-grow'

  return (
    <>
      <div className="flex-grow w-[16px]">🌱 edición</div>
      <div buttonClassName={\`flex-grow\`} />
      <div panelClassName={active ? 'flex-grow' : 'w-[16px]'} />
      <div className={active && 'flex-grow'} />
      <div className={classCandidate || 'flex-grow'} />
      <div className={classCandidate ?? 'w-[16px]'} />
      <div className={'flex-grow' || 'w-[16px]'} />
      <div className={'flex-grow' ?? 'w-[16px]'} />
      <div className={layout === 'flex-grow' ? 'flex-grow' : 'w-[16px]'} />
      <div className={\`flex-grow \${active ? 'flex-grow' : 'w-[16px]'} w-[16px]\`} />
      <div className={\`prefix-\${active ? 'flex-grow' : 'w-[16px]'}-suffix\`} />
      <p title="flex-grow">flex-grow</p>
    </>
  )
}
`
      const expectedApp = `// 🌿 Revisión de estilos: acción y ejecución
export function Demo({ active, layout, classCandidate }: { active: boolean; layout: string; classCandidate?: string }) {
  const isFlexLayout = layout === 'flex-grow'

  return (
    <>
      <div className="grow w-4">🌱 edición</div>
      <div buttonClassName={\`grow\`} />
      <div panelClassName={active ? 'grow' : 'w-4'} />
      <div className={active && 'grow'} />
      <div className={classCandidate || 'grow'} />
      <div className={classCandidate ?? 'w-4'} />
      <div className={'grow' || 'w-4'} />
      <div className={'grow' ?? 'w-4'} />
      <div className={layout === 'flex-grow' ? 'grow' : 'w-4'} />
      <div className={\`grow \${active ? 'flex-grow' : 'w-[16px]'} w-4\`} />
      <div className={\`prefix-\${active ? 'flex-grow' : 'w-[16px]'}-suffix\`} />
      <p title="flex-grow">flex-grow</p>
    </>
  )
}
`
      const generator = `const cssProperty = 'flex-grow'
const declaration = \`\${cssProperty}: 1\`
const generatedVisibility = \`export const isVisible = (filter: boolean) => !filter\`
const generatedMarkup = \`<div className="flex-grow" />\`
const plainText = 'flex-grow w-[16px] acción 🌿'
`
      const shared = `export const classConfig = {
  className: 'flex-grow',
  classNames: { root: 'w-[16px]' },
  title: 'flex-grow',
}
export const layoutCondition = (layout: string) => layout === 'flex-grow'
`
      const expectedShared = `export const classConfig = {
  className: 'grow',
  classNames: { root: 'w-4' },
  title: 'flex-grow',
}
export const layoutCondition = (layout: string) => layout === 'flex-grow'
`

      writeFileSync(cssPath, css)
      writeFileSync(appPath, app)
      writeFileSync(generatorPath, generator)
      writeFileSync(sharedPath, shared)

      const dryRun = await runCheck(root)
      expect(dryRun.exitCode).toBe(1)
      expect(readFileSync(appPath, 'utf8')).toBe(app)
      expect(readFileSync(generatorPath, 'utf8')).toBe(generator)
      expect(readFileSync(sharedPath, 'utf8')).toBe(shared)

      const writeRun = await runCheck(root, true)
      expect(writeRun.exitCode).toBe(0)
      expect(readFileSync(cssPath, 'utf8')).toBe(css)
      expect(readFileSync(appPath, 'utf8')).toBe(expectedApp)
      expect(readFileSync(generatorPath, 'utf8')).toBe(generator)
      expect(readFileSync(sharedPath, 'utf8')).toBe(expectedShared)

      const secondDryRun = await runCheck(root)
      expect(secondDryRun.exitCode).toBe(0)
      expect(readFileSync(appPath, 'utf8')).toBe(expectedApp)
      expect(readFileSync(generatorPath, 'utf8')).toBe(generator)
      expect(readFileSync(sharedPath, 'utf8')).toBe(expectedShared)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  }, 15_000)
})
