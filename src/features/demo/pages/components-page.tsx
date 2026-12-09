import { Button, Card, Chip, Tabs, Typography } from '@heroui/react'
import { lazy, type ReactNode, Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'
import { LoadingScreen } from '@/shared/ui/loading-screen'
import { PressableCard } from '@/shared/ui/pressable/pressable-card'
import { FeedbackOverlaysExample, NotificationCenterExample } from '../catalog/feedback-examples'
import { HeroUIComponentPreview, heroUIPreviewCount } from '../catalog/heroui-component-previews'
import { NavigationBehaviorExamples } from '../catalog/navigation-examples'
import { RemoteUserSearchExample } from '../catalog/remote-user-search-example'
import { DemoRemovalNotice } from '../components/demo-removal-notice'

const MarkdownEditorExample = lazy(() =>
  import('../catalog/markdown-editor-example').then(module => ({ default: module.MarkdownEditorExample }))
)
const VirtualizedTableExample = lazy(() =>
  import('../catalog/virtualized-table-example').then(module => ({ default: module.VirtualizedTableExample }))
)

type CatalogItem = {
  description: string
  name: string
}

type CatalogGroup = {
  description: string
  icon: AppIconName
  id: string
  items: CatalogItem[]
  title: string
}

const catalogGroups: CatalogGroup[] = [
  {
    id: 'actions',
    title: 'Acciones',
    description: 'Disparadores, grupos de acciones y controles de estado inmediato.',
    icon: appIcons.action.settings,
    items: [
      { name: 'Button', description: 'Acción principal, secundaria o icónica.' },
      { name: 'ButtonGroup', description: 'Acciones relacionadas en un mismo bloque.' },
      { name: 'CloseButton', description: 'Cierre compacto para paneles, chips u overlays.' },
      { name: 'ToggleButton', description: 'Acción con estado presionado.' },
      { name: 'ToggleButtonGroup', description: 'Grupo de opciones con selección temporal.' },
      { name: 'Toolbar', description: 'Banda de herramientas para comandos frecuentes.' },
    ],
  },
  {
    id: 'navigation',
    title: 'Navegación',
    description: 'Patrones para rutas, secciones y listas accionables.',
    icon: appIcons.rail.models,
    items: [
      { name: 'Accordion', description: 'Secciones colapsables para contenido vertical.' },
      { name: 'Breadcrumbs', description: 'Ubicación jerárquica de la pantalla actual.' },
      { name: 'Disclosure', description: 'Bloque individual expandible.' },
      { name: 'DisclosureGroup', description: 'Conjunto de disclosures relacionados.' },
      { name: 'Link', description: 'Enlace textual integrado al sistema visual.' },
      { name: 'ListBox', description: 'Lista seleccionable de opciones o destinos.' },
      { name: 'Menu', description: 'Lista de acciones de contexto.' },
      { name: 'Pagination', description: 'Control de páginas para resultados.' },
      { name: 'ScrollShadow', description: 'Contenedor con pistas visuales de scroll.' },
      { name: 'Tabs', description: 'Cambio de vistas dentro de un mismo contexto.' },
    ],
  },
  {
    id: 'forms',
    title: 'Formularios',
    description: 'Campos, labels, validación y grupos de captura.',
    icon: appIcons.object.file,
    items: [
      { name: 'Autocomplete', description: 'Búsqueda asistida con filtrado.' },
      { name: 'ComboBox', description: 'Campo combinado con lista de opciones.' },
      { name: 'DateField', description: 'Entrada segmentada de fecha.' },
      { name: 'DatePicker', description: 'Selector de fecha en overlay.' },
      { name: 'DateRangePicker', description: 'Selector de rango de fechas.' },
      { name: 'FieldError', description: 'Mensaje de error asociado a un campo.' },
      { name: 'Fieldset', description: 'Agrupación semántica de campos.' },
      { name: 'Form', description: 'Contenedor de formulario accesible.' },
      { name: 'Input', description: 'Campo base de texto.' },
      { name: 'InputGroup', description: 'Campo compuesto con prefijos o acciones.' },
      { name: 'InputOTP', description: 'Entrada segmentada para codigos.' },
      { name: 'Label', description: 'Etiqueta accesible para controles.' },
      { name: 'NumberField', description: 'Campo numérico con stepper.' },
      { name: 'SearchField', description: 'Campo especializado para búsqueda.' },
      { name: 'Select', description: 'Selección de opción desde lista.' },
      { name: 'Slider', description: 'Control numérico por rango.' },
      { name: 'Switch', description: 'Activacion binaria persistente.' },
      { name: 'TextArea', description: 'Campo de texto multilinea.' },
      { name: 'TextField', description: 'Campo compuesto con label y descripción.' },
      { name: 'TimeField', description: 'Entrada segmentada de hora.' },
    ],
  },
  {
    id: 'selection',
    title: 'Selección',
    description: 'Checks, radios, tags y marcas de contenido.',
    icon: appIcons.status.success,
    items: [
      { name: 'Checkbox', description: 'Selección booleana individual.' },
      { name: 'CheckboxGroup', description: 'Selección múltiple dentro de un grupo.' },
      { name: 'Radio', description: 'Opción única dentro de un conjunto.' },
      { name: 'RadioGroup', description: 'Grupo de opciones excluyentes.' },
      { name: 'Tag', description: 'Etiqueta seleccionable o removible.' },
      { name: 'TagGroup', description: 'Colección de tags accesible.' },
    ],
  },
  {
    id: 'overlays',
    title: 'Overlays',
    description: 'Capas temporales para información contextual y decisiones.',
    icon: appIcons.layout.menu,
    items: [
      { name: 'AlertDialog', description: 'Diálogo para confirmaciones críticas.' },
      { name: 'Drawer', description: 'Panel lateral para flujos secundarios.' },
      { name: 'Dropdown', description: 'Menu anclado a un disparador.' },
      { name: 'Modal', description: 'Diálogo modal para tareas enfocadas.' },
      { name: 'Popover', description: 'Contenido contextual anclado.' },
      { name: 'Tooltip', description: 'Ayuda corta al pasar el cursor.' },
    ],
  },
  {
    id: 'feedback',
    title: 'Feedback',
    description: 'Estados, carga, mensajes y superficies informativas.',
    icon: appIcons.status.info,
    items: [
      { name: 'Alert', description: 'Mensaje destacado de estado.' },
      { name: 'Badge', description: 'Contador o estado sobre un elemento.' },
      { name: 'Chip', description: 'Marca compacta de estado o categoría.' },
      { name: 'EmptyState', description: 'Estado vacío con acción sugerida.' },
      { name: 'ErrorMessage', description: 'Mensaje de error independiente.' },
      { name: 'Meter', description: 'Valor dentro de una escala conocida.' },
      { name: 'ProgressBar', description: 'Progreso lineal.' },
      { name: 'ProgressCircle', description: 'Progreso radial o carga.' },
      { name: 'Skeleton', description: 'Estado de carga estructural.' },
      { name: 'Spinner', description: 'Indicador de actividad indeterminada.' },
      { name: 'Toast', description: 'Notificación temporal del sistema.' },
    ],
  },
  {
    id: 'content',
    title: 'Contenido',
    description: 'Texto, superficies, tablas y piezas de presentacion.',
    icon: appIcons.page.docs,
    items: [
      { name: 'Avatar', description: 'Identidad visual de usuario o entidad.' },
      { name: 'Card', description: 'Contenedor para información autocontenida.' },
      { name: 'Description', description: 'Texto secundario asociado a controles.' },
      { name: 'Header', description: 'Encabezado semántico de una sección.' },
      { name: 'Kbd', description: 'Atajo de teclado.' },
      { name: 'Separator', description: 'Separación visual o semántica.' },
      { name: 'Surface', description: 'Superficie base del sistema visual.' },
      { name: 'Table', description: 'Datos tabulares.' },
      { name: 'Text', description: 'Texto del sistema con variantes.' },
    ],
  },
  {
    id: 'date-color',
    title: 'Fecha y color',
    description: 'Controles especializados para calendarios y edición cromática.',
    icon: appIcons.page.styleDemo,
    items: [
      { name: 'Calendar', description: 'Calendario de fecha única.' },
      { name: 'RangeCalendar', description: 'Calendario para rangos.' },
      { name: 'ColorArea', description: 'Área bidimensional de saturación y brillo.' },
      { name: 'ColorField', description: 'Campo textual para valores de color.' },
      { name: 'ColorPicker', description: 'Selector completo de color.' },
      { name: 'ColorSlider', description: 'Slider especializado para canal de color.' },
      { name: 'ColorSwatch', description: 'Muestra visual de un color.' },
      { name: 'ColorSwatchPicker', description: 'Selector basado en muestras de color.' },
    ],
  },
]

const allComponents = catalogGroups.flatMap(group => group.items)
const catalogAnchorPrefix = 'catalog'

type CardVariantSpec = {
  className?: string
  density?: 'compact'
  detail: string
  title: string
  variant: 'default' | 'secondary' | 'tertiary' | 'transparent'
}

const cardVariantSpecs: CardVariantSpec[] = [
  { title: 'Outlined', detail: 'Contorno sutil para contextos densos.', variant: 'transparent' },
  { title: 'Default', detail: 'Superficie base con bajo énfasis.', variant: 'default' },
  { title: 'Elevada 1', detail: 'Mayor profundidad y separación visual.', variant: 'secondary' },
  { title: 'Elevada 2', detail: 'Mayor profundidad y separación visual.', variant: 'tertiary' },
]

const borderSpecs = [
  { label: 'Hairline', detail: 'Separaciones mínimas.', tone: 'hairline' },
  { label: 'Sutil', detail: 'Borde estándar para cards.', tone: 'subtle' },
  { label: 'Énfasis', detail: 'Contenedores destacados.', tone: 'emphasis' },
  { label: 'Focus', detail: 'Estado accesible visible.', tone: 'focus' },
  { label: 'Divisor', detail: 'Línea interna de contenido.', tone: 'divider' },
  { label: 'Sin borde', detail: 'Superficies sin contorno.', tone: 'none' },
] satisfies Array<{ detail: string; label: string; tone: 'divider' | 'emphasis' | 'focus' | 'hairline' | 'none' | 'subtle' }>

const radiusSpecs = [
  { label: '4 px', detail: 'Extra pequeño', scale: 'xs' },
  { label: '8 px', detail: 'Pequeño', scale: 'sm' },
  { label: '12 px', detail: 'Mediano', scale: 'md' },
  { label: '16 px', detail: 'Grande', scale: 'lg' },
  { label: '24 px', detail: 'Extra grande', scale: 'xl' },
  { label: '32 px', detail: 'Completo', scale: 'full' },
] satisfies Array<{ detail: string; label: string; scale: 'full' | 'lg' | 'md' | 'sm' | 'xl' | 'xs' }>

const stateSpecs = [
  { label: 'Default', detail: 'Estado base por defecto.', state: 'default' },
  { label: 'Hover', detail: 'Elevación y borde sutil.', state: 'hovered' },
  { label: 'Active', detail: 'Presión visual al interactuar.', state: 'pressed' },
  { label: 'Selected', detail: 'Seleccionada con énfasis.', state: 'selected' },
  { label: 'Disabled', detail: 'Contenido no disponible.', state: 'disabled' },
] satisfies Array<{ detail: string; label: string; state: 'default' | 'disabled' | 'hovered' | 'pressed' | 'selected' }>

const elevationSpecs = [
  { level: 'Nivel 0', shadow: '0 1px 2px', token: '--surface-shadow-0', value: '0' },
  { level: 'Nivel 1', shadow: '0 8px 22px', token: '--surface-shadow-1', value: '1' },
  { level: 'Nivel 2', shadow: '0 18px 44px', token: '--surface-shadow-2', value: '2' },
] satisfies Array<{ level: string; shadow: string; token: string; value: '0' | '1' | '2' }>

const tokenRows = [
  { group: 'Padding', label: 'Compacta', value: '8 px' },
  { group: 'Padding', label: 'Pequeña', value: '12 px' },
  { group: 'Padding', label: 'Mediana', value: '16 px' },
  { group: 'Padding', label: 'Grande', value: '24 px' },
  { group: 'Gap', label: 'XS', value: '4 px' },
  { group: 'Gap', label: 'S', value: '8 px' },
  { group: 'Gap', label: 'M', value: '12 px' },
  { group: 'Gap', label: 'L', value: '16 px' },
  { group: 'Radio', label: 'Pequeño', value: '4-8 px' },
  { group: 'Radio', label: 'Mediano', value: '12-16 px' },
  { group: 'Radio', label: 'Grande', value: '24-32 px' },
] satisfies Array<{ group: string; label: string; value: string }>

type ComponentTab = { className?: string; content: ReactNode; id: string; title: string }

const componentTabs: ComponentTab[] = [
  { id: 'catalogo', title: 'Catálogo HeroUI', content: <CatalogSection /> },
  {
    id: 'cards',
    title: 'Cards e interacción',
    className: 'grid gap-5',
    content: (
      <>
        <SurfaceSpecsSection />
        <InteractionSpecsSection />
      </>
    ),
  },
  {
    id: 'feedback',
    title: 'Feedback y overlays',
    className: 'grid gap-6',
    content: (
      <>
        <FeedbackOverlaysExample />
        <NotificationCenterExample />
      </>
    ),
  },
  { id: 'navegacion', title: 'Navegación', content: <NavigationBehaviorExamples /> },
  {
    id: 'markdown',
    title: 'Markdown y editor',
    content: (
      <Suspense fallback={<LoadingScreen ariaLabel="Cargando el editor" fullScreen={false} />}>
        <MarkdownEditorExample />
      </Suspense>
    ),
  },
  {
    id: 'tabla-virtualizada',
    title: 'Tabla virtualizada',
    content: (
      <Suspense fallback={<LoadingScreen ariaLabel="Cargando la tabla" fullScreen={false} />}>
        <VirtualizedTableExample />
      </Suspense>
    ),
  },
]

export function ComponentsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('seccion')
  const selectedTab = componentTabs.find(tab => tab.id === requestedTab)?.id ?? 'catalogo'
  const [mountedTabs, setMountedTabs] = useState<ReadonlySet<string>>(() => new Set([selectedTab]))

  if (!mountedTabs.has(selectedTab)) {
    setMountedTabs(new Set(mountedTabs).add(selectedTab))
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <DemoRemovalNotice />
      <Tabs onSelectionChange={key => setSearchParams({ seccion: String(key) }, { replace: true })} selectedKey={selectedTab}>
        <Tabs.ListContainer className="overflow-x-auto [scrollbar-width:none]">
          <Tabs.List aria-label="Secciones de componentes">
            {componentTabs.map(tab => (
              <Tabs.Tab className="whitespace-nowrap" id={tab.id} key={tab.id}>
                <Tabs.Indicator />
                {tab.title}
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
        {componentTabs.map(tab => (
          <Tabs.Panel
            className={`px-0 pt-5 data-[inert=true]:hidden ${tab.className ?? ''}`}
            id={tab.id}
            key={tab.id}
            shouldForceMount={mountedTabs.has(tab.id)}
          >
            {tab.content}
          </Tabs.Panel>
        ))}
      </Tabs>
    </div>
  )
}

function CatalogSection() {
  return (
    <div className="grid gap-5 pb-10">
      <section className="flex flex-col gap-4 border-b border-default/50 pb-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-4xl">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <AppIcon icon={appIcons.rail.models} size={15} />
            HeroUI v3
          </div>
          <Typography.Heading level={2}>Catálogo visual de componentes</Typography.Heading>
          <Typography.Paragraph size="sm" color="muted" className="mt-1 max-w-3xl">
            Inventario base para revisar tokens, radios, contraste, densidad, estados y composición del tema visual usando los componentes
            reales de HeroUI.
          </Typography.Paragraph>
        </div>

        <div className="flex flex-wrap gap-2">
          <CatalogMetric label="Componentes" value={allComponents.length} />
          <CatalogMetric label="Grupos" value={catalogGroups.length} />
          <CatalogMetric label="Previews reales" value={heroUIPreviewCount} />
        </div>
      </section>

      <nav className="sticky-toolbar sticky top-0 z-10 -mx-2 overflow-x-auto rounded-(--radius) border border-default/45 px-2 py-2">
        <div className="flex min-w-max gap-2">
          {catalogGroups.map(group => (
            <a
              className="inline-flex h-8 items-center gap-2 rounded-md border border-default/50 bg-content2/70 px-3 text-xs font-medium text-muted transition hover:border-primary/35 hover:text-foreground"
              href={`#${catalogAnchorPrefix}-${group.id}`}
              key={group.id}
            >
              <AppIcon icon={group.icon} size={14} />
              {group.title}
              <span className="rounded-full bg-default/45 px-1.5 py-0.5">{group.items.length}</span>
            </a>
          ))}
        </div>
      </nav>

      <div className="grid gap-8">
        {catalogGroups.map(group => (
          <section className="scroll-mt-20" id={`${catalogAnchorPrefix}-${group.id}`} key={group.id}>
            <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
              <div>
                <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <AppIcon icon={group.icon} size={16} />
                  <Typography.Heading level={3}>{group.title}</Typography.Heading>
                </div>
                <Typography.Paragraph size="xs" color="muted">
                  {group.description}
                </Typography.Paragraph>
              </div>
              <Chip size="sm" variant="soft">
                {group.items.length} componentes
              </Chip>
            </div>

            {group.id === 'forms' ? (
              <div className="mb-3">
                <RemoteUserSearchExample />
              </div>
            ) : null}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {group.items.map(item => (
                <ComponentCatalogCard item={item} key={item.name} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

function InteractionSpecsSection() {
  const [selectedCard, setSelectedCard] = useState('volcano')

  const pressableCards = [
    {
      id: 'volcano',
      icon: appIcons.page.styleDemo,
      title: 'Zona volcánica',
      detail: 'Selección visual con ripple y borde activo.',
      meta: 'Seleccionable',
    },
    {
      id: 'actions',
      icon: appIcons.action.settings,
      title: 'Acciones rápidas',
      detail: 'Card accionable con teclado, click y touch.',
      meta: 'Pressable',
    },
    {
      id: 'locked',
      icon: appIcons.status.warning,
      title: 'Bloqueada',
      detail: 'Sin foco ni ripple cuando esta deshabilitada.',
      meta: 'Disabled',
      disabled: true,
    },
  ] satisfies Array<{
    detail: string
    disabled?: boolean
    icon: AppIconName
    id: string
    meta: string
    title: string
  }>

  return (
    <section className="grid gap-4 border-b border-default/50 pb-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-default/45 bg-content2/70 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
            <AppIcon icon={appIcons.action.appearance} size={14} />
            Interacción base
          </div>
          <Typography.Heading level={2}>Ripple y PressableCard</Typography.Heading>
          <Typography.Paragraph size="sm" color="muted" className="mt-1 max-w-2xl">
            Ejemplos del comportamiento global de presión aplicado a botones HeroUI y cards accionables del sistema base.
          </Typography.Paragraph>
        </div>
        <Chip size="sm" variant="soft">
          proveedor global
        </Chip>
      </div>

      <div className="grid gap-3 lg:grid-cols-[0.82fr_1.18fr]">
        <Card variant="transparent">
          <Card.Header>
            <Card.Title>Ripple en Button</Card.Title>
            <Card.Description>El proveedor escucha botones HeroUI y elementos con data-pressable.</Card.Description>
          </Card.Header>
          <Card.Content className="gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary">Primaria</Button>
              <Button variant="secondary">Secundaria</Button>
              <Button variant="outline">Outline</Button>
              <Button aria-label="Ripple icónico" isIconOnly variant="ghost">
                <AppIcon icon={appIcons.action.settings} size={16} />
              </Button>
            </div>
            <div className="grid gap-2 rounded-md border border-default/45 bg-content2/70 p-3 text-xs leading-5 text-muted">
              <Typography.Paragraph>
                El ripple se activa por delegacion global en .button, por lo que los botones reales de HeroUI lo heredan sin props extra.
              </Typography.Paragraph>
              <Button className="w-fit" data-ripple="false" size="sm" variant="tertiary">
                Sin ripple
              </Button>
            </div>
          </Card.Content>
        </Card>

        <Card variant="transparent">
          <Card.Header>
            <Card.Title>PressableCard</Card.Title>
            <Card.Description>Wrapper accesible sobre Card para superficies navegables o seleccionables.</Card.Description>
          </Card.Header>
          <Card.Content className="grid gap-3 md:grid-cols-3">
            {pressableCards.map(card => (
              <PressableCard
                className="min-h-40"
                isDisabled={card.disabled}
                isSelected={selectedCard === card.id}
                key={card.id}
                onPress={() => setSelectedCard(card.id)}
                variant="secondary"
              >
                <Card.Content className="h-full justify-between gap-4 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-md border border-default/45 bg-content2/65 text-primary">
                      <AppIcon icon={card.icon} size={17} />
                    </span>
                    <Chip color={card.disabled ? 'default' : selectedCard === card.id ? 'success' : 'accent'} size="sm" variant="soft">
                      {card.meta}
                    </Chip>
                  </div>
                  <div>
                    <Card.Title className="text-sm">{card.title}</Card.Title>
                    <Card.Description className="mt-1 text-xs leading-5">{card.detail}</Card.Description>
                  </div>
                </Card.Content>
              </PressableCard>
            ))}
          </Card.Content>
        </Card>
      </div>
    </section>
  )
}

function SurfaceSpecsSection() {
  return (
    <section className="grid gap-4 border-b border-default/50 pb-8">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-3xl">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-default/45 bg-content2/70 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
            <AppIcon icon={appIcons.sidebarPage.components} size={14} />
            Especificación visual
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Typography.Heading level={2}>Cards, bordes y radios</Typography.Heading>
            <Chip size="sm" variant="soft">
              v1.0
            </Chip>
          </div>
          <Typography.Paragraph size="sm" color="muted" className="mt-2 max-w-2xl">
            Reglas base para superficies de contenido: variantes de cards, bordes, radios y estados interactivos del tema.
          </Typography.Paragraph>
        </div>
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-[1.15fr_1fr]">
        <Card variant="transparent">
          <Card.Header>
            <Card.Title>1. Variantes de cards</Card.Title>
            <Card.Description>Prominencia progresiva sin cambiar el patrón base.</Card.Description>
          </Card.Header>
          <Card.Content className="gap-4">
            <div className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-3">
              {cardVariantSpecs.map(spec => (
                <Card
                  className={`min-h-28 justify-end ${spec.className ?? ''}`}
                  data-density={spec.density}
                  key={spec.title}
                  variant={spec.variant}
                >
                  <Card.Title className="text-xs">{spec.title}</Card.Title>
                  <Card.Description className="text-[11px] leading-4">{spec.detail}</Card.Description>
                </Card>
              ))}
            </div>
          </Card.Content>
        </Card>

        <Card variant="transparent">
          <Card.Header>
            <Card.Title>2. Lenguaje de bordes</Card.Title>
            <Card.Description>Grosor, opacidad y foco con lectura consistente.</Card.Description>
          </Card.Header>
          <Card.Content>
            <div className="grid gap-3">
              {borderSpecs.map(spec => (
                <Card data-border-tone={spec.tone} data-density="compact" key={spec.label} variant="secondary">
                  <Card.Title className="text-xs">{spec.label}</Card.Title>
                  <Card.Description className="text-[11px] leading-4">{spec.detail}</Card.Description>
                </Card>
              ))}
            </div>
          </Card.Content>
        </Card>
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-2 2xl:grid-cols-3">
        <Card variant="transparent">
          <Card.Header>
            <Card.Title>3. Escala de radios</Card.Title>
            <Card.Description>Radios por tamaño y jerarquía del contenedor.</Card.Description>
          </Card.Header>
          <Card.Content className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 xl:grid-cols-3 2xl:grid-cols-6">
            {radiusSpecs.map(spec => (
              <div className="grid gap-2 text-center" key={spec.label}>
                <Card aria-hidden="true" className="h-16" data-density="compact" data-radius-scale={spec.scale} variant="secondary">
                  <span aria-hidden="true" />
                </Card>
                <div>
                  <Typography.Paragraph size="xs" weight="semibold">
                    {spec.label}
                  </Typography.Paragraph>
                  <Typography.Paragraph size="xs" color="muted">
                    {spec.detail}
                  </Typography.Paragraph>
                </div>
              </div>
            ))}
          </Card.Content>
        </Card>

        <Card variant="transparent">
          <Card.Header>
            <Card.Title>4. Estados de cards</Card.Title>
            <Card.Description>Estados visuales que deben sobrevivir a cualquier contenido.</Card.Description>
          </Card.Header>
          <Card.Content className="grid grid-cols-2 gap-3 lg:grid-cols-5 xl:grid-cols-3 2xl:grid-cols-5">
            {stateSpecs.map(spec => (
              <div className="grid gap-2" key={spec.label}>
                <Card className="relative h-16" data-card-state={spec.state} data-density="compact" variant="secondary">
                  {spec.label === 'Selected' ? (
                    <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                      <AppIcon icon={appIcons.status.success} size={13} />
                    </span>
                  ) : null}
                </Card>
                <div>
                  <Typography.Paragraph size="xs" weight="semibold">
                    {spec.label}
                  </Typography.Paragraph>
                  <Typography.Paragraph size="xs" color="muted">
                    {spec.detail}
                  </Typography.Paragraph>
                </div>
              </div>
            ))}
          </Card.Content>
        </Card>

        <Card variant="transparent">
          <Card.Header>
            <Card.Title>5. Uso recomendado</Card.Title>
            <Card.Description>Aplicación práctica de las reglas base.</Card.Description>
          </Card.Header>
          <Card.Content>
            <ul className="grid gap-1.5 text-xs leading-5 text-muted">
              {[
                'Usa Default para contenido general y navegación principal.',
                'Usa Elevadas para información crítica o acciones primarias.',
                'Usa Outlined en listados densos o contextos con menor peso visual.',
                'Usa Compactas en tablas, filtros o espacios de alta densidad.',
                'Aplica radios según tamaño: pequeños 4-8px, medianos 12-16px, grandes 24-32px.',
                'Manten el focus visible con el color primario del tema.',
              ].map(item => (
                <li className="flex gap-2" key={item}>
                  <span className="mt-2 size-1 rounded-full bg-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </Card.Content>
        </Card>
      </div>

      <Card variant="transparent">
        <Card.Header>
          <Card.Title>6. Tokens y especificaciones</Card.Title>
          <Card.Description>Valores iniciales para probar consistencia entre cards, radios y bordes.</Card.Description>
        </Card.Header>
        <Card.Content className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {['Padding', 'Gap', 'Radio'].map(group => (
            <div className="grid content-start gap-2" key={group}>
              <Typography.Paragraph size="xs" weight="semibold">
                {group}
              </Typography.Paragraph>
              <div className="overflow-hidden rounded-md border border-default/45">
                {tokenRows
                  .filter(row => row.group === group)
                  .map(row => (
                    <div
                      className="grid grid-cols-[1fr_auto] border-b border-default/35 px-3 py-1.5 text-xs last:border-b-0"
                      key={row.label}
                    >
                      <span>{row.label}</span>
                      <span className="tabular-nums text-muted">{row.value}</span>
                    </div>
                  ))}
              </div>
            </div>
          ))}

          <div className="grid content-start gap-2">
            <Typography.Paragraph size="xs" weight="semibold">
              Elevación y sombra
            </Typography.Paragraph>
            <div className="overflow-hidden rounded-md border border-default/45">
              {elevationSpecs.map(row => (
                <div className="grid grid-cols-[44px_1fr] gap-3 border-b border-default/35 p-2 text-xs last:border-b-0" key={row.level}>
                  <Card aria-hidden="true" className="h-10" data-density="compact" data-elevation={row.value} variant="secondary">
                    <span aria-hidden="true" />
                  </Card>
                  <span className="min-w-0">
                    <span className="block text-foreground">{row.level}</span>
                    <span className="block truncate text-muted">{row.shadow}</span>
                    <span className="block truncate text-[11px] text-muted">{row.token}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid content-start gap-2">
            <Typography.Paragraph size="xs" weight="semibold">
              Superficie y borde
            </Typography.Paragraph>
            <div className="grid grid-cols-[44px_1fr] gap-3 rounded-md border border-default/45 p-3 text-xs">
              <Card aria-hidden="true" className="h-10" data-density="compact" variant="default">
                <span aria-hidden="true" />
              </Card>
              <span>
                <span className="block text-foreground">--content1</span>
                <span className="block text-muted">Superficie base</span>
              </span>
              <Card aria-hidden="true" className="h-10" data-border-tone="focus" data-density="compact" variant="default">
                <span aria-hidden="true" />
              </Card>
              <span>
                <span className="block text-foreground">--focus</span>
                <span className="block text-muted">Borde de foco</span>
              </span>
            </div>
          </div>
        </Card.Content>
      </Card>
    </section>
  )
}

function ComponentCatalogCard({ item }: { item: CatalogItem }) {
  return (
    <Card className="group grid min-h-54 grid-rows-[auto_1fr] overflow-hidden [content-visibility:auto] [contain-intrinsic-size:216px]">
      <Card.Header className="border-b border-default/45 p-3">
        <div className="flex w-full items-start justify-between gap-2">
          <div className="min-w-0">
            <Typography.Heading level={4} truncate={true}>
              {item.name}
            </Typography.Heading>
            <Typography.Paragraph size="xs" color="muted" className="mt-1 line-clamp-1">
              {item.description}
            </Typography.Paragraph>
          </div>
          <Chip color="success" size="sm" variant="soft">
            HeroUI
          </Chip>
        </div>
      </Card.Header>

      <Card.Content className="p-3">
        <Card className="flex min-h-35.5 items-center justify-center" data-density="compact" variant="transparent">
          <Card.Content className="w-full min-w-0 items-center justify-center p-0">
            <DeferredPreview name={item.name} />
          </Card.Content>
        </Card>
      </Card.Content>
    </Card>
  )
}

function DeferredPreview({ name }: { name: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isNearViewport, setIsNearViewport] = useState(false)

  useEffect(() => {
    const element = containerRef.current

    if (!element || isNearViewport) {
      return
    }

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setIsNearViewport(true)
          observer.disconnect()
        }
      },
      { rootMargin: '400px 0px' }
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [isNearViewport])

  return (
    <div className="flex w-full min-w-0 flex-col items-center justify-center" ref={containerRef}>
      {isNearViewport ? <HeroUIComponentPreview name={name} /> : null}
    </div>
  )
}

function CatalogMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-md border border-default/50 bg-content2/70 px-3 py-2">
      {value}

      <span className="uppercase">{label}</span>
    </div>
  )
}
