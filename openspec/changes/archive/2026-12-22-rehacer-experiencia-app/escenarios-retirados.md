# Escenarios retirados de las specs

El archivador de OpenSpec no deja que un requisito cambiado pierda escenarios sin avisar. Estos se quitaron a mano de
`openspec/specs/` antes de archivar, porque #416 los sustituyó o quitó lo que describían (revisado en el código el 21 de
diciembre de 2026).

| Capacidad | Requisito | Escenario | Motivo |
| --- | --- | --- | --- |
| `product-experience` | Quote editor on the base system with a counter view | Counter view | #416 quitó el modo «Mostrador»: el costo ya no sale en la pantalla. |
| `product-experience` | Quote editor on the base system with a counter view | Tariff chips with real percentages | Las tarifas llevan el nombre que usan las floristas; lo dice «Tariff names». |
| `product-experience` | Notices, sections, states and unsaved exits keep the house look | A payment is saved | Lo describe «A saved payment says how much and what is left». |
| `product-experience` | Reserve an order on the base system | With the suggested deposit | Lo sustituye «With the promised deposit». |
| `product-orders` | Agenda and confirmed supplies summary | Filtering the agenda from the title including upcoming days | #416 cambió el filtro del título por pestañas y un encabezado por día. |
| `product-orders` | Agenda and confirmed supplies summary | Closing the agenda filter with system Back | Ese filtro ya no existe. |
| `product-orders` | Agenda and confirmed supplies summary | Global agenda search across days and cancelled orders | Lo sustituye «Global search across tabs», que además busca cotizaciones. |
| `product-quoting` | Minimal client file | Five of eight quotes became orders | #416 quitó la cinta de conversión de la ficha. |
| `product-quoting` | Minimal client file | A sent quote changes state | #416 quitó la cinta de conversión de la ficha. |
| `product-quoting` | Minimal client file | Duplicate conversion references | #416 quitó la cinta de conversión de la ficha. |
| `product-quoting` | Minimal client file | Cancelled, practice and unsynchronized orders | El texto del requisito conserva qué pedidos cuentan; la conversión se quitó. |
| `product-quoting` | Minimal client file | Figures from a partial reading | El texto del requisito conserva el aviso de que pueden faltar; las cifras de conversión se quitaron. |
| `product-quoting` | Minimal client file | No sent quotes | #416 quitó la cinta de conversión de la ficha. |
| `product-quoting` | Minimal client file | Creation month and contact channel | La ficha dice el canal, pero ya no «desde marzo». |
| `product-quoting` | Minimal client file | Editing in place | #416 cambió la edición en la ficha por una pantalla con «Guardar». |
| `product-quoting` | Minimal client file | Choosing the channel in place | #416 cambió la edición en la ficha por una pantalla con «Guardar». |
| `product-quoting` | Minimal client file | A duplicate phone typed in place | Lo sustituye «A repeated phone». |
| `product-quoting` | Minimal client file | Creating a client in place | Lo sustituyen «A repeated phone», «An equal name» y «Leaving a new client without saving». |
| `product-quoting` | Minimal client file | A client's quotes | La ficha separa pedidos y cotizaciones; lo dice el texto del requisito. |
| `product-quoting` | Minimal client file | A client's history without quoting or order chrome | Lo sustituye «A client's orders» y el texto del requisito. |
| `product-quoting` | Minimal client file | The account is disconnected with a sheet open | Lo sustituye «The account is disconnected with something written». |
| `product-quoting` | Minimal client file | The keyboard over the new client sheet | En «Clientas» la hoja ahora es una pantalla. En la cotización sigue siendo hoja, y ese caso queda sin escenario. |
| `product-quoting` | Minimal client file | The size of a field while writing | #416 cambió la edición en la ficha por una pantalla con «Guardar». |
| `product-experience` | Notices, sections, states and unsaved exits keep the house look | Touching another tab with changes in a supply | La ficha está encima de las pestañas; lo sustituye «Leaving the supply file with the system's Back». |

## Requisitos anteriores que se corrigieron a mano

El change no los nombraba, pero #416 los dejó sin efecto. La revisión independiente los encontró y se reescribieron según el
código. No se repasaron uno por uno los demás requisitos anteriores a #416: si alguno contradice a la app, manda el código.

| Capacidad | Requisito anterior | Escenarios que salieron | Qué cambió |
| --- | --- | --- | --- |
| `product-experience` | Quoting first | More than three quotes are pending; The catalog has no bouquets yet; A way that does not exist yet; Quoting by budget is available; A special bouquet is available; Opening the quote history from Cotizar; No empty tabs | La app abre en «Hoy» con cuatro pestañas; ya no hay pestaña «Cotizar», «Pendientes» ni «Muy pronto». |
| `product-catalog` | Quote from the bouquet sheet beside its price | Quoting after changing the recipe | El botón pasó al pie y «Guardar y cotizar» se quitó: con cambios solo se ofrece «Guardar». |
| `product-experience` | Confirmations, secondary actions and warnings keep the house look | A warning on an order | La ventana de la casa y las filas de confirmación pasaron a hojas del sistema base. Los avisos los describe «Notices, sections, states and unsaved exits keep the house look». |
| `product-quoting` | Quote states and history | Sharing the customer card next to it and falling back to text; Searching the history; Filtering and viewing the history; A quote made on the other phone; Counter sale in one step; Title as state filter with all seven states; Global search across quote states; Opening unfiltered quote history via Ver todas; Pending quotes summary on Cotizar | El historial es ahora la pestaña «Cotizaciones» de «Pedidos» (lo dicen «Agenda and confirmed supplies summary» y «Global search across tabs»), la tarjeta ya no dice quién la hizo y la venta en tienda tiene su propio recorrido. |
| `product-experience` | The base design system | Ninguno | El botón apagado es tonal con su motivo debajo, no al 38 %; de noche no hay sombras. |
