## Why

Convertir una cotización aceptada en pedido o registrar una venta en tienda hoy usa un asistente de varios pasos con listón dorado, eyebrow y segmentos de papel que separa cinco datos breves y excede el presupuesto visual. La alternativa A aprobada el 1 de diciembre de 2026 reúne todos los datos en una sola pantalla con edición en el lugar.

Issue de origen [#166](https://github.com/IgnacioBarEsp/maca-cotizador/issues/166).

## What Changes

- Reemplazar el asistente por pasos (`OrderWizard`) por una sola pantalla con el ramo y la clienta en el título, su foto a la derecha y cada dato (fecha y hora, entrega, turno, dirección, quién recibe, tarjeta y anticipo) como fila subrayada que se llena en el lugar.
- Mostrar opciones de entrega, turno, zonas y forma de pago como filas con check de tinta (P2), colocar el anticipo y el total sobre el fondo crema (P1) y usar «Confirmar pedido» o «Guardar venta» como acción de texto (P3).
- Plegar la entrega en una fila resumen mientras se elige el anticipo y su forma de pago para no rebasar 12 elementos visibles, ocultando domicilio/turno en recolección y mensaje cuando no hay tarjeta.
- Limpiar al guardar los campos de envío o tarjeta que dejaron de aplicar tras cambiar de modalidad o apagar la tarjeta, conservando las validaciones y la guarda de escritura vigente.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-orders` adopta la pantalla única en el lugar para convertir una cotización aceptada o registrar una venta en tienda.

## Impact

Superficies declaradas de documentación e interfaz (`product/app/src/ui/OrderWizard.tsx`, pruebas de componentes, contrato visual y recorrido en Edge). Se reutilizan `convertOrder`, `paymentSummary`, el catálogo y el repositorio de pedidos sin cambios en `product/shared`, el Worker ni D1.

La evidencia se registra en [E-024](../../../docs/residencia/evidence/E-024-order-conversion-single-screen.md). El retroceso consiste en revertir la versión de la app si alguna validación, transición de anticipo o venta en tienda deja de guardarse igual que antes.
