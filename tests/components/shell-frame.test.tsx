import { describe, expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { ResolvedShellPanel } from '@/app/layouts/shell-frame'
import { appIcons } from '@/shared/ui/icon/catalog'

// Los manifests reales se cargan con `import.meta.glob`, que solo existe en Vite.
mock.module('@/app/router/app-manifests', () => ({ appManifests: [] }))
const { ShellFrame } = await import('@/app/layouts/shell-frame')

const action = {
  id: 'demo.open',
  label: 'Abrir estilo',
  description: 'Navega al módulo de referencia visual.',
  icon: appIcons.page.styleDemo,
  to: '/demo/style',
}
const otherAction = {
  id: 'demo.back',
  label: 'Ver contenedor',
  description: 'Vuelve al contenedor.',
  icon: appIcons.sidebarPage.featureBuilder,
  to: '/demo/simple',
} as const

function renderFrame(panel: ResolvedShellPanel) {
  return (
    <MemoryRouter>
      <ShellFrame categories={[]} headbar={null} panel={panel}>
        <p>Contenido</p>
      </ShellFrame>
    </MemoryRouter>
  )
}

describe('ShellFrame', () => {
  test('las acciones con id repetido no se acumulan al cambiar de panel', () => {
    const { rerender } = render(renderFrame({ title: 'Primera', actionItems: [action, action, action] }))
    expect(screen.getAllByRole('button', { name: 'Abrir estilo' })).toHaveLength(3)

    rerender(renderFrame({ title: 'Segunda', actionItems: [otherAction] }))
    expect(screen.queryAllByRole('button', { name: 'Abrir estilo' })).toHaveLength(0)
    expect(screen.getAllByRole('button', { name: 'Ver contenedor' })).toHaveLength(1)

    rerender(renderFrame({ title: 'Primera', actionItems: [action, action, action] }))
    expect(screen.getAllByRole('button', { name: 'Abrir estilo' })).toHaveLength(3)
  })
})
