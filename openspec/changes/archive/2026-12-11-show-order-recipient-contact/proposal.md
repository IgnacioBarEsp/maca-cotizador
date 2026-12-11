## Why

Quien entrega un envío necesita llamar a quien recibe, y el detalle del pedido no muestra el teléfono que se capturó al apartar. Tampoco dice cuánto se cobró de envío. [#260](https://github.com/IgnacioBarEsp/maca-cotizador/issues/260).

## What Changes

- «Datos del envío» muestra «Teléfono de quien recibe», el número en su propia línea y «Llamar» y «Escribir» debajo, con las reglas de teléfono de Clientas (#250). Un número incompleto se muestra como lo escribió la florista, sin acciones.
- Muestra «Costo de envío · $…» cuando el pedido cobra envío.
- Sin teléfono o sin costo no queda etiqueta vacía. Un pedido de recolección o anonimizado no muestra el teléfono que quedara guardado.
- Variante A de la galería (P-12): una columna. El número usa espacios que no se parten, para que con el texto al 200 % no quede en dos líneas.
- `10-flujos.md` y `flows/registry.ts` (F-08) nombran el contacto y el costo.

## Capabilities

### Modified Capabilities

- `product-orders` agrega el requisito «Shipment contact and cost in the order detail».

## Impact

`product/app/src/ui/OrderDetail.tsx`, sus pruebas en `OrdersComponents.test.ts` y la documentación de flujos. No cambian datos guardados, esquema, sincronización ni Worker. Revertir el PR basta como rollback.
