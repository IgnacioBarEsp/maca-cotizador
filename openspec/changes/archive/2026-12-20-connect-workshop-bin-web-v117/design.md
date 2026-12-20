## Context

Más enumera Papelera sin destino conectado en la web v1.17. Hoy quitar un cliente, un ramo o un insumo es un `delete` con lápida y un pedido cancelado no puede volver, así que no existe nada que recuperar. La variante visual es la del HTML v1.17 aprobado por Ignacio, como en los demás bloques web; se registra en la galería antes de programar.

## Goals / Non-Goals

Una florista mueve un cliente, un ramo o un insumo a la papelera con una hoja que dice qué se conserva, y lo deshace en el momento. Una administradora busca en la papelera por nombre o folio y recupera, sin crear un duplicado activo. Un pedido cancelado vuelve a Agenda con su fecha mientras conserve sus datos de entrega.

Fuera de alcance: vaciar la papelera o borrar para siempre desde ella, cambiar la retención del servidor o su plazo, recuperar pedidos entregados, fusionar duplicados al recuperar y mover cotizaciones o pagos a la papelera. El `delete` con lápida sigue existiendo para lo que ya lo usa (borrado de datos personales pedido por la clienta).

## Decisions

Estado recuperable: un campo opcional `binnedAt117` (instante) en `client`, `model` y `material`. No se reutiliza `active` de ramos e insumos, porque apagar no es quitar: un ramo apagado sigue en Administrar ramos y uno en la papelera no. No hay migración de esquema: los campos viven en el JSON del registro.

| Tipo v1.17 | Registro | En la papelera | Sale de |
| --- | --- | --- | --- |
| Clientes | `client` | `binnedAt117` | Clientes, el selector de clienta de Cotizar y Apartar |
| Ramos | `model` | `binnedAt117` | Administrar ramos, el catálogo de Cotizar y Mi página |
| Insumos | `material` | `binnedAt117` | Flores e insumos, el editor de recetas y Compras |
| Pedidos | `order` | `state = cancelado` | Agenda (ya hoy) |

Mover a la papelera: la hoja «Mover a la papelera» abre con el foco en «Conservar ficha» (cliente) o «Conservar <tipo>» (ramo, insumo), y el enlace rojo «Mover a la papelera» escribe un `update` con `binnedAt117` sobre la revisión leída. La nota es «Se conservan pedidos, pagos y cotizaciones. Puedes recuperar este cliente en Más → Papelera.» («este ramo», «este insumo», según el tipo). Mover lo puede hacer quien hoy puede editar ese tipo (permiso de catálogo para ramos e insumos). Luego aparece el aviso «En Más → Papelera.» con Deshacer.

Quién quita `binnedAt117`: el servidor solo acepta un `update` que lo pone en `null` si la cuenta es `admin`, o si es Deshacer: el mismo teléfono que lo puso, con la operación que lo movió como antecesora (`prevOpId` igual a la última operación del registro), sin otra escritura en medio. Cualquier otro intento responde `forbidden` y la pantalla muestra «Pide a una administradora que recupere el registro.». La regla vive en el servidor; ocultar el botón no basta.

Duplicado al recuperar: antes de recuperar un cliente se busca uno activo con el mismo teléfono normalizado o, si no tiene teléfono, el mismo nombre sin mayúsculas ni acentos; para ramos e insumos, el mismo nombre. Si existe, se avisa «Ya existe … La copia sigue en la papelera.» y no se escribe. El servidor repite la comprobación de teléfono de cliente en la misma escritura, para que dos teléfonos no recuperen a la vez una copia de una clienta activa.

Pedido cancelado: reactivar es una transición nueva de `order` desde `cancelado` al último estado anterior según `stateHistory`, con una entrada nueva en el historial. Si el cierre registró un reembolso, vuelve a «Falta anticipo»: se cobra el anticipo otra vez y confirmarlo después pide un pago o un motivo, como cualquier pedido (vuelta 2, M2). Como cancelar con reembolso solo deja la etiqueta, la misma transacción escribe la reactivación y la reversa (`reverses`) de cada pago positivo que aún cuenta, con la nota «Reembolso al cancelar», y dice qué importe anota como devuelto; el servidor rechaza la reactivación con `refund_reversal_required` mientras quede un pago positivo sin reversa (vuelta 3, M2). Solo para `admin` y solo si el pedido no tiene `anonymizedAt`. Si lo tiene, la fila dice «Se retiraron los datos de entrega por privacidad.» y no ofrece reactivar. El plazo es `retentionRecipientDays` de Reglas y precios (#549); como la retención corre una vez al día en el servidor, la Papelera no promete una hora exacta. Con crédito, reactivar no toca los pagos: la confirmación lo dice y el saldo se ve en el pedido. El pedido vuelve a Agenda con su fecha y turno aunque el turno esté apagado o la fecha haya pasado; Agenda ya marca esos casos.

Referencias históricas: pedidos, pagos y cotizaciones siguen mostrando el nombre y los datos del cliente, ramo o insumo en la papelera. El servidor rechaza una cotización nueva, o la clienta nueva de una venta de mostrador, con un cliente en la papelera (amplía `CLIENT_ACTIVE_117`), pero no toca lo ya escrito. Un pedido que viene de una cotización ya aceptada sí se aparta aunque la clienta esté en la papelera: la venta ya ocurrió (vuelta 2, M1). Una receta activa que usa un insumo en la papelera conserva la línea y su editor la marca.

Búsqueda y vacíos: «Nombre o folio» busca en el nombre del cliente, ramo o insumo y en el folio y el destinatario del pedido, sin mayúsculas ni acentos. «La papelera está vacía.» cuando no hay nada, «No hay registros de este tipo.» cuando el filtro no tiene nada y «Sin resultados para esa búsqueda.» cuando la búsqueda no encuentra. Los clientes ya anonimizados por la retención no aparecen, porque no tienen nombre.

## Risks / Trade-offs

Recuperar sin permiso: regla en el servidor con pruebas por rol y por Deshacer fuera de su revisión. Duplicar un cliente: comprobación en pantalla y en la escritura, con prueba de dos sesiones. Reactivar sin datos de entrega o con dinero devuelto: `anonymizedAt` bloquea y la confirmación nombra el reembolso o crédito. El lector anterior de protocolo 4 acepta `binnedAt117` y proyecta la ficha como activa. Su historial descarta la reactivación desde Cancelado. La primera publicación se prepara con lector de protocolo 5 y nuevas escrituras en pausa. #615 verifica el lector antes de activar. El `delete` con lápida deja de estar en las pantallas de clientes, ramos e insumos; la eliminación de datos personales que pide una clienta sigue por su camino actual.

## Migration Plan

Sin migración de esquema: `binnedAt117` es opcional y los registros existentes no lo tienen. La reversión conserva el lector compatible de protocolo 5 y vuelve a pausar las escrituras y la entrada de Papelera. Los registros retirados y las órdenes reactivadas siguen siendo legibles. Una administradora recupera registros al habilitar el flujo.

## Reactivar tras registrar una devolución

Antes de confirmar se muestran el estado, los pagos efectivos y la cantidad devuelta. La confirmación abarca esos pagos concretos, su cantidad y la revisión del pedido. Si cambian, el taller vuelve a la revisión del monto. El Worker guarda las reversas y la reactivación en una sola transacción con comprobación de la revisión y del conjunto de pagos. El pedido sigue cancelado en Agenda mientras espera el acuse.

El aviso de Deshacer conserva el estado pendiente y muestra el resultado del Worker, incluida una solicitud que cruzó los quince minutos. El seguimiento se conserva al navegar dentro de la misma sesión.
