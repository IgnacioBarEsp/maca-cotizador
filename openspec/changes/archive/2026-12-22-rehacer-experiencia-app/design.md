## Context

La [auditoría, §5](auditoria.md) y [#416](https://github.com/IgnacioBarEsp/maca-cotizador/issues/416) fijan la variante P-55. La florista necesita saber qué preparar, cuánto cobrar y a quién entregar. Una fecha fuera de la agenda o un pago supuesto le quitan esa certeza. Otro retoque de color dejaría intactos ambos problemas y la navegación manual.

## Goals / Non-Goals

Ignacio eligió rehacer lo visible. El motor conserva cálculo, recetas, precios por insumo, folios, guardado, sincronización, imagen para compartir, deshacer y el aviso de precios afectados. F0 entrega reglas puras y cableado mínimo. F1 se ocupa de navegación y piezas comunes, y cada flujo posterior de su propia pantalla. Los [flujos actuales](../../../../docs/residencia/ux/10-flujos.md) dan el punto de comparación.

## Decisions

### 5.1 Estructura

Hoy abre con atrasados, entregas del día, un renglón para mañana y cotizaciones sin respuesta. Pedidos reúne por entregar, cotizaciones y entregados, con búsqueda, calendario y Venta en tienda desde «+». Catálogo agrupa ramos, flores e insumos. Clientas reúne sus fichas, llamadas, mensajes y pedidos. El icono de Ajustes lleva a precios, reglas, envíos, avisos, cuenta y ayuda. «Nueva cotización» es la misma acción en Hoy y Pedidos.

### 5.2 Recorrido

| Pasos | Lugar y acción | Resultado |
|---|---|---|
| 1–2 | Hoy → Nueva cotización → cuadrícula con fotos y búsqueda. Filtrar por presupuesto o armar desde cero. | Ramo elegido o receta nueva. |
| 3 | Ajustar cantidades en la receta. Abrir el precio en una hoja y elegir 100 %, 80 %, 75 % u otro. | Al cerrar quedan ocultos el costo y la ganancia. |
| 4–5 | Buscar o guardar clienta con nombre y teléfono, o dejarla para después. Adjuntar foto de referencia privada y envío si se conocen. Revisar la tarjeta y enviar por la app elegida. | En Hoy queda la respuesta pendiente. |
| 6–7 | «Ya aceptó» abre el calendario con carga por día y días sin envío desactivados. | Fecha elegida. El aviso de menos de 48 h permite seguir. |
| 8 | Elegir tienda o domicilio. Para envío, anotar turno, calle, referencias, destinatario y mensaje. | El envío se suma al total y al saldo. |
| 9–10 | Mostrar el anticipo prometido y preguntar si se recibió. Si llegó, elegir forma y día. Si falta, apartar sin anotar dinero. | Confirmación con día, turno y «Mandar comprobante». El pedido aparece en su fecha. |
| 11–12 | Desde Hoy, consultar calle, mapa, receta y saldo. Avanzar por Armando y Listo hasta Entregado, con salida opcional. Cobrar allí y ofrecer registrar quién recibió. | Avisar a la clienta y permitir anular el pago desde su historial. |

Los siete estados internos admiten cuatro etapas visibles. La agenda y Por cobrar responden preguntas distintas. Una entrega resuelta puede seguir debiendo dinero. El saldo se deriva por pedido, incluidas anulaciones. La fecha de recepción y el instante de captura se conservan por separado. El umbral se mide hasta el inicio del turno en la tienda, o hasta el inicio del día si aún falta turno. Se usa el porcentaje compartido incluso si es cero, con la regla vigente como respaldo cuando falta.

### 5.3 Aspecto

Fotos reales verticales con luz uniforme y «Tomar foto» si falta imagen. Blanco cálido de fondo, azul MACA en acciones, dorado en marca y tarjeta, rojo en atrasos o errores y verde en pagos y entregas. Cinco tamaños, serifa solo en nombres de ramo, títulos grandes y marca. La sans lleva controles, listas y cifras estables. Una acción principal llena al pie, secundarias de texto o contorno, un radio común, tarjetas con foto para ramos y pedidos y listas sencillas para lo demás.

### 5.4 Movimiento

Pila y gesto de regreso del sistema. Al cambiar de pestaña se conserva la posición con fundido de 150 ms. Foto y hojas de fecha o precio usan unos 300 ms, presión 100 ms, precio 200 ms y confirmación única 500 ms. Respetar movimiento reducido. Si Android carece de ampliación de foto, se usa el deslizamiento normal.

### 5.5 Alcance y mantenimiento

Reconstruir navegación, inicio, cotización, tarjeta, reserva, pedidos, detalle, pagos, entrega y componentes. Adaptar Catálogo, Clientas, Ajustes y Venta en tienda. Retirar resultados de temporada y modo Mostrador. Reducir fechas especiales a un aviso y Club Florece a una línea. Sacar de la vista motivos obligatorios y tecnicismos sin perder validaciones ni historial.

## Risks / Trade-offs

Se mantiene una sola implementación de las reglas en la app y el dominio compartido, sin dependencia adicional en F0. Reutilizar navegación estándar reduce mantenimiento. Revisar coste, licencia y soporte antes de incorporar bibliotecas en F1. Validar primero los pasos 1 a 10 en el teléfono, corregir dudas y extender el estilo después. Para compatibilidad, pruebas y reversión por flujo véanse la [propuesta](proposal.md) y las [tareas](tasks.md).
