# Papelera · #555

19 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/555) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [SDD](../../../openspec/changes/connect-workshop-bin-web-v117/design.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-121. Papelera, hoja «Mover a la papelera» y aviso con Deshacer de v1.17: réplica del HTML v1.17, elegida por Ignacio (v1.17 único diseño). Los textos vienen del SDD y nombran el tipo en vez de «registro» (vuelta 2, m7). |
| Huecos | La hoja abre con el foco en «Conservar ficha», «Conservar ramo» o «Conservar insumo»; el enlace rojo «Mover a la papelera» queda debajo, como acción secundaria. |
| Alcance | Mover clientes, ramos e insumos a la papelera con Deshacer; Más › Papelera con filtros, búsqueda «Nombre o folio», tres vacíos, Recuperar y Reactivar pedido cancelado. Sin vaciar ni borrar para siempre. |
| Símbolo | Filtros como chips con `aria-pressed`; la acción de cada fila es un botón con su nombre accesible («Recuperar …», «Reactivar pedido …»). |
| Familia | Papel, tipografía, enlaces y contraste de las pantallas web v1.17 (`answerStyle117`, `clientStyle117`); el rojo #a53235 del enlace es el de «Quitar» en Ramos. |

F-27. Más › «Papelera» (fila `bin`, ahora con `hasBin: true`) abre `Bin555`. En la ficha de un cliente (Clientes), de un ramo (Administrar ramos) o de un insumo (Flores e insumos), «Mover a la papelera» abre `MoveToBin555`.

## Resultado

- Mover escribe solo `binnedAt117` sobre la revisión leída (`baseRevision`); el servidor rechaza la operación con otros campos (`bad_fields:binnedAt117:solo`), sin revisión (`missing_revision`) o con revisión obsoleta (`stale_revision`).
- Un registro en la papelera no se edita: cualquier otra escritura responde `en_papelera`. Sale de Clientes y de los selectores de Cotizar y Apartar; ramos e insumos se leen como inactivos, así que salen de Administrar ramos, del catálogo de Cotizar, de Flores e insumos y de los selectores de recetas y Compras.
- Pedidos y cotizaciones siguen nombrando al cliente en la papelera (`readQuotes` lo conserva con `binnedAt117`). El servidor rechaza una cotización nueva, o la clienta nueva de una venta de mostrador, con un cliente en la papelera (`bad_fields:clientId:papelera`, y `CLIENT_ACTIVE_117` ampliado); lo ya escrito no cambia. Apartar una cotización ya aceptada de una clienta en la papelera sí crea el pedido: la venta ya ocurrió (vuelta 2, M1).
- Recuperar lo acepta el servidor solo de una administradora o, como Deshacer, del mismo teléfono que lo movió y con esa operación como antecesora (`prevOpId` igual a la última del registro, vuelta 2, m4); otra cuenta recibe `forbidden` y la pantalla dice «Pide a una administradora que lo recupere.». Ese Deshacer solo vale menos de 15 minutos después de mover, por el reloj del servidor de esa escritura (vuelta 3, m2). Para quien no es administradora, la hoja avisa «Puedes deshacerlo durante 15 minutos. Después, solo una administradora puede recuperarlo.» (m6) y, pasado ese tiempo, el aviso dice «Pasaron 15 minutos. Pide a una administradora que lo recupere.» sin escribir.
- Mover un insumo a la papelera nombra en la hoja los ramos activos que lo usan como insumo propio de una línea (no como alternativa, que no pierde precio), hasta tres y «y N más»: «5 ramos quedan por revisar: Luna, Sol, Mar y 2 más.» (M3; vuelta 3, m4).
- Antes de recuperar se busca un duplicado activo (cliente por teléfono normalizado o, sin teléfono, por nombre; ramo o insumo por nombre). Con duplicado no se escribe y aparece «Ya existe «…». La copia sigue en la papelera.». El servidor repite el teléfono en la misma escritura: de dos sesiones que recuperan copias del mismo teléfono entra una y la otra queda en la papelera (`duplicate_active`).
- Reactivar un pedido cancelado lo devuelve al estado que dejó según `stateHistory`, con una entrada nueva; solo administradora y sin `anonymizedAt` (`anonymized`). Si el cierre registró un reembolso vuelve a «Falta anticipo»: la misma transacción guarda el pedido y la reversa (`reverses`) de cada pago positivo que aún cuenta, con la nota «Reembolso al cancelar», y dice «Al cancelar se devolvió el dinero. Reactivar anota $300.00 como devuelto y el pedido vuelve a «Falta anticipo»: se cobrará el anticipo otra vez.». «Recibido» queda en 0 y confirmarlo después pide un pago o un motivo (`advance_reason_required`). El servidor rechaza esa reactivación con `refund_reversal_required` mientras quede un pago positivo sin reversa (vuelta 2 y 3, M2). Con crédito vuelve al estado que dejó y no toca los pagos. Con los datos de entrega retirados la fila dice «Se retiraron los datos de entrega por privacidad.» y no ofrece reactivar.
- Vacíos: «La papelera está vacía.», el del filtro con el nombre del tipo («No hay clientes en la papelera.», «No hay pedidos cancelados.», «No hay ramos en la papelera.», «No hay insumos en la papelera.») y «Sin resultados para esa búsqueda.». Fechas con `formatShopDate` (m8).
- Foco: tras mover, va a «Deshacer»; tras recuperar o reactivar, al aviso que dice qué pasó; la pantalla tiene un solo `role="alert"` (m9). La búsqueda ignora mayúsculas y acentos y mira nombre, folio y destinatario.

## Vuelta 2

Revisión independiente en la PC del orquestador: 0 Blocker, 3 Major y 8 Minor, todos corregidos.

| Hallazgo | Corrección |
|---|---|
| M1 | Ya no se rechaza el pedido que viene de una cotización aceptada; prueba de servidor «apartar una cotización ya aceptada…». |
| M2 | Reembolso → «Falta anticipo» y texto del anticipo; pruebas de servidor con pago, reembolso (reversa) y crédito, y de app y compartido. |
| M3 | La hoja de un insumo cuenta y nombra los ramos que quedan por revisar; prueba de la hoja. |
| m4 | Deshacer sin administradora exige `prevOpId` igual a la última operación (`SyncEngine.undoAfter555`); pruebas. |
| m5 | #550 (PR #580) ya sube `PROTOCOL_VERSION` a 4; #555 depende de #550 y se fusiona después. |
| m6 | La hoja dice a quien no es administradora que solo una puede recuperarlo. |
| m7 | Sin «registro»: textos con el tipo; `catalog/bin555.ts` entra a `vocabulary.test.ts`. |
| m8 | Fechas con `formatShopDate`. |
| m9 | Foco a «Deshacer» y al aviso; un solo `role="alert"`. |
| m10 | «Mover a la papelera» y «Reactivar» en `GUARDED_VERBS`, seis acciones declaradas y conteos de 10-flujos al día. |
| m11 | Pruebas prometidas agregadas (pagos, reembolso, crédito, pedido de cotización aceptada, registro anterior a #555). |

El flujo pasa de F-25 a F-27: F-25 es Ajustes (#557) y F-26 Mi página.

## Vuelta 3

Re-revisión local de ae2a40f: 0 Blocker, 1 Major y 4 Minor.

| Hallazgo | Corrección |
|---|---|
| M2 | Cancelar con reembolso solo deja la etiqueta. Reactivar escribe ahora la reversa de cada pago positivo que aún cuenta (sin reversa ni reemplazo), con la nota «Reembolso al cancelar», en el mismo lote atómico que el pedido; la confirmación dice qué importe anota como devuelto. El servidor rechaza `refund_reversal_required` si queda un pago positivo sin reversa. Pruebas: servidor con el caso real (anticipo de 300 sin reversa → rechazo, reversa → «Recibido» en 0 → confirmar pide `advance_reason_required`), app (una devolución por pago en el mismo lote del pedido, ya revertidos fuera; crédito sin reversas), compartido (`refundablePayments555`) y pantalla (texto con $300.00). Usa `reverses`, que ya está en main; también excluye los pagos reemplazados con `replaces` de #550. |
| m2 | Deshacer de una no administradora solo menos de 15 minutos tras el movimiento, por el reloj del servidor (`last_write`), no por `binnedAt117`, que pone el teléfono. Prueba en el borde: 14:59 pasa, 15:00 `forbidden`, administradora a los 60 min pasa. La app avisa sin escribir pasado ese tiempo. |
| m3 | Se fusiona después de #580; al entrar #580 se trae main y se revisa que `PROTOCOL_VERSION` quede en 4. |
| m4 | Cuenta solo `line.materialId` (receta y tamaños), no alternativas; máximo 3 nombres y «y N más». Pruebas de app y de la hoja. |
| m5 | El párrafo de F-27 en 10-flujos copia los textos vigentes de la hoja, del aviso y de Reactivar. |

## Control

Servidor, `product/server/test/bin555.test.ts` (17 pruebas): mover sobre la revisión leída y solo con `binnedAt117`, registro en la papelera sin editar, Deshacer de quien movió con su operación como antecesora y `forbidden` sin ella o de otra colaboradora, Deshacer sobre revisión obsoleta, registro escrito antes de #555, administradora que recupera, duplicado activo, dos sesiones con el mismo teléfono, cotización nueva rechazada con la anterior intacta, pedido de una cotización ya aceptada, y reactivar (estado anterior, crédito con su pago, reembolso con reversa a «Falta anticipo» y confirmar que pide el anticipo, otro estado, colaboradora, datos retirados). Compartido, `product/shared/test/bin555.test.ts`: estado de vuelta, diccionario con la entrada de reactivación, `binnedAt117` y duplicados. App, `product/app/src/catalog/bin555.test.ts` (mover y Deshacer, sesión cambiada, duplicado, referencias, búsqueda y vacíos, reactivar, datos retirados) y `product/app/src/ui/Bin555.test.ts` (pantalla montada: vacíos, filtros, búsqueda, duplicado, colaboradora sin acciones, pedido retirado, reactivar con reembolso, y la hoja con sus textos). El contrato de flujos declara F-27 y la pantalla `Bin555`; la galería registra P-121.

`tsc --noEmit` limpio en app, shared y server; `vitest run` en verde: app 2656, shared 632, server 375 (más las pruebas `node --test` de app y server).

## Criterios de cierre

- 3.1: la prueba de convivencia y la pausa del lector se registran en Compatibilidad y recuperación.
- 3.2: Edge y WebKit con datos ficticios y texto efectivo al 200 %. La revisión incluyó la referencia v1.17 de Ignacio.
- 4.1: revisión independiente de código y diseño completada. La vuelta final comprobó acuses, pausa, permisos y preenvío de pendientes.
- Sin migración de esquema; la reversión es desactivar la fila `bin` y la hoja: los registros con `binnedAt117` siguen ocultos y una administradora los recupera con otra escritura.

## Validación integrada

Edge en Windows y WebKit móvil completaron Más → Papelera, los filtros y vacíos, búsqueda con y sin acento y un duplicado. En un guardado demorado, el aviso dice «Recuperación pendiente» y la fila permanece deshabilitada. El recuento de la cola confirma que el cambio sigue pendiente. El ajuste conserva texto, foco y ancho al 200 %. WebKit usó 360 × 800.

- Edge · [lista](../ux/propuestas/papelera-555/edge-bin-list.png), [duplicado](../ux/propuestas/papelera-555/edge-bin-duplicate.png) y [pendiente al 200 %](../ux/propuestas/papelera-555/edge-bin-pending-zoom200.png).
- WebKit · [lista](../ux/propuestas/papelera-555/webkit-bin-list.png), [duplicado](../ux/propuestas/papelera-555/webkit-bin-duplicate.png) y [pendiente al 200 %](../ux/propuestas/papelera-555/webkit-bin-pending-zoom200.png).

El acuse de cada operación se reconcilia por ID y por sesión. Si hay dos recuperaciones pendientes, la confirmación de una conserva el aviso del resto. Una lectura transitoria se puede reintentar. Al volver a abrir Papelera sigue pendiente hasta el acuse. «Volvió a Agenda» solo aparece tras la confirmación del pedido.

## Compatibilidad y recuperación

El lector anterior de protocolo 4 acepta `binnedAt117`. Sus listas mantienen visible la ficha retirada y su historial rechaza la reactivación desde Cancelado. #555 se activa con el lector compatible de protocolo 5. La etapa preparatoria y la vuelta mantienen la entrada oculta y rechazan nuevas escrituras de Papelera con `papelera_en_pausa`. Las consultas y operaciones ajenas siguen disponibles.

El Worker vuelve a comprobar sesión, cuenta, taller y permiso dentro de la escritura. La comprobación comparte el lote de pedido y reversas. La sesión revocada mantiene la ficha y el movimiento original, sin recibo de éxito. El lote de 60 pagos mantiene el presupuesto de sentencias. Al retomar una cuenta, el preenvío procesa el trabajo recién llevado y sus reversas. Los pendientes anteriores conservan su curso de sincronización.

Antes de recibir el ID, Recuperar, Reactivar y Deshacer reservan la fila en el estado del taller. Si hay dos acuses mientras se usa el mismo snapshot, se confirman ambos. Un rechazo libera la fila sin mostrar confirmación.

App 147/147, compartido 62/62 y Worker 51/51. Se conservan el historial de cotizaciones y el importe aceptado. La actualización de la pestaña anterior forma parte de #615. iPhone físico diferido por Ignacio.
La última vuelta trata a la colaboradora como miembro del taller al deshacer el movimiento de una clienta propia. La prueba con permisos de módulo vacíos pasa. Al revocar la sesión antes de que termine el guardado, el Worker conserva la clienta retirada y no registra éxito. El control previo de respaldo está publicado desde #589. [Control diario](https://github.com/IgnacioBarEsp/maca-cotizador/actions/runs/50621917853).
