import { ComboBox, Input, Label, ListBox } from '@heroui/react'
import { Link } from 'react-router-dom'
import { formOptionsModulePath } from '../../form-builder/core/naming'
import { DevIcon } from '../../form-builder/ui/dev-icon'
import { CheckboxSetting, SegmentedSetting, SelectSetting, SwitchSetting, TextSetting } from '../../form-builder/ui/inspector-controls'
import { suggestEndpointActionName } from '../core/defaults'
import {
  actionAccessValues,
  type FeatureSummary,
  type GeneratorBlock,
  modalBackdropValues,
  modalPlacementValues,
  modalPresentationValues,
  modalSizeValues,
  type NbaseCrudResourceOption,
  type NbaseEndpointOption,
  routeAccessValues,
  routeShellValues,
} from '../core/generator-options'
import { AccessSetting, type IssueLookup, NavigationSettings, PermissionsSetting } from './settings'

type BlockOf<K extends GeneratorBlock['kind']> = Extract<GeneratorBlock, { kind: K }>

type BlockFormProps<K extends GeneratorBlock['kind']> = {
  block: BlockOf<K>
  issue: IssueLookup
  onChange: (block: GeneratorBlock) => void
  onRename: (name: string) => void
}

const accessLabels = { guest: 'Invitados', protected: 'Con sesión', public: 'Pública' } as const
const shellLabels = { none: 'Sin shell', settings: 'Ajustes', workspace: 'Workspace' } as const

const options = <T extends string>(values: readonly T[], labels?: Partial<Record<T, string>>) =>
  values.map(value => ({ id: value, label: labels?.[value] ?? value }))

function NameSetting({ issue, onRename, value }: { issue: IssueLookup; onRename: (name: string) => void; value: string }) {
  return (
    <TextSetting
      description="kebab-case; define los nombres de archivos y componentes."
      error={issue('name')}
      isMonospace
      label="Nombre"
      onChange={onRename}
      value={value}
    />
  )
}

function PageForm({ block, issue, onChange, onRename, sections }: BlockFormProps<'page'> & { sections: string[] }) {
  const set = (changes: Partial<BlockOf<'page'>['options']>) => onChange({ ...block, options: { ...block.options, ...changes } })

  return (
    <>
      <NameSetting issue={issue} onRename={onRename} value={block.options.name} />
      <TextSetting error={issue('title')} label="Título" onChange={title => set({ title })} value={block.options.title} />
      <TextSetting
        error={issue('description')}
        label="Descripción"
        onChange={description => set({ description })}
        value={block.options.description}
      />
      <TextSetting error={issue('route')} isMonospace label="Ruta" onChange={route => set({ route })} value={block.options.route} />
      <div className="grid grid-cols-2 gap-3">
        <SelectSetting
          label="Acceso"
          onChange={access => set({ access: (access || undefined) as BlockOf<'page'>['options']['access'] })}
          options={[{ id: '', label: 'Como la feature' }, ...options(routeAccessValues, accessLabels)]}
          value={block.options.access ?? ''}
        />
        <SelectSetting
          error={issue('navigation')}
          label="Shell"
          onChange={shell => set({ shell: (shell || undefined) as BlockOf<'page'>['options']['shell'] })}
          options={[{ id: '', label: 'Como la feature' }, ...options(routeShellValues, shellLabels)]}
          value={block.options.shell ?? ''}
        />
      </div>
      <NavigationSettings
        issue={path => issue(path)}
        onChange={navigation => set({ navigation })}
        prefix="navigation"
        requireIcon
        sections={sections}
        value={block.options.navigation}
      />
      <AccessSetting onChange={set} value={block.options} />
      <SwitchSetting
        description="Agrega noindex a los metadatos de la página."
        isSelected={block.options.noIndex}
        label="Ocultar a los buscadores web"
        onChange={noIndex => set({ noIndex })}
      />
    </>
  )
}

function describeCrudOperations(resource: NbaseCrudResourceOption) {
  const operations = [
    'listar',
    resource.create && 'crear',
    resource.update && 'editar',
    resource.activation?.toggle && 'activar e inactivar',
    resource.remove && 'eliminar',
  ]
  return operations.filter(Boolean).join(', ')
}

type ColumnOption = { label: string; name: string }

function ColumnsSetting({
  columns,
  emptyText,
  error,
  onChange,
  value,
}: {
  columns: ColumnOption[]
  emptyText: string
  error?: string
  onChange: (columns: string[]) => void
  value: string[]
}) {
  const selected = value.length > 0 ? value : columns.slice(0, 3).map(column => column.name)

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-foreground">Columnas de la tabla</span>
      {columns.length > 0 ? (
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {columns.map(column => (
            <CheckboxSetting
              isSelected={selected.includes(column.name)}
              key={column.name}
              label={column.label}
              onChange={isSelected =>
                onChange(
                  // Conserva el orden del contrato: la primera columna es la cabecera de fila.
                  columns.map(candidate => candidate.name).filter(name => (name === column.name ? isSelected : selected.includes(name)))
                )
              }
            />
          ))}
        </div>
      ) : (
        <p className="text-[12px] text-muted">{emptyText}</p>
      )}
      {error ? <p className="text-[12px] text-danger">{error}</p> : null}
    </div>
  )
}

function CrudForm({
  block,
  crudResources,
  feature,
  issue,
  onChange,
  onRename,
  sections,
}: BlockFormProps<'crud'> & { crudResources: NbaseCrudResourceOption[]; feature: FeatureSummary | null; sections: string[] }) {
  const set = (changes: Partial<BlockOf<'crud'>['options']>) => onChange({ ...block, options: { ...block.options, ...changes } })
  const forms = feature?.forms.filter(form => form.generated) ?? []
  const selectedForm = block.options.form.create ? undefined : forms.find(form => form.name === block.options.form.name)
  const resource = crudResources.find(candidate => candidate.path === block.options.endpoint)
  const columnOptions = resource?.columns ?? []
  const usesForm = !resource || resource.create || resource.update
  const optionFields = block.options.form.create ? resource?.formOptionFields : selectedForm?.optionFields

  return (
    <>
      <NameSetting issue={issue} onRename={onRename} value={block.options.name} />
      <TextSetting
        description="Plural, por ejemplo «Productos»."
        error={issue('title')}
        label="Título"
        onChange={title => set({ title })}
        value={block.options.title}
      />
      <SelectSetting
        isSearchable
        description={
          crudResources.length > 0
            ? 'Recurso del contrato de NBase con listado paginado. El CRUD incluye las operaciones que el contrato publica.'
            : 'El contrato no tiene recursos con listado paginado.'
        }
        error={issue('endpoint')}
        label="Recurso del backend"
        onChange={endpoint => {
          const nextResource = crudResources.find(candidate => candidate.path === endpoint)
          if (!nextResource || nextResource.path === block.options.endpoint) return
          const { create, name } = block.options.form
          set({
            columns: [],
            endpoint: nextResource.path,
            ...(create || (!nextResource.create && !nextResource.update) ? { form: { create, name } } : {}),
          })
        }}
        options={crudResources.map(resource => ({ id: resource.path, label: `${resource.path} · ${describeCrudOperations(resource)}` }))}
        value={crudResources.some(resource => resource.path === block.options.endpoint) ? block.options.endpoint : null}
      />

      {usesForm ? (
        <SelectSetting
          isSearchable
          description={
            feature ? (
              <Link
                className="inline-flex items-center gap-1 text-primary hover:underline"
                target="_blank"
                to={`/__dev/formularios?feature=${feature.name}&nombre=${block.options.name}`}
              >
                Diseñar un formulario en el editor
                <DevIcon name="open" size={13} />
              </Link>
            ) : (
              'En una feature nueva se usa el formulario base; después se puede editar en el editor de formularios.'
            )
          }
          error={issue('form.name')}
          label="Formulario del registro"
          onChange={value => {
            if (value === (block.options.form.create ? '' : block.options.form.name)) return
            const form = forms.find(candidate => candidate.name === value)
            set({ form: form ? { create: false, name: form.name } : { create: true, name: block.options.name } })
          }}
          options={[
            { id: '', label: 'Formulario base desde el contrato' },
            ...forms.map(form => ({ id: form.name, label: `${form.title} (${form.name})` })),
          ]}
          value={block.options.form.create ? '' : block.options.form.name}
        />
      ) : null}

      {usesForm && optionFields && optionFields.length > 0 ? (
        <TextSetting
          description={`Al dejarlo vacío, se usa ${formOptionsModulePath(block.options.form.name)} si existe o se busca el proveedor registrado para el recurso.`}
          error={issue('form.optionsProvider')}
          isMonospace
          label="Proveedor de opciones"
          onChange={value => set({ form: { ...block.options.form, optionsProvider: value || undefined } })}
          value={block.options.form.optionsProvider ?? ''}
        />
      ) : null}

      <ColumnsSetting
        columns={columnOptions}
        emptyText="Elegir un recurso del backend para ver los campos de su listado."
        error={issue('columns')}
        onChange={columns => set({ columns })}
        value={block.options.columns}
      />

      <AccessSetting
        description="Los permisos para consultar se exigen en la página y al cargar la tabla; los roles, en todo el CRUD. Sin permisos ni roles, basta con iniciar sesión."
        onChange={set}
        permissionsLabel="Permisos para consultar"
        value={block.options}
      />
      <PermissionsSetting
        description="Para crear, editar, activar y eliminar. La tabla oculta “Agregar” y el menú de cada fila a quien no los tiene. Sin selección, se exigen los permisos para consultar."
        label="Permisos para modificar"
        onChange={managePermissions => set({ managePermissions })}
        value={block.options.managePermissions}
      />

      <SwitchSetting
        description="Una página con el workspace del CRUD."
        isSelected={block.options.page !== null}
        label="Crear página"
        onChange={isSelected =>
          set({
            page: isSelected
              ? {
                  description: `Administración de ${block.options.title}.`,
                  navigation: { icon: 'page.docs', order: 100, section: 'General' },
                  route: `/${feature?.name ?? 'feature'}/${block.options.name}`,
                  title: block.options.title,
                }
              : null,
          })
        }
      />
      {block.options.page ? (
        <div className="flex flex-col gap-3 rounded-xl border border-separator p-3">
          <TextSetting
            error={issue('page.title')}
            label="Título de la página"
            onChange={title => set({ page: block.options.page && { ...block.options.page, title } })}
            value={block.options.page.title}
          />
          <TextSetting
            error={issue('page.description')}
            label="Descripción"
            onChange={description => set({ page: block.options.page && { ...block.options.page, description } })}
            value={block.options.page.description}
          />
          <TextSetting
            error={issue('page.route')}
            isMonospace
            label="Ruta"
            onChange={route => set({ page: block.options.page && { ...block.options.page, route } })}
            value={block.options.page.route}
          />
          <NavigationSettings
            issue={path => issue(`page.${path}`)}
            onChange={navigation => set({ page: block.options.page && { ...block.options.page, navigation } })}
            prefix="navigation"
            requireIcon
            sections={sections}
            value={block.options.page.navigation}
          />
        </div>
      ) : null}
    </>
  )
}

function ResourceForm({ block, issue, onChange, onRename }: BlockFormProps<'resource'>) {
  const set = (changes: Partial<BlockOf<'resource'>['options']>) => onChange({ ...block, options: { ...block.options, ...changes } })

  return (
    <>
      <NameSetting issue={issue} onRename={onRename} value={block.options.name} />
      <TextSetting error={issue('title')} label="Título" onChange={title => set({ title })} value={block.options.title} />
      <SegmentedSetting
        label="Acceso de la action"
        onChange={access => set({ access })}
        options={options(actionAccessValues, accessLabels)}
        value={block.options.access}
      />
      <p className="text-[12px] leading-5 text-muted">
        Genera la action <code className="font-mono">{block.options.actionName}</code>, el modal{' '}
        <code className="font-mono">{block.options.modalName}</code>, la tabla <code className="font-mono">{block.options.tableName}</code>{' '}
        y un workspace que los combina.
      </p>
    </>
  )
}

const exampleEndpointKey = 'ejemplo'

function EndpointSetting({
  endpoints,
  error,
  onChange,
  value,
}: {
  endpoints: NbaseEndpointOption[]
  error?: string
  onChange: (endpoint: string | undefined) => void
  value: string | undefined
}) {
  return (
    <ComboBox
      fullWidth
      isInvalid={Boolean(error)}
      onSelectionChange={key => onChange(key === null || key === exampleEndpointKey ? undefined : String(key))}
      selectedKey={value ?? exampleEndpointKey}
    >
      <Label>Endpoint del backend</Label>
      <ComboBox.InputGroup>
        <Input placeholder="Buscar por método, ruta o descripción" />
        <ComboBox.Trigger />
      </ComboBox.InputGroup>
      <ComboBox.Popover>
        <ListBox>
          <ListBox.Item id={exampleEndpointKey} textValue="Sin endpoint: datos de ejemplo">
            <span className="flex flex-col">
              <span>Sin endpoint</span>
              <span className="text-[11px] text-muted">La action devuelve datos de ejemplo.</span>
            </span>
          </ListBox.Item>
          {endpoints.map(endpoint => (
            <ListBox.Item id={endpoint.key} key={endpoint.key} textValue={`${endpoint.key} ${endpoint.summary}`}>
              <span className="flex min-w-0 flex-col">
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[12px]">{endpoint.key}</span>
                  {endpoint.used ? <span className="text-[10px] uppercase text-muted">en uso</span> : null}
                </span>
                {endpoint.summary ? <span className="truncate text-[11px] text-muted">{endpoint.summary}</span> : null}
              </span>
            </ListBox.Item>
          ))}
        </ListBox>
      </ComboBox.Popover>
      {error ? <p className="text-[12px] text-danger">{error}</p> : null}
    </ComboBox>
  )
}

function ActionForm({
  actionKeys,
  block,
  endpoints,
  issue,
  onChange,
  onRename,
}: BlockFormProps<'action'> & { actionKeys: string[]; endpoints: NbaseEndpointOption[] }) {
  const set = (changes: Partial<BlockOf<'action'>['options']>) => onChange({ ...block, options: { ...block.options, ...changes } })
  const selectEndpoint = (endpoint: string | undefined) => {
    const name = endpoint ? suggestEndpointActionName(endpoint, actionKeys) : block.options.name
    onChange({ ...block, options: { ...block.options, ...(endpoint ? { access: 'protected' } : {}), endpoint, name } })
  }

  return (
    <>
      <EndpointSetting endpoints={endpoints} error={issue('endpoint')} onChange={selectEndpoint} value={block.options.endpoint} />
      <NameSetting issue={issue} onRename={onRename} value={block.options.name} />
      {block.options.endpoint ? (
        <p className="text-[12px] leading-5 text-muted">
          La entrada, el cuerpo y la respuesta se tipan con el contrato. La action usa el token de la sesión, así que es protegida.
        </p>
      ) : (
        <SegmentedSetting
          label="Acceso"
          onChange={access => set(access === 'public' ? { access, permissions: [], roles: [] } : { access })}
          options={options(actionAccessValues, accessLabels)}
          value={block.options.access}
        />
      )}
      {block.options.access === 'protected' ? <AccessSetting onChange={set} value={block.options} /> : null}
    </>
  )
}

function ModalForm({ block, issue, onChange, onRename }: BlockFormProps<'modal'>) {
  const set = (changes: Partial<BlockOf<'modal'>['options']>) => onChange({ ...block, options: { ...block.options, ...changes } })

  return (
    <>
      <NameSetting issue={issue} onRename={onRename} value={block.options.name} />
      <TextSetting error={issue('title')} label="Título" onChange={title => set({ title })} value={block.options.title} />
      <SelectSetting
        description="Ancho máximo: xs 20rem, sm 24rem, md 32rem, lg 40rem y de 8 en 8rem hasta 5xl (80rem); cover y full ocupan la pantalla."
        label="Tamaño"
        onChange={size => size && set({ size: size as BlockOf<'modal'>['options']['size'] })}
        options={options(modalSizeValues)}
        value={block.options.size}
      />
      <SegmentedSetting
        label="Presentación"
        onChange={presentation => set({ presentation })}
        options={options(modalPresentationValues, { drawer: 'Drawer a la derecha', modal: 'Modal' })}
        value={block.options.presentation}
      />
      <div className="grid grid-cols-2 gap-3">
        {block.options.presentation === 'modal' ? (
          <SelectSetting
            label="Posición"
            onChange={placement => placement && set({ placement: placement as BlockOf<'modal'>['options']['placement'] })}
            options={options(modalPlacementValues)}
            value={block.options.placement}
          />
        ) : null}
        <SelectSetting
          label="Fondo"
          onChange={backdrop => backdrop && set({ backdrop: backdrop as BlockOf<'modal'>['options']['backdrop'] })}
          options={options(modalBackdropValues)}
          value={block.options.backdrop}
        />
      </div>
    </>
  )
}

/** Action que puede alimentar una tabla: llama a un listado paginado de NBase. `isNew`: la crea un bloque de esta generación. */
export type ListActionCandidate = { endpoint: string; isNew: boolean; key: string }

function TableForm({
  block,
  endpoints,
  issue,
  listActions,
  onChange,
  onRename,
}: BlockFormProps<'table'> & { endpoints: NbaseEndpointOption[]; listActions: ListActionCandidate[] }) {
  const set = (changes: Partial<BlockOf<'table'>['options']>) => onChange({ ...block, options: { ...block.options, ...changes } })
  const action = listActions.find(candidate => candidate.key === block.options.action)
  const columns = endpoints.find(endpoint => endpoint.key === action?.endpoint)?.listColumns ?? []

  return (
    <>
      <NameSetting issue={issue} onRename={onRename} value={block.options.name} />
      <TextSetting error={issue('title')} label="Título" onChange={title => set({ title })} value={block.options.title} />
      <SelectSetting
        isSearchable
        description={
          listActions.length > 0
            ? 'Una action que llama a un listado paginado de NBase: las columnas, el orden, la búsqueda y el filtro de estado salen del contrato.'
            : 'Para datos del backend, agregar un bloque Action con un endpoint de listado, como GET /parameters.'
        }
        error={issue('action')}
        label="Datos"
        onChange={key => set({ action: key || undefined, columns: [] })}
        options={[
          { id: '', label: 'Datos de ejemplo' },
          ...listActions.map(candidate => ({
            id: candidate.key,
            label: `${candidate.key} · ${candidate.endpoint}${candidate.isNew ? ' (bloque nuevo)' : ''}`,
          })),
        ]}
        value={block.options.action ?? ''}
      />
      {block.options.action ? (
        <ColumnsSetting
          columns={columns}
          emptyText="La action elegida no está disponible: elegir otra."
          error={issue('columns')}
          onChange={columns => set({ columns })}
          value={block.options.columns}
        />
      ) : (
        <p className="text-[12px] leading-5 text-muted">
          Tabla local con datos de ejemplo, búsqueda y paginación para reemplazar por datos reales.
        </p>
      )}
    </>
  )
}

export function BlockForm({
  actionKeys,
  block,
  crudResources,
  endpoints,
  feature,
  issue,
  listActions,
  onChange,
  onRename,
  sections,
}: {
  actionKeys: string[]
  block: GeneratorBlock
  crudResources: NbaseCrudResourceOption[]
  endpoints: NbaseEndpointOption[]
  feature: FeatureSummary | null
  issue: IssueLookup
  listActions: ListActionCandidate[]
  onChange: (block: GeneratorBlock) => void
  onRename: (name: string) => void
  sections: string[]
}) {
  const common = { issue, onChange, onRename }

  switch (block.kind) {
    case 'page':
      return <PageForm {...common} block={block} sections={sections} />
    case 'crud':
      return <CrudForm {...common} block={block} crudResources={crudResources} feature={feature} sections={sections} />
    case 'resource':
      return <ResourceForm {...common} block={block} />
    case 'action':
      return <ActionForm {...common} actionKeys={actionKeys} block={block} endpoints={endpoints} />
    case 'modal':
      return <ModalForm {...common} block={block} />
    case 'table':
      return <TableForm {...common} block={block} endpoints={endpoints} listActions={listActions} />
  }
}
