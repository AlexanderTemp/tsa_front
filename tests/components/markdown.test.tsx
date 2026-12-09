import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Markdown } from '@/shared/ui/markdown/markdown'

function renderMarkdown(source: string) {
  return render(
    <MemoryRouter>
      <Markdown>{source}</Markdown>
    </MemoryRouter>
  )
}

describe('Markdown', () => {
  test('conserva los saltos de línea de un bloque sin lenguaje', () => {
    const { container } = renderMarkdown('```\nuno\ndos\n```')

    expect(container.querySelector('pre code')?.textContent).toBe('uno\ndos')
  })

  test('resalta los bloques con un lenguaje conocido', () => {
    const { container } = renderMarkdown('```ts\nconst total = 1\n```')

    expect(container.querySelector('pre code.hljs.language-ts .hljs-keyword')?.textContent).toBe('const')
    expect(screen.getByText('ts')).toBeInTheDocument()
  })

  test('elimina scripts, eventos y clases del HTML incrustado', () => {
    const { container } = renderMarkdown('<script>alert(1)</script>\n\n<p class="fixed inset-0" onclick="robar()">hola</p>')
    const paragraph = screen.getByText('hola')

    expect(container.querySelector('script')).toBeNull()
    expect(paragraph).not.toHaveAttribute('class')
    expect(paragraph).not.toHaveAttribute('onclick')
  })

  test('distingue rutas internas, enlaces externos y mailto', () => {
    renderMarkdown('[Panel](/dashboard) [Sitio](https://example.com) [Correo](mailto:ana@example.com) [Malo](javascript:alert(1))')

    expect(screen.getByRole('link', { name: 'Panel' })).toHaveAttribute('href', '/dashboard')
    expect(screen.getByRole('link', { name: /Sitio/ })).toHaveAttribute('target', '_blank')
    expect(screen.getByRole('link', { name: 'Correo' })).toHaveAttribute('href', 'mailto:ana@example.com')
    expect(screen.getByRole('link', { name: 'Correo' })).not.toHaveAttribute('target')
    expect(screen.queryByRole('link', { name: 'Malo' })).toBeNull()
  })

  test('muestra listas de tareas con casillas de solo lectura', () => {
    renderMarkdown('- [x] Hecho\n- [ ] Pendiente')
    const [done, pending] = screen.getAllByRole('checkbox')

    expect(done).toBeChecked()
    expect(done).toBeDisabled()
    expect(pending).not.toBeChecked()
  })
})
