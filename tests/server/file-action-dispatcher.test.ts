import { expect, test } from 'bun:test'

test('el dispatcher binario conserva firma, protección contra replay, sesión, permisos y schema', async () => {
  const process = Bun.spawn([Bun.which('bun') ?? 'bun', 'run', new URL('./fixtures/file-action-dispatcher.ts', import.meta.url).pathname], {
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
    process.exited,
  ])
  expect({ exitCode, errors: exitCode === 0 ? '' : `${stdout}\n${stderr}` }).toEqual({ exitCode: 0, errors: '' })
  expect(stdout).toContain('Signed file dispatcher verified')
}, 10_000)
