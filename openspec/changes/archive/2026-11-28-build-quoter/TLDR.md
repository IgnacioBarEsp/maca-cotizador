# TL;DR — Cotizador

## Intención

Que las dos socias coticen un ramo del catálogo desde el teléfono y lo manden por WhatsApp en menos de un minuto, como prometió el deck. Así la sesión del 2 o 3 de diciembre mide el cotizador funcionando.

## Enfoque

- **Cotizar desde un ramo:** el precio al 100 % aparece en dos toques. Con − y + se ajusta la cotización sin tocar el ramo, y se puede guardar como ramo nuevo.
- **Precio final:** lo deciden ellas. La app muestra «tu costo ×2.10» y pide motivo solo en un descuento.
- **Lista para enviar:**
  - texto e imagen sin costos ni precios de referencia, por la hoja de compartir;
  - compartir la marca como enviada y la congela;
  - «Vencida» se calcula, no se guarda.
- **Historial y ficha de cliente:** la pestaña «Cotizaciones», «Por responder» en Cotizar, y clientes con sus cotizaciones.
- **Servidor:** valida cotizaciones y clientes y recalcula sus totales con el mismo módulo de precios.
- **D-047:** Reanimated en el hilo de UI, hápticos ligeros y la web que se siente instalada.
- **Entorno de prueba, catálogo ficticio y APK:** para la sesión y las pruebas en el S21.

## Límite

No incluye:
- por presupuesto, ramo especial ni imagen de referencia (siguiente change del cotizador);
- pedidos ni comprobante;
- fusión ni borrado de clientes;
- las cuentas de MACA ni datos reales.
