## Why

El modo anterior ya guarda personas e historial. La entrada web de taller de v1.17 abre Agenda y cotizaciones. Necesita conectar Clientes y «Elegir cliente» a las fichas de la sesión. #134 conserva extensiones de la variante anterior y no se cierra con este encargo.

## What Changes

- Buscar, crear, consultar y editar clientes desde la web v1.17 del taller. Elegir un cliente desde una cotización y conservar su vínculo al guardar.
- Recuperar la historia por identificador de ficha, distinguir nombres repetidos y evitar confundir teléfonos.

## Capabilities

### Modified Capabilities

- `product-experience` · Clientes y vínculo con la cotización web.

## Impact

[#533](https://github.com/IgnacioBarEsp/maca-cotizador/issues/533). La variante web usa la ficha real del taller desde Clientes y desde la cotización. La relación se mantiene por identificador y se comprueba al guardar y al volver a abrir. No enviar comunicaciones. Club, retrato y papelera se integran en sus recorridos propios. Sin cambios a servicios de identidad.
