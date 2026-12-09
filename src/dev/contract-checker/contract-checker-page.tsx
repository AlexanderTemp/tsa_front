import '../form-builder/form-builder.css'
import { Alert, Button, Chip, Disclosure, Spinner } from '@heroui/react'
import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'
import { DevHeader } from '../dev-header'
import { DevIcon } from '../form-builder/ui/dev-icon'
import type { ContractChange, ContractCheckResult, ContractReport, NbaseOperationUsage } from './core/openapi-contract'
import { contractCheckerApi } from './ui/contract-checker-api'

const visibleOperations = 3

function ChangeItem({ change }: { change: ContractChange }) {
  const hidden = change.operations.slice(visibleOperations)

  return (
    <li className="flex flex-col gap-2 border-b border-separator px-4 py-3 last:border-b-0">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <code className="font-mono text-[13px] font-semibold text-foreground">{change.location}</code>
        <span className="text-[13px] text-foreground">{change.message}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {change.operations.slice(0, visibleOperations).map(operation => (
          <Chip key={operation} size="sm" variant="soft">
            <span className="font-mono">{operation}</span>
          </Chip>
        ))}
        {hidden.length > 0 ? (
          <AppTooltip content={hidden.join('\n')} placement="bottom">
            <button className="text-[12px] text-muted underline-offset-2 hover:underline" type="button">
              y {hidden.length} más
            </button>
          </AppTooltip>
        ) : null}
      </div>
    </li>
  )
}

function ChangeList({ changes, title }: { changes: ContractChange[]; title: string }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-[13px] font-semibold text-muted">
        {title} <span className="font-normal">{changes.length}</span>
      </h2>
      <ul className="overflow-hidden rounded-(--radius) border border-separator bg-content1">
        {changes.map(change => (
          <ChangeItem change={change} key={`${change.location}|${change.message}`} />
        ))}
      </ul>
    </section>
  )
}

const apiPrefix = '/api/v1'

type OperationChanges = { breaking: ContractChange[]; compatible: ContractChange[] }

function changesByOperation(report: ContractReport) {
  const changes = new Map<string, OperationChanges>()
  for (const severity of ['breaking', 'compatible'] as const) {
    for (const change of report[severity]) {
      for (const operation of change.operations) {
        const entry = changes.get(operation) ?? { breaking: [], compatible: [] }
        entry[severity].push(change)
        changes.set(operation, entry)
      }
    }
  }
  return changes
}

function OperationChangeList({ changes }: { changes: OperationChanges }) {
  return (
    <ul className="flex flex-col gap-2 rounded-(--radius) border border-separator bg-background/60 p-3">
      {(['breaking', 'compatible'] as const).flatMap(severity =>
        changes[severity].map(change => (
          <li className="flex items-baseline gap-2 text-[13px]" key={`${severity}|${change.location}|${change.message}`}>
            <span
              aria-hidden="true"
              className={`size-1.5 shrink-0 -translate-y-0.5 rounded-full ${severity === 'breaking' ? 'bg-danger' : 'bg-muted/60'}`}
            />
            <span className="sr-only">{severity === 'breaking' ? 'Incompatible:' : 'Compatible:'}</span>
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <code className="break-all font-mono font-semibold text-foreground">{change.location}</code>
              <span className="text-foreground">{change.message}</span>
            </span>
          </li>
        ))
      )}
    </ul>
  )
}

function UsageItem({ changes, usage }: { changes: OperationChanges | undefined; usage: NbaseOperationUsage }) {
  const [method, operationPath] = usage.operation.split(' ')
  const path = operationPath.replace(apiPrefix, '')
  const isBreaking = (changes?.breaking.length ?? 0) > 0
  const count = (changes?.breaking.length ?? 0) + (changes?.compatible.length ?? 0)
  const label = isBreaking ? 'Incompatible' : 'Cambios compatibles'

  const row = (toggle: ReactNode) => (
    <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-4">
      <div className="flex min-w-0 items-baseline gap-2 sm:w-75 sm:shrink-0">
        <span className="w-14 shrink-0 font-mono text-[11px] font-semibold text-muted">{method}</span>
        <code className="min-w-0 break-all font-mono text-[13px] text-foreground">{path}</code>
        {toggle}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {usage.actions.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {usage.actions.map(action => (
              <Chip key={action} size="sm" variant="soft">
                <span className="font-mono">{action}</span>
              </Chip>
            ))}
          </div>
        ) : null}
        {usage.entries.map(entry => (
          <span className="font-mono text-[12px] text-muted" key={entry}>
            {entry}
          </span>
        ))}
      </div>
    </div>
  )

  if (!changes) return <li className="border-b border-separator last:border-b-0">{row(null)}</li>

  return (
    <li className="border-b border-separator last:border-b-0">
      <Disclosure defaultExpanded={isBreaking}>
        {row(
          <Disclosure.Heading className="inline-flex shrink-0 self-center">
            <Disclosure.Trigger
              aria-label={`${label}: ${count === 1 ? '1 cambio' : `${count} cambios`} en ${method} ${path}`}
              className="flex items-center gap-1 rounded-full text-muted"
            >
              <Chip color={isBreaking ? 'danger' : 'default'} size="sm" variant="soft">
                {label}
                {count > 1 ? ` · ${count}` : ''}
              </Chip>
              <Disclosure.Indicator />
            </Disclosure.Trigger>
          </Disclosure.Heading>
        )}
        <Disclosure.Content>
          <Disclosure.Body className="px-4 pt-0 pb-3">
            <OperationChangeList changes={changes} />
          </Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>
    </li>
  )
}

function UsageList({ result }: { result: ContractCheckResult }) {
  const changes = changesByOperation(result.report)

  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-[13px] font-semibold text-muted">
          Endpoints que usa el BFF <span className="font-normal">{result.usages.length}</span>
        </h2>
        <p className="text-[12px] text-muted">
          Server actions que llaman a cada endpoint, directamente o a través de un servicio, y las rutas del BFF que lo llaman fuera de una
          action. Un endpoint con cambios del contrato los muestra al desplegarlo.
        </p>
      </div>
      <ul className="overflow-hidden rounded-(--radius) border border-separator bg-content1">
        {result.usages.map(usage => (
          <UsageItem changes={changes.get(usage.operation)} key={usage.operation} usage={usage} />
        ))}
      </ul>
    </section>
  )
}

function Summary({ result }: { result: ContractCheckResult }) {
  const { breaking, checkedOperations, skippedOperations } = result.report
  const compared = `${checkedOperations} endpoints que usa el BFF comparados con ${result.source} (${skippedOperations} del contrato sin usar).`

  if (breaking.length === 0) {
    return (
      <Alert status="success">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>El backend cumple el contrato del frontend</Alert.Title>
          <Alert.Description>{compared}</Alert.Description>
        </Alert.Content>
      </Alert>
    )
  }

  return (
    <Alert status="danger">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>
          {breaking.length === 1 ? 'Un cambio incompatible' : `${breaking.length} cambios incompatibles`} en el backend
        </Alert.Title>
        <Alert.Description>
          {compared} Para adoptar el contrato nuevo, ejecutar <code>bun run generate:nbase-api</code>, corregir lo que marque{' '}
          <code>bun run check:types</code> y ajustar los formularios que liste <code>generate:nbase-api</code>.
        </Alert.Description>
      </Alert.Content>
    </Alert>
  )
}

export function ContractCheckerPage() {
  const [result, setResult] = useState<ContractCheckResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const check = useCallback(() => {
    setIsLoading(true)
    contractCheckerApi
      .loadReport()
      .then(nextResult => {
        setResult(nextResult)
        setError(null)
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : String(reason)))
      .finally(() => setIsLoading(false))
  }, [])

  useEffect(() => {
    check()
  }, [check])

  return (
    <div className="form-builder flex h-dvh flex-col bg-background text-foreground">
      <DevHeader title="Contrato del backend">
        <Button isDisabled={isLoading} onPress={check} size="sm" variant="secondary">
          {isLoading ? <Spinner size="sm" /> : <DevIcon name="refresh" size={16} />}
          <span className="hidden sm:inline">Volver a comprobar</span>
        </Button>
      </DevHeader>

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-250 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-semibold tracking-[-0.01em] text-foreground">
              {result?.snapshot.title ?? 'Backend NBase'}{' '}
              {result?.snapshot.version ? <span className="font-normal text-muted">v{result.snapshot.version}</span> : null}
            </h2>
            <p className="text-[13px] text-muted">
              Compara el contrato OpenAPI que publica el backend con el que usa el frontend (
              <code>server/generated/nbase-openapi.json</code>). Un cambio incompatible rompe una petición o una respuesta tal como el
              frontend las define hoy.
            </p>
          </div>

          {error ? (
            <Alert status="danger">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>No se pudo comparar el contrato</Alert.Title>
                <Alert.Description>{error}</Alert.Description>
              </Alert.Content>
            </Alert>
          ) : null}

          {!result && isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : null}

          {result && !error ? (
            <>
              <Summary result={result} />
              {result.report.breaking.length > 0 ? <ChangeList changes={result.report.breaking} title="Incompatibles" /> : null}
              {result.report.compatible.length > 0 ? (
                <ChangeList changes={result.report.compatible} title="Compatibles: no requieren cambios en el frontend" />
              ) : null}
              <UsageList result={result} />
            </>
          ) : null}
        </div>
      </main>
    </div>
  )
}
