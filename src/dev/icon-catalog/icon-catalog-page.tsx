import { SearchField } from '@heroui/react'
import { useState } from 'react'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'
import { CopyButton } from '../copy-button'
import { DevHeader } from '../dev-header'
import { SegmentedSetting } from '../form-builder/ui/inspector-controls'

type IconEntry = { key: string; name: AppIconName; reference: string }

type IconTree = { readonly [key: string]: string | IconTree }

function collectIcons(tree: IconTree, path: string[]): IconEntry[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [{ key: [...path.slice(1), key].join('.'), name: value as AppIconName, reference: ['appIcons', ...path, key].join('.') }]
      : collectIcons(value, [...path, key])
  )
}

const iconGroups = Object.entries(appIcons).map(([group, icons]) => ({ group, icons: collectIcons(icons, [group]) }))

const iconSetsUrl = 'https://icon-sets.iconify.design/'

function Code({ children }: { children: string }) {
  return <code className="rounded bg-default px-1 py-0.5 font-mono text-[12px] text-foreground">{children}</code>
}

function AddIconsGuide() {
  return (
    <details className="group rounded-xl border border-separator bg-content1 text-[13px] text-muted">
      <summary className="cursor-pointer select-none px-4 py-3 font-medium text-foreground marker:text-muted">
        Cómo agregar iconos o una familia de iconos
      </summary>
      <div className="flex flex-col gap-4 border-t border-separator px-4 py-4">
        <div className="flex flex-col gap-1.5">
          <h3 className="font-medium text-foreground">Un icono nuevo</h3>
          <ol className="flex list-decimal flex-col gap-1 pl-5">
            <li>
              Buscarlo en el{' '}
              <a className="text-accent hover:underline" href={iconSetsUrl} rel="noreferrer" target="_blank">
                listado de Iconify
              </a>
              . En Solar, elegir la variante <Code>bold-duotone</Code>, la que usa todo el catálogo.
            </li>
            <li>
              Agregarlo en el grupo que corresponda de <Code>src/shared/ui/icon/catalog.ts</Code>, con el nombre completo:{' '}
              <Code>{"add: 'solar:add-circle-bold-duotone'"}</Code>.
            </li>
            <li>
              Con <Code>bun run dev</Code>, el bundle (<Code>iconify-bundle.json</Code>) se regenera al guardar el catálogo; fuera de
              desarrollo, con <Code>bun run generate:icons</Code>.
            </li>
            <li>
              Usarlo con <Code>{'<AppIcon icon={appIcons.grupo.nombre} />'}</Code>.
            </li>
          </ol>
        </div>
        <div className="flex flex-col gap-1.5">
          <h3 className="font-medium text-foreground">Una familia nueva</h3>
          <ol className="flex list-decimal flex-col gap-1 pl-5">
            <li>
              Instalar su paquete con el prefijo que muestra Iconify: <Code>bun add -d @iconify-json/lucide</Code>.
            </li>
            <li>
              Agregar los iconos al catálogo con ese prefijo (<Code>{"'lucide:search'"}</Code>) y un estilo equivalente al del resto.
            </li>
            <li>
              <Code>bun run check:icons</Code> avisa de los paquetes instalados que el catálogo ya no usa.
            </li>
          </ol>
        </div>
      </div>
    </details>
  )
}

const tones = {
  neutral: { className: 'border-transparent bg-default text-foreground', label: 'Neutro' },
  primary: { className: 'border-primary/25 bg-primary/10 text-primary', label: 'Primario' },
  secondary: { className: 'border-secondary/25 bg-secondary/10 text-secondary', label: 'Secundario' },
} as const

type Tone = keyof typeof tones

function IconTile({ icon, tone }: { icon: IconEntry; tone: Tone }) {
  return (
    <li className="flex min-w-0 flex-col items-center gap-2 rounded-xl border border-separator bg-content1 px-2 pb-2 pt-4 text-center">
      <span className={`flex size-12 items-center justify-center rounded-lg border ${tones[tone].className}`}>
        <AppIcon icon={icon.name} size={26} />
      </span>
      <span className="flex w-full min-w-0 flex-col gap-0.5">
        <span className="truncate text-[13px] font-medium text-foreground" title={icon.reference}>
          {icon.key}
        </span>
        <span className="truncate font-mono text-[11px] text-muted" title={icon.name}>
          {icon.name}
        </span>
      </span>
      <span className="flex gap-0.5">
        <CopyButton icon="code" label={`la referencia ${icon.reference}`} value={icon.reference} />
        <CopyButton label={`el nombre ${icon.name}`} value={icon.name} />
      </span>
    </li>
  )
}

export function IconCatalogPage() {
  const [query, setQuery] = useState('')
  const [tone, setTone] = useState<Tone>('neutral')
  const normalizedQuery = query.trim().toLocaleLowerCase('es')
  const visibleGroups = iconGroups
    .map(({ group, icons }) => ({
      group,
      icons: icons.filter(icon => `${icon.reference} ${icon.name}`.toLocaleLowerCase('es').includes(normalizedQuery)),
    }))
    .filter(({ icons }) => icons.length > 0)

  return (
    <div className="form-builder flex h-dvh flex-col bg-background text-foreground">
      <DevHeader title="Catálogo de iconos" />

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-300 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-semibold tracking-[-0.01em] text-foreground">Iconos</h2>
            <p className="text-[13px] text-muted">
              Iconos de <code className="font-mono">appIcons</code> (<code className="font-mono">src/shared/ui/icon/catalog.ts</code>), los
              que se usan con <code className="font-mono">AppIcon</code>. Copia la referencia para el código o el nombre de Iconify para
              buscar el icono en su pack.
            </p>
          </div>

          <AddIconsGuide />

          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <SearchField aria-label="Filtrar iconos" className="w-full sm:w-80" onChange={setQuery} value={query} variant="secondary">
              <SearchField.Group>
                <SearchField.SearchIcon />
                <SearchField.Input className="w-full" placeholder="Filtrar por referencia o nombre…" />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>
            <div className="w-full sm:w-72">
              <SegmentedSetting
                label="Color"
                onChange={setTone}
                options={Object.entries(tones).map(([id, { label }]) => ({ id: id as Tone, label }))}
                value={tone}
              />
            </div>
          </div>

          {visibleGroups.length === 0 ? <p className="text-[13px] text-muted">Ningún icono coincide con el filtro.</p> : null}

          {visibleGroups.map(({ group, icons }) => (
            <section aria-labelledby={`iconos-${group}`} className="flex flex-col gap-3" key={group}>
              <h3 className="font-mono text-[13px] font-semibold text-foreground" id={`iconos-${group}`}>
                appIcons.{group} <span className="font-sans font-normal text-muted">{icons.length}</span>
              </h3>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
                {icons.map(icon => (
                  <IconTile icon={icon} key={icon.reference} tone={tone} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}
