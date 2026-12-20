## Why

Editar una entrega, compartir seguimiento o registrar una venta v1.17 puede guardar datos que una pestaña de protocolo 5 no interpreta. El taller necesita un corte que preserve lo ya guardado y la cola de quienes deben actualizar.

## What Changes

- **BREAKING** La API del taller exige protocolo 6 para enviar o descargar registros. La app anterior queda en Actualizar y conserva su cola.
- Se verifica primero un lector p6 con las escrituras nuevas pausadas. Una segunda publicación solo habilita escrituras si el lector pausado comprobado es la versión exacta en servicio.
- Una publicación habitual posterior conserva la activación de pedidos. Presentaciones permanece activa durante ambas fases.
- Se conservan revisiones, recibos, cobros e historiales. La reversión usa un lector que interprete los datos ya guardados.

## Capabilities

### Modified Capabilities

- `release-pipeline`. Verifica el lector de pedidos, la activación y el punto de retorno.
- `product-orders`. Negocia la actualización del lector, conserva operaciones pendientes y delimita las escrituras en pausa.

## Impact

API de sincronización, diccionario y cola de la app, metadatos del Worker aislado y publicación D-063. Los recorridos v1.17 y los precios acordados se conservan.

[Issue #628](https://github.com/IgnacioBarEsp/maca-cotizador/issues/628)
