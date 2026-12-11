## Why

La spec y los recorridos de Edge describen una app anterior a [#208](https://github.com/IgnacioBarEsp/maca-cotizador/issues/208) y [#238](https://github.com/IgnacioBarEsp/maca-cotizador/issues/238). Un recorrido que falla por su propia espera no avisa de un error real. [#249](https://github.com/IgnacioBarEsp/maca-cotizador/issues/249) los pone al día.

## What Changes

- Delta de `product-experience`: título real de Cotizar, hasta tres «Pendientes» con su orden y fecha, «Ver todas» siempre y «Agregar mis ramos» con el catálogo vacío.
- Ruta de la foto de prueba en `test-client-relationships`, `test-list-filters`, `test-payment-recovery`, `test-quote-preview`, `test-settings-routes` y `test-quote-entry`. La línea de este último es idéntica a la del PR #248, ya en `main`. `test-quote-editor` también usa la foto versionada.
- Esperas al día con la app, cada una con su origen en el [diseño](design.md).
- Fecha de un pago pendiente en «Pagos por revisar» con la forma de la casa, y su prueba de regresión. Ya lo pide el requisito vivo «The app keeps the house details on every screen», así que no lleva delta.
- El alto de los campos de la ficha de la clienta al escribir queda como fallo conocido, a la vista, ligado a [#250](https://github.com/IgnacioBarEsp/maca-cotizador/issues/250).

## Capabilities

### Modified Capabilities

- `product-experience` actualiza «Quoting first» con la entrada que ya existe.

## Impact

Pruebas, documentación y una línea visible de `product/app/src/ui/OrderPayments.tsx`. No cambian datos guardados, esquema ni Worker. Revertir el PR basta como rollback.
