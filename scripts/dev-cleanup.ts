/**
 * Termina procesos de desarrollo huérfanos de ESTE proyecto (vite, bun --watch,
 * chokidar, concurrently). Ocurren cuando la terminal muere abruptamente y
 * `concurrently` no alcanza a matar su árbol de procesos.
 *
 * Solo mata procesos cuyo directorio de trabajo (`/proc/<pid>/cwd`) es la raíz
 * del proyecto y cuya línea de comando coincide con un proceso de dev, por lo
 * que nunca afecta a otros proyectos ni al editor.
 */
import { readdirSync, readFileSync, readlinkSync } from 'node:fs'

const projectDir = process.cwd()

const devProcessPatterns = [
  /bun --watch server\.ts/,
  /\bchokidar\b/,
  /\bvite\b/,
  /\bconcurrently\b/,
  /bun run (dev:(client|server|codegen|icons)|generate:(codegen|icons))/,
]

function getParentPid(pid: number): number | null {
  try {
    const status = readFileSync(`/proc/${pid}/status`, 'utf8')
    const match = status.match(/^PPid:\s+(\d+)/m)
    return match ? Number(match[1]) : null
  } catch {
    return null
  }
}

function collectAncestors(): Set<number> {
  const ancestors = new Set<number>()
  let current: number | null = process.pid

  while (current && current > 0 && !ancestors.has(current)) {
    ancestors.add(current)
    current = getParentPid(current)
  }

  return ancestors
}

function findOrphanPids(ancestors: Set<number>): Array<{ pid: number; cmdline: string }> {
  const orphans: Array<{ pid: number; cmdline: string }> = []

  for (const entry of readdirSync('/proc')) {
    if (!/^\d+$/.test(entry)) {
      continue
    }

    const pid = Number(entry)

    if (ancestors.has(pid)) {
      continue
    }

    let cwd = ''
    let cmdline = ''

    try {
      cwd = readlinkSync(`/proc/${pid}/cwd`)
      cmdline = readFileSync(`/proc/${pid}/cmdline`, 'utf8').replaceAll('\0', ' ').trim()
    } catch {
      continue
    }

    if (cwd !== projectDir || !cmdline) {
      continue
    }

    if (devProcessPatterns.some(pattern => pattern.test(cmdline))) {
      orphans.push({ pid, cmdline })
    }
  }

  return orphans
}

function kill(pid: number, signal: NodeJS.Signals): boolean {
  try {
    process.kill(pid, signal)
    return true
  } catch {
    return false
  }
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

async function main() {
  if (process.platform !== 'linux') {
    return
  }

  const orphans = findOrphanPids(collectAncestors())

  if (orphans.length === 0) {
    return
  }

  for (const { pid, cmdline } of orphans) {
    if (kill(pid, 'SIGTERM')) {
      console.log(`[dev-cleanup] SIGTERM → PID ${pid}: ${cmdline.slice(0, 100)}`)
    }
  }

  await new Promise(resolve => setTimeout(resolve, 700))

  for (const { pid } of orphans) {
    if (isAlive(pid)) {
      kill(pid, 'SIGKILL')
      console.log(`[dev-cleanup] SIGKILL → PID ${pid}`)
    }
  }

  console.log(`[dev-cleanup] ${orphans.length} proceso(s) huérfano(s) terminados.`)
}

await main()
