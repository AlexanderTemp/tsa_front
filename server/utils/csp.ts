import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'

const inlineScriptPattern = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi

/**
 * Hashes para permitir los scripts inline en la CSP sin 'unsafe-inline'. Se calculan al arrancar, después de que
 * `import-meta-env` reemplace el placeholder de variables de entorno, para que coincidan con el HTML servido.
 */
export function getInlineScriptHashes(indexHtmlPath = './dist/index.html'): string[] {
  if (!existsSync(indexHtmlPath)) {
    return []
  }

  const html = readFileSync(indexHtmlPath, 'utf8')
  const hashes: string[] = []

  for (const match of html.matchAll(inlineScriptPattern)) {
    const content = match[1]

    if (!content?.trim()) {
      continue
    }

    const hash = createHash('sha256').update(content, 'utf8').digest('base64')
    hashes.push(`'sha256-${hash}'`)
  }

  return hashes
}

export function getExtraConnectSources(): string[] {
  const raw = process.env.CSP_CONNECT_SRC || ''
  return raw
    .split(/\s+/)
    .map(source => source.trim())
    .filter(Boolean)
}
