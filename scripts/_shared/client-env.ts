const clientEnvironmentKeyPattern = /^VITE_[A-Z0-9_]+$/
const environmentAssignmentPattern = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/

export function parseClientEnvironmentKeys(source: string) {
  const keys: string[] = []
  const seenKeys = new Set<string>()

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) {
      continue
    }

    const match = line.match(environmentAssignmentPattern)
    if (!match) {
      if (line.startsWith('VITE_')) {
        throw new Error(`Declaración de variable de cliente inválida: ${line}`)
      }
      continue
    }

    const key = match[1]
    if (!key.startsWith('VITE_')) {
      continue
    }

    if (!clientEnvironmentKeyPattern.test(key)) {
      throw new Error(`Nombre de variable de cliente inválido: ${key}`)
    }

    if (seenKeys.has(key)) {
      throw new Error(`Variable de cliente duplicada en .env.example: ${key}`)
    }

    seenKeys.add(key)
    keys.push(key)
  }

  if (keys.length === 0) {
    throw new Error('No se encontraron variables VITE_* en .env.example')
  }

  return keys.sort()
}

export function buildClientEnvTemplate(keys: readonly string[]) {
  const header = '# ARCHIVO GENERADO AUTOMÁTICAMENTE\n# NO EDITAR MANUALMENTE\n\n'
  const body = keys.map(key => `${key}=`).join('\n')
  return `${header}${body}\n`
}

export function buildClientEnvTypes(keys: readonly string[]) {
  const properties = keys.map(key => `  readonly ${key}?: string`).join('\n')

  return `// ARCHIVO GENERADO AUTOMÁTICAMENTE DESDE .env.example
// NO EDITAR MANUALMENTE

interface ImportMetaEnv {
${properties}
}
`
}
