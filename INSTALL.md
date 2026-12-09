# Instalación de Frontend ADAS 3

## Requisitos

- Bun `1.4.3` o posterior. El repositorio declara la versión `1.4.3` en `package.json`.
- Node.js `22.18` o posterior de la serie 22, `24.11` o posterior de la serie 24, o `26.0` o posterior. Se requiere para compilar el BFF localmente.
- [NBase](https://gitlab.agetic.gob.bo/agetic/agcs/automatizacion/proyectos-agcs/bases/refactor/adas-nbase) accesible para iniciar sesión y ejecutar operaciones que usan el backend. El puerto local predeterminado es `7320`.

## Preparación

Desde la raíz del proyecto, instalar dependencias y crear la configuración local:

```bash
bun install
cp .env.example .env
```

En `.env`, configurar `BACKEND_BASE_URL` con la URL de NBase y su prefijo de API. Para el backend local predeterminado, el valor es `http://localhost:7320/api/v1`. Si el contrato OpenAPI no está disponible en `/docs-json` de ese origen, configurar también `NBASE_OPENAPI_URL`.

## Iniciar el entorno

```bash
bun run dev
```

Abrir `http://localhost:7310`. El cliente Vite usa el puerto `7310` y el BFF Hono escucha en `7311`; Vite reenvía al BFF las llamadas de API. NBase no se inicia con este comando. La variable `CLIENT_PORT` cambia el puerto del cliente y `SERVER_PORT` el del BFF; `CLIENT_HOST` configura la interfaz de red. Reiniciar los procesos después de cambiar `.env`.

Para desarrollar la interfaz sin NBase, establecer `VITE_SKIP_AUTH=true` en `.env` y reiniciar `bun run dev`. Esto omite el inicio de sesión visual y permite usar un usuario local simulado. Las operaciones de servidor que necesitan una sesión o datos de NBase no estarán disponibles.

El [editor de reportes](https://gitlab.agetic.gob.bo/agetic/agcs/automatizacion/proyectos-agcs/bases/refactor/reports-documents-editor) se instala por separado en los proyectos que necesiten administrar plantillas PDF.

## Acceso desde la red local y producción

Para abrir el cliente desde otro dispositivo de la red local, establecer `CLIENT_HOST=0.0.0.0`, iniciar el entorno y navegar a `http://<ip-del-equipo>:7310`. Las solicitudes desde hosts remotos requieren firma Ed25519. Generar un par para el entorno con `bun run generate:key` y copiar los valores emitidos a `VITE_ACTION_SIGNING_KEY` y `SIGN_PUB_CURRENT`. Configurar además `VITE_ACTION_KID` y `SIGN_KID_CURRENT` con el mismo identificador de clave. HTTP no cifra el tráfico; usar solo datos de prueba en una red local. La guía [Workflow diario](./docs/guides/workflow.md#comandos-base) describe esta configuración.

Para compilar y ejecutar el BFF con el cliente integrado:

```bash
bun run build
bun run start
```

Configurar las variables de producción antes del build y mantener `VITE_SKIP_AUTH=false`. Terminar HTTPS en el proxy situado frente al BFF; las cookies de sesión se marcan como seguras en producción. Consultar [Seguridad y entorno](./docs/guides/seguridad-y-entorno.md) para firma, cookies y despliegue detrás de un gateway.
