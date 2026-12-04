# Línea base de Comprobante del pedido

El corte parte de `3a30373` (`origin/main`), DoR 13/13 en `#173`, con elección de Ignacio del 2 de diciembre de 2026 sobre la alternativa B del comprobante.

- `product/app/src/ui/OrderReceiptScreen.tsx`: muestra el comprobante dentro de `<Screen>` con `<Eyebrow>Folio del pedido</Eyebrow>`, `<AmountPanel label="Total">` con fondo crema dorado además del regalo dorado, interruptor `<Toggle>` al pie del contenido y botón `Compartir` al final del scroll; si `useImageSource` resuelve sin URI al activar la foto, `ready` queda en `false` y el botón permanece bloqueado sin restablecerse.
- `product/app/src/order/receipt.ts`: proyección pública e inclusión de foto bajo consentimiento sin cambios.
- Las pruebas del corte pasan 477 Vitest + 9 Node en App y 107 en Shared. [Evidencia E-031](../../../../docs/residencia/evidence/E-031-order-receipt-fixed-share.md).
