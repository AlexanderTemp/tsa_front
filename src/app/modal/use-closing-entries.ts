import { useEffect, useState } from 'react'
import type { ModalEntrySnapshot } from '@/shared/types/modal.types'

/** Mayor que la salida del modal y el drawer (200 ms): pasado este tiempo la ventana ya no se ve. */
const closingDurationMs = 400

/**
 * Entradas que se acaban de cerrar. Siguen montadas con `isOpen={false}` para que React Aria anime su salida; si
 * se desmontaran al cerrarse, desaparecerían de golpe. Se calculan durante el render y no en un efecto: un render
 * sin la entrada la desmontaría antes de animarla.
 */
export function useClosingEntries(entries: ModalEntrySnapshot[]) {
  const [previousEntries, setPreviousEntries] = useState(entries)
  const [closingEntries, setClosingEntries] = useState<ModalEntrySnapshot[]>([])

  if (previousEntries !== entries) {
    const closed = previousEntries.filter(previous => !entries.some(entry => entry.id === previous.id))
    setPreviousEntries(entries)
    if (closed.length > 0) setClosingEntries(current => [...current, ...closed])
  }

  useEffect(() => {
    if (closingEntries.length === 0) return
    const timeout = window.setTimeout(() => setClosingEntries([]), closingDurationMs)
    return () => window.clearTimeout(timeout)
  }, [closingEntries])

  return closingEntries
}
