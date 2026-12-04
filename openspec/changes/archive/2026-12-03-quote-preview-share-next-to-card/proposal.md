## Why

El 2 de diciembre de 2026 Ignacio eligió la alternativa **A** para la vista previa de cotización: el botón en contorno «Compartir» (y su equivalente primario según estado: «Convertir en pedido» / «Ver pedido» o «Hacer otra versión» en vencida) queda inmediatamente debajo de la tarjeta del cliente y se desplaza con ella, reservando un único acento dorado para el total de la tarjeta, retirando avisos redundantes y ordenando las acciones secundarias en una lista plana con una sola confirmación en el lugar para respuestas.

Issue de origen [#172](https://github.com/IgnacioBarEsp/maca-cotizador/issues/172).

## What Changes

- Rediseñar `QuoteShareScreen` (`product/app/src/ui/QuoteShareScreen.tsx`) conforme a la alternativa A aprobada:
  - Encabezado limpio por estado (`Lista para enviar`, `Cotización enviada`, `Cotización vencida`, `Cotización aceptada`, `Cotización rechazada`, `Cotización cancelada`) más `Para <clienta>`.
  - Botón primario en contorno (`>= 48 px`) inmediatamente debajo de la tarjeta, conservando su huella durante la preparación de la imagen e indicando «Compartir texto» con aviso claro si falla la captura de imagen.
  - Lista plana con divisores horizontales para acciones secundarias (`Ya la envié`, edición inline de `Guardar como ramo nuevo` con retorno de foco, `Hacer otra versión`, y respuestas `Ya aceptó`, `No le interesó`, `Cancelar cotización` con una confirmación en el lugar por vez y retorno de foco al cancelar).
  - Cierre automático de edición/confirmación abierta si una actualización concurrente cambia el estado de la cotización, conservando `checkPreview`, el bloqueo contra doble toque y la exclusión de costos/referencias.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-quoting` adopta la vista previa A con «Compartir» en contorno junto a la tarjeta, fallback estable de texto, edición inline con retorno de foco, confirmación única en el lugar y protección ante cambios concurrentes de estado.

## Impact

Superficies declaradas de documentación e interfaz (`product/app/src/ui/QuoteShareScreen.tsx`, pruebas en App y recorrido reproducible `product/app/scripts/test-quote-preview.mjs`). No altera contratos del dominio, protocolo de sincronización ni Worker.

La evidencia se registrará en [E-030](../../../../docs/residencia/evidence/E-030-quote-preview-share-next-to-card.md). El retroceso consiste en revertir `QuoteShareScreen.tsx` conservando cotizaciones, tarjeta pública y pedidos intactos.
