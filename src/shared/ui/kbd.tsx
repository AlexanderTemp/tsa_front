import { Kbd } from '@heroui/react'
import type { ReactNode } from 'react'
import { getCommandLabel } from '@/shared/ui/search/command-label'

export function AppKbd({ children }: { children: ReactNode }) {
  return <Kbd className="min-h-0 px-1.5 py-0 text-[11px] leading-5">{children}</Kbd>
}

export function SearchShortcutKbd() {
  return (
    <span className="pointer-coarse:hidden">
      <AppKbd>{getCommandLabel()}</AppKbd>
    </span>
  )
}
