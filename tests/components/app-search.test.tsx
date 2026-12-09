import { afterEach, describe, expect, mock, test } from 'bun:test'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { preferencesActions } from '@/shared/stores/preferences.store'
import { searchActions } from '@/shared/stores/search.store'

// El registro real lee los manifests con `import.meta.glob`, que solo existe en Vite.
const entry = (to: string, title: string) => ({ access: 'protected', id: to, keywords: [], section: 'Administración', title, to })
mock.module('@/app/search/search-registry', () => ({
  resolveSearchEntries: () => [entry('/admin/users', 'Usuarios'), entry('/admin/roles', 'Roles')],
}))
const { AppSearch } = await import('@/shared/ui/search/app-search')

describe('AppSearch', () => {
  afterEach(() => {
    searchActions.close()
    preferencesActions.setOwner(null)
    localStorage.clear()
  })

  test('filtra las páginas por una etiqueta del usuario', async () => {
    const user = userEvent.setup()
    preferencesActions.setOwner('ana')
    preferencesActions.setTags('/admin/users', ['Diario'])
    render(
      <MemoryRouter>
        <AppSearch />
      </MemoryRouter>
    )
    // Al montarse, el efecto de cambio de ruta cierra la búsqueda: se abre después, como lo haría el usuario.
    act(() => searchActions.open())

    const tagButton = await screen.findByRole('button', { name: 'Diario' })
    expect(screen.getAllByRole('option')).toHaveLength(2)

    await user.click(tagButton)

    expect(tagButton).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual([expect.stringContaining('Usuarios')])
  })
})
