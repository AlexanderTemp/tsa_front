import { Button, Chip, Spinner } from '@heroui/react'
import type { LoadMySubscriptionsResult } from '@shared/schemas/timestamp/load-my-subscriptions.schema'
import { useState } from 'react'
import useSWR from 'swr'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { DescriptionList } from '@/shared/ui/description-list'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { SectionCard } from '@/shared/ui/section-card'
import { appToast } from '@/shared/ui/toast/app-toast'
import { blobToBase64, signPdfWithJacobitus } from '../lib/jacobitus'
import { subscriptionStatusLabel } from '../lib/subscription-status'
import {
  cancelSubscriptionAction,
  downloadContractAction,
  loadAvailablePlansAction,
  loadMySubscriptionsAction,
  registerSignedContractAction,
  requestSubscriptionAction,
  rotateApiKeyAction,
} from '../lib/timestamp.actions'

type Subscription = LoadMySubscriptionsResult[number]

const tsaUrl = import.meta.env.VITE_TSA_URL ?? ''

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString('es') : '—'
}

async function unwrap<T>(promise: Promise<{ status: 'success'; data: T } | { status: 'error'; message?: string }>) {
  const result = await promise
  if (result.status === 'error') throw new Error(result.message)
  return result.data
}

function ApiKeyNotice({ apiKey, onClose }: { apiKey: string; onClose: () => void }) {
  return (
    <SectionCard
      aside={
        <Button onPress={onClose} size="sm" variant="secondary">
          Ya la guardé
        </Button>
      }
      description="Se muestra una sola vez. Configúrala en Jacobitus → Configuración → Sellado de tiempo."
      title="Credencial de la TSA"
    >
      <DescriptionList
        items={[
          { label: 'URL de la TSA', value: <code>{tsaUrl}</code> },
          {
            label: 'Credencial',
            value: (
              <span className="flex items-center gap-2">
                <code className="break-all">{apiKey}</code>
                <Button
                  aria-label="Copiar credencial"
                  isIconOnly
                  onPress={() => void navigator.clipboard.writeText(apiKey).then(() => appToast.success('Credencial copiada.'))}
                  size="sm"
                  variant="ghost"
                >
                  <AppIcon icon={appIcons.action.copy} size={16} />
                </Button>
              </span>
            ),
          },
        ]}
      />
    </SectionCard>
  )
}

function SubscriptionCard({
  onApiKey,
  onChange,
  subscription,
}: {
  onApiKey: (apiKey: string) => void
  onChange: () => Promise<unknown>
  subscription: Subscription
}) {
  const documentNumber = useAuthSelector(snapshot => snapshot.user?.documentNumber ?? undefined)
  const [isPending, setIsPending] = useState(false)
  const { id, plan, status } = subscription

  const run = async (task: () => Promise<void>) => {
    setIsPending(true)
    try {
      await task()
      await onChange()
    } catch (error) {
      appToast.error(error instanceof Error ? error.message : 'No se pudo completar la operación.')
    } finally {
      setIsPending(false)
    }
  }

  const signContract = () =>
    run(async () => {
      const contract = await downloadContractAction({ id })
      if (contract.status === 'error') throw new Error(contract.message)
      const pdfBase64 = await signPdfWithJacobitus(await blobToBase64(contract.file), documentNumber)
      const { apiKey } = await unwrap(registerSignedContractAction({ id, pdfBase64 }))
      appToast.success('Contrato firmado. La suscripción está activa.')
      onApiKey(apiKey)
    })

  const downloadContract = () =>
    run(async () => {
      const contract = await downloadContractAction({ id })
      if (contract.status === 'error') throw new Error(contract.message)
      const url = URL.createObjectURL(contract.file)
      Object.assign(document.createElement('a'), { download: contract.fileName, href: url }).click()
      URL.revokeObjectURL(url)
    })

  const rotate = () =>
    appToast.confirm('Generar una nueva credencial', {
      confirmLabel: 'Generar',
      description: 'La credencial actual deja de funcionar de inmediato.',
      onConfirm: () => run(async () => onApiKey((await unwrap(rotateApiKeyAction({ id }))).apiKey)),
    })

  const cancel = () =>
    appToast.confirm('Cancelar la suscripción', {
      confirmLabel: 'Cancelar suscripción',
      description: 'La credencial deja de funcionar y la cancelación no se puede deshacer.',
      variant: 'danger',
      onConfirm: () => run(async () => void (await unwrap(cancelSubscriptionAction({ id })))),
    })

  return (
    <SectionCard
      aside={
        <Chip size="sm" variant="soft">
          {subscriptionStatusLabel(status)}
        </Chip>
      }
      description={plan.description ?? undefined}
      title={plan.name}
    >
      <div className="grid gap-4">
        <DescriptionList
          columns={2}
          items={[
            {
              label: 'Sellos este mes',
              value: `${subscription.usedThisMonth.toLocaleString('es')} de ${plan.monthlyQuota.toLocaleString('es')}`,
            },
            { label: 'Solicitudes por minuto', value: plan.ratePerMinute.toLocaleString('es') },
            { label: 'Vigencia', value: `${formatDate(subscription.startsAt)} – ${formatDate(subscription.endsAt)}` },
            { label: 'Credencial', value: subscription.apiKeyPrefix ? <code>{subscription.apiKeyPrefix}…</code> : '—' },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          {status === 'PENDIENTE_FIRMA' ? (
            <Button isPending={isPending} onPress={() => void signContract()} size="sm">
              Firmar contrato con Jacobitus
            </Button>
          ) : null}
          <Button isDisabled={isPending} onPress={() => void downloadContract()} size="sm" variant="secondary">
            Descargar contrato
          </Button>
          {status === 'ACTIVA' ? (
            <Button isDisabled={isPending} onPress={rotate} size="sm" variant="secondary">
              Nueva credencial
            </Button>
          ) : null}
          {status === 'CANCELADA' ? null : (
            <Button isDisabled={isPending} onPress={cancel} size="sm" variant="danger-soft">
              Cancelar
            </Button>
          )}
        </div>
      </div>
    </SectionCard>
  )
}

export function TimestampPage() {
  const [apiKey, setApiKey] = useState<string>()
  const [requesting, setRequesting] = useState<string>()
  const subscriptions = useSWR('timestamp/subscriptions/me', () => unwrap(loadMySubscriptionsAction({})))
  const current = subscriptions.data?.find(item => item.status !== 'CANCELADA')
  const plans = useSWR(subscriptions.data && !current ? 'timestamp/plans/available' : null, () => unwrap(loadAvailablePlansAction({})))

  const subscribe = async (planId: string) => {
    setRequesting(planId)
    const result = await requestSubscriptionAction({ planId })
    setRequesting(undefined)
    appToast.fromActionResult(result, { successMessage: 'Contrato generado. Revísalo y fírmalo con Jacobitus.' })
    if (result.status === 'success') await subscriptions.mutate()
  }

  if (subscriptions.error) return <SectionCard description={subscriptions.error.message} title="No se pudo cargar" />
  if (!subscriptions.data) return <Spinner aria-label="Cargando suscripción" />

  return (
    <div className="grid gap-4">
      {apiKey ? <ApiKeyNotice apiKey={apiKey} onClose={() => setApiKey(undefined)} /> : null}
      {current ? (
        <SubscriptionCard onApiKey={setApiKey} onChange={() => subscriptions.mutate()} subscription={current} />
      ) : (
        <SectionCard
          description="Elige un plan. Se genera un contrato que firmas digitalmente con Jacobitus para activar el servicio."
          title="Planes de sellado de tiempo"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {plans.data?.map(plan => (
              <SectionCard
                aside={
                  <Button
                    isPending={requesting === plan.id}
                    isDisabled={Boolean(requesting)}
                    onPress={() => void subscribe(plan.id)}
                    size="sm"
                  >
                    Suscribirme
                  </Button>
                }
                description={`${plan.monthlyQuota.toLocaleString('es')} sellos al mes · ${plan.ratePerMinute} por minuto · ${plan.durationMonths} meses`}
                key={plan.id}
                title={plan.name}
              />
            ))}
            {plans.data?.length === 0 ? <p className="text-sm text-muted">No hay planes disponibles.</p> : null}
          </div>
        </SectionCard>
      )}
    </div>
  )
}
