## Why

El taller necesita tener disponible Actualizar antes del corte de sincronización de [#615](https://github.com/IgnacioBarEsp/maca-cotizador/issues/615). [#621](https://github.com/IgnacioBarEsp/maca-cotizador/issues/621).

## What Changes

- Publicar la entrada con transporte 4 y bloquear escrituras incompatibles temporalmente.
- Conservar la sincronización, edición legada, precios congelados y trabajo local.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `release-pipeline`: fase previa con escritor pausado y lector 4.
- `product-experience`: controles de escritura en pausa y edición existente disponible.

## Impact

App, Worker y publicación oficial de D-063. El corte del transporte sigue en #615.
