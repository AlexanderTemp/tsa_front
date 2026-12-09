import { Alert, Button, Card, Chip, Typography } from '@heroui/react'
import type { ReactNode } from 'react'
import { z } from 'zod'
import { themeFamilies } from '@/shared/config/theme'
import { type VisualStyle, visualStyleMeta, visualStyles } from '@/shared/config/visual-style'
import { useAppTheme } from '@/shared/hooks/use-app-theme'
import { useVisualStyle } from '@/shared/hooks/use-visual-style'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormDatePicker } from '@/shared/ui/form/form-date-picker'
import { FormFileField } from '@/shared/ui/form/form-file-field'
import { FormRadioGroup } from '@/shared/ui/form/form-radio-group'
import { FormSelect } from '@/shared/ui/form/form-select'
import { FormSubmitButton } from '@/shared/ui/form/form-submit-button'
import { FormSwitch } from '@/shared/ui/form/form-switch'
import { FormTextArea } from '@/shared/ui/form/form-text-area'
import { FormTextField } from '@/shared/ui/form/form-text-field'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { PressableCard } from '@/shared/ui/pressable/pressable-card'
import { appToast } from '@/shared/ui/toast/app-toast'
import { DemoSectionCard } from '../catalog/demo-section-card'
import { DemoRemovalNotice } from '../components/demo-removal-notice'

const layerSpecs = [
  {
    token: '--background',
    title: 'Background',
    description: 'Capa base de la aplicación y punto de partida del layout.',
    swatchClassName: 'bg-background',
  },
  {
    token: '--content1',
    title: 'Content 1',
    description: 'Superficie base para cards, paneles y bloques principales.',
    swatchClassName: 'bg-content1',
  },
  {
    token: '--content2',
    title: 'Content 2',
    description: 'Capa secundaria para agrupaciones internas o contenido denso.',
    swatchClassName: 'bg-content2',
  },
  {
    token: '--content3',
    title: 'Content 3',
    description: 'Capa con mayor presencia para contenido destacado.',
    swatchClassName: 'bg-content3',
  },
] satisfies Array<{
  description: string
  swatchClassName: string
  title: string
  token: string
}>

const paletteSpecs = [
  { label: 'Primario', token: '--accent', utility: 'bg-primary' },
  { label: 'Secundario', token: '--secondary', utility: 'bg-secondary' },
]

const shadowSpecs = [
  { description: 'Base para cards estándar.', elevation: '0', label: 'Nivel 0', token: '--surface-shadow-0' },
  { description: 'Separación media para superficies elevadas.', elevation: '1', label: 'Nivel 1', token: '--surface-shadow-1' },
  { description: 'Mayor profundidad para contenido destacado.', elevation: '2', label: 'Nivel 2', token: '--surface-shadow-2' },
] satisfies Array<{ description: string; elevation: '0' | '1' | '2'; label: string; token: string }>

const componentDemoSchema = z.object({
  attachments: z.unknown().optional(),
  dueDate: z.unknown().nullable().optional(),
  highlight: z.boolean().optional(),
  owner: z.string().optional(),
  status: z.string().optional(),
  summary: z.string().optional(),
  title: z.string().optional(),
})

type ComponentDemoValues = z.infer<typeof componentDemoSchema>

type LayerShowcaseCardProps = {
  children: ReactNode
  description: string
  elevation: '0' | '1' | '2' | 'none'
  surfaceLabel: string
  title: string
  variant: 'background' | 'default' | 'secondary' | 'tertiary'
}

function TokenBadge({ children }: { children: ReactNode }) {
  return (
    <code className="inline-flex h-6 shrink-0 items-center rounded-md border border-default/50 bg-content2/60 px-2 font-mono text-[11px] text-muted">
      {children}
    </code>
  )
}

function ThemeFamilySwatch({ themeName }: { themeName: string }) {
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center gap-1 rounded-(--radius) border border-default/50 bg-content2/70"
      data-theme={themeName}
    >
      <span className="h-5 w-2 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
      <span className="h-3.5 w-2 rounded-full opacity-80" style={{ backgroundColor: 'var(--secondary)' }} />
    </span>
  )
}

function ThemeFamilyGrid() {
  const { changeTheme, isDarkMode, resolvedTheme } = useAppTheme()

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
      {themeFamilies.map(family => {
        const familyTheme = isDarkMode ? family.dark : family.light
        const isSelected = resolvedTheme === family.light || resolvedTheme === family.dark

        return (
          <PressableCard
            aria-label={`Aplicar tema ${family.label}`}
            data-density="compact"
            isSelected={isSelected}
            key={family.id}
            onPress={() => changeTheme(familyTheme)}
            variant="transparent"
          >
            <Card.Content className="flex-row items-center gap-3">
              <ThemeFamilySwatch themeName={familyTheme} />
              <div className="min-w-0 flex-1">
                <Typography.Paragraph weight="medium">{family.label}</Typography.Paragraph>
                <Typography.Paragraph className="truncate font-mono text-[11px]" color="muted">
                  {familyTheme}
                </Typography.Paragraph>
              </div>
              {isSelected ? (
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <AppIcon icon={appIcons.status.success} size={13} />
                </span>
              ) : null}
            </Card.Content>
          </PressableCard>
        )
      })}
    </div>
  )
}

function VisualStyleSwatch({ style }: { style: VisualStyle }) {
  const { isDarkMode, resolvedTheme } = useAppTheme()

  return (
    <span
      aria-hidden
      className={`${isDarkMode ? 'dark' : 'light'} flex size-9 shrink-0 flex-col items-center justify-center gap-1 border border-default/50 text-[13px] leading-none text-foreground`}
      data-style={style}
      data-theme={resolvedTheme}
      style={{
        background: 'var(--panel-background)',
        borderRadius: 'var(--radius)',
        fontFamily: 'var(--heading-font)',
        fontWeight: 'var(--heading-weight)',
        letterSpacing: 'var(--heading-tracking)',
      }}
    >
      Aa
      <span className="h-1.5 w-5" style={{ background: 'var(--primary-button, var(--accent))', borderRadius: 'var(--button-radius)' }} />
    </span>
  )
}

function VisualStyleGrid() {
  const { changeStyle, style: activeStyle } = useVisualStyle()

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {visualStyles.map(style => {
        const isSelected = style === activeStyle

        return (
          <PressableCard
            aria-label={`Aplicar estilo ${visualStyleMeta[style].label}`}
            data-density="compact"
            isSelected={isSelected}
            key={style}
            onPress={() => changeStyle(style)}
            variant="transparent"
          >
            <Card.Content className="flex-row items-center gap-3">
              <VisualStyleSwatch style={style} />
              <div className="min-w-0 flex-1">
                <Typography.Paragraph weight="medium">{visualStyleMeta[style].label}</Typography.Paragraph>
                <Typography.Paragraph className="truncate font-mono text-[11px]" color="muted">
                  {style}
                </Typography.Paragraph>
              </div>
              {isSelected ? (
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <AppIcon icon={appIcons.status.success} size={13} />
                </span>
              ) : null}
            </Card.Content>
          </PressableCard>
        )
      })}
    </div>
  )
}

function ShadowPreviewBox({
  description,
  elevation,
  label,
  token,
}: {
  description: string
  elevation: '0' | '1' | '2'
  label: string
  token: string
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-32 items-center justify-center rounded-(--radius) border border-default/40 bg-content2/45">
        <Card className="flex h-20 w-32 items-center justify-center" data-elevation={elevation} variant="default">
          <Typography.Paragraph size="sm" weight="medium">
            {label}
          </Typography.Paragraph>
        </Card>
      </div>
      <div className="space-y-1 px-1">
        <Typography.Paragraph size="sm" color="muted">
          {description}
        </Typography.Paragraph>
        <TokenBadge>{token}</TokenBadge>
      </div>
    </div>
  )
}

function LayerShowcaseCard({ children, description, elevation, surfaceLabel, title, variant }: LayerShowcaseCardProps) {
  return (
    <Card variant="transparent">
      <Card.Header className="border-b border-default/45 pb-4">
        <div className="flex w-full items-start justify-between gap-3">
          <div className="min-w-0">
            <Card.Title>{title}</Card.Title>
            <Card.Description>{description}</Card.Description>
          </div>
          <TokenBadge>{surfaceLabel}</TokenBadge>
        </div>
      </Card.Header>

      <Card.Content className="pt-4">
        <Card
          className={variant === 'background' ? 'bg-background' : undefined}
          data-elevation={elevation}
          variant={variant === 'background' ? 'transparent' : variant}
        >
          <Card.Content>{children}</Card.Content>
        </Card>
      </Card.Content>
    </Card>
  )
}

function BackgroundComponentsPreview() {
  return (
    <AppForm<ComponentDemoValues>
      defaultValues={{
        highlight: true,
        title: 'Vista sobre background',
      }}
      onSuccess={result => {
        appToast.success(result.message || 'Preview actualizado.')
      }}
      schema={componentDemoSchema}
      submitAction={values => ({
        status: 'success',
        message: `Configuración simulada para ${values.title || 'preview'}`,
      })}
    >
      {() => (
        <div className="grid gap-4">
          <Alert status="warning">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>Alerta warning</Alert.Title>
              <Alert.Description>Referencia visual de contraste directo sobre el fondo base.</Alert.Description>
            </Alert.Content>
          </Alert>

          <FormTextField<ComponentDemoValues>
            inputProps={{ placeholder: 'Escribe un título de ejemplo...' }}
            label="Input de texto"
            name="title"
          />

          <FormDatePicker<ComponentDemoValues> label="Selector de fecha" name="dueDate" />

          <FormSwitch<ComponentDemoValues>
            description="Usa el wrapper base del framework."
            label="Activar comportamiento"
            name="highlight"
          />

          <div className="border-t border-default/50 pt-4">
            <FormSubmitButton>Guardar referencia</FormSubmitButton>
          </div>
        </div>
      )}
    </AppForm>
  )
}

function ContentOneComponentsPreview() {
  return (
    <AppForm<ComponentDemoValues>
      defaultValues={{
        owner: 'miguel',
        summary: 'Vista de componentes sobre la primera capa de contenido.',
      }}
      onSuccess={result => {
        appToast.success(result.message || 'Preview actualizado.')
      }}
      schema={componentDemoSchema}
      submitAction={values => ({
        status: 'success',
        message: `Configuración simulada para ${values.owner || 'usuario'}`,
      })}
    >
      {() => (
        <div className="grid gap-4">
          <Alert status="accent">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>Alerta accent</Alert.Title>
              <Alert.Description>Referencia visual de feedback sobre una card principal.</Alert.Description>
            </Alert.Content>
          </Alert>

          <FormSelect<ComponentDemoValues>
            description="Campo de selección simple usando el wrapper de ADAS 3."
            label="Responsable"
            name="owner"
            options={[
              { id: 'miguel', label: 'Miguel' },
              { id: 'equipo-ui', label: 'Equipo UI' },
              { id: 'equipo-core', label: 'Equipo Core' },
            ]}
          />

          <FormTextArea<ComponentDemoValues>
            label="Resumen"
            name="summary"
            textAreaProps={{ placeholder: 'Describe el objetivo de este módulo o pantalla.' }}
          />

          <FormFileField<ComponentDemoValues>
            accept={['image/jpeg', 'image/png', 'image/webp']}
            description="El wrapper mantiene el mismo contrato de formularios del framework."
            label="Archivos"
            name="attachments"
          />

          <div className="border-t border-default/50 pt-4">
            <FormSubmitButton>Guardar referencia</FormSubmitButton>
          </div>
        </div>
      )}
    </AppForm>
  )
}

function ContentTwoComponentsPreview() {
  return (
    <AppForm<ComponentDemoValues>
      defaultValues={{
        status: 'active',
      }}
      onSuccess={result => {
        appToast.success(result.message || 'Preview actualizado.')
      }}
      schema={componentDemoSchema}
      submitAction={values => ({
        status: 'success',
        message: `Estado aplicado: ${values.status || 'sin estado'}`,
      })}
    >
      {() => (
        <div className="grid gap-4">
          <Alert status="success">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>Alerta success</Alert.Title>
              <Alert.Description>Comprobación de lectura sobre una capa intermedia.</Alert.Description>
            </Alert.Content>
          </Alert>

          <FormRadioGroup<ComponentDemoValues>
            description="Muestra el patrón de radios del framework."
            label="Estado"
            name="status"
            options={[
              { value: 'draft', label: 'Draft' },
              { value: 'active', label: 'Activo' },
              { value: 'review', label: 'En revisión' },
            ]}
          />

          <div className="border-t border-default/50 pt-4">
            <FormSubmitButton>Guardar referencia</FormSubmitButton>
          </div>
        </div>
      )}
    </AppForm>
  )
}

export function StyleDemoPage() {
  const { theme, resolvedTheme, changeTheme, getThemePair } = useAppTheme()
  const [lightTheme, darkTheme] = getThemePair()

  return (
    <div className="space-y-8">
      <DemoRemovalNotice />
      <section className="scroll-mt-28" id="visual-styles">
        <DemoSectionCard
          description="Cambian superficies, tipografía, esquinas y sombras de toda la aplicación; esta página se actualiza al instante."
          icon={appIcons.page.styleDemo}
          title="Estilos visuales"
        >
          <VisualStyleGrid />
        </DemoSectionCard>
      </section>

      <section className="scroll-mt-28" id="theme-colors">
        <DemoSectionCard
          description="Paleta, acciones y estados toman color desde los tokens semánticos del tema."
          icon={appIcons.action.appearance}
          title="Colores del tema"
        >
          <div className="grid gap-5">
            <div className="space-y-2">
              <Typography.Paragraph size="xs" weight="medium" color="muted" className="uppercase tracking-wide">
                Paleta
              </Typography.Paragraph>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                {paletteSpecs.map(spec => (
                  <div className="flex items-center gap-3" key={spec.token}>
                    <span aria-hidden className={`size-10 shrink-0 rounded-full border border-default/50 ${spec.utility}`} />
                    <div className="space-y-1">
                      <Typography.Paragraph size="sm" weight="medium">
                        {spec.label}
                      </Typography.Paragraph>
                      <div className="flex gap-1.5">
                        <TokenBadge>{spec.token}</TokenBadge>
                        <TokenBadge>{spec.utility}</TokenBadge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Typography.Paragraph size="xs" weight="medium" color="muted" className="uppercase tracking-wide">
                Acciones
              </Typography.Paragraph>
              <div className="flex flex-wrap items-center gap-3">
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="tertiary">Tertiary</Button>
                <Button variant="danger">Danger</Button>
                <Button variant="danger-soft">Danger soft</Button>
                <Button variant="ghost">Ghost</Button>
              </div>
            </div>
            <div className="space-y-2">
              <Typography.Paragraph size="xs" weight="medium" color="muted" className="uppercase tracking-wide">
                Estados
              </Typography.Paragraph>
              <div className="flex flex-wrap items-center gap-3">
                <Chip>Default chip</Chip>
                <Chip color="success">Success chip</Chip>
                <Chip color="warning">Warning chip</Chip>
                <Chip color="danger">Danger chip</Chip>
                <Chip color="accent">Accent chip</Chip>
              </div>
            </div>
          </div>
        </DemoSectionCard>
      </section>

      <section className="scroll-mt-28" id="theme-shadows">
        <DemoSectionCard
          description="Niveles de profundidad usados por las cards y superficies del sistema."
          icon={appIcons.page.styleDemo}
          title="Elevación y sombras"
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shadowSpecs.map(spec => (
              <ShadowPreviewBox
                description={spec.description}
                elevation={spec.elevation}
                key={spec.label}
                label={spec.label}
                token={spec.token}
              />
            ))}
          </div>
        </DemoSectionCard>
      </section>

      <section className="scroll-mt-28" id="theme-layers">
        <DemoSectionCard
          description="Relación entre tokens de superficie y variantes semánticas de HeroUI."
          icon={appIcons.rail.models}
          title="Jerarquía de capas de fondo"
        >
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {layerSpecs.map(layer => (
              <div className="flex flex-col gap-3 rounded-(--radius) border border-default/45 bg-content2/70 p-4" key={layer.token}>
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className={`size-9 shrink-0 rounded-(--radius) border border-default/60 shadow-surface ${layer.swatchClassName}`}
                  />
                  <Typography.Paragraph weight="medium">{layer.title}</Typography.Paragraph>
                </div>
                <Typography.Paragraph size="sm" color="muted" className="flex-1">
                  {layer.description}
                </Typography.Paragraph>
                <TokenBadge>{layer.token}</TokenBadge>
              </div>
            ))}
          </div>
        </DemoSectionCard>
      </section>

      <section className="scroll-mt-28" id="theme-families">
        <DemoSectionCard
          description="Estas familias vienen de ADAS 2 y ahora se resuelven con el sistema de temas de HeroUI v3."
          icon={appIcons.action.appearance}
          title="Familias de tema"
        >
          <ThemeFamilyGrid />
        </DemoSectionCard>
      </section>

      <section className="grid grid-cols-1 gap-6 scroll-mt-28 lg:grid-cols-2 2xl:grid-cols-3" id="component-layers">
        <LayerShowcaseCard
          description="Sobre el fondo base la lectura debe seguir siendo limpia y el contraste no debe perderse."
          elevation="none"
          surfaceLabel="--background"
          title="Componentes en background"
          variant="background"
        >
          <BackgroundComponentsPreview />
        </LayerShowcaseCard>

        <LayerShowcaseCard
          description="Primera capa de contenido para cards principales, paneles o módulos destacados."
          elevation="0"
          surfaceLabel="--content1"
          title="Componentes en content1"
          variant="default"
        >
          <ContentOneComponentsPreview />
        </LayerShowcaseCard>

        <LayerShowcaseCard
          description="Capa intermedia para zonas densas, agrupaciones secundarias o composiciones más compactas."
          elevation="1"
          surfaceLabel="--content2"
          title="Componentes en content2"
          variant="secondary"
        >
          <ContentTwoComponentsPreview />
        </LayerShowcaseCard>
      </section>

      <section className="scroll-mt-28" id="theme-state">
        <DemoSectionCard
          actions={<TokenBadge>{resolvedTheme}</TokenBadge>}
          description="Acciones rápidas para comparar la base visual mientras se cierra el lenguaje de ADAS 3."
          icon={appIcons.page.styleDemo}
          title="Estado del tema"
        >
          <div className="grid gap-4">
            <div className="flex flex-wrap gap-2">
              <Button onPress={() => changeTheme(lightTheme)} size="sm" variant={theme === lightTheme ? 'primary' : 'secondary'}>
                Forzar light
              </Button>
              <Button onPress={() => changeTheme(darkTheme)} size="sm" variant={theme === darkTheme ? 'primary' : 'secondary'}>
                Forzar dark
              </Button>
              <Button onPress={() => changeTheme('system')} size="sm" variant={theme === 'system' ? 'primary' : 'secondary'}>
                Usar system
              </Button>
            </div>

            <Alert status="accent">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>Tema resuelto</Alert.Title>
                <Alert.Description>
                  Preferencia actual: <code className="font-mono text-foreground">{theme}</code>. Tema aplicado:{' '}
                  <code className="font-mono text-foreground">{resolvedTheme}</code>.
                </Alert.Description>
              </Alert.Content>
            </Alert>
          </div>
        </DemoSectionCard>
      </section>
    </div>
  )
}
