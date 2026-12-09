import { afterEach, describe, expect, test } from 'bun:test'
import { act, cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router-dom'
import { lazyRouteComponent, routeLazy } from '@/app/router/lazy-route'
import { NavigationProgressBar } from '@/shared/ui/progress/navigation-progress-bar'

function Guard({ children }: { children: React.ReactNode }) {
  return children
}

function setup() {
  let resolveModule: (module: Record<string, unknown>) => void = () => undefined
  const ReportsPage = lazyRouteComponent(() => new Promise(resolve => (resolveModule = resolve)), 'reportsPage')
  const reportsElement = (
    <Guard>
      <ReportsPage />
    </Guard>
  )
  const router = createMemoryRouter(
    [
      {
        element: (
          <>
            <NavigationProgressBar />
            <Outlet />
          </>
        ),
        children: [
          { path: '/', element: <p>Inicio</p> },
          { path: '/reportes', element: reportsElement, ...routeLazy(reportsElement) },
        ],
      },
    ],
    { initialEntries: ['/'] }
  )
  const navigationStates: string[] = []
  router.subscribe(state => navigationStates.push(state.navigation.state))
  render(<RouterProvider router={router} />)

  return { navigationStates, resolveModule: (module: Record<string, unknown>) => resolveModule(module), router }
}

const barStatus = () => document.querySelector('.navigation-progress')?.getAttribute('data-status')

describe('carga de pantallas lazy', () => {
  afterEach(cleanup)

  test('mantiene la pantalla actual y muestra la barra mientras descarga la siguiente', async () => {
    const { navigationStates, resolveModule, router } = setup()
    let navigation: Promise<void> = Promise.resolve()

    act(() => {
      navigation = router.navigate('/reportes')
    })
    expect(screen.getByText('Inicio')).toBeDefined()
    expect(barStatus()).toBe('loading')

    await act(async () => {
      resolveModule({ reportsPage: () => <p>Reportes</p> })
      await navigation
    })
    expect(screen.getByText('Reportes')).toBeDefined()
    expect(screen.queryByRole('progressbar', { name: 'Cargando' })).toBeNull()
    expect(barStatus()).toBe('complete')

    navigationStates.length = 0
    await act(() => router.navigate('/reportes?pagina=2'))
    await act(() => router.navigate('/'))
    await act(() => router.navigate('/reportes'))
    expect(navigationStates).not.toContain('loading')
  })
})
