## Context

La app nativa ya marca y resuelve pagos. Referencias: P-55 A-R2, #429 y [OrderPayments.tsx](../../../product/app/src/ui/OrderPayments.tsx). La web v1.17 aún no ofrece «Pagos por revisar». La elección visual es P-115 y el flujo es F-23.

## Goals / Non-Goals

Marcar un pago desde el pedido con motivo Rechazado, Duplicado o Fecha incorrecta sin tocar el pago. El motivo y su resultado viven en el pedido (`paymentChecks117`); el importe sigue en lo recibido. Anular agrega una reversa y sube el saldo por cobrar, conservando el original en el historial y pidiendo confirmación. Corregir la fecha es una sola operación atómica que anota un pago nuevo con `replaces` y deja el original fuera del saldo y del anticipo. Confirmar un pago deja el resultado verificado y lo saca de la lista. Una revisión vieja o de otro taller conserva el estado y una app anterior recibe el aviso de actualizar.

Queda fuera cambiar la app nativa, cobrar con tarjeta, borrar pagos o reescribir el historial. Los pagos siguen siendo solo de agregar: no hay operación `review` ni campos `void` o `issue` en `payment`.

## Decisions

- Los pagos solo se agregan. Se retira la operación `review` y los campos `void`/`issue` de `payment`; lo que mutaba pagos en shared, servidor y app se revierte.
- El motivo de revisión es el campo opcional `paymentChecks117` del pedido: JSON de hasta 8 KiB con `{ [paymentId]: { issue, by, at, result?, resolvedAt? } }`, escrito con `baseRevision` y encadenado como los demás campos protegidos. Marcar y «El pago está bien» solo escriben ese campo, y «El pago está bien» queda deshabilitado mientras el pago no tenga una marca pendiente. El rastro es solo de agregar: una escritura no puede quitar entradas resueltas con `{}`, `null` ni omitiéndolas. El servidor valida forma, tamaño, que cada pago exista en ese pedido y taller, y rechaza campos de dinero.
- Anular reutiliza la reversa existente de #429 (`append` con `reverses` e importe negativo) y, en la misma transacción, escribe `result: 'anulado'` en `paymentChecks117`. Antes pide confirmación en un `<dialog>` modal con «¿Anular pago?», «Quedarán por cobrar <saldo>. El pago original seguirá en el historial.», «Anular pago» y «Volver». El «Anular pago» directo del pedido exige un motivo sin valor preseleccionado, con el botón deshabilitado y su causa a la vista, y deja el mismo rastro que el flujo de revisión. Anular y corregir fecha muestran un aviso «Pago anulado.» o «Fecha corregida.» con «Deshacer» durante 8 s antes de encolar la operación; «Deshacer» la cancela sin escribir nada y, al vencer el plazo, al salir de la pantalla o de Pedidos, al desmontar, en `pagehide` o en `visibilitychange` oculto, la operación se encola una sola vez. La espera vive fuera de React (`deferredPayment117`): la escritura no depende de que la pantalla ni el gancho de Pedidos sigan montados y usa el guard de #574 de ese momento; si ya no está vivo no se escribe y se avisa la próxima vez que esa misma cuenta abre Pedidos.
- La reversa y el reemplazo llevan también el motivo y el resultado (`reviewIssue117`, `reviewResult117`), validados en par y según su tipo. Si el rastro del pedido del mismo lote pierde un conflicto, el pago se lee anulado o corregido con su motivo desde el pago nuevo y no vuelve a «Pagos por revisar». Se eligió esto sobre una operación compuesta en el servidor porque el pago nuevo ya es solo de agregar y se valida con su original; una operación compuesta exigiría otra versión de protocolo. Anular directo un pago marcado usa el motivo elegido.
- Corregir fecha es una sola operación `append` de un pago nuevo con `replaces: <id original>`. El reemplazo se anota ahora: `createdAt` es el instante real y el día corregido va en `effectiveDate`, que leen el saldo, la agenda y los reportes. El servidor rechaza un `createdAt` del reemplazo anterior al del original más allá de `FUTURE_DATE_MARGIN_MS` (no `ahora − 6 h`: un teléfono sin internet sube horas después). Corregir un pago sin marca deja el mismo rastro que con marca («Fecha incorrecta», `corregido`). El servidor, en la misma transacción D1, valida que el original exista en el mismo pedido y taller, no esté reversado ni reemplazado, tenga el mismo importe y método, y que la fecha nueva sea pasada (con `FUTURE_DATE_MARGIN_MS`) y distinta; inserta la marca en `payment_reversal` para que el saldo y la verificación de anticipo cuenten solo el reemplazo. Si algo falla se rechaza sin efectos. Antes pide confirmación en un `<dialog>` modal con «¿Corregir fecha?» y «Se anula el original y se anota el pago con la fecha correcta.».
- Confirmar escribe `result: 'verificado'` en `paymentChecks117`; el pago sale de la lista sin tocar el registro de pago.
- La lista «Pagos por revisar» se arma con los motivos pendientes de `paymentChecks117` sin resultado; un pago reversado o reemplazado no aparece.
- `PROTOCOL_VERSION` sube para que las apps viejas reciban 426 `protocol_unsupported` y el aviso de actualizar en vez de descartar pagos con `replaces` o pedidos con `paymentChecks117`.
- Orden de publicación: «Publicar taller» publica el Worker y la web juntos. Una web en caché recibe 426, muestra el aviso de actualizar y, al recargar, toma el paquete nuevo. Volver al Worker v3 después de guardar un `replaces` haría que las apps v3 cuenten doble, así que la reversión es solo de la interfaz: el Worker v4 se queda.
- El diálogo de revisión es un `<dialog>` modal nativo (`showModal`), con foco inicial, Escape y devolución del foco al resumen del pedido. El error real de una acción se muestra dentro del diálogo abierto (`role=alert`), no detrás. Tras anular o corregir muestra el resultado con «Deshacer» durante 8 s y la hoja no se desmonta al recargar el pedido. «Ver pagos por revisar» abre `PaymentReview117` y «Volver» regresa al pedido.
- La pantalla sigue P-115 y el flujo F-23. Ocultar la pantalla y su enlace no borra datos.

## Revisión visual

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-115. Pagos por revisar de v1.17. |
| Huecos | La web conectada aún no muestra la lista de pagos marcados. La revisión queda junto a Pedidos. |
| Alcance | Marcar, anular con confirmación, corregir fecha con confirmación y confirmar un pago desde la web. |
| Símbolo | El motivo y el resultado de la revisión se leen junto al importe. |
| Familia | Conserva la familia de Pedidos y P-55 A-R2. |

## Risks / Trade-offs

Riesgos: anular un pago válido, doble cobro al corregir, saldo incorrecto, doble corrección y mezcla de talleres. Se mitiga con confirmación explícita, «Deshacer» de 8 s antes de encolar, operación atómica con marca única en `payment_reversal`, validación en servidor, versión mínima de protocolo y pruebas negativas con datos sintéticos. v1.17 no tenía «Deshacer»: se agrega por la regla 9 y el §1 de `ux/08`, como se registra en `docs/residencia/descartadas.md` bajo «#550 · Pagos por revisar».

## Migration Plan

Sin migración destructiva: `paymentChecks117` es un campo opcional del pedido y `payment_reversal` reutiliza su tabla para marcar reversas y reemplazos. La web usa los pagos existentes y la versión de protocolo 4 avisa a las apps anteriores. Publicación: el Worker y la web salen juntos con «Publicar taller»; la web en caché recibe 426, muestra el aviso de actualizar y, al recargar, toma el paquete nuevo. Reversión: solo de la interfaz; ocultar la pantalla y el enlace y conservar pagos y `paymentChecks117`, mientras el Worker v4 se queda porque volver al v3 haría que las apps v3 cuenten doble los pagos con `replaces`. Verificar saldos y anticipos al activar y al revertir.
