import { createContext, type ReactNode, useContext, useEffect, useMemo } from 'react'
import type { ShellPanelDefinition } from '@/app/router/feature-manifest'

type ShellPanelRuntimeContextValue = {
  setPanel: (panel: ShellPanelDefinition | null) => void
}

const ShellPanelRuntimeContext = createContext<ShellPanelRuntimeContextValue | null>(null)

export function ShellPanelRuntimeProvider({
  children,
  onPanelChange,
}: {
  children: ReactNode
  onPanelChange: (panel: ShellPanelDefinition | null) => void
}) {
  const value = useMemo(() => ({ setPanel: onPanelChange }), [onPanelChange])

  return <ShellPanelRuntimeContext.Provider value={value}>{children}</ShellPanelRuntimeContext.Provider>
}

export function useShellPanel(panel: ShellPanelDefinition | null | undefined) {
  const context = useContext(ShellPanelRuntimeContext)

  useEffect(() => {
    if (!context) {
      return
    }

    context.setPanel(panel ?? null)

    return () => {
      context.setPanel(null)
    }
  }, [context, panel])
}
