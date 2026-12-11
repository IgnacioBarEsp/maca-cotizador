## Why

La spec y los recorridos de Edge describen una app anterior a [#208](https://github.com/IgnacioBarEsp/maca-cotizador/issues/208) y [#238](https://github.com/IgnacioBarEsp/maca-cotizador/issues/238). Un recorrido que falla por su propia espera no avisa de un error real. [#249](https://github.com/IgnacioBarEsp/maca-cotizador/issues/249) los pone al día.

## What Changes

- Delta de `product-experience`: título real de Cotizar, hasta tres «Pendientes» con su orden y fecha, «Ver todas» siempre y «Agregar mis ramos» con el catálogo vacío.
- Ruta de la foto de prueba en `test-client-relationships`, `test-list-filters`, `test-payment-recovery`, `test-quote-preview`, `test-settings-routes` y `test-quote-entry`. La línea de este último es idéntica a la del PR #248.
- Esperas al día con la app, cada una con su origen en el [diseño](design.md).

## Capabilities

### Modified Capabilities

- `product-experience` actualiza «Quoting first» con la entrada que ya existe.

## Impact

Pruebas y documentación. Ningún archivo de `product/app/src` cambia. Revertir el commit basta como rollback.
