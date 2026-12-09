import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { visualStyles } from '../src/shared/config/visual-style'

const projectRoot = resolve(import.meta.dir, '..')
const read = (path: string) => readFileSync(resolve(projectRoot, path), 'utf8')

describe('estilos visuales', () => {
  test('el script inicial de index.html acepta los mismos estilos que la configuración', () => {
    const list = /const visualStyles = \[([^\]]*)\]/.exec(read('index.html'))?.[1] ?? ''

    expect(list.match(/'[^']+'/g)?.map(item => item.slice(1, -1))).toEqual([...visualStyles])
  })

  test('cada estilo plano tiene su archivo importado y está en las reglas comunes', () => {
    const globals = read('src/styles/globals.css')
    const shared = read('src/styles/visual-styles.css')

    for (const style of visualStyles.filter(style => style !== 'relieve')) {
      expect(globals).toContain(`@import "./visual-styles/${style}.css";`)
      expect(shared).toContain(`[data-style="${style}"]`)
    }
  })
})
