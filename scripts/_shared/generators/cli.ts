import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { z } from 'zod'
import { fail, printDryRun, printUsage, success, warn } from '../cli'
import { applyPlannedFiles, createWorkspace, type GeneratorWorkspace, planChanges, runCodegen } from './workspace'

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')

export function parseCliArguments(argv: string[], usage: string) {
  const args = new Map<string, string | true>()

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (!argument.startsWith('--') && argument !== '-h') continue

    const nextArgument = argv[index + 1]
    if (!nextArgument || nextArgument.startsWith('--')) {
      args.set(argument, true)
      continue
    }

    args.set(argument, nextArgument)
    index += 1
  }

  if (args.has('--help') || args.has('-h')) {
    printUsage(usage)
    process.exit(0)
  }

  return {
    has: (name: string) => args.has(name),
    string: (name: string) => {
      const value = args.get(name)
      return typeof value === 'string' ? value : undefined
    },
  }
}

export function parseOptions<Schema extends z.ZodType>(schema: Schema, value: unknown): z.infer<Schema> {
  const result = schema.safeParse(value)

  if (!result.success) {
    fail(result.error.issues.map(issue => `${issue.path.join('.') || 'opciones'}: ${issue.message}`).join(' '))
  }

  return result.data
}

export function splitList(value: string | undefined) {
  return (value ?? '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)
}

export async function runGenerator(plan: (workspace: GeneratorWorkspace) => void, options: { dryRun: boolean; message: string }) {
  try {
    const workspace = createWorkspace(repositoryRoot)
    plan(workspace)
    const changes = workspace.changes()

    if (options.dryRun) {
      printDryRun(changes.map(change => change.path))
      workspace.notes().forEach(warn)
      return
    }

    const { files } = await planChanges(repositoryRoot, changes)
    applyPlannedFiles(repositoryRoot, files, Object.fromEntries(files.map(file => [file.path, file.beforeHash])))
    runCodegen(repositoryRoot, 'inherit')
    success(options.message)
    workspace.notes().forEach(warn)
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error))
  }
}
