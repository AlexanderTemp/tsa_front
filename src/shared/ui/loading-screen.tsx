import { ProgressBar } from '@heroui/react'

type LoadingScreenProps = {
  ariaLabel?: string
  fullScreen?: boolean
}

export function LoadingScreen({ ariaLabel = 'Cargando', fullScreen = true }: LoadingScreenProps) {
  const containerClassName = fullScreen
    ? 'flex min-h-screen items-center justify-center px-6'
    : 'flex min-h-[calc(100dvh-10rem)] items-center justify-center px-6 py-6'

  return (
    <div className={containerClassName}>
      <ProgressBar aria-label={ariaLabel} className="w-90 max-w-[calc(100vw-4rem)]" color="default" isIndeterminate size="sm">
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>
    </div>
  )
}
