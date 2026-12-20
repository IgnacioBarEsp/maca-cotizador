# E-622 · Editar entrega del pedido

[#622](https://github.com/IgnacioBarEsp/maca-cotizador/issues/622) · P-127 · [F-08](../ux/10-flujos.md) · [Agenda y detalle](E-531-agenda-pedidos-web.md) · [Apartar](E-545-ramos-detalles-web.md).

**Elegido por Ignacio.** «Editar entrega» del HTML v1.17, con el título, los datos precargados, el pie «Guardar entrega» y el regreso al detalle. Referencia `prototipo-maca-completo-v1.17.html`, `booking(q, orderEdit)` en 4711, validación en 4761, acción en 4926 y precarga en 5728. El detalle web anterior muestra los datos de entrega y carece de la acción.

| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | «Editar entrega» del HTML v1.17. |
| Huecos y ubicación | «Editar entrega» vive junto a fecha y dirección en el detalle de un pedido vigente. Guardar queda en el pie de la pantalla. |
| Alcance | El formulario edita entrega en el mismo folio. Muestra el total acordado y deja el cargo y saldo intactos. |
| Símbolo | El enlace y el pie nombran la acción con texto. La advertencia por turno se anuncia al cambiar la decisión. |
| Familia | El HTML comparte los campos con «Apartar». La web reutiliza esos campos y la jerarquía v1.17, con un guardado propio para el pedido vigente. Un formulario aparte que duplique los campos tendría la misma apariencia y dos reglas de entrega que mantener. |

**Contraste del HTML.** Revisión independiente en Edge y WebKit a 360 × 800 con pedidos ficticios y sin peticiones externas. Recogida en 3 acciones. Domicilio con excepción en 9, o 10 si cambia la fecha. Volver conserva el borrador y el pedido original. Guardar registra el dato, anuncia el resultado y devuelve el foco a «Editar entrega». Pasar de En ruta a Recoge deja Listo y limpia los datos del reparto.

**Medidas.** Campos con margen de 20 px, pie fijo con margen de 16 px, enlace y acciones de 48 px o más. El pie mide 56 px al 100 % y 65 px al 200 %. Sin desborde horizontal con texto al 200 %. El HTML enfoca el motivo al guardar con un dato restringido. La implementación hará que el texto de advertencia también se anuncie cuando aparezca, conservando la presentación.

Se difiere el iPhone físico por indicación de Ignacio. La activación de pedidos se entrega en [#628](https://github.com/IgnacioBarEsp/maca-cotizador/issues/628).


## Verificación integrada

Edge y WebKit con las pantallas reales del pedido y un almacén ficticio confirmaron recogida y domicilio con excepción. El borrador permanece al volver. El pedido conserva folio, cargo, total y pago. Cambiar En ruta a Recoge limpia los datos del reparto. La excepción de anticipación anuncia la regla y pide motivo antes de guardar.

El pie fijo mantiene visible el estado de guardado y «Guardar entrega» al 200 %. Un rechazo conserva el borrador. Si el único bloqueo es ese intento, se puede retirarlo con confirmación. El foco va primero a «Cancelar» y, al cancelar, vuelve al botón de retiro. La confirmación retira solo la escritura rechazada y el reintento confirmado devuelve el foco a «Editar entrega».

La revisión independiente probó la exportación pausada con el acceso habilitado solo en el laboratorio. Edge y WebKit a 360 × 800 y al 200 % confirmaron que el pie queda visible, el rechazo conserva la hora 17:35, y el reintento guarda 17:50. Se conservaron el folio D1-0001, $500 de cargo, $200 de pago, $300 de saldo y la alerta ficticia ajena. El flujo terminó con cero Blockers y Majors. [Edge](../ux/propuestas/editar-entrega-622/edge-confirmacion-retiro.png) · [WebKit](../ux/propuestas/editar-entrega-622/webkit-confirmacion-retiro.png).

La app pasó 365 pruebas focales y tipado. D1 pasó 62 pruebas focales y tipado. Las 23 pruebas de copia, restauración y retención también pasaron. Los ensayos verificaron rechazo sin cambios cuando se revoca el permiso o se restaura entre petición y lote, idempotencia tras la pausa, y reglas vigentes dentro de D1. El lector de protocolo 5 admite la operación previa y mantiene apagado el editor nuevo. La autorización de entrega incluye fecha, modalidad, turno y destino conforme a la elección de Ignacio. La reversión de #628 volverá al lector que pueda interpretar los pedidos ya guardados y pausará las escrituras nuevas.
