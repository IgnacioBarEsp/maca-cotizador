# E-605 · Pagos por revisar desde Más

[#605](https://github.com/IgnacioBarEsp/maca-cotizador/issues/605) · F-23 · P-115.

| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | Bandeja Pagos por revisar P-115 del HTML v1.17. |
| Huecos y ubicación | Más abre la bandeja. Abrir pedido muestra el detalle. Volver devuelve el foco al punto de origen. |
| Alcance | La entrada de Más reúne pendientes del taller. La entrada de pedido conserva el alcance y regreso del pedido. |
| Símbolo | Pagos por revisar, Abrir pedido y Volver dicen su destino sin abreviaturas nuevas. |
| Familia | Se conserva la hoja P-115, la confirmación y el aviso con Deshacer de #550. |

[Ficha y confirmaciones de P-115](E-550-revisar-pagos-web.md).

## Verificación integrada

- Edge en PC (1366 × 850) y WebKit móvil (360 × 800). Se abrió la bandeja desde Más, se llegó al pedido, se volvió con foco en el par pedido y pago correcto y se regresó a Más. Desde el comprobante del pedido, «Ver pagos por revisar» devuelve el foco al detalle al volver. Los dos motores comprobaron estado vacío, permiso insuficiente y ausencia de desborde horizontal. Datos ficticios.
- [Bandeja en Edge](../ux/propuestas/pagos-global-605/review-605-edge-pending-01-review-list.png) · [Foco al volver en Edge](../ux/propuestas/pagos-global-605/review-605-edge-pending-03-review-focus-row.png) · [Bandeja en WebKit](../ux/propuestas/pagos-global-605/review-605-webkit-pending-01-review-list.png) · [Retorno al pedido en WebKit](../ux/propuestas/pagos-global-605/review-605-webkit-pending-05-detail-restored.png) · [Vacío](../ux/propuestas/pagos-global-605/review-605-webkit-empty-01-empty-inbox.png) · [Permiso insuficiente](../ux/propuestas/pagos-global-605/review-605-webkit-no-orders-01-permission.png).
- `useOrders117.test.ts` mantiene lectura de Agenda ordinaria sin permiso de escritura. El refresco suave en el mismo taller conserva selección, hoja y aviso, incluso si falla la lectura. Una escritura que ya se encoló puede confirmar su resultado en su ámbito si la comprobación posterior de conexión deja de responder. El cambio de taller reinicia la selección.
- Reversión de interfaz. Restaurar en `ConnectedQuote117.tsx` el destino Agenda que usa la vista anterior. La revisión de pagos sigue disponible en el pedido y el cliente usa el mismo contrato. La bandeja no cambia esquema ni genera pagos al entrar o salir.
- iPhone físico diferido por Ignacio. WebKit cubre el recorrido móvil de esta entrega.

Teclado en ambos motores. Tab alcanza el pago. Enter abre la revisión y Escape devuelve el foco al pago exacto. Enter en «Abrir pedido» enfoca el detalle, y Enter en «Volver a pagos por revisar» recupera la misma fila. La medición del texto efectivo verificó el doble de tamaño, sin recorte ni desborde horizontal. [Edge al 200 %](../ux/propuestas/pagos-global-605/review-605-edge-pending-07-review-zoom200.png) · [WebKit al 200 %](../ux/propuestas/pagos-global-605/review-605-webkit-pending-07-review-zoom200.png).

Revisión independiente desde contexto limpio. 0 Blockers y 0 Majors tras corregir el acceso de lectura a Agenda y conservar el aviso Deshacer ante un refresco fallido. El Minor de frescura al volver se cubre con una segunda lectura en segundo plano y un escenario que devuelve filas distintas.

El gate local verificó OpenSpec estricto, configuración de operadores, doctor y sincronización sin deriva. El cambio conserva el enlace desde el pedido, el permiso «Gestionar pedidos y pagos», la asignación por taller y el control de escrituras. La ruta de Más trabaja con el registro ya leído por Agenda. Las capturas y los usos de la API del laboratorio solo contienen datos ficticios.

Pruebas de aplicación, 96 de 96. Incluyen alcance del taller, lectura sin permiso de escritura, confirmación ya encolada, aviso Deshacer conservado y filas nuevas al volver de un refresco. El recorrido integral también verificó dos entradas de la bandeja y sus retornos.
