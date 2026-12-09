import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { lazyRouteComponent } from '@/app/router/lazy-route'

function Page() {
  return <p>Contenido de la página</p>
}

describe('lazyRouteComponent', () => {
  test('una ruta ya precargada se muestra en el primer render, sin el estado de carga', async () => {
    const Route = lazyRouteComponent(async () => ({ page: Page }), 'page')
    await Route.preload()

    render(<Route />)

    expect(screen.getByText('Contenido de la página')).toBeDefined()
    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  test('sin precarga muestra el estado de carga y luego la página', async () => {
    const Route = lazyRouteComponent(async () => ({ page: Page }), 'page')

    render(<Route />)

    expect(screen.getByRole('progressbar')).toBeDefined()
    expect(await screen.findByText('Contenido de la página')).toBeDefined()
  })
})
