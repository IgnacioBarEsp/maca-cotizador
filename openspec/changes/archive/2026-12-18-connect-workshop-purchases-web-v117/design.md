## Context

Agenda conserva el detalle acordado por pedido. Más y Flores e insumos muestran Compras sin el recorrido de faltantes. #496 se refiere a presentaciones de un insumo. El alcance actualizado de v1.17 añade la lista del taller sin reabrir el alcance histórico de #60.

## Goals / Non-Goals

Una flor del mismo tipo y unidad se agrupa con su desglose por pedido. El total por comprar resta lo disponible, sin utilizar lo ya apartado. Los filtros, las marcas y las cantidades conservan la unidad y no cambian el precio pactado. Un pedido listo deja de generar faltantes. Al entregar, al marcar listo y Manual producen resultados distintos y reversibles. Una sesión ajena o una actualización obsoleta no reemplaza los valores del taller. Queda fuera lo siguiente. Órdenes de compra a proveedores, almacenes externos, nuevos cobros o cambios al precio aceptado.

## Decisions

Agrupar cantidades de las líneas acordadas por insumo y unidad. Reconstruir reservas, descuentos y devolución de lo consumido desde el historial de etapas sin modificar los pedidos para anotar compras. Registrar el modo de descuento con vigencia y usar una versión al editar las existencias para evitar sobrescritura entre equipos. Mantener las marcas de compra separadas del recuento y ligadas a la necesidad concreta. Trabajar con cantidades decimales y fechas del taller.

La recarga de Edge durante el recorrido mostró que el documento anterior puede mantener por un instante el bloqueo de escritura. Al recargar, esperar hasta cinco intervalos de 100 ms si sigue ocupado. Otra pestaña continúa rechazada y nunca se arrebata el bloqueo. Se conserva el comportamiento anterior cuando el navegador carece de Web Locks.

## Risks / Trade-offs

Compra insuficiente, duplicar un consumo, confundir dos unidades, perder el recuento de otro dispositivo. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Mantener los pedidos originales y desactivar la superficie de Compras si no coinciden los recuentos. Verificar movimientos y restaurar el recuento confirmado en el taller sin reescribir pedidos.
