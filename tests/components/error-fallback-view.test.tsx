import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ErrorFallbackView } from '@/shared/ui/error/error-fallback-view'

describe('ErrorFallbackView', () => {
  test('muestra el título, la descripción y el detalle del error', () => {
    render(<ErrorFallbackView error={new Error('Falló la carga de datos')} />)

    expect(screen.getByText('Ocurrió un error inesperado')).toBeInTheDocument()
    expect(screen.getByText('La interfaz encontró un problema y detuvo esta parte de la aplicación.')).toBeInTheDocument()
    expect(screen.getByText('Falló la carga de datos')).toBeInTheDocument()
  })

  test('muestra un detalle por defecto cuando el error no es un Error', () => {
    render(<ErrorFallbackView error={{ raro: true }} />)

    expect(screen.getByText('No se pudo resolver el detalle del error.')).toBeInTheDocument()
  })

  test('ejecuta reset al presionar "Reintentar" y lo oculta si no se provee', async () => {
    const user = userEvent.setup()
    let resetCalls = 0

    const { rerender } = render(<ErrorFallbackView reset={() => resetCalls++} />)
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(resetCalls).toBe(1)

    rerender(<ErrorFallbackView />)
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
  })

  test('reconoce los fallos al cargar un módulo y propone recargar', () => {
    render(
      <ErrorFallbackView error={new Error('Failed to fetch dynamically imported module: /src/pages/stats-page.tsx')} reset={() => {}} />
    )

    expect(screen.getByRole('heading', { name: 'No se pudo cargar esta parte de la aplicación' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Recargar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
  })

  test('sin error no ofrece recargar ni muestra el detalle técnico', () => {
    render(<ErrorFallbackView description="La dirección no existe." title="Página no encontrada" />)

    expect(screen.getByRole('button', { name: 'Volver al inicio' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Recargar' })).not.toBeInTheDocument()
    expect(screen.queryByText('Detalle técnico')).not.toBeInTheDocument()
  })
})
