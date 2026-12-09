import { describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

const projectRoot = resolve(import.meta.dir, '../..')
const fixturePath = resolve(import.meta.dir, 'fixtures/action-signature-policy.ts')
const resultPrefix = 'ACTION_SIGNATURE_POLICY_RESULT:'

describe('server action signature policy', () => {
  test('requires remote-IP signatures, permits unsigned localhost, and rejects replay', () => {
    const child = spawnSync(process.execPath, ['--no-env-file', 'run', fixturePath], {
      cwd: projectRoot,
      encoding: 'utf8',
      env: Object.fromEntries([
        ['PATH', process.env.PATH ?? ''],
        ['LOGGER_LEVEL', 'fatal'],
      ]),
      timeout: 15_000,
    })

    if (child.error) {
      throw child.error
    }

    expect(child.status, child.stderr || child.stdout).toBe(0)
    const resultLine = child.stdout.split('\n').find(line => line.startsWith(resultPrefix))

    if (!resultLine) {
      throw new Error(child.stderr || child.stdout || 'Action signature policy fixture did not report a result')
    }

    expect(JSON.parse(resultLine.slice(resultPrefix.length))).toEqual({
      remoteWithoutSignature: 401,
      loopbackWithoutSignature: 404,
      signedRemote: 404,
      replayedRemote: 401,
    })
  })
})
