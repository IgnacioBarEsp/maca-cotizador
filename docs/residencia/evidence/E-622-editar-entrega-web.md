# E-622 · Editar entrega del pedido

[#622](https://github.com/IgnacioBarEsp/maca-cotizador/issues/622) · P-127 · [F-08](../ux/10-flujos.md) · [Agenda y detalle](E-531-agenda-pedidos-web.md) · [Apartar](E-545-ramos-detalles-web.md).

**Elegido por Ignacio.** «Editar entrega» del HTML v1.17, con el título, los datos precargados, el pie «Guardar entrega» y el regreso al detalle. Referencia `prototipo-maca-completo-v1.17.html`, `booking(q, orderEdit)` en 4711, validación en 4761, acción en 4926 y precarga en 5728. El detalle web anterior muestra los datos de entrega y carece de la acción.

| Pregunta | Resultado de la revisión |
|---|---|
| Huecos y ubicación | «Editar entrega» vive junto a fecha y dirección en el detalle de un pedido vigente. Guardar queda en el pie de la pantalla. |
| Alcance | El formulario edita entrega en el mismo folio. Muestra el total acordado y deja el cargo y saldo intactos. |
| Símbolo | El enlace y el pie nombran la acción con texto. La advertencia por turno se anuncia al cambiar la decisión. |
| Familia | El HTML comparte los campos con «Apartar». La web reutiliza esos campos y la jerarquía v1.17, con un guardado propio para el pedido vigente. Un formulario aparte que duplique los campos tendría la misma apariencia y dos reglas de entrega que mantener. |

**Contraste del HTML.** Revisión independiente en Edge y WebKit a 360 × 800 con pedidos ficticios y sin peticiones externas. Recogida en 3 acciones. Domicilio con excepción en 9, o 10 si cambia la fecha. Volver conserva el borrador y el pedido original. Guardar registra el dato, anuncia el resultado y devuelve el foco a «Editar entrega». Pasar de En ruta a Recoge deja Listo y limpia los datos del reparto.

**Medidas.** Campos con margen de 20 px, pie fijo con margen de 16 px, enlace y acciones de 48 px o más. El pie mide 56 px al 100 % y 65 px al 200 %. Sin desborde horizontal con texto al 200 %. El HTML enfoca el motivo al guardar con un dato restringido. La implementación hará que el texto de advertencia también se anuncie cuando aparezca, conservando la presentación.

**Pendiente.** Pruebas de la aplicación conectada, revisión de código y diseño y publicación. iPhone físico diferido por Ignacio.


## Verificación integrada

Edge y WebKit con las pantallas reales del pedido y un almacén ficticio confirmaron recogida y domicilio con excepción. El borrador permanece al volver. El pedido conserva folio, cargo, total y pago. Cambiar En ruta a Recoge limpia los datos del reparto. La excepción de anticipación anuncia la regla y pide motivo antes de guardar.

La revisión encontró que el pie no seguía el viewport y que el foco se perdía al abrir. Se conserva el regreso al enlace de origen y el foco del primer campo inválido. Falta revalidar el pie, márgenes y foco de entrada tras el ajuste.
