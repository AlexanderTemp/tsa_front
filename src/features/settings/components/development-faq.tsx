import { Accordion } from '@heroui/react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CodeBlock } from '@/shared/ui/markdown/code-block'
import { SectionCard } from '@/shared/ui/section-card'

const developmentQuestions: Array<{ id: string; question: string; answer: ReactNode }> = [
  {
    id: 'start',
    question: '¿Cómo inicio el proyecto en local?',
    answer: (
      <>
        <p>Desde la raíz del proyecto, instalar las dependencias y crear el archivo de configuración local:</p>
        <CodeBlock code={'bun install\ncp .env.example .env\nbun run dev'} language="bash" />
        <p>
          Usar las versiones de Bun y Node.js indicadas en <code>package.json</code> y <code>README.md</code>. El comando de desarrollo
          inicia el cliente, el BFF y la generación automática de código e iconos.
        </p>
      </>
    ),
  },
  {
    id: 'backend',
    question: '¿Cómo conecto NBase o pruebo la interfaz sin backend?',
    answer: (
      <>
        <p>
          Configurar <code>BACKEND_BASE_URL</code> en <code>.env</code> con la URL de NBase. Para recorrer la interfaz sin iniciar sesión,
          usar <code>VITE_SKIP_AUTH=true</code> durante el desarrollo. Las operaciones que consultan NBase siguen requiriendo un backend
          disponible y una sesión válida.
        </p>
        <p>
          Las variables <code>VITE_*</code> son accesibles desde el navegador. Mantener las credenciales y los secretos en la configuración
          del servidor.
        </p>
      </>
    ),
  },
  {
    id: 'examples',
    question: '¿Cómo elimino las pantallas de ejemplo?',
    answer: (
      <>
        <CodeBlock code="bun run demo:remove" language="bash" />
        <p>
          El comando retira Guía de textos, Estilos, Bandeja y Componentes, junto con sus acciones y contratos de ejemplo, y regenera el
          código y los iconos. Las pantallas de administración se conservan.
        </p>
      </>
    ),
  },
  {
    id: 'features',
    question: '¿Cómo creo una feature o un CRUD?',
    answer: (
      <>
        <p>
          Abrir el <Link to="/__dev/features">Generador de features</Link>, crear una feature y agregar un bloque CRUD para un recurso
          paginado de NBase. Declarar los permisos de consulta y de modificación por separado y revisar el diff antes de generar.
        </p>
        <p>Los generadores también están disponibles por consola:</p>
        <CodeBlock code={'bun run generate:feature -- --name catalogo\nbun run generate:crud -- --help'} language="bash" />
        <p>
          Consultar <code>docs/guides/crear-feature.md</code> para los parámetros y la opción <code>--dry-run</code>.
        </p>
      </>
    ),
  },
  {
    id: 'forms',
    question: '¿Dónde modifico los formularios generados?',
    answer: (
      <p>
        Usar el <Link to="/__dev/formularios">Editor de formularios</Link> y regenerar desde el spec de{' '}
        <code>src/features/&lt;feature&gt;/forms/*.form.json</code>. El spec define el formulario; los archivos que indican que son
        generados se actualizan mediante <code>bun run generate:form -- --spec &lt;ruta-del-spec&gt;</code>. La lógica propia se mantiene en
        la página, el modal, la action o el servicio.
      </p>
    ),
  },
  {
    id: 'actions',
    question: '¿Dónde van las llamadas al backend y los permisos?',
    answer: (
      <p>
        El cliente utiliza server actions con contratos en <code>shared/</code>. Las actions de <code>server/actions/</code> autorizan cada
        operación y los servicios de <code>server/services/</code> consultan NBase. Declarar los permisos también en el BFF; la visibilidad
        de un botón no autoriza una operación. Usar los generadores y los wrappers existentes de formularios, tablas, modales, iconos y
        avisos.
      </p>
    ),
  },
  {
    id: 'contract',
    question: '¿Qué hago si cambia el contrato de NBase?',
    answer: (
      <p>
        Con NBase accesible, ejecutar <code>bun run check:nbase-contract</code> y revisar las diferencias. Después, actualizar el snapshot y
        los tipos con <code>bun run generate:nbase-api</code>. Para un CRUD generado, usar la opción Actualizar desde el contrato del{' '}
        <Link to="/__dev/flujo">Mapa de flujo</Link> y revisar formularios, mutaciones y permisos. Consultar{' '}
        <code>docs/guides/contrato-backend.md</code> antes de modificar la integración.
      </p>
    ),
  },
  {
    id: 'configuration',
    question: '¿Dónde configuro el nombre de la aplicación y el soporte?',
    answer: (
      <p>
        Configurar <code>VITE_APP_NAME</code>, <code>VITE_APP_VERSION</code>, <code>VITE_APP_DESCRIPTION</code>,{' '}
        <code>VITE_SUPPORT_EMAIL</code> y <code>VITE_SUPPORT_SCHEDULE</code> en <code>.env</code>. Se utilizan en{' '}
        <code>src/shared/config/app-config.ts</code>. Para adaptar los estilos y las familias de color, consultar{' '}
        <code>docs/guides/temas.md</code>.
      </p>
    ),
  },
  {
    id: 'checks',
    question: '¿Qué comprobaciones debo ejecutar antes de integrar cambios?',
    answer: (
      <>
        <CodeBlock code={'bun run lint\nbun run check:types\nbun run test\nbun run build'} language="bash" />
        <p>
          Ejecutar las pruebas pertinentes durante el desarrollo. El build compila el cliente y el BFF; las pruebas end-to-end requieren
          NBase y un usuario válido. Los comandos y la configuración de esas pruebas están en <code>README.md</code>.
        </p>
      </>
    ),
  },
  {
    id: 'documents-editor',
    question: '¿Cómo instalo el editor de plantillas PDF?',
    answer: (
      <>
        <p>
          El complemento <code>@nbase/reports-documents-editor</code> requiere Node.js 24.18 o posterior, NBase con el módulo de plantillas
          y NBase-Documents configurado. La administración de plantillas requiere el permiso <code>document-templates:manage</code>.
        </p>
        <p>Desde la raíz del frontend, configurar el registry e instalar el complemento:</p>
        <CodeBlock
          code={[
            'npm config set @nbase:registry=https://registry.agcs.agetic.gob.bo/ --location=project',
            'bun add @nbase/reports-documents-editor@latest',
            'bunx --no-install nbase-reports-documents-editor install --dry-run',
            'bunx --no-install nbase-reports-documents-editor install',
          ].join('\n')}
          language="bash"
        />
        <p>
          Revisar el plan de <code>--dry-run</code> antes de instalar. El CLI incorpora las pantallas, los contratos y las actions del BFF,
          y regenera el código y los iconos. El editor queda en <code>/tools/document-templates</code>.
        </p>
        <p>
          Conservar el recibo <code>.nbase/documents-editor.json</code> en el repositorio. Mantener las credenciales del registry fuera del
          proyecto. La instalación, actualización y eliminación se describen en <code>docs/guides/editor-de-documentos-opcional.md</code>.
        </p>
      </>
    ),
  },
]

export default function DevelopmentFaq() {
  return (
    <SectionCard description="Configuración, generadores e integración del proyecto base." title="Preguntas frecuentes de desarrollo">
      <Accordion className="-my-2">
        {developmentQuestions.map(item => (
          <Accordion.Item id={item.id} key={item.id}>
            <Accordion.Heading>
              <Accordion.Trigger className="text-sm">
                {item.question}
                <Accordion.Indicator />
              </Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Panel>
              <Accordion.Body className="markdown text-sm text-muted">{item.answer}</Accordion.Body>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>
    </SectionCard>
  )
}
