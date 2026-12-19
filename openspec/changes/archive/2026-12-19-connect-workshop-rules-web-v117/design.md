## Context

Más enumera Reglas y precios sin destino conectado en la web v1.17. El registro `setting` del taller ya guarda cada valor de la pantalla, con revisión y validación en el servidor. La variante visual es la del HTML v1.17 aprobado por Ignacio, como en los demás bloques web; se registra en la galería antes de programar.

## Goals / Non-Goals

Una florista abre Reglas y precios desde Más, entiende con un ejemplo cómo sale el precio, cambia las reglas y los precios de referencia y guarda una vez. Otro teléfono que guardó antes no pierde su cambio, las cotizaciones enviadas conservan su precio y el retiro de datos de entrega no se adelanta sin confirmar.

Fuera de alcance: recalcular cotizaciones ya enviadas, cambiar cuándo corre la retención del servidor, editar horas y días de los turnos fuera de su pantalla, añadir campos de primer nivel a `setting` y las preferencias del dispositivo (#548).

## Decisions

Correspondencia de cada campo con lo que ya existe:

| Campo v1.17 | Campo de `setting` | Regla |
| --- | --- | --- |
| Anticipo mínimo (%) | `depositPercent` | Entero de 0 a 100. |
| Días de anticipación | `leadTimeHours` | Se muestra en días y se guarda por 24. Si el valor guardado no es múltiplo de 24 se muestra redondeado hacia arriba y no se reescribe mientras no se edite. |
| Turnos (filas con id) | `shifts` | Cada turno es una fila con su id, como en la pantalla nativa. Renombrar, agregar o quitar viaja como operaciones de fila de `delivery.ts` con `saveDeliveryOps` y `DELIVERY_OPS_META`; un turno con pedidos se apaga, no se borra, y conserva horas y días. Un turno nuevo nace con las horas y los días del primer turno visible. Las etiquetas repetidas se validan igual que `delivery.ts` y no se parten por comas. |
| Zonas (filas con id) | `zones` | Igual que los turnos con las operaciones de zonas por id; una zona nueva nace con costo sugerido 0 y conserva el de las existentes. Una zona con pedidos se quita y cada pedido conserva su costo y su dirección. |
| Hora límite para cambiar turno la víspera (0 a 23) | `shiftChangeCutoff` | Entero de 0 a 23 guardado como `HH:00`. |
| Liquidar antes de entregar | `settleBeforeShipping` | Interruptor. |
| Precios de referencia | `factors` y `pricingMode` | Cada fila guarda el multiplicador; el porcentaje sobre el costo es `(multiplicador − 1) × 100` y solo se muestra. Con «Nombres automáticos» la etiqueta sale del porcentaje. Se conservan la fila base, los identificadores y las promociones existentes. |
| Días antes de retirar datos de entrega | `retentionRecipientDays` | Entero de 1 a 3650. |

Guardar separa los escalares del `setting` (anticipo, días, hora límite, liquidación, precios y plazo) con `baseRevision` de las filas de turnos y zonas, que viajan como operaciones por id con `saveDeliveryOps` y `DELIVERY_OPS_META`. Ante `stale_revision`, `rebaseDeliveryConflicts` reaplica las operaciones sobre la lista nueva y reenvía sin preguntar; solo el mismo dato cambiado a otro valor o una fila quitada queda como pregunta de entrega. Si el otro teléfono cambió el mismo valor escalar a otro distinto, se muestran ambos. Una sesión revocada o sin membresía del taller no guarda y conserva lo escrito en pantalla. Editan una administradora o una colaboradora con el permiso de catálogo («Editar catálogo, precios y reglas»); sin permiso, la pantalla queda en solo lectura con la causa escrita.

«Un ejemplo con tus ramos» usa un ramo del catálogo del taller con su costo vigente y los factores en edición, sin guardar nada. «Probar con 2.6, 1.8 y 1.75» llena las tres filas en pantalla y solo «Guardar reglas» las escribe. «Descartar cambios» vuelve a la última revisión leída.

Bajar `retentionRecipientDays` abre una confirmación que dice que los datos de entrega que cumplan el nuevo plazo se borran y no se recuperan. Subirlo no pide confirmar.

Las cotizaciones guardan `effectiveFactor` y su precio final, así que los precios nuevos solo valen para cotizaciones nuevas o recalculadas por la florista.

Pregunta abierta para Ignacio: la advertencia de v1.17 dice «Al abrir la app se borran…», pero la retención real corre una vez al día en el servidor (D-019, #268). Recomiendo conservar el texto del HTML sin la parte «Al abrir la app» o decir «Cada día»; la especificación pide solo que avise del borrado irreversible.

## Risks / Trade-offs

Escrituras obsoletas entre dos teléfonos: se cubren con `baseRevision` y la reaplicación de operaciones; se prueba con dos sesiones. Retiro irreversible antes de tiempo: confirmación al bajar el plazo y prueba de que subirlo no borra nada. Cambio de precio en cotizaciones enviadas: prueba de que una cotización enviada conserva `effectiveFactor` y precio tras guardar precios nuevos. Los turnos escritos como texto pierden matiz frente a su pantalla propia; por eso el texto solo renombra, agrega o apaga y nunca cambia horas.

## Migration Plan

Sin migración: se escriben los mismos campos con las mismas reglas del diccionario. Reversión: desactivar la edición web; lo guardado sigue siendo válido para la app y el servidor, y se restaura con otra escritura sobre la revisión vigente.
