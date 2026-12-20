# Apartar desde el borrador web v1.17 · #597

19 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/597) · [Ronda de diseño](../ux/propuestas/apartar-desde-editor/ronda-1.md) · [Recorridos](../ux/10-flujos.md) · [Apartar el pedido](E-529-apartar-web.md)

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por delegación | P-122: A-R2 y S1-R2 de la [ronda](../ux/propuestas/apartar-desde-editor/ronda-1.md), registrada en la [galería](../ux/11-galeria.md) antes del código. Ignacio puede cambiarla. |
| Huecos | Ninguno nuevo: el pie del borrador conserva sus dos acciones y Apartar es la pantalla P-103 de siempre. El aviso se apoya justo encima del pie y no lo tapa. |
| Alcance | «Apartar pedido» actúa sobre la opción a la vista y lo dice con dos opciones («Apartar opción N»). «Volver» y la barra actúan sobre todo el borrador y guardan como «Guardar y salir». |
| Símbolo | Sin iconos nuevos: el pie conserva el calendario de «Apartar pedido» cuando cabe. |
| Familia | Pie, avisos y Apartar de v1.17 (P-96, P-97, P-103); los textos de aviso siguen a «Borrador guardado en Mis cotizaciones» y «Sin guardar». |

## Resultado

- «Apartar pedido» del borrador guarda la cotización y la anota como enviada por otro medio, sin folio, y luego como aceptada en la opción a la vista. Son dos escrituras en orden, las que admite el servidor. Después abre Apartar. Ahora es un toque; antes eran siete y aparecía «Esta función aún no está disponible.».
- Con dos opciones el botón dice «Apartar opción N», se acepta solo esa opción y Apartar la nombra: «Opción 2 · Brisa · Normal».
- «Volver» o una pestaña en Apartar abierto así quitan la aceptación y el envío mientras no haya pedido. «Volver» deja Apartar a la vista hasta que el borrador se reabre, con el foco en su botón. El formulario de Apartar se conserva si se aparta otra vez la misma opción. Si no se puede deshacer, la lista abre donde quedó la cotización y lo dice: «No se pudo deshacer. Quedó en Falta apartar.» o «… Quedó en Por responder.». La cuenta tocada en Apartar no deshace: avisa que aún no está disponible.
- Sin permiso de pedidos el pie muestra solo «Revisar mensaje» y no se guarda ni se anota nada.
- Si la aceptación falla, se quita el envío y el borrador se reabre desde lo guardado con «No se pudo apartar. Vuelve a intentarlo.». Si tampoco se puede quitar, la lista abre en «Por responder» con «No se pudo apartar. Quedó en Por responder.».
- «Volver» y la barra (Cotizar, Agenda, Clientes, Más y Avisos) guardan como «Guardar y salir» y avisan «Borrador guardado en Mis cotizaciones». «Volver» regresa a donde se abrió el borrador: Mis cotizaciones, en la pestaña que eligió la florista, Clientes o Cotizar.
- Si no se puede guardar, la ventana de la casa «No se pudo guardar» ofrece «Seguir editando», que tiene el foco, o «Salir sin guardar». Solo nombra flores y precio si a alguna opción le faltan flores. Un borrador nuevo sin tocar sale sin preguntar: una opción sin ramo, flores, descripción, foto, precio, nombre, presupuesto, encargo ni clienta. Con «Deshacer» pendiente no guarda ni sale.
- «⋮» del borrador y el botón de cuenta siguen con el aviso de función no disponible; quedan como seguimiento en #597.

## Pruebas

- `src/quote/bookFromEditor117.test.ts` (13): las dos escrituras de apartar y las dos de deshacer en orden, opción, folio, fallas en cada paso con «Por responder», pantalla que deja de estar viva y pedido creado mientras se deshace. También las cuatro escrituras con el dominio compartido real.
- `product/server/test/paired-quote117.test.ts` (contrato del servidor): la operación combinada de enviar y aceptar, o de quitar las dos, sale `invalid`. La secuencia que escribe la app sale `applied`, también enviada como en la cola real (un solo `push`, la segunda encadenada), y vuelve al mismo borrador.
- `src/quote/workspace117.test.ts`: `untouched117` con el estado real de «Desde cero».
- `src/ui/quoteDesk117.book.test.ts` (30): el escritorio montado. Cubre «Apartar», su opción, el permiso revisado antes de guardar, las fallas con «Falta apartar» y «Por responder», la reapertura del borrador tras quitar un envío, y «Volver» de Apartar (ocupado, un solo toque y sin asomar Cotizar). También el formulario conservado, las pestañas y la cuenta en Apartar, «Volver» al origen y a la pestaña elegida de la lista, la ventana «No se pudo guardar» con su texto, qué cuenta como tocado, «Deshacer» pendiente, la cuenta y «⋮».
- `src/shell/connectedQuote117.test.ts`: el anfitrión avisa al llegar y sigue rechazando la navegación desde un borrador sin guardar.
- `src/flows` con «Salir sin guardar» declarado como confirmación; `tsc` en app y Vitest completo de app en verde (222 archivos, 2789 pruebas).

## Recorrido web

`scripts/test-book-from-editor-117.mjs` sobre `Workspace117Fixture` con `?desk=1&review=1` (escritorio real, fábrica de revisión real, store en memoria con datos sintéticos), Edge a 360 × 800:

| Paso | Resultado |
|---|---|
| Una opción: el pie dice «Apartar pedido» | PASS |
| Dos opciones: «Apartar opción 2» abre Apartar sin pasar por el anfitrión, con «Opción 2 · Brisa · Normal» y el foco en el título (dos escrituras reales en el store del laboratorio) | PASS |
| «Volver» en Apartar reabre el mismo borrador en la opción 2 con el foco en «Apartar opción 2» | PASS |
| Apartar otra vez conserva la fecha escrita | PASS |
| Agenda en Apartar deshace: la cotización vuelve a Borradores y «Falta apartar» queda vacío | PASS |
| Abierto desde Mis cotizaciones en «Borradores», «Volver» del borrador regresa a esa pestaña con el aviso y el foco en el título | PASS |
| «Volver» del borrador empezado en Cotizar guarda, avisa y la cotización sigue en Borradores, no en Por responder | PASS |
| Agenda con el borrador abierto guarda y entrega la navegación | PASS |
| Sin permiso de pedidos: el pie solo ofrece «Revisar mensaje» | PASS |
| Lo escrito que no se puede guardar abre la ventana «No se pudo guardar» con el foco en «Seguir editando»; «Salir sin guardar» no dice que guardó; un borrador nuevo sin tocar sale sin preguntar | PASS |
| Texto al 200 %: sin desborde horizontal | PASS |

Capturas en la [carpeta de la ronda](../ux/propuestas/apartar-desde-editor/): `antes-editor.png`, `antes-editor-dos.png` y `antes-cotizar.png` contra `despues-editor-dos.png`, `despues-apartar.png`, `despues-volver-de-apartar.png`, `despues-volver-a-la-lista.png`, `despues-volver-borrador.png`, `despues-sin-permiso.png`, `despues-no-se-pudo-guardar.png` y `despues-editor-dos-200.png`.

## Revisión

Hubo dos revisiones adversarias independientes en contexto limpio, cada una con sus dos mitades.

- **Primera.** Código: 0 Blocker, 2 Major y 4 Minor. Diseño: 0 Blocker, 6 Major, 9 Minor y 3 Question. Los ocho Major se corrigieron ([ronda 3](../ux/propuestas/apartar-desde-editor/ronda-1.md#revisión-adversaria-y-ronda-3)).
- **Re-revisión.** Los ocho Major quedaron resueltos. Encontró 1 Blocker, 2 Major y 6 Minor, todos corregidos y probados ([ronda 4](../ux/propuestas/apartar-desde-editor/ronda-1.md#re-revisión-y-ronda-4)). El Blocker era que el servidor rechazaba la escritura única de enviar y aceptar, y con ella el pedido apartado. Los Major: el borrador «vacío» era demasiado amplio, y la hoja no era la ventana de la casa.
- **Verificación de la ronda 4.** Los siete arreglos se sostienen. Encontró 1 Major: tras quitar un envío, el borrador quedaba con una base vieja. Ahora se reabre. De sus 4 Minor se corrigieron 3 y uno queda registrado ([verificación](../ux/propuestas/apartar-desde-editor/ronda-1.md#verificación-de-la-ronda-4)).

## Seguimiento

- «⋮» del borrador y el botón de cuenta todavía no tienen función en la entrada web.
- El pedido guardado desde un ramo de catálogo se llama «Ramo a medida» porque el nombre sale de `details.names`; pasa igual al apartar desde Por responder.
- Un bloqueo de sesión con Apartar abierto deja la cotización en «Falta apartar»; se retoma desde ahí. Un bloqueo justo entre anotar el envío y quitarlo la deja en «Por responder» sin aviso; se retoma con «Deshacer» de la revisión.
- «Volver» a la lista conserva la pestaña elegida, pero no la búsqueda escrita.
- Al salir hacia Agenda, Clientes, Más o Avisos, el foco lo pone el anfitrión.
- Los avisos breves de la entrada web usan su estilo previo y `role="alert"`.

## Vuelta atrás

Revertir la PR. Las cotizaciones anotadas así son cotizaciones enviadas y aceptadas normales y se leen igual; no cambia el formato de los registros, el protocolo ni el servidor.
