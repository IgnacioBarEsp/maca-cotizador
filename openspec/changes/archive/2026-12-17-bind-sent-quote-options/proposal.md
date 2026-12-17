## Why

[#437](https://github.com/IgnacioBarEsp/maca-cotizador/issues/437) · La prueba de #434 proyecta la opción que recibe. Hace falta demostrar cómo escoger la opción enviada aunque se esté consultando otra y cómo evitar dos reservas para la misma versión. Se acota a transiciones puras, sin activar escrituras.

## What Changes

Contrato puro y pruebas en product/shared para instantánea enviada, aceptación explícita y reserva en un estado por taller. Tira del flujo objetivo en el diseño. Resolver la identidad exacta de taller, propuesta, versión, opción y variante con precio en centavos. Una consulta no altera lo aceptado. Rechazar una versión ajena u obsoleta y una segunda elección contradictoria. Una copia cambia la identidad y no hereda aceptación. Congelar los valores enviados y rechazar identidades inválidas o duplicadas. Reservar un folio por versión en el taller. Reintentar la misma operación sin duplicar. Rechazar colisiones, vincular una sola vez y conservar el historial de anulación sin reutilización.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

product-quoting · Opción aceptada y folio de la versión enviada

## Impact

Aplicar una elección a otro taller, duplicar folios o confundir un contrato en memoria con una garantía transaccional. Revertir el módulo aislado, sus pruebas y su documentación. Comprobar la suite previa sin el módulo. Ningún dato que migrar. Fuera del alcance. Interfaz, persistencia, emisión real, acceso público, pagos y cambios a escritores o políticas de negocio. Ver [diseño](design.md) y [línea base](brownfield-baseline.md).
