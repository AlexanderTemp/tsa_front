import { Button } from '@heroui/react'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { paths } from '@/shared/config/paths'
import { createLogger } from '@/shared/lib/logger'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { StatusSection, StatusView } from './status-view'

type ErrorFallbackViewProps = {
  error?: unknown
  layout?: 'inline' | 'page' | 'section'
  reset?: () => void
  title?: ReactNode
  description?: ReactNode
}

const logger = createLogger('error-boundary')

// Mensajes de Chromium, Firefox y Safari cuando no se puede descargar un módulo cargado bajo demanda:
// suele pasar tras publicar una versión nueva (los archivos anteriores ya no existen) o al perder la conexión.
const moduleLoadErrorPattern =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed/i

function normalizeError(error: unknown) {
  if (error instanceof Error) {
    return error
  }

  if (typeof error === 'string') {
    return new Error(error)
  }

  return undefined
}

function ErrorDetail({ error }: { error: Error | undefined }) {
  const [isCopied, setIsCopied] = useState(false)
  const message = error?.message || 'No se pudo resolver el detalle del error.'
  const stack = import.meta.env.DEV ? error?.stack : undefined

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(stack ?? message)
      setIsCopied(true)
    } catch {
      // Sin permiso de portapapeles: el detalle sigue visible para copiarlo a mano.
    }
  }

  return (
    <div className="w-full overflow-hidden rounded-(--radius) border border-border bg-content2/50 text-left">
      <div className="flex items-center justify-between gap-3 border-b border-separator py-1 pr-1 pl-3">
        <span className="text-[11px] font-medium tracking-[0.04em] text-muted uppercase">Detalle técnico</span>
        {error ? (
          <Button className="text-muted" onPress={copy} size="sm" variant="ghost">
            <AppIcon icon={appIcons.action.copy} size={14} />
            {isCopied ? 'Copiado' : 'Copiar'}
          </Button>
        ) : null}
      </div>
      <p className="px-3 py-2.5 font-mono text-[12px] leading-relaxed wrap-break-word text-foreground/85">{message}</p>
      {stack ? (
        <details className="border-t border-separator">
          <summary className="cursor-pointer px-3 py-2 text-xs text-muted hover:text-foreground">Stack Trace</summary>
          <pre className="max-h-56 overflow-auto px-3 pb-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-muted">
            {stack}
          </pre>
        </details>
      ) : null}
    </div>
  )
}

export function ErrorFallbackView({
  error,
  layout = 'page',
  reset,
  title = 'Ocurrió un error inesperado',
  description = 'La interfaz encontró un problema y detuvo esta parte de la aplicación.',
}: ErrorFallbackViewProps) {
  const hasError = error !== undefined
  const normalizedError = normalizeError(error)
  const isModuleLoadError = Boolean(normalizedError && moduleLoadErrorPattern.test(normalizedError.message))
  const canRetry = Boolean(reset) && !isModuleLoadError
  const tone = isModuleLoadError
    ? { icon: appIcons.action.refresh, tone: 'warning' as const }
    : hasError
      ? { icon: appIcons.status.warning, tone: 'danger' as const }
      : { icon: appIcons.statusPage.notFound, tone: 'neutral' as const }

  useEffect(() => {
    if (!hasError) {
      return
    }

    logger.error('UI boundary captured an error', {
      message: normalizedError?.message,
      stack: normalizedError?.stack,
    })
  }, [hasError, normalizedError])

  const content = (
    <StatusView
      actions={
        <>
          {canRetry ? <Button onPress={reset}>Reintentar</Button> : null}
          {hasError ? (
            <Button onPress={() => window.location.reload()} variant={canRetry ? 'secondary' : 'primary'}>
              <AppIcon icon={appIcons.action.refresh} size={16} />
              Recargar
            </Button>
          ) : null}
          {layout !== 'inline' ? (
            <Button onPress={() => window.location.assign(paths.root)} variant={hasError || canRetry ? 'ghost' : 'primary'}>
              Volver al inicio
            </Button>
          ) : null}
        </>
      }
      description={
        isModuleLoadError
          ? 'Suele ocurrir después de publicar una versión nueva o al perder la conexión. Recarga la página para continuar.'
          : description
      }
      headingLevel={layout === 'inline' ? 2 : 1}
      icon={tone.icon}
      isAlert={hasError}
      title={isModuleLoadError ? 'No se pudo cargar esta parte de la aplicación' : title}
      tone={tone.tone}
    >
      {hasError ? <ErrorDetail error={normalizedError} /> : null}
    </StatusView>
  )

  if (layout === 'inline') {
    return <div className="flex justify-center px-6 py-8">{content}</div>
  }

  if (layout === 'section') {
    return <StatusSection>{content}</StatusSection>
  }

  return <main className="flex min-h-dvh items-center justify-center bg-background px-6 py-10">{content}</main>
}
