# Catálogo de componentes

**Desarrollo › Catálogo de componentes** (`/__dev/componentes`, con `bun run dev`) lista las tablas, los modales, los formularios y las actions de cada feature con el código para usarlos en otra pantalla. Los generadores crean una tabla o un modal sin importarlo en ninguna pantalla; el catálogo da el código para colocarlo.

Las pantallas no aparecen: se registran en el manifest y se enlazan desde la navegación.

## Uso

- **Feature** filtra por feature y las pestañas **Todos**, **Tablas**, **Modales**, **Formularios** y **Actions**, por tipo. Ambos quedan en la URL (`/__dev/componentes?feature=admin&tipo=tablas`). El buscador filtra por nombre, clave de modal, helper o archivo.
- Cada tarjeta muestra el archivo (en los modales, también su clave), los archivos que lo importan (o **Aún no se usa**) y el código en dos bloques, cada uno con su botón de copiar: **Imports**, para la cabecera del archivo, y **Uso**, para el lugar donde se coloca.
- Los formularios del [Editor de formularios](./editor-de-formularios.md#formularios-del-proyecto) se crean, editan, clonan y eliminan desde su pestaña. Si el editor tiene un borrador sin generar, la pestaña ofrece continuarlo o descartarlo.
- El ícono de código abre el archivo en el editor del sistema.
- **Volver a leer el código** actualiza el catálogo sin recargar la página.

## Código generado

| Tipo | Uso |
|---|---|
| Tabla | `<AdminRolesTable />`, con las props obligatorias como `prop={prop}`. |
| Modal | `openRoleFormModal({ permissions })`, con las props obligatorias de su helper `open<X>Modal`. |
| Formulario del editor | El componente dentro de un `SectionCard` con el título del spec. |
| Formulario escrito a mano | `<LoginForm />`, con las props obligatorias. |
| Action de carga de tabla (`createTableFetchAction` o `createNbaseListFetchAction`) | `const table = useDataTable({ fetchAction: loadRolesTableAction })` |
| Otras actions | `const result = await saveRoleAction(input)`, o sin argumento si su contrato no tiene `inputSchema`. |

Las props obligatorias de las tablas, los modales y los formularios escritos a mano se leen del tipo del primer parámetro cuando ese tipo se declara en el mismo archivo. Si se importa de otro archivo, el uso se muestra sin props y `bun run check:types` indica las que faltan.

El catálogo usa los mismos datos que el [Mapa de flujo](./mapa-de-flujo.md), así que reconoce los componentes que siguen sus [convenciones](./mapa-de-flujo.md#convenciones). El panel de un nodo del mapa muestra el mismo código.
