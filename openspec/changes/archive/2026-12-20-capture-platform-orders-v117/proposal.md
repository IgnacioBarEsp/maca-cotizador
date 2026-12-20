## Why

El taller recibe pedidos por una plataforma externa. La web debe capturarlos a mano como en v1.17 para que entren a Agenda y Compras. [Issue #94](https://github.com/IgnacioBarEsp/maca-cotizador/issues/94).

## What Changes

- Conectar «Pedido de plataforma» desde Agenda, con importe manual, receta y entrega.
- Guardar el folio de plataforma y el folio interno del mismo pedido. Priorizar una coincidencia exacta del folio externo al revisar duplicados.
- Mostrar el pedido confirmado en el taller con su receta y saldo, sin crear cotización ni capturar anticipo.

## Capabilities

### Modified Capabilities

- `product-orders`: autorizar la captura y fijar la identidad del folio en v1.17.
- `product-experience`: conectar las dos etapas de captura y entrega del HTML v1.17.

## Impact

Agenda, editor en modo plataforma, entrega, compras, avisos y sincronización. Sin integración automática con plataformas ni modificación del flujo de cotizaciones propias.
