## Why

Navigator presenta Hoy, Pedidos, Catálogo y Clientas. La especificación de Quoting first conserva cinco pestañas anteriores. Ignacio eligió el HTML v1.17 con Cotizar, Agenda, Clientes y Más. El cuerpo de Más corresponde a #471. La entrada autorizada se controla por taller desde #463.

## What Changes

- Implementar en React Native la cabecera y la navegación principal elegidas, con la marca, los avisos, la cuenta y la indicación de pestaña actual. Alinear el cuerpo de Más de #471 con la navegación. Separar estado seleccionado de la petición de destino.
- Verificar en laboratorio web el uso mediante puntero, teclado, arrastre de la marca de selección y texto ampliado, modos de día y de noche, y el cambio entre móvil y escritorio. Mantener el navegador distribuido hasta conectar los módulos.

## Capabilities

### Modified Capabilities

- `product-experience` define la navegación principal de v1.17 durante la transición de los módulos.

## Impact

[#472](https://github.com/IgnacioBarEsp/maca-cotizador/issues/472) toca la presentación y el laboratorio. Riesgos previstos. Ocultar acciones al ampliar, duplicar navegación al arrastrar, confundir la selección con permisos o cruzar estados entre sesiones. Fuera de alcance. Activar la nueva navegación en producción antes de completar los destinos, rediseñar los módulos, exponer recursos del HTML privado o crear datos.
