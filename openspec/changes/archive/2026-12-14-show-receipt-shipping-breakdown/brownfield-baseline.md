# Línea base

En `main` (`450c8bd`), `order/repository.ts` guarda `itemsCents` (el precio final de la cotización), `shippingCents` y `totalCents = itemsCents + shippingCents`, y el diccionario de datos rechaza un pedido donde no sumen. `order/receipt.ts` proyecta solo `total`, `paid` y `balance`; `OrderReceiptScreen` dibuja la tarjeta con esa proyección y el PNG es la captura de la misma tarjeta (`prepareQuoteImage(card.current`).

El detalle del pedido ya muestra «Costo de envío · $…» desde #260 (P-12), pero el comprobante que recibe la clienta no. La propuesta sin código quedó en la rama `nube/p15-comprobante-envio` (`92a7020` y `388d406`); este change trae esos dos commits de la galería y agrega el código.

El anticipo sugerido del asistente del pedido (`OrderWizard.tsx`) se calcula sobre el total con envío. Es regla de dinero de MACA y este change no lo toca.
