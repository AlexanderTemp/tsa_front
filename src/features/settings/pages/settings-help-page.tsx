import { Accordion } from '@heroui/react'
import { type ComponentType, lazy, type ReactNode, Suspense } from 'react'
import { appConfig } from '@/shared/config/app-config'
import { DescriptionList } from '@/shared/ui/description-list'
import { appIcons } from '@/shared/ui/icon/catalog'
import { AppKbd } from '@/shared/ui/kbd'
import { getCommandLabel } from '@/shared/ui/search/command-label'
import { SectionCard } from '@/shared/ui/section-card'

const { support } = appConfig

let DevelopmentFaq: ComponentType | undefined

// #v-ifdef DEV
DevelopmentFaq = lazy(() => import('../components/development-faq'))
// #v-endif

const frequentQuestions: Array<{ id: string; question: string; answer: ReactNode }> = [
  {
    id: 'search',
    question: '¿Cómo encuentro una pantalla?',
    answer: (
      <>
        Abre la búsqueda con <AppKbd>{getCommandLabel()}</AppKbd> o con el botón Buscar del menú lateral y escribe el nombre de la pantalla
        o del módulo.
      </>
    ),
  },
  {
    id: 'modules',
    question: '¿Por qué no veo un módulo en el menú?',
    answer:
      'El menú muestra solo los módulos habilitados para tus roles. Si necesitas otro, solicita el acceso a una persona administradora.',
  },
  {
    id: 'role',
    question: '¿Cómo cambio de rol?',
    answer:
      'Abre el menú de usuario, en el pie del menú lateral, y elige el rol en la sección de roles. La opción aparece solo si tienes más de uno.',
  },
  {
    id: 'indicators',
    question: '¿Qué significan los indicadores del menú lateral?',
    answer:
      'Los números indican elementos pendientes en el módulo y los iconos de color avisan de su estado: advertencia, error o novedad. El texto bajo el nombre da más contexto.',
  },
  {
    id: 'notifications',
    question: '¿Dónde reviso mis notificaciones?',
    answer:
      'En la campana de la cabecera. Puedes filtrarlas, marcarlas como leídas o eliminarlas; se guardan en este navegador para tu usuario.',
  },
  {
    id: 'appearance',
    question: '¿Cómo cambio la apariencia de la aplicación?',
    answer: 'En Configuración, Apariencia, eliges el estilo visual (Relieve o Minimal), el modo claro u oscuro y la familia de color.',
  },
]

const keyboardShortcuts: Array<{ keys: string[]; label: string }> = [
  { keys: [getCommandLabel()], label: 'Abrir la búsqueda' },
  { keys: ['↑', '↓'], label: 'Recorrer los resultados de la búsqueda' },
  { keys: ['Enter'], label: 'Abrir el resultado elegido' },
  { keys: ['Esc'], label: 'Cerrar la búsqueda, menús y diálogos' },
]

export function SettingsHelpPage() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <SectionCard description="Respuestas a las dudas más comunes al usar la aplicación." title="Preguntas frecuentes">
          <Accordion className="-my-2">
            {frequentQuestions.map(item => (
              <Accordion.Item id={item.id} key={item.id}>
                <Accordion.Heading>
                  <Accordion.Trigger className="text-sm">
                    {item.question}
                    <Accordion.Indicator />
                  </Accordion.Trigger>
                </Accordion.Heading>
                <Accordion.Panel>
                  <Accordion.Body className="text-sm leading-relaxed text-muted">{item.answer}</Accordion.Body>
                </Accordion.Panel>
              </Accordion.Item>
            ))}
          </Accordion>
        </SectionCard>
        {DevelopmentFaq ? (
          <Suspense fallback={null}>
            <DevelopmentFaq />
          </Suspense>
        ) : null}
      </div>

      <div className="flex flex-col gap-6">
        <SectionCard description="Funcionan en cualquier pantalla." title="Atajos de teclado">
          <dl className="flex flex-col gap-3">
            {keyboardShortcuts.map(shortcut => (
              <div className="flex items-center justify-between gap-3" key={shortcut.label}>
                <dt className="text-sm text-muted">{shortcut.label}</dt>
                <dd className="flex shrink-0 gap-1">
                  {shortcut.keys.map(key => (
                    <AppKbd key={key}>{key}</AppKbd>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </SectionCard>

        <SectionCard description="Si algo no funciona como esperas, contacta al equipo de soporte." title="Soporte">
          <DescriptionList
            items={[
              ...(support.email
                ? [
                    {
                      icon: appIcons.help.contact,
                      label: 'Mesa de ayuda',
                      value: (
                        <>
                          <a className="font-medium text-primary underline-offset-4 hover:underline" href={`mailto:${support.email}`}>
                            {support.email}
                          </a>
                          {support.schedule ? <span className="mt-0.5 block text-xs text-muted">{support.schedule}</span> : null}
                        </>
                      ),
                    },
                  ]
                : []),
              {
                icon: appIcons.help.docs,
                label: 'Al reportar un problema',
                value: 'Indica la pantalla, lo que intentabas hacer y, si apareció, el detalle técnico del error.',
              },
            ]}
          />
        </SectionCard>

        <SectionCard description="Datos útiles para el equipo de soporte." title="Acerca de">
          <DescriptionList
            items={[
              {
                icon: appIcons.help.version,
                label: appConfig.app.name,
                value: (
                  <>
                    Versión <span className="font-mono">{appConfig.app.version}</span>
                  </>
                ),
              },
            ]}
          />
        </SectionCard>
      </div>
    </div>
  )
}
