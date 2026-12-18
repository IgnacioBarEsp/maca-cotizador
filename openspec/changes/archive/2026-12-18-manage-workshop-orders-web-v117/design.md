## Context

La ficha de respuesta lleva a Apartar el pedido y permite consultar el resumen y revertir el anticipo. El motor anterior ya gestiona pagos, preparación y entrega. La variante web del taller aún necesita el detalle de pedido de v1.17 y una forma de volver a los encargos por fecha sin buscar la cotización.

## Goals / Non-Goals

Desde el apartado y Agenda recuperar el mismo pedido con el saldo correspondiente. Distinguir recolección y envío, mostrar próximos pasos y movimientos. Avanzar de confirmado a preparado y terminar la entrega. Registrar el cobro pendiente una vez, conservar reversibilidad y bloquear una segunda operación obsoleta. Abrir el comprobante sin costos internos ni datos privados ajenos al acuerdo. Verificar reapertura, controles de sesión y uso en WebKit móvil y Edge. Queda fuera lo siguiente. Pagos bancarios reales, envío de comunicaciones, integración con otra plataforma y cambios al sistema de acceso.

## Decisions

Usar pedidos y operaciones del almacén de la sesión. Mantener los estados del dominio y recuperar los cambios al volver a la ficha. Volver a comprobar el saldo y el estado cuando se registra un movimiento. Mostrar la propuesta de Ignacio para agenda, detalle, comprobante y pago. Ninguna acción envía contenido automáticamente. Solo datos sintéticos en los ensayos.

## Risks / Trade-offs

Exponer datos privados, duplicar un pago o registrar una entrega que no ocurrió. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar la variante de taller sin cambiar pedidos ni borrar la cola. Volver a abrir el registro existente con la variante compatible tras comprobar el control desactivado.
