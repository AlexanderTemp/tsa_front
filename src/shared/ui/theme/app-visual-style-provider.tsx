import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { readDeviceVisualStyle, type StoredVisualStylePreference, visualStyleStorageKey } from '@/shared/config/visual-style'
import { writeStorage } from '@/shared/lib/browser-storage'
import { getPreferencesSnapshot } from '@/shared/stores/preferences.store'
import { useVisualStyleSelector, visualStyleActions } from '@/shared/stores/visual-style.store'

type AppVisualStyleProviderProps = {
  children: ReactNode
}

export function AppVisualStyleProvider({ children }: AppVisualStyleProviderProps) {
  const style = useVisualStyleSelector(snapshot => snapshot.style)
  const isInitialized = useVisualStyleSelector(snapshot => snapshot.isInitialized)

  useEffect(() => {
    visualStyleActions.initialize(getPreferencesSnapshot().preferences.visualStyle ?? readDeviceVisualStyle())
  }, [])

  useEffect(() => {
    if (!isInitialized) {
      return
    }

    document.documentElement.dataset.style = style
    writeStorage(visualStyleStorageKey, JSON.stringify({ style } satisfies StoredVisualStylePreference))
  }, [isInitialized, style])

  return children
}
