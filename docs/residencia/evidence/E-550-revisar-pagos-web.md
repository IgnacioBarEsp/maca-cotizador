# Pagos por revisar · #550

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/550) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Ventas](E-543-ventas-web.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-115. Pagos por revisar en la web conectada. |
| Huecos | Los pagos marcados se leen en una lista propia y el detalle del pedido abre la revisión. |
| Alcance | Marcar, confirmar, anular con confirmación y corregir fecha. El pago no se edita. |
| Símbolo | El motivo y el resultado se leen junto al importe. |
| Familia | Conserva la familia de Pedidos y de la ficha del pedido. |

F-23. Los datos de las pruebas son sintéticos. No se usan valores reales.

## Resultado

- Marcar escribe solo paymentChecks117 en el pedido y deja intacto el pago.
- Confirmar escribe result verificado, resolvedAt y resolvedBy sin tocar el pago y lo saca de la lista.
- Anular pide confirmación en un diálogo modal, registra la reversa y result anulado en la misma transacción y conserva el original. El «Anular pago» directo exige un motivo sin preselección, deshabilita el botón con su causa y deja el mismo rastro. Anular directo un pago marcado usa el motivo elegido. Anular y corregir fecha muestran «Pago anulado.» / «Fecha corregida.» con «Deshacer» durante 8 s antes de encolar; «Deshacer» no escribe y vencer, salir de la ficha o de Pedidos, desmontar, `pagehide` o `visibilitychange` oculto encolan una sola vez. La espera vive fuera de React (`deferredPayment117`) y escribe con el guard de #574 de ese momento. Al programar, la intención se guarda de forma síncrona en localStorage con una llave por cuenta y taller y solo ids y datos no personales (id del pago, id del pedido, folio, tipo anular/corregir, motivo, fecha corregida y momento; nunca nombre de clienta, teléfono ni montos). Se borra al encolar con éxito o al pulsar «Deshacer». Si la pestaña se cierra durante los 8 s o la escritura falla, al abrir Pedidos con la misma cuenta y taller queda un aviso arriba de Pedidos, nombrando folio y clienta leídos del pedido, con el importe y la fecha del pago leídos del pedido: «La anulación del pago no alcanzó a guardarse.» —o la corrección de fecha— con «Anular ahora» o «Corregir ahora» y «Descartar». No repite el folio, usa `role=status` en un solo contenedor live por aviso y nunca lee importe, fecha ni clienta de localStorage. «Anular ahora» y «Corregir ahora» abren la misma confirmación del flujo normal (motivo ya elegido, saldo resultante visible y «Confirmar anulación»; para fechas, la fecha guardada con «Corregir fecha») y al confirmar usan el mismo plazo de 8 s con «Deshacer»: «Deshacer» no escribe y descarta la intención como el flujo normal, y al vencer los 8 s escribe y borra la intención. No se aplica sola, otra cuenta o taller no la ve, las intenciones caducan a los 7 días al leerlas y se borran al cerrar sesión; las intenciones cuyo pago ya está anulado o corregido se filtran y borran en silencio. El aviso de fallos en memoria usa este mismo mecanismo persistido.
- La reversa y el reemplazo llevan el motivo y el resultado (`reviewIssue117`, `reviewResult117`). Si en el mismo lote el pago entra y el rastro del pedido pierde un conflicto, el pago sigue anulado con su motivo, el detalle lo dice («Pago anulado · Motivo: …») y no vuelve a «Pagos por revisar»; el aviso dice que la revisión quedó guardada en el pago.
- Corregir fecha anota un solo pago nuevo con replaces, el mismo importe y método, `createdAt` real (ahora) y el día corregido en `effectiveDate`, una fecha pasada distinta; saldo y anticipo cuentan solo el reemplazo. El Worker rechaza un `createdAt` del reemplazo anterior al del original más allá de la tolerancia de 6 h (`bad_fields:createdAt:pasado`) y también uno posterior a ahora más `FUTURE_DATE_MARGIN_MS` (`bad_fields:createdAt:futuro`). Corregir un pago sin marca deja el mismo rastro («Fecha incorrecta», corregido).
- Una segunda corrección, corregir un pago reversado o cambiar importe, método o fecha se rechaza sin efectos.
- Una revisión vieja, un pago de otro pedido o taller, campos de dinero o más de 8 KiB se rechazan sin modificar el estado.
- Una app con protocolo 3 (APK v3) recibe 426 protocol_unsupported con minProtocolVersion 4 y muestra el aviso de actualizar la app.
- Los pagos se leen como en el detalle: «Pago corregido con una fecha nueva.» no repite «Motivo: Fecha incorrecta.» cuando el motivo es el propio de toda corrección.
- El rastro de auditoría es solo de agregar: conserva issue, by y at en entradas resueltas, no permite quitarlas ni quitar una marca abierta con `{}`, `null` ni omitiéndola, y solo una re-marca con by === uid puede reabrirlas sin dejar resolvedAt ni resolvedBy.
- «Recibió» solo aparece cuando hay dato de quién recibió el pago y no repite a quien anotó; sin dato, se lee solo «Lo anotó …», nunca a quien revisa. El error de fecha queda ligado al campo con `aria-invalid` y `aria-describedby`. La hoja usa el margen interior de 18 px de la hoja de v1.17 (`.shelfSheet > form.stack`); se quitó el 14 px del teléfono, que v1.17 no tenía.
- En la agenda, una edición propia rechazada de estado, entrega o nota muestra «No se guardó tu cambio en estado. Otra persona cambió este pedido.», «No se guardó tu cambio en entrega. Otra persona cambió este pedido.» o «No se guardó tu cambio en nota. Otra persona cambió este pedido.»; un conflicto de quote también muestra aviso. «Entendido» descarta solo el conflicto mostrado y recarga.

e2e: `product/app/scripts/test-workshop-quote-117.mjs` con datos ficticios sobre el paquete de laboratorio 550-web-1, con main (#547) ya fusionado.

| Navegador | Resultado |
|---|---|
| Edge 1366 × 850 | PASS |
| WebKit 390 × 844 | PASS |
| WebKit con texto al 200 % | PASS en dos de tres corridas. La que falló no pudo guardar el borrador de la cotización: es la carrera de guardados de #574, que también aparece en main. |

## Control

Tipos correctos en shared, app y server con `npx tsc --noEmit`.

- Shared: 45 archivos y 613 pruebas en verde con `npx vitest run`.
- App: 219 archivos y 2738 pruebas en verde con `npx vitest run`; `npx vitest run src/flows`: 1 archivo y 11 pruebas en verde; 4 de 4 en `node --test scripts/fixture-patches.test.mjs`.
- Server: 36 archivos y 384 pruebas en verde con `npx vitest run` completo. WARN clasificado: workerd imprime una línea «code had hung» sin ninguna prueba fallida, la misma de [E-054](E-054-security-hardening.md).
- Re-revisión 05fb420d..20b9d89e (3 Major, 10 Minor): pruebas nuevas en `product/server/test/payment-review.test.ts` (lote con conflicto en el pedido, `createdAt` del reemplazo, marca abierta), `product/app/src/order/deferredPayment117.test.ts` (vencer, `pagehide`, `visibilitychange`, «Deshacer», avisos por cuenta), `useOrders117.test.ts`, `orders117.payment.test.ts` (salir de Pedidos), `orderDetail117.mounted.test.ts`, `paymentIssue117.mounted.test.ts`, `paymentReview117.test.ts`, `agenda117.test.ts` y `product/shared/test/payment-review.test.ts`. El e2e elige el motivo de anulación (`order-void-reason`); la tabla de navegadores es de la corrida anterior.
- Vuelta v9 (1 Major y 6 Minor, corregidos): pruebas nuevas o ajustadas en `product/app/src/order/deferredPayment117.test.ts` (una llave por cuenta y taller; solo ids y datos no personales), `usePaymentUndo117.test.ts` (programar guarda síncrono y «Deshacer» borra), `useOrders117.test.ts` (éxito borra; fallo deja la intención; otra cuenta no la ve), `orders117.payment.test.ts` (aviso con folio y clienta, «Anular ahora», «Corregir ahora», «Descartar», recarga y otra cuenta o taller), `paymentIssue117.mounted.test.ts` («Recibió» sin dato no se inventa ni se duplica), `paymentReview117.test.ts` (texto sin motivo redundante), `product/server/test/payment-review.test.ts` (`createdAt` futuro del reemplazo) y el registro de flujos con `flowContract.test.ts` («Anular ahora» y «Descartar» en `10-flujos.md`).
- Vuelta v10 (1 Major y 4 Minor, corregidos): «Anular ahora» y «Corregir ahora» abren la confirmación compartida (motivo y saldo o fecha guardada) y al confirmar usan el mismo «Deshacer» de 8 s; pruebas en `product/app/src/ui/orders117.payment.test.ts` y `paymentIssue117.mounted.test.ts`. Minor 1: la intención de un pago ya anulado o corregido se filtra y borra en silencio (`useOrders117.test.ts`). Minor 2: el aviso muestra importe y fecha del pedido, no repite el folio y usa `role=status` (`orders117.payment.test.ts`). Minor 3: caducidad a 7 días al leer y borrado al cerrar sesión (`deferredPayment117.test.ts` y `useSession.test.ts`). Minor 4: una sola comprobación local de `createdAt` con bordes ±6 h probados en `product/server/test/payment-review.test.ts`.
- Vuelta v11 (0 Blocker, 0 Major, 3 Minor): la intención ya aplicada se borra en un efecto y no durante el render; «Anular ahora» usa el pedido ya cargado aunque no esté en la lista visible y, si el pago no está a la vista, queda apagado con «Abre el pedido desde la agenda para revisarlo.» (`product/app/src/ui/pendingPayment117.minor.test.ts`). Aceptado: `paymentCreatedAtProblem` acota por abajo con el pago original menos 6 h; es defensa en profundidad, el pago original ya está validado.
- Recorrido web 550-web-5 (vuelta 11): Edge, WebKit y texto al 200 % en verde.

Revisión adversarial: once vueltas independientes de código y diseño; la v11 cerró con 0 Blocker, 0 Major y 3 Minor. Se corrigieron los dos Minor de la séptima vuelta: el rastro de auditoría en `paymentChecks117` y el aviso de «Entendido» para ediciones propias rechazadas y conflictos de quote. La re-revisión de 05fb420d..20b9d89e dio 0 Blocker, 3 Major y 10 Minor; todos se corrigieron en el commit anterior. La re-revisión v9 dejó 1 Major y 6 Minor: la intención diferida persistida por cuenta y taller con aviso accionable en Pedidos, el Worker acotando `createdAt` también por arriba, «Recibió» sin dato, el texto de corrección sin motivo redundante, la mención del protocolo 3 (APK v3) y el registro de acciones de flujo; todos corregidos en la vuelta anterior. La re-revisión v10 dejó 1 Major y 4 Minor: «Anular ahora» y «Corregir ahora» escribían al primer toque sin confirmación ni «Deshacer»; el aviso no mostraba importe ni fecha del pedido y repetía el folio con `role=alert`; una intención de un pago ya anulado o corregido seguía visible; las intenciones no caducaban ni se borraban al cerrar sesión; y el `createdAt` del reemplazo repetía el límite superior de `paymentProblem`; todos corregidos en esta vuelta y falta la vuelta de revisión que lo confirme.

## Recuperación

Si un pago revisado debe revertirse, se anula el pago o se corrige la fecha con un movimiento nuevo; el original permanece en el historial. Publicación: el Worker y la web se publican juntos con «Publicar taller»; la web en caché recibe 426 y muestra el aviso de actualizar; al recargar toma el paquete nuevo. Reversión: es solo de la interfaz; volver al Worker v3 después de guardar un `replaces` haría que las apps v3 cuenten doble, así que el Worker v4 se queda. Ocultar «Pagos por revisar» conserva los pagos y `paymentChecks117`. Ver [límites](../descartadas.md).
