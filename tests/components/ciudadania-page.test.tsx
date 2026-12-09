import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CiudadaniaPage } from '@/features/auth/pages/ciudadania-page'

function renderCallback(query: string) {
  render(
    <MemoryRouter initialEntries={[`/ciudadania-autorizar?${query}`]}>
      <CiudadaniaPage />
    </MemoryRouter>
  )
}

describe('CiudadaniaPage', () => {
  test('muestra un mensaje fijo cuando la persona cancela en Ciudadanía, no el texto de la URL', async () => {
    renderCallback('error=access_denied&error_description=Llame%20al%20555-0000')

    expect(await screen.findByText('Se canceló el inicio de sesión en Ciudadanía Digital.')).toBeInTheDocument()
    expect(screen.queryByText(/555-0000/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver al inicio de sesión' })).toBeInTheDocument()
  })
})
