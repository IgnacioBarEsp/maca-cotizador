## Context

F-02 «Ajustar la receta y fijar el precio» ocurre entera en el editor de la cotización (`DraftEditor`). La florista piensa «qué lleva el ramo → cuánto me cuesta → cuánto cobro». Renombrar la fila «Precios de temporada» no basta: los precios de la regla tienen que dejar de vivir dentro de ella. La ronda 1 de P-03 comparó tres estructuras y se eligió A por delegación (galería pendiente de registrar, ver [Ediciones compartidas pendientes](#ediciones-compartidas-pendientes)).

## Goals / Non-Goals

El editor conserva el cálculo, las referencias, el autoguardado, la confirmación al salir, el tamaño, el motivo, la clienta y la vista previa. La interfaz es el único punto de cambio. No hay migración, dependencia nueva, costo ni cambio de licencia. Quedan fuera la escalera de precio de C, el alma (#127) y el modo oscuro (#136).

## Decisions

| Tramo | Acción y lugar (regla 9) | Resultado y salida |
|---|---|---|
| Precio | Tocar un precio de la regla, sobre el dato | 1 toque. El check pasa al elegido y el precio final cambia. Otro precio lo reemplaza. |
| Precio | Escribir el precio final, sobre el dato | Ningún precio queda marcado. «Tu costo ×… · Entre …» explica dónde queda. |
| Motivo | Fila «Motivo» bajo los precios | Aparece al dejar el precio de lista sin mover los precios bajo el dedo (regla 10). |
| Temporada | Interruptor «Precios de temporada» | 1 toque. Se revierte con otro toque. |
| Receta | «Quitar» en la línea | «Quitaste X. Deshacer» ocupa el lugar de la línea durante 5 segundos y recibe el foco. «Deshacer» devuelve la línea a su posición y el foco a su nombre. |
| Receta | Nombre subrayado con lápiz | Abre la búsqueda solo para reemplazar. |

Con una sola línea no se ofrece «Quitar». Las líneas de ajuste libre no cambian.

### Ajustes respecto de la maqueta A

- **Ronda 2.** «Quitar» visible en cada fila y sin divisores entre los 3 precios, como se pidió.
- **Motivo debajo de los precios.** En la maqueta iba entre el precio y los precios de la regla. En la pantalla real, elegir un precio distinto del de lista hacía aparecer «Motivo» y empujaba los precios 48 px bajo el dedo. Se movió bajo los precios (regla 10).
- **Sin «Precio de lista».** Repetía el primer precio de la regla, que ya está a la vista (regla 8).
- **«Cambiar» es el nombre con lápiz.** Igual que en la ficha del ramo (regla 7). El lector anuncia «Cambiar Rosas rojas».
- **Temporada como interruptor.** Es un sí o no de un toque, con el mismo `Toggle` compacto de Catálogo.
- **«Quitar» en rojo de la casa.** Mismo `TextAction` con tono `danger` que «Quitar» en la ficha del ramo.

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-03 A con los ajustes de la ronda 2. gemma-26b y glm-4.7-flash, locales, eligieron A y pidieron «Quitar» en la fila. |
| Huecos y distancia | El costo, los precios de la regla y el precio final quedan juntos en la primera pantalla. «Quitar» y «Deshacer» viven en la línea. |
| Alcance de los patrones | Fila con check de tinta para elegir uno entre pocos precios (en alcance). Interruptor para un sí o no. Sin hoja, cinta ni tarjeta. |
| Símbolos | ✓ significa elegido, en los precios y en las opciones de Motivo y Tamaño. El lápiz marca lo editable. El rojo marca lo que quita. |
| Familia | Crema plana, serif para nombres y cifras, sans para verbos. Sin divisores entre 3 precios. |

Reglas que se rompen: ninguna intencional. Queda como Minor que el rótulo del interruptor crece al 200 % más que el resto de la pantalla en web, igual que en Catálogo, porque `Toggle` compacto usa `scalableSize`.

### Hallazgo del recorrido

La medida oculta del precio (`priceMeasure`) se dibujaba sobre el campo y en web recibía el toque, así que tocar el precio no lo enfocaba. Ahora lleva `pointerEvents: 'none'`.

## Risks / Trade-offs

El check se calcula con la elección explícita guardada (`selected`). Un borrador antiguo sin elección marca el primer precio regular igual al precio final; un precio promocional solo se marca si se eligió. Así el check nunca promete una promoción que la tarjeta no mostrará.

La receta baja de la primera pantalla: el recorrido anterior exigía «Agregar flor o insumo» sin desplazar y ahora exige los precios de la regla. Cada línea pasa a dos renglones (nombre y «Quitar»; precio y − +). Con 5 líneas la receta sigue plegada a 3.

El contrato de flujos falla hasta aplicar la edición del registro: el código ya no tiene «Quitar … de esta cotización» y tiene «Quitar» y «Quitar …» sin declarar.

## Ediciones compartidas pendientes

P-02 (#238) edita los cuatro archivos compartidos. Estas ediciones se aplican después de fusionarlo.

1. `product/app/src/flows/registry.ts`: en `F-02`, `steps`, `taps: { usual: 6, long: 15, source: 'recorrido' }` y `exit`; en `guarded`, cambiar la fila «Quitar … de esta cotización» por «Quitar» y «Quitar …» de `QuoteFlow.tsx` con `guard: 'deshacer'`. Con esa edición pasan 610 de 610 pruebas.
2. `docs/residencia/ux/10-flujos.md`: F-02 con 6 · 15 toques en la tabla y en la auditoría, y su descripción con «Quitar» en la línea y los precios de la regla a la vista.
3. `docs/residencia/ux/11-galeria.md`: fila P-03, con estado «programada».
4. `product/app/src/ui/designContract.test.ts`: sin cambios obligatorios; se sugiere un contrato que impida bordes entre los precios de la regla.

## Evidencia local

Verificación del 10 de diciembre de 2026 en la rama `sdd/issue-241-price-flow`, con datos ficticios del fixture `quote-editor`.

| Validación | Resultado |
|---|---|
| Vitest y TypeScript | App: 609 de 610 pruebas en 56 archivos. La que falla es el contrato de flujos, pendiente de la edición 1. Con la edición aplicada en una copia local, 610 de 610. TypeScript sin errores. |
| Recorrido del editor en Edge | PASS. `test-quote-editor.mjs`, 12 de 12 a 360 × 800, sin errores ni avisos de consola. |
| Recorrido P-03 en Edge | PASS. `test-price-flow.mjs`, 5 de 5. Los precios de la regla caben en la primera pantalla, sin bordes entre ellos, con un solo check. Elegir otro precio no los mueve. «Deshacer» queda entre la línea anterior y la siguiente y recibe el foco. Objetivos de 48 px. Sin desplazamiento lateral a 360 y a 320. Sin palabras partidas a 320 × 640 con el texto al 200 % del navegador. Cero errores y avisos de consola. |
| Toques medidos | Caso usual 6: + tres veces, «Quitar», un precio de la regla y «Ver tarjeta». Caso largo 15: el usual sin elegir precio, temporada, cambiar una flor, agregar un insumo con búsqueda, precio escrito, motivo y «Ver tarjeta». La clienta se asigna antes de medir. La estimación de la ronda 1 era 7 · 16 y el registro vigente dice 10. |
| Texto al 200 % en Android | SKIP. En web solo crece el texto en rem; la prueba con TalkBack y el Galaxy S21 queda para el lote de APK. |
| Revisión adversarial | Pendiente, desde un contexto limpio, con sus dos mitades. |
