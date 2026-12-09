## Why

La regla de hegemonía del 8 de diciembre de 2026 prohíbe las cajas blancas y las píldoras. #201 quitó los botones de caja y el aviso warn con fondo, pero dejó para otra ronda lo siguiente:
- los `Notice` info, ok y error;
- 5 `Card` de papel;
- las `Tag` en píldora;
- la salida y el borrado de la ficha del insumo y la salida de la conversión a pedido, que no confirman con la ventana de la casa.

Al fusionar #201, Ignacio pidió «continua con todas». En la ronda 1 de #204 eligió «2 A · 3 A · 4 B», el 8 de diciembre de 2026.

Issue de origen [#204](https://github.com/IgnacioBarEsp/maca-cotizador/issues/204).

## What Changes

- **Ficha del insumo:** salir con cambios abre la ventana de la casa desde «‹ Catálogo». «Borrar» la abre hacia arriba, con «Sí, borrar «nombre»» y «Dejar de ofrecer». La conversión a pedido abre la ventana desde la vuelta, con «Descartar el pedido» y «Seguir aquí». El kit suma `BackCopy`, la copia elevada de «‹ volver».
- **Avisos:** `Notice` info, ok y error pasan a una línea en seminegrita, sin fondo, en tinta, verde salvia o rojo. El error conserva `role="alert"`.
- **Secciones:** «Cambios que no se pudieron guardar», «Cambios al mismo tiempo», «Pagos por revisar» y «Olvidé mi clave» quedan sobre el crema, sin `Card`. La receta del pedido queda en renglones con línea, sin tarjeta. `Card` sale del kit.
- **Pie del pedido:** «Comprobante del pedido», «Volver a un estado anterior» y «Cancelar pedido» pasan a filas de la casa, la última en rojo. Es la C de la ronda del pie, que Ignacio eligió el 9 de diciembre de 2026. El error del pago va justo bajo «Guardar pago».
- **Estados:** «Práctica» entra a la línea de clienta y folio del pedido. El selector «Desde un ramo» usa la tarjeta de foto de Catálogo B. `ListItem` y `OrderStatus` escriben el estado como palabra. `Tag` sale del kit y `RamoCard.tsx` se retira.
- **Contrato:** `designContract.test.ts` suma estas reglas con mutaciones negativas.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: los avisos, las secciones, los estados y cada salida sin guardar conservan la forma de la casa.

## Impact

Superficies de documentación e interfaz:
- `product/app/src/ui/`: `kit.tsx`, `InsumoScreen.tsx`, `OrderWizard.tsx`, `DeviceScreen.tsx`, `OrderPayments.tsx`, `OrderDetail.tsx`, `OrdersScreen.tsx`, `QuoteLists.tsx` y `CatalogScreen.tsx`, del que solo se exporta la tarjeta de ramo; además se retira `RamoCard.tsx`;
- `product/app/src/shell/Root.tsx`;
- el contrato de diseño, las pruebas de componentes y los recorridos de Edge.

No cambian `product/shared`, el Worker, D1 ni las dependencias.

La evidencia se registra en [E-037](../../../../docs/residencia/evidence/E-037-house-notices-cards-and-pills.md). Para retroceder, se revierten los commits de la interfaz: no hay datos ni contratos que migrar.
