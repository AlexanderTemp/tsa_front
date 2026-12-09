import { Alert, Button, Chip, SearchField, Spinner } from '@heroui/react'
import { useState } from 'react'
import { DevHeader } from '../../dev-header'
import type { FormBuilderIconName } from '../../form-builder/core/icon-names'
import { DevIcon } from '../../form-builder/ui/dev-icon'
import type { FeatureBuilderProject, FeatureSummary } from '../core/generator-options'

const accessLabels: Record<string, string> = { guest: 'Invitados', protected: 'Con sesión', public: 'Pública' }
const shellLabels: Record<string, string> = { none: 'Sin shell', settings: 'Shell de ajustes', workspace: 'Shell de workspace' }

const steps: Array<{ description: string; icon: FormBuilderIconName; title: string }> = [
  {
    description: 'Cada feature es una carpeta en src/features con su manifest, rutas, pantallas y actions.',
    icon: 'folder',
    title: 'Elige o crea una feature',
  },
  {
    description: 'Páginas, CRUD conectados al backend, recursos, actions, modales y tablas; se combinan en una misma generación.',
    icon: 'addField',
    title: 'Agrega bloques',
  },
  {
    description: 'La vista previa muestra el diff de cada archivo, formateado con Biome. Se escribe todo o nada.',
    icon: 'code',
    title: 'Revisa y genera',
  },
]

export function FeatureStats({ feature }: { feature: FeatureSummary }) {
  const stats = [
    { label: feature.pages === 1 ? 'página' : 'páginas', value: feature.pages },
    { label: feature.modals === 1 ? 'modal' : 'modales', value: feature.modals },
    { label: feature.forms.length === 1 ? 'formulario' : 'formularios', value: feature.forms.length },
    { label: feature.components === 1 ? 'componente' : 'componentes', value: feature.components },
  ]

  return (
    <dl className="grid grid-cols-4 gap-1 rounded-xl bg-background/70 px-1 py-2">
      {stats.map(stat => (
        <div className="flex min-w-0 flex-col items-center gap-0.5" key={stat.label}>
          <dd className="text-[15px] font-semibold tabular-nums text-foreground">{stat.value}</dd>
          <dt className="max-w-full truncate text-[11px] text-muted">{stat.label}</dt>
        </div>
      ))}
    </dl>
  )
}

export function FeatureChips({ feature }: { feature: FeatureSummary }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {feature.route ? (
        <Chip size="sm" variant="soft">
          <span className="font-mono">{feature.route}</span>
        </Chip>
      ) : null}
      {feature.access ? (
        <Chip size="sm" variant="soft">
          {accessLabels[feature.access] ?? feature.access}
        </Chip>
      ) : null}
      {feature.shell ? (
        <Chip size="sm" variant="soft">
          {shellLabels[feature.shell] ?? feature.shell}
        </Chip>
      ) : null}
    </div>
  )
}

function FeatureCard({ feature, onAdd }: { feature: FeatureSummary; onAdd: () => void }) {
  return (
    <article className="flex min-w-0 flex-col gap-3.5 rounded-2xl border border-separator bg-content1 p-4 transition-colors hover:border-primary/40">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <DevIcon name="folder" size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold text-foreground">{feature.title ?? feature.name}</h3>
          <p className="truncate font-mono text-[12px] text-muted">src/features/{feature.name}</p>
        </div>
      </div>
      <FeatureChips feature={feature} />
      <FeatureStats feature={feature} />
      <Button
        aria-label={`Agregar bloques a ${feature.title ?? feature.name}`}
        className="mt-auto w-full"
        onPress={onAdd}
        size="sm"
        variant="secondary"
      >
        <DevIcon name="addField" size={15} />
        Agregar bloques
      </Button>
    </article>
  )
}

function matches(feature: FeatureSummary, query: string) {
  const text = [feature.name, feature.title, feature.route].filter(Boolean).join(' ').toLocaleLowerCase('es')
  return text.includes(query.trim().toLocaleLowerCase('es'))
}

type FeaturesListProps = {
  onAdd: (feature: string) => void
  onCreate: () => void
  project: FeatureBuilderProject | null
  projectError: string | null
}

export function FeaturesList({ onAdd, onCreate, project, projectError }: FeaturesListProps) {
  const [query, setQuery] = useState('')
  const features = project?.features.filter(feature => matches(feature, query)) ?? []

  return (
    <div className="form-builder flex h-dvh flex-col bg-background text-foreground">
      <DevHeader title="Generador de features">
        <Button onPress={onCreate} size="sm">
          <DevIcon name="add" size={16} />
          <span className="hidden sm:inline">Nueva feature</span>
        </Button>
      </DevHeader>

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-275 flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-5">
            <div className="flex max-w-180 flex-col gap-1.5">
              <h2 className="text-2xl font-semibold tracking-[-0.015em] text-foreground">
                Genera pantallas y lógica con las convenciones del framework
              </h2>
              <p className="text-[13.5px] leading-6 text-muted">
                El generador escribe el código que se haría a mano al agregar una funcionalidad: rutas, manifest, pantallas, contratos,
                server actions y servicios del backend, ya conectados entre sí y tipados con el contrato de NBase.
              </p>
            </div>
            <ol className="grid gap-3 sm:grid-cols-3">
              {steps.map((step, index) => (
                <li className="flex gap-3 rounded-2xl border border-separator bg-content1/60 p-4" key={step.title}>
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-default text-foreground">
                    <DevIcon name={step.icon} size={18} />
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="text-[13.5px] font-semibold text-foreground">
                      <span className="mr-1.5 text-muted tabular-nums">{index + 1}.</span>
                      {step.title}
                    </p>
                    <p className="text-[12.5px] leading-5 text-muted">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-lg font-semibold text-foreground">
                  Features{' '}
                  <span className="font-normal text-muted">
                    {project ? (query.trim() ? `${features.length} de ${project.features.length}` : project.features.length) : ''}
                  </span>
                </h2>
                <p className="text-[12.5px] text-muted">Elige una para agregarle bloques.</p>
              </div>
              {project ? (
                <SearchField aria-label="Filtrar features" className="sm:w-72" onChange={setQuery} value={query} variant="secondary">
                  <SearchField.Group>
                    <SearchField.SearchIcon />
                    <SearchField.Input className="w-full" placeholder="Filtrar por nombre o ruta…" />
                    <SearchField.ClearButton />
                  </SearchField.Group>
                </SearchField>
              ) : null}
            </div>

            {projectError ? (
              <Alert status="danger">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>El generador no puede hablar con el servidor de desarrollo</Alert.Title>
                  <Alert.Description>{projectError} El generador requiere `bun run dev`; no funciona en un build.</Alert.Description>
                </Alert.Content>
              </Alert>
            ) : null}

            {!project && !projectError ? (
              <div className="flex items-center gap-2 py-10 text-[13px] text-muted">
                <Spinner size="sm" />
                Cargando features…
              </div>
            ) : null}

            {project ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {features.map(feature => (
                  <FeatureCard feature={feature} key={feature.name} onAdd={() => onAdd(feature.name)} />
                ))}
                {query.trim() === '' ? (
                  <button
                    className="flex min-h-50 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-separator p-4 text-center outline-none transition-colors hover:border-primary/50 hover:bg-content1/60 focus-visible:ring-2 focus-visible:ring-primary/60"
                    onClick={onCreate}
                    type="button"
                  >
                    <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <DevIcon name="add" size={20} />
                    </span>
                    <span className="text-[14px] font-semibold text-foreground">Nueva feature</span>
                    <span className="max-w-60 text-[12.5px] leading-5 text-muted">
                      Carpeta, manifest, ruta y página inicial; después se le agregan bloques.
                    </span>
                  </button>
                ) : null}
              </div>
            ) : null}

            {project && features.length === 0 && query.trim() !== '' ? (
              <p className="py-6 text-center text-[13px] text-muted">Ninguna feature coincide con «{query.trim()}».</p>
            ) : null}
          </section>
        </div>
      </main>
    </div>
  )
}
