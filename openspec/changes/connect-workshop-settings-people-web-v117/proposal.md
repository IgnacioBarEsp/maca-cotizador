## Why

Más enumera Ajustes del taller y Personas del taller sin destino conectado en la web v1.17. Una administradora no puede elegir desde la web cuándo se descuentan los insumos ni aprobar, cambiar permisos o quitar el acceso de otra persona, aunque el taller ya guarda el modo de descuento y el servidor ya ofrece esas operaciones de cuentas.

## What Changes

- Abrir Ajustes del taller desde Más con el orden y los textos de v1.17: elegir el modo de descuento de existencias con la explicación de cada modo y los campos de seguimiento de pedidos que confirme el HTML v1.17.
- Abrir Personas del taller desde Más solo para administradoras: quien espera primero, luego cada persona con su línea de permisos, y su hoja con Aprobar o Guardar permisos y Rechazar o Quitar acceso con confirmación.
- Mostrar en Más cuántas solicitudes esperan, solo a una administradora, y recargar cuando otro teléfono ya decidió.

## Capabilities

### Modified Capabilities

- `product-experience` · Ajustes del taller y Personas del taller en la web v1.17.

## Impact

[#557](https://github.com/IgnacioBarEsp/maca-cotizador/issues/557). Toca las pantallas web de Más; el dominio de existencias, el protocolo y las operaciones de cuentas del servidor se reutilizan sin campos nuevos de primer nivel. Fuera de alcance: cambiar el modelo de roles o permisos, invitar por enlace, borrar la cuenta propia, el enlace público de seguimiento del pedido (D-016, #98), recalcular descuentos pasados y Reglas y precios (#549).
