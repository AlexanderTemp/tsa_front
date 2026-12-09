import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { FormFilePlan, PlannedFile } from '../../../src/dev/form-builder/core/file-plan'
import { GeneratorError } from './errors'

/**
 * Sistema de archivos virtual de una generación: lee del disco y de lo ya planificado, y acumula los
 * cambios sin escribirlos. Así varios generadores encadenados se calculan juntos antes de tocar el disco.
 */
export function createWorkspace(root: string) {
  const drafts = new Map<string, string>()
  const notes: string[] = []
  const absolute = (relativePath: string) => path.join(root, relativePath)

  return {
    root,
    exists(relativePath: string) {
      const prefix = `${relativePath.replace(/\/$/, '')}/`
      return drafts.has(relativePath) || [...drafts.keys()].some(draft => draft.startsWith(prefix)) || existsSync(absolute(relativePath))
    },
    read(relativePath: string) {
      const draft = drafts.get(relativePath)
      if (draft !== undefined) return draft
      return existsSync(absolute(relativePath)) ? readFileSync(absolute(relativePath), 'utf8') : null
    },
    write(relativePath: string, content: string) {
      drafts.set(relativePath, content)
    },
    changes() {
      return [...drafts].map(([relativePath, content]) => ({ content, path: relativePath }))
    },
    note(message: string) {
      if (!notes.includes(message)) notes.push(message)
    },
    notes() {
      return [...notes]
    },
  }
}

export type GeneratorWorkspace = ReturnType<typeof createWorkspace>

export function hashContent(content: string) {
  return createHash('sha256').update(content).digest('hex')
}

export function readIfExists(filePath: string) {
  return existsSync(filePath) ? readFileSync(filePath, 'utf8') : ''
}

export function formatSource(root: string, relativePath: string, source: string) {
  return execFileSync('bunx', ['biome', 'check', '--write', `--stdin-file-path=${relativePath}`], {
    cwd: root,
    encoding: 'utf8',
    input: source,
    maxBuffer: 10 * 1024 * 1024,
  })
}

function formatSourceAsync(root: string, relativePath: string, source: string) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn('bunx', ['biome', 'check', '--write', `--stdin-file-path=${relativePath}`], { cwd: root })
    let output = ''
    let errors = ''
    child.stdout.on('data', chunk => {
      output += chunk
    })
    child.stderr.on('data', chunk => {
      errors += chunk
    })
    child.on('error', reject)
    child.on('close', code => {
      if (code === 0) resolve(output)
      else reject(new GeneratorError(`Biome no pudo procesar ${relativePath}. ${errors.trim()}`, 500))
    })
    child.stdin.end(source)
  })
}

export async function planChanges(
  root: string,
  changes: Array<{ content: string; path: string }>,
  notes: string[] = []
): Promise<FormFilePlan> {
  const files = await Promise.all(
    changes.map(async ({ content, path: relativePath }): Promise<PlannedFile> => {
      const before = readIfExists(path.join(root, relativePath))
      const after = await formatSourceAsync(root, relativePath, content)
      return {
        after,
        before,
        beforeHash: hashContent(before),
        path: relativePath,
        status: !before ? 'create' : before === after ? 'unchanged' : 'update',
      }
    })
  )

  return { files, notes }
}

/** Escribe el plan si nada cambió en disco desde que se calculó; si algo cambió, no escribe ningún archivo. */
export function applyPlannedFiles(root: string, files: PlannedFile[], expectedHashes: Record<string, string>) {
  for (const file of files) {
    if (expectedHashes[file.path] !== hashContent(readIfExists(path.join(root, file.path)))) {
      throw new GeneratorError(`${file.path} cambió desde la vista previa. Revisa los cambios de nuevo.`, 409)
    }
  }

  const changed = files.filter(file => file.status === 'create' || file.status === 'update')

  for (const file of changed) {
    const absolutePath = path.join(root, file.path)
    mkdirSync(path.dirname(absolutePath), { recursive: true })
    writeFileSync(absolutePath, file.after, 'utf8')
  }

  return changed.map(file => file.path)
}

export function runCodegen(root: string, stdio: 'ignore' | 'inherit' = 'ignore') {
  execFileSync('bun', ['run', 'generate:codegen'], { cwd: root, stdio })
}
