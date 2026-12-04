## Why

El 2 de diciembre de 2026 Ignacio eligió la alternativa **B** para «Comprobante del pedido»: la foto de referencia se incluye mediante una casilla desmarcada por defecto, el total va en tinta sobre papel (dejando el dibujo del regalo como único acento dorado), se elimina el rótulo redundante sobre el folio y «Compartir» permanece fijo al pie fuera del desplazamiento. Además, la implementación actual puede quedarse bloqueada si una búsqueda de foto se resuelve vacía o cambia rápido mientras se prepara la captura.

Issue de origen [#173](https://github.com/IgnacioBarEsp/maca-cotizador/issues/173).

## What Changes

- Actualizar `AmountPanel` (`product/app/src/ui/kit.tsx`) con variante `plain` sobre papel (divisores de pelo, etiqueta en tinta apagada y monto serif en tinta) manteniendo intacto el panel crema-dorado predeterminado.
- Rediseñar `OrderReceiptScreen` (`product/app/src/ui/OrderReceiptScreen.tsx`) conforme al prototipo B aprobado:
  - Retirar `<Eyebrow>Folio del pedido</Eyebrow>`, conservar el regalo dorado como único acento dorado y usar `AmountPanel plain` para el total.
  - Casilla accesible (`role="checkbox"`, `aria-checked`, soporte de `Espacio` en web, objetivo `>= 48 px`) desmarcada por defecto y montada solo con consentimiento y referencia válida.
  - Pie fijo fuera del scroll mediante `<Screen footer={...}>` con botón «Compartir» (`>= 48 px`), estados `Abriendo la foto…` / `Preparando…` desactivados, recuperación limpia sin foto si la URI resuelve vacía, rechaza o falla al decodificar, y respaldo habilitado «Compartir texto» si falla la captura PNG.
  - Descarte de capturas/respuestas tardías con tokens monotónicos y bloqueo de doble toque al enviar.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-orders` adopta la vista B del comprobante del pedido con pie fijo «Compartir», casilla accesible opcional para foto autorizada, total en tinta y recuperación limpia ante foto vacía/fallida o falla de captura.

## Impact

Superficies declaradas de documentación e interfaz (`product/app/src/ui/kit.tsx`, `product/app/src/ui/OrderReceiptScreen.tsx`, pruebas de App y recorrido reproducible `product/app/scripts/test-order-receipt.mjs`). Mantiene sin cambios `product/app/src/order/receipt.ts` y la proyección pública.

La evidencia se registrará en [E-031](../../../../docs/residencia/evidence/E-031-order-receipt-fixed-share.md). El retroceso consiste en revertir `OrderReceiptScreen.tsx` y `AmountPanel plain` conservando pedidos, pagos, fotos y proyección pública intactos.
