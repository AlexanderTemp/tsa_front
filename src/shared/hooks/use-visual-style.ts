import type { VisualStyle } from '@/shared/config/visual-style'
import { useVisualStyleSelector, visualStyleActions } from '@/shared/stores/visual-style.store'

export function useVisualStyle() {
  const style = useVisualStyleSelector(snapshot => snapshot.style)
  const isInitialized = useVisualStyleSelector(snapshot => snapshot.isInitialized)

  return {
    style,
    isInitialized,
    changeStyle(nextStyle: VisualStyle) {
      visualStyleActions.setStyle(nextStyle)
    },
  }
}
