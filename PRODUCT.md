---
register: product
---

# Contexto de producto

## Usuarios

Frontend ADAS 3 es la base de aplicaciones operativas internas. Lo usan equipos de implementación que construyen módulos sobre ella y, en producción, operadores internos que trabajan jornadas largas en pantallas densas de datos. Necesitan navegación predecible, lectura rápida y componentes reutilizables.

## Personalidad

Precisa, sobria y técnica. La interfaz sirve al trabajo: la información va primero y el color marca estado o acción, no decoración.

## Estilos visuales

Todos los estilos comparten layout (sidebar, cabecera con ruta de navegación y panel de trabajo) y se combinan con cualquier familia de color, en modo claro u oscuro. El estilo por defecto es Escenario.

- **Relieve**: superficies con profundidad, sombras marcadas, degradados del tema en el marco y el panel, y acentos con brillo. Transmite un puesto de monitoreo técnico.
- **Minimal**: uso prolongado. Superficies planas separadas por bordes finos, neutros teñidos por el tono del acento de cada familia y sombras solo en elementos flotantes. Prioriza legibilidad, ancho útil y calma visual.
- **Precisión**: inspirado en Vercel. Grises de Geist, bordes finos, etiquetas monoespaciadas y botón primario en tinta.
- **Escenario**: inspirado en Framer. Lienzo negro, superficies rellenas sin borde, botones de píldora y titulares grandes y compactos.
- **Galería**: inspirado en Apple. Fuente del sistema, título grande, botones de píldora y el color del tema en botones, selección y menús.
- **Terminal**: inspirado en OpenCode. Toda la interfaz en monoespaciada, marcadores `[-]` y `[+]`, estados entre corchetes y ninguna sombra.
- **Comunidad**: inspirado en Discord. Sus grises, categorías en mayúsculas, panel de usuario y menús casi negros con el color del tema.
- **Estudio**: inspirado en VS Code. Sus grises, paneles separados por líneas, esquinas casi rectas, explorador compacto y pestañas de editor.

Relieve y Minimal toman de la familia de color el acento y el tono de sus neutros; los estilos inspirados usan los grises de su referencia y el acento de la familia en foco, selección y acciones. El detalle de cada estilo está en `docs/guides/temas.md`.

## Principios de diseño

- La primera pantalla es la aplicación utilizable, no una portada.
- Navegación compacta y escaneable: sidebar agrupado por sección, cabecera con la ruta de navegación y encabezado de página por ruta.
- Densidad de información alta con jerarquía tipográfica contenida.
- El acento se reserva para selección, foco y acción principal; los estados usan los colores semánticos con icono o texto, nunca solo color.
- Contraste mínimo WCAG AA en texto y 3:1 en bordes de controles, en todos los estilos y modos.

## Referencias a evitar

- Plantillas de SaaS genéricas: métricas gigantes con degradados, rejillas de tarjetas idénticas, texto con degradado.
- Glassmorphism y translucidez decorativa.
- Modales como primera solución cuando basta un panel o un flujo en línea.
