## Why

El recorrido del editor ofrece una propuesta en memoria y un gesto reversible para quitar una opción. El almacén ya admite detalles privados pero protege ambas opciones frente a cualquier reducción. Falta conectar el estado de trabajo al guardado y la reapertura sin perder nombres, carreras de edición ni el motivo de una retirada explícita.

## What Changes

- Adaptar el recorrido en memoria al único escritor de borradores y reabrir en una sesión vigente del mismo taller. Transportar importes, detalles por opción y revisión de base.
- Guardar el paso de dos propuestas a una solo tras una retirada explícita de la opción correcta que no se haya deshecho. Rechazar sustituciones silenciosas, escritura duplicada y sesiones antiguas. Probar sobre dispositivos y servicio sintéticos.

## Capabilities

### Modified Capabilities

- `product-quoting` · Guardar el recorrido y retirar una opción de forma explícita.

## Impact

[#510](https://github.com/IgnacioBarEsp/maca-cotizador/issues/510). El adaptador de la propuesta usa el escritor actual y la revisión protegida del servicio. No se modifica el diseño. Queda fuera del alcance Cambiar pantallas, activar producción, borrar cotizaciones, modificar el editor anterior, enviar mensajes, guardar adjuntos o registrar pedidos y pagos.
