# Demostración de Markdown

Este documento es una demostración completa de las capacidades de Markdown y sirve como ejemplo para el componente de renderizado de Markdown.

### Índice de contenidos

- [Encabezados](#encabezados)
- [Formato de texto](#formato-de-texto)
- [Listas](#listas)
- [Enlaces](#enlaces)
- [Imágenes](#imágenes)
- [Bloques de código](#bloques-de-código)
- [Tablas](#tablas)
- [Citas](#citas)
- [Líneas horizontales](#líneas-horizontales)
- [HTML en línea](#html-en-línea)
- [Listas de tareas](#listas-de-tareas)
- [Emojis](#emojis)

### Encabezados

# Encabezado nivel 1

## Encabezado nivel 2

### Encabezado nivel 3

#### Encabezado nivel 4

##### Encabezado nivel 5

###### Encabezado nivel 6

### Formato de texto

**Texto en negrita** o **también así**

_Texto en cursiva_ o _también así_

_**Texto en negrita y cursiva**_

~~Texto tachado~~

`Código en línea`

<mark>Texto resaltado</mark> (usando HTML)

### Listas

#### Lista no ordenada

- Elemento 1
- Elemento 2
  - Subelemento 2.1
  - Subelemento 2.2
- Elemento 3

#### Lista ordenada

1. Primer elemento
2. Segundo elemento
   1. Subelemento 2.1
   2. Subelemento 2.2
3. Tercer elemento

### Enlaces

[Enlace a Google](https://www.google.com)

[Enlace interno a la sección de tablas](#tablas)

[Enlace con título](https://www.example.com "Título del enlace")

### Imágenes

![Portada de ADAS 3](/og-image.png)

![Ícono de la aplicación](/android-chrome-192x192.png "Ícono de ADAS 3")

### Bloques de código

Bloque de código sin resaltado:

```
function ejemplo() {
  return "Hola, mundo!";
}
```

Bloque de código con resaltado de JavaScript:

```javascript
function ejemplo() {
  const mensaje = 'Hola, mundo!'
  console.log(mensaje)
  return mensaje
}
```

Bloque de código con resaltado de TypeScript:

```typescript
interface Usuario {
  nombre: string
  edad: number
}

function saludar(usuario: Usuario): string {
  return `Hola, ${usuario.nombre}!`
}

const usuario: Usuario = {
  nombre: 'Juan',
  edad: 30,
}

console.log(saludar(usuario))
```

Bloque de código con resaltado de CSS:

```css
.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  background-color: #f5f5f5;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}
```

Bloque de código con resaltado de HTML:

```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ejemplo HTML</title>
</head>
<body>
  <div class="container">
    <h1>Título principal</h1>
    <p>Este es un párrafo de ejemplo.</p>
  </div>
</body>
</html>
```

### Tablas

| Encabezado 1 | Encabezado 2 | Encabezado 3 |
| ------------ | ------------ | ------------ |
| Celda 1,1    | Celda 1,2    | Celda 1,3    |
| Celda 2,1    | Celda 2,2    | Celda 2,3    |
| Celda 3,1    | Celda 3,2    | Celda 3,3    |
| Celda 4,1    | Celda 4,2    | Celda 4,3    |

Tabla con alineación:

| Izquierda |  Centro  |  Derecha |
| :-------- | :------: | -------: |
| Texto     |  Texto   |    Texto |
| Alineado  | Alineado | Alineado |

Tabla con formato:

| Producto     | Precio | Cantidad | Total |
| :----------- | :----: | :------: | ----: |
| **Manzanas** | $1.00  |    5     | $5.00 |
| _Naranjas_   | $0.80  |    10    | $8.00 |
| ~~Peras~~    | $1.20  |    4     | $4.80 |

### Citas

> Esta es una cita simple.

> Esta es una cita con múltiples párrafos.
>
> Este es el segundo párrafo de la cita.

### Líneas horizontales

---

---

---

### HTML en línea

<div class="bg-content2 p-5 rounded-large border-2 border-divider border-dashed">
  <div class="preset-heading-4 flex items-center gap-2">Este es un bloque <div class="text-green-500">HTML</div></div>
  <p>Puedes usar <b>HTML</b> directamente en Markdown cuando necesites más control sobre el formato.</p>
  <ul>
    <li>Elemento 1</li>
    <li>Elemento 2</li>
  </ul>
</div>

### Listas de tareas

- [x] Tarea completada
- [ ] Tarea pendiente
- [x] Otra tarea completada
- [ ] Tarea con subtareas
  - [x] Subtarea completada
  - [ ] Subtarea pendiente

### Emojis

#### Emojis con sintaxis de código

:smile: :heart: :rocket: :tada: :star: :sparkles: :fire: :warning: :zap: :bulb: :boom: :gift: :mag: :hourglass: :computer:

#### Emojis en texto normal

Se pueden usar emojis :heart: en medio de un texto normal sin problemas :rocket:, incluso en **negrita :star:** y en _cursiva :fire:_.

#### Emojis en encabezados :zap: y listas :sparkles:

- :heavy_check_mark: Tarea completada con emoji
- :x: Tarea fallida con emoji
- :rocket: Lanzamiento del proyecto
- :bug: Corrección de errores

#### Emojis en tablas

| Categoría  |       Estado       |           Significado |
| :--------- | :----------------: | --------------------: |
| Desarrollo |     :computer:     |           En progreso |
| Revisión   |       :mag:        |         Bajo revisión |
| Aprobado   | :white_check_mark: | Listo para producción |
| Rechazado  |     :no_entry:     | Necesita correcciones |
