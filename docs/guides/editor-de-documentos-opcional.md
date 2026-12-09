# Editor de documentos opcional

El [editor de documentos PDF](https://gitlab.agetic.gob.bo/agetic/agcs/automatizacion/proyectos-agcs/bases/refactor/reports-documents-editor) se distribuye como complemento para proyectos ADAS 3. La plantilla instala la feature, sus contratos y schemas, las acciones y servicios del BFF, y las dependencias que requiere. La autorización del backend sigue usando el permiso `document-templates:manage`; el instalador conserva los controles de permisos del BFF.

## Instalación

El paquete `@nbase/reports-documents-editor` está disponible en `https://registry.agcs.agetic.gob.bo/` y requiere Node.js 24.18 o posterior. Desde la raíz del proyecto, configurar el registry para el scope `@nbase` en el `.npmrc` del proyecto y agregar la última versión publicada:

```bash
npm config set @nbase:registry=https://registry.agcs.agetic.gob.bo/ --location=project
bun add @nbase/reports-documents-editor@latest
bunx --no-install nbase-reports-documents-editor install --dry-run
bunx --no-install nbase-reports-documents-editor install
```

El comando de configuración escribe únicamente la ruta del registry del scope `@nbase` en el `.npmrc` del proyecto. Mantener las credenciales, si el registry las requiere, en la configuración de usuario o en variables de entorno; no incluir secretos en el repositorio. Si se dispone de un tarball del paquete, también se puede instalar directamente:

```bash
bun add <ruta-al-tarball.tgz>
bunx --no-install nbase-reports-documents-editor install --dry-run
bunx --no-install nbase-reports-documents-editor install
```

La opción `--dry-run` muestra los cambios previstos. El instalador agrega `@pdfme/common` y `@pdfme/schemas` versión 6.2.6 al host, copia los archivos fuente en las rutas convencionales y genera el codegen y los íconos. La feature conserva la estructura de administración del proyecto y está diseñada para ADAS 3 con NBase configurado.

El listado de plantillas se presenta como una galería de tarjetas con la miniatura de la primera página de la última versión publicada. Incluye búsqueda, filtros por estado, orden y paginación.

El sistema requiere [NBase](https://gitlab.agetic.gob.bo/agetic/agcs/automatizacion/proyectos-agcs/bases/refactor/adas-nbase) con el módulo `document-templates` y [NBase-Documents](https://gitlab.agetic.gob.bo/agetic/agcs/automatizacion/proyectos-agcs/bases/refactor/report-documents-backend) configurado como renderizador. Las operaciones de administración requieren el permiso `document-templates:manage`; la autorización se aplica en el BFF. La galería requiere actualizar NBase-Documents y NBase para incorporar los nuevos endpoints de miniaturas. Actualizar primero NBase-Documents, después NBase, regenerar el contrato del frontend con `bun run generate:nbase-api` y, por último, actualizar el complemento.

El diseñador se distribuye precompilado y su bundle excluye el conversor de fondos PDF. El parser admite secciones con base en blanco y rechaza documentos PDF usados como fondo.

## Actualización y eliminación

Para actualizar, retirar la dependencia instalada, agregar la nueva versión y volver a ejecutar el instalador. Esta secuencia permite que Bun retire el ejecutable anterior y conserva los archivos de la feature y su recibo:

```bash
bun remove @nbase/reports-documents-editor
bun add @nbase/reports-documents-editor@latest
bunx --no-install nbase-reports-documents-editor install --dry-run
bunx --no-install nbase-reports-documents-editor install
```

El recibo `.nbase/documents-editor.json` registra la versión y los hashes de los archivos instalados. Se debe conservar y versionar junto con el proyecto. El instalador lo usa para detectar archivos modificados o eliminados localmente y evitar sobrescribir esos cambios. Actualizar la dependencia por sí solo no actualiza los archivos fuente instalados.

Para retirar la feature, ejecutar:

```bash
bunx --no-install nbase-reports-documents-editor remove --dry-run
bunx --no-install nbase-reports-documents-editor remove
```

La eliminación quita únicamente los archivos propios del complemento y las dependencias que este agregó y que no tengan otros usos en el proyecto. El paquete CLI permanece instalado; se puede retirar aparte con `bun remove @nbase/reports-documents-editor`.
