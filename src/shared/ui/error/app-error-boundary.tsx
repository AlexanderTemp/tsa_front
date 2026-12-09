import type { ComponentProps, ReactNode } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { ErrorFallbackView } from './error-fallback-view'

type AppErrorBoundaryProps = {
  children: ReactNode
  description?: ReactNode
  layout?: ComponentProps<typeof ErrorFallbackView>['layout']
  resetKeys?: unknown[]
  title?: ReactNode
}

export function AppErrorBoundary({ children, description, layout, resetKeys, title }: AppErrorBoundaryProps) {
  return (
    <ErrorBoundary
      resetKeys={resetKeys}
      FallbackComponent={({ error, resetErrorBoundary }) => (
        <ErrorFallbackView description={description} error={error} layout={layout} reset={resetErrorBoundary} title={title} />
      )}
      onReset={details => {
        if (details.reason === 'imperative-api') {
          window.location.reload()
        }
      }}
    >
      {children}
    </ErrorBoundary>
  )
}
