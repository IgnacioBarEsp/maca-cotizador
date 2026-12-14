# Apartar desde la cotización y desde Pedidos (P-37 A)

## Why

El recorrido cognitivo de #353 marcó dos Sev 4: desde la cotización pendiente no hay un botón principal para seguir hacia enviar y apartar, y en Pedidos no se ve cómo nace un pedido. La ronda 1 comparó tres estructuras y la galería eligió A por delegación (P-37).

## What Changes

- `QuoteFlow.tsx`: el pie del editor es un botón de contorno a lo ancho, la única acción de la pantalla de trabajo (patrón de 08).
- `OrdersScreen.tsx`: fila en serif «Apartar un pedido ›» después de la agenda, con «N cotizaciones aceptadas sin pedido» cuando hay.
- `Root.tsx` y `QuoteLists.tsx`: la fila abre «Aceptadas» sin las que ya tienen pedido, con ‹ Pedidos; sin aceptadas, abre Cotizar.
- `designContract.test.ts` deja de fijar el pie como texto (P-37); `OrdersComponents.test.ts`, `test-order-conversion.mjs` y `test-quote-flow.mjs` prueban lo nuevo.
- `10-flujos.md`, `flows/registry.ts` y `11-galeria.md`.

## Non-goals

No cambia el estado de una cotización ni el formulario de apartar. «Ya aceptó: apartar el pedido» en un toque (variante B) queda en la galería. El buscador de Pedidos al 200 % (ya se sale antes de este cambio) va con el buscador de un solo estilo (#353, punto 6).

## Impact

Solo UI y documentación. Sin datos, esquema ni dependencias. Rollback: revertir el PR.
