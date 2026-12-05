## Context

Según [E-017](../../../docs/residencia/evidence/E-017-build-orders.md), cuando la clienta acepta, la florista anota cuándo y dónde se entrega (o si recoge en tienda), quién recibe, si lleva tarjeta y cuánto dejó de anticipo. Paso 0: renombrar «Aparta el ramo» a «Anticipo» no basta por sí solo porque los pasos, los segmentos y el recuadro dorado siguen fragmentando cinco datos breves. Ignacio aprobó la alternativa A el 1 de diciembre de 2026 junto con las correcciones de la crítica externa y P1–P6.

## Goals / Non-Goals

La conversión y la venta en tienda ocurren en una sola pantalla con el ramo y la clienta en la cabecera, filas subrayadas y opciones con check de tinta. Se reutilizan `convertOrder`, las validaciones de fecha, turno y anticipo, y el guardado idempotente del repositorio. No se modifica el modelo de pedidos, `product/shared`, el Worker ni el detalle de #165.

## Decisions

- **D1. Cabecera única y presupuesto.** El título nombra la acción con el ramo y la clienta cuando existe, acompañado de su foto de 64 × 64 px (`useImage` y respaldo `bouquetFor`), sin `Eyebrow`, `GoldRibbon` ni `GoldDrawing`. Solo se despliega una sección editable a la vez.
- **D2. Filas en el lugar e inocultabilidad.** Fecha y hora, Entrega, Turno (solo envío), Dirección (solo envío), Recibe y Tarjeta muestran su estado actual subrayado y despliegan sus controles en el lugar. Las opciones de modalidad, turno, zona y forma de pago usan `PaperRow plain` con check de tinta (P2).
- **D3. Plegado durante el anticipo.** Al abrir `Anticipo` para escribir el importe y elegir la forma de pago, los datos de entrega se pliegan en una sola fila resumen interactiva (`Entrega · …`) que permite volver a la entrega sin perder lo capturado, manteniendo la pantalla en 12 elementos o menos a 360 × 800.
- **D4. Anticipo, total y excepción sobre el fondo.** `OrderDepositFields` usa `OrderWrite` con `emphasis="amount"`, muestra `de <total>` sobre el fondo crema (P1) sin `AmountPanel` ni `softGold`, y omite líneas de ayuda. «Continuar sin anticipo» despliega su motivo en el lugar cuando no hay importe anotado.
- **D5. Saneamiento al guardar y guarda de escritura.** Al confirmar, los campos ocultos por elegir `recoleccion` (turno, zona, envío, domicilio, referencias y teléfono de destinatario) o por desactivar `Tarjeta` no se envían como datos residuales. La confirmación (`Confirmar pedido` o `Guardar venta`, P3) y ambas formas de Atrás quedan bloqueadas mientras `saving.current` esté activo; un fallo mantiene todos los datos escritos.

## Risks / Trade-offs

El plegado de entrega al abrir el anticipo oculta temporalmente los campos de domicilio, pero su fila resumen conserva fecha y modalidad visibles y los vuelve a abrir con un toque. El filtrado de campos inaplicables en `OrderWizard` evita conservar teléfonos o mensajes ocultos al cambiar de modalidad sin alterar `convertOrder` en el repositorio compartido.
