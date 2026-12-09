# Compilación condicional en ADAS 3

ADAS 3 usa `vite-plugin-conditional-compiler` para permitir directivas de compilación escritas como comentarios.

Esto sirve para eliminar bloques completos del bundle del cliente según el entorno de build, sin dejar `if` muertos en runtime.

## Alcance real en esta base

La configuración actual vive en:

- `vite.config.ts`

Y se aplica a:

- `src/**/*.{js,jsx,ts,tsx}`
- `shared/**/*.{js,jsx,ts,tsx}`

No se aplica a:

- `server/**/*`
- `server.ts`
- scripts de `scripts/**/*`

Esto es importante porque el plugin corre en Vite, no en `tsup`.

## Cuándo usarlo

Úsalo cuando quieras que un bloque:

- exista solo en desarrollo
- exista solo en producción
- dependa de una flag `VITE_*`
- desaparezca por completo del bundle final si no aplica

No lo uses para:

- lógica normal de negocio
- secretos reales
- decisiones del lado del servidor

Si algo es sensible de verdad, debe seguir resolviéndose en server.

## Sintaxis

Las directivas se escriben como comentarios.

### `#v-ifdef`

Incluye el bloque si la condición se cumple.

```ts
// #v-ifdef PROD
console.info('This code exists only in production builds.')
// #v-endif
```

### `#v-elif`

Permite condiciones alternativas.

```ts
// #v-ifdef PROD
const buildLabel = 'production'
// #v-elif DEV
const buildLabel = 'development'
// #v-else
const buildLabel = 'unknown'
// #v-endif
```

### `#v-else`

Bloque fallback.

```ts
// #v-ifdef VITE_ENABLE_EXPERIMENTAL_UI
const enabled = true
// #v-else
const enabled = false
// #v-endif
```

### `#v-endif`

Cierra el bloque.

## Variables disponibles

Las condiciones pueden usar:

- `PROD`
- `DEV`
- variables `VITE_*`

Ejemplos:

```ts
// #v-ifdef DEV
console.info('Visible solo en desarrollo')
// #v-endif
```

```ts
// #v-ifdef VITE_SIGN_ACTION
const signingEnabled = true
// #v-endif
```

## Comparaciones soportadas

### Presencia de variable

Compila si la variable existe y no es falsa según la evaluación del plugin.

```ts
// #v-ifdef VITE_ENABLE_DEBUG_PANEL
mountDebugPanel()
// #v-endif
```

### Comparación por valor

```ts
// #v-ifdef VITE_AUTH_MODE=='local'
const authMode = 'local'
// #v-endif
```

```ts
// #v-ifdef VITE_AUTH_MODE!='ciudadania'
const canUseLocalFallback = true
// #v-endif
```

### OR lógico

El plugin soporta `||`.

```ts
// #v-ifdef PROD||DEV
const hasKnownBuildMode = true
// #v-endif
```

No conviene asumir soporte para expresiones complejas. Mantén las condiciones simples.

## Ejemplos recomendados para ADAS 3

### Debug solo en desarrollo

```ts
// #v-ifdef DEV
console.info('[debug] auth snapshot', authStore.getSnapshot())
// #v-endif
```

### Feature flag de cliente

```ts
// #v-ifdef VITE_ENABLE_SIDEBAR_DEBUG
navigationActions.setModuleBadge('dashboard.home', 'DEV')
// #v-endif
```

### Fallback por modo de autenticación

```ts
// #v-ifdef VITE_AUTH_MODE=='local'
const canRenderLocalLogin = true
// #v-else
const canRenderLocalLogin = false
// #v-endif
```

## Qué conviene evitar

### No usarlo para secretos

Esto:

```ts
// #v-ifdef VITE_PRIVATE_KEY
const key = import.meta.env.VITE_PRIVATE_KEY
// #v-endif
```

no convierte una clave en algo seguro. Solo cambia qué entra o no al bundle.

### No meter bloques enormes difíciles de leer

Si una directiva rodea media feature, normalmente es mejor:

- mover esa lógica a un módulo separado
- o usar `import()` condicional

La compilación condicional funciona mejor en bloques concretos y obvios.

### No usarlo en `server/`

El plugin no procesa código de `tsup`, así que en `server/` no tendrá efecto.

### No envolver imports estáticos

Biome ordena los imports automáticamente y puede mover un `import` fuera de su bloque, o dejar dentro del bloque imports que no le corresponden. Para cargar un módulo solo en desarrollo, usar una expresión en lugar de un `import` estático. El plugin se ejecuta antes que el resto de transformaciones de Vite, así que en el build la línea desaparece antes de resolverse:

```ts
const devModules: Record<string, DevModule> = {}

// #v-ifdef DEV
Object.assign(devModules, import.meta.glob<DevModule>('../../dev/manifest.tsx', { eager: true }))
// #v-endif
```

Así se registran las herramientas de `src/dev` en `src/app/router/app-manifests.ts`.

### No escribir directivas en comentarios explicativos

El plugin interpreta como directiva cualquier comentario que contenga `#v-` seguido de `ifdef`, `elif`, `else` o `endif`, aunque forme parte de una frase. Un comentario que menciona la directiva rompe la transformación del archivo; para referirse a ella en comentarios, describirla sin escribir la secuencia literal.

## Buen criterio práctico

Prefiere este orden:

1. Si la decisión pertenece al servidor, resuélvela en server.
2. Si solo afecta al bundle cliente y quieres borrar código en build, usa compilación condicional.
3. Si la lógica debe seguir existiendo en runtime, usa una condición normal.

## Relación con `remove-console`

En ADAS 3 también está activo `vite-plugin-remove-console` durante `build`.

Eso significa:

- en desarrollo los `console.*` siguen visibles
- en producción se eliminan, salvo `console.error`, que se conserva para que los fallos sigan visibles en el navegador

Por eso la compilación condicional no reemplaza a `remove-console`; cumplen objetivos distintos.

## Relación con la firma cliente

ADAS 3 también separa el código de firma en un chunk específico (`client-signing`) y lo ofusca durante el build.

La compilación condicional puede servir para activar o desactivar llamadas accesorias alrededor de ese flujo, pero no reemplaza ni la obfuscación ni la validación real del lado del servidor.

## Referencia rápida

```ts
// #v-ifdef DEV
const mode = 'dev'
// #v-elif PROD
const mode = 'prod'
// #v-else
const mode = 'other'
// #v-endif
```

```ts
// #v-ifdef VITE_FEATURE_X
enableFeatureX()
// #v-endif
```

```ts
// #v-ifdef VITE_AUTH_MODE=='local'
renderLocalAuth()
// #v-else
renderRemoteAuth()
// #v-endif
```

## Fuente

La sintaxis usada aquí sigue el comportamiento documentado por `vite-plugin-conditional-compiler`:

- https://www.npmjs.com/package/vite-plugin-conditional-compiler
