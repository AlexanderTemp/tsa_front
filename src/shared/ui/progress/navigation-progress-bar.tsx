import type { CSSProperties } from 'react'
import { useEffect, useState } from 'react'
import { useNavigation } from 'react-router-dom'

const INITIAL_VALUE = 0.08
const MAX_LOADING_VALUE = 0.92
const HIDE_DELAY_MS = 120

type ProgressStatus = 'idle' | 'loading' | 'complete'

type Progress = { sequence: number; status: ProgressStatus; value: number }

function nextTrickleDelay() {
  return 120 + Math.round(Math.random() * 300)
}

/**
 * Barra superior mientras React Router prepara la siguiente pantalla: descarga el código de una ruta `lazy` o espera sus
 * loaders. Una navegación que no carga nada, como cambiar la query, no la muestra.
 */
export function NavigationProgressBar() {
  const isNavigating = useNavigation().state !== 'idle'
  const [progress, setProgress] = useState<Progress>({ sequence: 0, status: 'idle', value: 0 })

  useEffect(() => {
    if (!isNavigating) {
      setProgress(current => (current.status === 'loading' ? { ...current, status: 'complete', value: 1 } : current))
      const timer = window.setTimeout(
        () => setProgress(current => (current.status === 'complete' ? { ...current, status: 'idle', value: 0 } : current)),
        HIDE_DELAY_MS
      )
      return () => window.clearTimeout(timer)
    }

    setProgress(current => ({ sequence: current.sequence + 1, status: 'loading', value: INITIAL_VALUE }))

    // El avance es estimado: la descarga de un chunk no informa su progreso.
    let timer: number
    const tick = () => {
      setProgress(current => {
        const step = Math.max((MAX_LOADING_VALUE - current.value) * (0.06 + Math.random() * 0.14), 0.004)
        return { ...current, value: Math.min(MAX_LOADING_VALUE, current.value + step) }
      })
      timer = window.setTimeout(tick, nextTrickleDelay())
    }
    timer = window.setTimeout(tick, nextTrickleDelay())
    return () => window.clearTimeout(timer)
  }, [isNavigating])

  return (
    <div
      aria-hidden="true"
      className="navigation-progress"
      data-status={progress.status}
      data-visible={progress.status !== 'idle'}
      style={{ '--navigation-progress-value': progress.value } as CSSProperties}
    >
      <div className="navigation-progress__bar" key={progress.sequence}>
        <span className="navigation-progress__peg" />
      </div>
    </div>
  )
}
