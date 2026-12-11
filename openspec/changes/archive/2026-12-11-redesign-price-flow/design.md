## Context

F-02 «Ajustar la receta y fijar el precio» ocurre entera en el editor de la cotización (`DraftEditor`). La florista piensa «qué lleva el ramo → cuánto me cuesta → cuánto cobro». Renombrar la fila «Precios de temporada» no basta: los precios de la regla tienen que dejar de vivir dentro de ella. La ronda 1 de P-03 comparó tres estructuras y se eligió A por delegación (galería pendiente de registrar, ver [Ediciones compartidas pendientes](#ediciones-compartidas-pendientes)).

## Goals / Non-Goals

El editor conserva el cálculo, las referencias, el autoguardado, la confirmación al salir, el tamaño, el motivo, la clienta y la vista previa. La interfaz es el único punto de cambio. No hay migración, dependencia nueva, costo ni cambio de licencia. Quedan fuera la escalera de precio de C, el alma (#127) y el modo oscuro (#136).

## Decisions

| Tramo | Acción y lugar (regla 9) | Resultado y salida |
|---|---|---|
| Precio | Tocar un precio de la regla, sobre el dato | 1 toque. El check pasa al elegido y el precio final cambia. Otro precio lo reemplaza. El elegido queda unido a su regla: − + , tamaño o temporada lo recalculan. |
| Precio | Escribir el precio final, sobre el dato | Ningún precio queda marcado. «Tu costo ×… · Entre …» explica dónde queda. Es el único precio fijo: al cambiar la receta se ofrece «Usar $…». |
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

El check se calcula con la elección explícita guardada (`selected`). Un borrador antiguo sin elección marca el primer precio regular igual al precio final o, si no hay, la promoción que la tarjeta mostrará. Así el check nunca promete una promoción que la tarjeta no mostrará, ni la calla.

La receta baja de la primera pantalla: el recorrido anterior exigía «Agregar flor o insumo» sin desplazar y ahora exige los precios de la regla. Cada línea pasa a dos renglones (nombre y «Quitar»; precio y − +). Con 5 líneas la receta sigue plegada a 3.

El contrato de flujos falla hasta aplicar la edición del registro: el código ya no tiene «Quitar … de esta cotización» y tiene «Quitar» y «Quitar …» sin declarar.

## Revisión adversarial y respuestas

La revisión desde un contexto limpio (Blocker 0 · Major 1 · Minor 7 · Question 3) se corrigió así:

- **M1, corregido.** Elegir un precio de la regla, incluido el que ya tiene el check, ya no fija el precio final: queda unido a su regla con `selected` y `manualPriceReferenceCents` nulo, y `editDraft` y `repriceDraft` lo recalculan con esa misma regla. Al reabrir un borrador, una elección guardada sin monto escrito sigue unida. Solo el precio escrito es fijo y pide Motivo cuando corresponde. Los borradores guardados antes de este cambio con un precio de la regla elegido conservan su precio fijo, como estaban.
- **Minor 1 a 3, 6 y 7, corregidos.** Varios «Deshacer» devuelven cada línea a su lugar (`trackRemoval` y `untrackRemoval`); al vencer «Deshacer» con el foco, el foco pasa a la línea que quedó en su lugar; con la receta plegada, el foco va a «Ver las … flores e insumos»; se quitó el foco muerto `'season'`; «la varita» y «la pieza» (regla 8).
- **Minor 4, sin cambio.** Las flechas mueven el foco y Espacio elige, igual que en Motivo y Tamaño. Elegir al moverse cambiaría el precio con solo recorrer el grupo y, en Motivo y Tamaño, cerraría el panel. Si se cambia, se cambia en los tres grupos a la vez como decisión de diseño.
- **Minor 5, sin cambio.** El peso del rótulo del interruptor viene del `Toggle` compacto compartido con Catálogo; igualarlo es una decisión de familia para toda la app, no de P-03.

Preguntas:

1. **Borrador antiguo con promoción activa.** La tarjeta sí la mostraba: sin `selected`, `activeQuotePromo` toma la única promoción igual al precio final, mientras el editor no marcaba nada y decía «Tu costo ×…». Corregido: sin elección explícita, el check cae en el primer precio regular igual al final o, si no hay, en la promoción que mostrará la tarjeta. El check y la tarjeta siempre coinciden.
2. **Gates del change.** Siguen abiertos como tareas 1.4 (registro, 10 Flujos y galería después de P-02) y 2.4. El contrato de flujos falla hasta 1.4 y se registra como FAIL esperado, nunca como SKIP; el archive gate no debe pasar antes.
3. **Texto al 200 % en Android.** Sigue en SKIP y en la tarea 2.5, con el lote de APK del S21.

## Ediciones compartidas pendientes

P-02 (#238) edita los cuatro archivos compartidos. Estas ediciones se aplican después de fusionarlo. Se aplicaron al cerrar, sobre `a68ae5a`, y el contrato de flujos pasa.

1. `product/app/src/flows/registry.ts`: en `F-02`, `steps`, `taps: { usual: 6, long: 15, source: 'recorrido' }` y `exit`; en `guarded`, cambiar la fila «Quitar … de esta cotización» por «Quitar» y «Quitar …» de `QuoteFlow.tsx` con `guard: 'deshacer'`. Con esa edición pasan 610 de 610 pruebas.
2. `docs/residencia/ux/10-flujos.md`: F-02 con 6 · 15 toques en la tabla y en la auditoría, y su descripción con «Quitar» en la línea y los precios de la regla a la vista.
3. `docs/residencia/ux/11-galeria.md`: fila P-03, con estado «programada».
4. `product/app/src/ui/designContract.test.ts`: sin cambios obligatorios; se sugiere un contrato que impida bordes entre los precios de la regla.

## Evidencia local

Verificación del 10 de diciembre de 2026 en la rama `sdd/issue-241-price-flow`, con datos ficticios del fixture `quote-editor`.

| Validación | Resultado |
|---|---|
| Vitest y TypeScript | Al cerrar, con main y las ediciones compartidas aplicadas, 629 de 629 en 56 archivos (tras la revisión, 613 de 614; antes, 609 de 610, con el contrato de flujos pendiente). TypeScript sin errores. |
| Recorrido del editor en Edge | PASS. `test-quote-editor.mjs`, 12 de 12 a 360 × 800, sin errores ni avisos de consola. |
| Recorrido P-03 en Edge | PASS. `test-price-flow.mjs`, 6 de 6 tras la revisión (antes 5 de 5). Los precios de la regla caben en la primera pantalla, sin bordes entre ellos, con un solo check. Elegir otro precio no los mueve. «Deshacer» queda entre la línea anterior y la siguiente y recibe el foco. Objetivos de 48 px. Sin desplazamiento lateral a 360 y a 320. Sin palabras partidas a 320 × 640 con el texto al 200 % del navegador. Cero errores y avisos de consola. |
| Toques medidos | Caso usual 6: + tres veces, «Quitar», un precio de la regla y «Ver tarjeta». Caso largo 15: el usual sin elegir precio, temporada, cambiar una flor, agregar un insumo con búsqueda, precio escrito, motivo y «Ver tarjeta». La clienta se asigna antes de medir. La estimación de la ronda 1 era 7 · 16 y el registro vigente dice 10. |
| Texto al 200 % en Android | SKIP. En web solo crece el texto en rem; la prueba con TalkBack y el Galaxy S21 queda para el lote de APK. |
| Revisión adversarial | PASS. Contexto limpio, código y diseño: 0 Blocker, 1 Major, 7 Minor y 3 Question. M1 corregido en `8d88fa2`; Minor 4 y 5 aceptados con su razón en [Revisión adversarial y respuestas](#revisión-adversarial-y-respuestas) y en [E-051](../../../../docs/residencia/evidence/E-051-price-flow-p03-archive.md). |
| Rollback | PASS. Copia aislada de la base `a68ae5a` con 622 pruebas en 56 archivos. El cambio no añade campos guardados; un borrador con un precio de la regla elegido se reabre con el editor anterior con el mismo precio, fijo como antes. |
| Documentación | PASS. Enlaces y anclas relativos del cambio, E-051, la galería, 10 Flujos y el registro de actualizaciones; protocolo 08, flujos 10 y galería 11 a dos saltos del README; revisión de las seis guías. |
| Secretos y dependencias | PASS. Barrido del diff contra `main` sin firmas de credenciales ni claves privadas. `package.json` y los lockfiles no cambian. |
