## Context

Según [E-017](../../../docs/residencia/evidence/E-017-build-orders.md), al entregar la florista busca el ramo, quién lo recibe, cuánto queda por cobrar y qué sigue. El nombre ayuda a identificarlo, pero cambiar solo la etiqueta deja las confirmaciones fuera del contexto. Ignacio eligió A el 1 de diciembre de 2026 con las correcciones registradas en #165.

## Goals / Non-Goals

El detalle conserva el pedido a la vista durante una acción y coloca su saldo sobre el fondo. Se reutilizan las escrituras de Pedidos y la foto privada del catálogo. El asistente de conversión, filtros, comprobante compartido y formatos de datos tienen sus contratos propios.

## Decisions

- **D1. Identidad y saldo.** El título sale del pedido guardado, con foto del modelo disponible y la clienta junto al folio. Si el modelo o su foto faltan se muestra el respaldo de Catálogo. El saldo y el pagado usan el cálculo de pagos existente.
- **D2. Acciones en el lugar.** Un modo controla el formulario abierto. Los controles conservan sus validaciones. Pago y acuerdo de cancelación eligen una fila con check. Las dos formas de Atrás cierran el formulario cuando puede cerrarse y esperan durante una escritura local.
- **D3. Entrega.** El formulario aparece junto al estado y mantiene a la vista la dirección cuando hay envío. Conserva los campos y las diferencias entre envío y recolección del evento actual.
- **D4. Movimientos y accesos.** El historial reúne alta, cambios de estado, entregas y pagos. Si excede cuatro movimientos muestra tres y permite desplegar los demás. La corrección, cancelación, receta, comprobante y agenda conservan su acceso.
- **D5. Visual.** Usar P1–P6, texto para la acción principal, la tipografía y el respaldo ya usados en el taller. El presupuesto y el contraste se cotejan en los estados aprobados a 360 × 800.

## Risks / Trade-offs

Una escritura iniciada conserva el formulario y no se duplica al volver. Un fallo mantiene sus entradas. Un cambio del catálogo afecta solo la presentación de la foto del ramo, y el relato económico sigue saliendo del pedido y pagos guardados. El despliegue consiste en publicar la app tras las verificaciones. Se revierte la app si falla alguna transición, acción o dato histórico.
