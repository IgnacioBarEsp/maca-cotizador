## Context

P-05 rediseña F-10 «Clientas» de [10 Flujos](../../../docs/residencia/ux/10-flujos.md). La variante B de la ronda 1 se eligió por delegación con los ajustes de la ronda 2 y queda en la [galería](../../../docs/residencia/ux/11-galeria.md). La línea base está en [brownfield-baseline.md](brownfield-baseline.md).

## Goals / Non-Goals

Objetivo: encontrar antes de crear y que ninguna ficha nazca a medias ni repetida desde Clientes. No se unen ni se quitan fichas que ya existen (134-C), no se piden datos nuevos (134-B) y la ficha de 134-A conserva su orden.

## Decisions

| Decisión | Por qué |
|---|---|
| El buscador ofrece «+ «nombre»» debajo de quien coincide | Quien ya existe se ve primero; agregar es la salida de una búsqueda sin dueña (P-05 B). |
| Solo un teléfono completo sin dueña se ofrece para agregar | Un número a medias no identifica a nadie. |
| Hoja corta con nombre y teléfono, sin canal | Son dos datos: cabe en el alcance de la hoja en 08. El canal empieza en WhatsApp y se cambia en la ficha con un toque. |
| Nada se escribe hasta «Guardar clienta» | El defecto de F-10 era guardar el nombre antes de conocer el teléfono. |
| El teléfono repetido cambia el único botón a «Usar esa ficha» | Dos fichas con el mismo teléfono nunca son lo que se busca; quitar el otro botón evita el error en vez de avisarlo. |
| El nombre igual solo avisa | Dos personas pueden llamarse igual. |
| El repositorio vuelve a comprobar el teléfono al guardar | La dueña puede llegar por sincronización con la hoja abierta. |
| Lo escrito se conserva por búsqueda | Cerrar por error no pierde trabajo, y el teléfono de una persona nunca aparece en la hoja de otra. |
| El botón vive fuera del desplazamiento | Con el teclado abierto o el texto al 200 % sigue a la vista. |
| De otra ficha, solo nombre y un dato | Mínimo de datos personales: reconocerla no pide su teléfono ni su nota. |
| El campo ocupa los 48 px y la línea es un elemento hermano | El texto no se mueve al pasar de leer a escribir y el objetivo es el campo, no su fila. |

### Ajustes respecto de la maqueta B

- Sin «Deshacer» tras guardar: deshacer un alta es quitar una ficha, y eso es 134-C.
- El aviso del teléfono va pegado a su campo, en dos líneas con el nombre en serif y su dato a la derecha.
- En iPhone el teclado tapa la página en vez de encogerla; `useKeyboardInset` sube la hoja esa altura.
- El buscador de Clientes cambia el marco negro del navegador por su línea en tinta de 2 px. Solo cambia la web: el selector «¿Para quién es?» y las demás pantallas conservan su marco.

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-05 B con los ajustes de la ronda 2. gemma-26b local prefirió B y GLM-4.7 local C; C deja crear repetidas y unirlas después, que es 134-C. |
| Huecos y distancia | Agregar vive donde termina la búsqueda; el aviso va bajo su campo y la acción en el botón que ya estaba al alcance. |
| Alcance de los patrones | Hoja corta de dos datos con un solo botón de contorno. Sin cajas, fichas ni cinta. |
| Símbolos | «+» agrega; el rojo marca solo un teléfono a medias o un guardado fallido. El teléfono repetido no es un error y va en tinta. |
| Familia | Crema plana, serif para nombres, sans para datos, verbos y la nota. |

Reglas que se rompen: ninguna intencional.

## Risks / Trade-offs

- Dos teléfonos sin conexión pueden crear a la misma persona a la vez; cada uno solo conoce sus fichas. Es el límite que ya existía y lo resuelve 134-C.
- El alta desde «¿Para quién es?» sigue creando solo con el nombre (F-01, fuera de este cambio); su defensa es la fila de coincidencias y D-03.
- Lo escrito sin guardar se pierde al salir de Clientes. Guardarlo en disco sería dejar datos personales de alguien que no es clienta.
- «Cancelar» y los botones conservan el tamaño del componente compartido al 200 %, como en P-04. Cumplen 48 dp.
- Con el teclado abierto a 320 px y 200 %, el título y «Cancelar» quedan arriba, a un desplazamiento; Atrás y Escape también cierran.

## Evidencia local

Verificación del 10 de diciembre de 2026 en la rama `sdd/issue-250-clients-flow`, con `main` (`4d37c89`) integrado y con personas y teléfonos ficticios.

| Validación | Resultado |
|---|---|
| Vitest y TypeScript | PASS. App 659 de 659 en 59 archivos, contrato de flujos y de diseño incluidos; Shared 116 de 116. TypeScript sin errores. |
| Recorrido P-05 en Edge | PASS. `test-clients-flow.mjs`, 12 de 12 pasos a 360 × 800 y a 320 × 640 con el texto al 200 %. Cero errores y avisos de consola. |
| Toques medidos | Usual 4: pestaña, ficha, teléfono y escribir. Largo 13: suma la nota, buscar y abrir a quien ya existe, cotizar y volver. Antes 4 · 15. Una clienta nueva, 7 hasta cotizar. Fichas repetidas: 0. |
| Altura de los campos al escribir | PASS. Nombre, teléfono y nota: 48 px (antes 41, 23 y 26). El texto no se mueve más de 2 px. |
| Teclado abierto | PASS. Edge con 300 px menos de página a 360 y 320 px, y la altura visible simulada de Safari. El teclado real del teléfono queda en SKIP para el lote de APK. |
| Cancelar y teléfono repetido | PASS. Pruebas de componente sobre el repositorio real y recorrido en Edge: cancelar, Escape, teléfono repetido y dueña que llega antes de guardar no crean ninguna ficha. |
| Otros recorridos en Edge | PASS. `test-client-relationships.mjs` (20 de 20 pasos, con la medida estricta del campo), `test-catalog-flow.mjs`, `test-bouquet-sheet.mjs`, `test-catalog-tabs.mjs` y `test-price-flow.mjs`. |
| `test-settings-routes.mjs` y `test-quote-editor.mjs` | FAIL ajeno a este cambio: en `main` están desfasados (ruta de una foto movida y textos anteriores). Con la versión de [#249](https://github.com/IgnacioBarEsp/maca-cotizador/issues/249), aún sin fusionar, pasan en esta rama, 17 de 17 y 12 de 12. `test-client-relationships.mjs` parte de esa misma versión. |
| TalkBack y Android al 200 % | SKIP. Quedan para el lote de APK con el Galaxy S21. |
| Revisión adversarial | Pendiente, desde un contexto limpio. |
| Rollback | Pendiente de ensayo. El cambio no añade campos guardados. |
