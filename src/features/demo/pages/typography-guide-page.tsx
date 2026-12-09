import { Alert, Button, buttonVariants, Typography } from '@heroui/react'
import type { ReactNode } from 'react'
import { generatePath, Link, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { DescriptionList } from '@/shared/ui/description-list'
import { SectionCard } from '@/shared/ui/section-card'
import { DemoRemovalNotice } from '../components/demo-removal-notice'
import { demoPaths } from '../paths'

type TextColor = 'default' | 'muted'

type Sample = {
  component: string
  label: string
  note: string
  render: (text: string, color: TextColor) => ReactNode
  text: string
}

type GuideSection = {
  description: string
  id: string
  samples: Sample[]
  title: string
}

const searchSchema = z.object({
  texto: z.string().trim().max(80).catch(''),
  color: z.enum(['default', 'muted']).catch('default'),
})

const sections: GuideSection[] = [
  {
    id: 'titulos',
    title: 'Títulos',
    description: 'Seis niveles de título. El nivel 1 es el del encabezado de la página; dentro de la página se empieza en el nivel 2.',
    samples: [
      {
        label: 'Nivel 1 · 29 px',
        component: 'Typography.Heading level={1}',
        note: 'Título de la página. Lo muestra el shell desde la ruta y no se repite en la página.',
        text: 'Gestión de trámites',
        render: (text, color) => (
          <Typography.Heading color={color} level={1}>
            {text}
          </Typography.Heading>
        ),
      },
      {
        label: 'Nivel 2 · 22 px',
        component: 'Typography.Heading level={2}',
        note: 'Título de una página sin encabezado del shell o de una sección principal.',
        text: 'Solicitudes pendientes',
        render: (text, color) => (
          <Typography.Heading color={color} level={2}>
            {text}
          </Typography.Heading>
        ),
      },
      {
        label: 'Nivel 3 · 18 px',
        component: 'Typography.Heading level={3}',
        note: 'Título de un bloque, un modal o un panel de detalle.',
        text: 'Datos del solicitante',
        render: (text, color) => (
          <Typography.Heading color={color} level={3}>
            {text}
          </Typography.Heading>
        ),
      },
      {
        label: 'Nivel 4 · 15 px',
        component: 'Typography.Heading level={4}',
        note: 'Subtítulo dentro de un bloque.',
        text: 'Documentos adjuntos',
        render: (text, color) => (
          <Typography.Heading color={color} level={4}>
            {text}
          </Typography.Heading>
        ),
      },
      {
        label: 'Niveles 5 y 6 · 13 px',
        component: 'Typography.Heading level={5}',
        note: 'Encabezado de un grupo pequeño.',
        text: 'Opciones avanzadas',
        render: (text, color) => (
          <Typography.Heading color={color} level={5}>
            {text}
          </Typography.Heading>
        ),
      },
    ],
  },
  {
    id: 'parrafos',
    title: 'Párrafos',
    description: 'Tres tamaños de párrafo, del texto principal a los metadatos.',
    samples: [
      {
        label: 'Base · 14 px',
        component: 'Typography.Paragraph',
        note: 'Texto principal de una página o de un bloque.',
        text: 'La solicitud se revisa en un plazo de tres días hábiles desde su recepción.',
        render: (text, color) => <Typography.Paragraph color={color}>{text}</Typography.Paragraph>,
      },
      {
        label: 'Pequeño · 13 px',
        component: 'Typography.Paragraph size="sm"',
        note: 'Descripciones y textos de ayuda.',
        text: 'Adjunta el documento en formato PDF, con un tamaño máximo de 5 MB.',
        render: (text, color) => (
          <Typography.Paragraph color={color} size="sm">
            {text}
          </Typography.Paragraph>
        ),
      },
      {
        label: 'Muy pequeño · 12 px',
        component: 'Typography.Paragraph size="xs"',
        note: 'Metadatos: fechas, autores, notas al pie.',
        text: 'Actualizado el 7 de octubre de 2026 por Ana Quispe',
        render: (text, color) => (
          <Typography.Paragraph color={color} size="xs">
            {text}
          </Typography.Paragraph>
        ),
      },
    ],
  },
  {
    id: 'color-y-peso',
    title: 'Color, peso y recorte',
    description: 'Variantes que se combinan con cualquier título o párrafo, en lugar de agregar clases de color o tamaño.',
    samples: [
      {
        label: 'Color atenuado',
        component: 'Typography.Paragraph color="muted"',
        note: 'Texto secundario: descripciones y metadatos.',
        text: 'Sin cambios desde la última revisión.',
        render: text => <Typography.Paragraph color="muted">{text}</Typography.Paragraph>,
      },
      {
        label: 'Peso medio',
        component: 'Typography.Paragraph weight="medium"',
        note: 'Énfasis suave, como etiquetas o nombres.',
        text: 'Responsable del trámite',
        render: (text, color) => (
          <Typography.Paragraph color={color} weight="medium">
            {text}
          </Typography.Paragraph>
        ),
      },
      {
        label: 'Seminegrita',
        component: 'Typography.Paragraph weight="semibold"',
        note: 'Título de un elemento de lista o énfasis fuerte.',
        text: 'Solicitud aprobada',
        render: (text, color) => (
          <Typography.Paragraph color={color} weight="semibold">
            {text}
          </Typography.Paragraph>
        ),
      },
      {
        label: 'Negrita',
        component: 'Typography.Paragraph weight="bold"',
        note: 'Cifras o datos que deben destacar.',
        text: '1.284 trámites',
        render: (text, color) => (
          <Typography.Paragraph color={color} weight="bold">
            {text}
          </Typography.Paragraph>
        ),
      },
      {
        label: 'Recortado',
        component: 'Typography.Paragraph truncate',
        note: 'Una sola línea con puntos suspensivos; el contenedor limita el ancho.',
        text: 'Informe consolidado de solicitudes recibidas durante el tercer trimestre',
        render: (text, color) => (
          <div className="max-w-xs">
            <Typography.Paragraph color={color} truncate>
              {text}
            </Typography.Paragraph>
          </div>
        ),
      },
      {
        label: 'Centrado',
        component: 'Typography.Paragraph align="center"',
        note: 'Estados vacíos y mensajes centrados.',
        text: 'Todavía no hay solicitudes en esta carpeta.',
        render: (text, color) => (
          <Typography.Paragraph align="center" color={color}>
            {text}
          </Typography.Paragraph>
        ),
      },
    ],
  },
  {
    id: 'codigo',
    title: 'Código',
    description:
      'Valores técnicos dentro del texto. Para texto largo con formato se usa Markdown: el componente Prose de HeroUI no sigue la escala de la aplicación.',
    samples: [
      {
        label: 'Código en línea',
        component: 'Typography.Code',
        note: 'Comandos, rutas o valores dentro de un párrafo.',
        text: 'bun run dev',
        render: (text, color) => (
          <Typography.Paragraph color={color}>
            Para iniciar el entorno, ejecuta <Typography.Code>{text}</Typography.Code> en la raíz del proyecto.
          </Typography.Paragraph>
        ),
      },
    ],
  },
]

function GuideSectionCard({ color, section, text }: { color: TextColor; section: GuideSection; text: string }) {
  return (
    <SectionCard description={section.description} title={section.title}>
      <div className="divide-y divide-separator">
        {section.samples.map(sample => (
          <div
            className="grid gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-center"
            key={sample.label}
          >
            <div className="min-w-0">{sample.render(text || sample.text, color)}</div>
            <div className="flex flex-col items-start gap-1">
              <Typography.Paragraph size="sm" weight="medium">
                {sample.label}
              </Typography.Paragraph>
              <Typography.Code>{sample.component}</Typography.Code>
              <Typography.Paragraph color="muted" size="xs">
                {sample.note}
              </Typography.Paragraph>
            </div>
          </div>
        ))}
      </div>
    </SectionCard>
  )
}

export function TypographyGuidePage() {
  const { section } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { texto, color } = searchSchema.parse(Object.fromEntries(searchParams))
  const activeSection = sections.find(item => item.id === section)
  const search = searchParams.size > 0 ? `?${searchParams}` : ''

  const updateSearch = (key: string, value: string | null) =>
    setSearchParams(current => {
      if (value === null) current.delete(key)
      else current.set(key, value)
      return current
    })

  const sectionLink = (id: string | undefined, label: string) => {
    const isActive = id === activeSection?.id
    return (
      <Link
        aria-current={isActive ? 'page' : undefined}
        className={buttonVariants({ size: 'sm', variant: isActive ? 'secondary' : 'ghost' })}
        key={id ?? 'todas'}
        to={{ pathname: id ? generatePath(demoPaths.typographySection, { section: id }) : demoPaths.typography, search }}
      >
        {label}
      </Link>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <DemoRemovalNotice />
      <SectionCard
        description="La sección se lee de la ruta y el texto y el color de los ejemplos, de la query. Se cambian con los botones o escribiéndolos en la URL; un valor inválido vuelve al de por defecto."
        title="Parámetros de la ruta"
      >
        <div className="flex flex-col gap-5">
          {section && !activeSection ? (
            <Alert status="warning">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>La sección «{section}» no existe</Alert.Title>
                <Alert.Description>Se muestran todas las secciones.</Alert.Description>
              </Alert.Content>
            </Alert>
          ) : null}

          <nav aria-label="Secciones" className="flex flex-wrap gap-2">
            {sectionLink(undefined, 'Todas')}
            {sections.map(item => sectionLink(item.id, item.title))}
          </nav>

          <div className="flex flex-wrap gap-2">
            <Button onPress={() => updateSearch('texto', 'Informe de actividades 2026')} size="sm" variant="secondary">
              Usar texto propio
            </Button>
            <Button onPress={() => updateSearch('color', color === 'muted' ? null : 'muted')} size="sm" variant="secondary">
              {color === 'muted' ? 'Color por defecto' : 'Color atenuado'}
            </Button>
            <Button isDisabled={searchParams.size === 0} onPress={() => setSearchParams({})} size="sm" variant="ghost">
              Quitar la query
            </Button>
          </div>

          <DescriptionList
            columns={2}
            items={[
              { label: 'Sección (parámetro de la ruta)', value: section ?? 'Ninguna' },
              { label: 'Query de la URL', value: search || 'Vacía' },
              { label: 'Texto (query validada)', value: texto || 'El de cada ejemplo' },
              { label: 'Color (query validada)', value: color === 'muted' ? 'Atenuado' : 'Por defecto' },
            ]}
          />
        </div>
      </SectionCard>

      {(activeSection ? [activeSection] : sections).map(item => (
        <GuideSectionCard color={color} key={item.id} section={item} text={texto} />
      ))}
    </div>
  )
}
