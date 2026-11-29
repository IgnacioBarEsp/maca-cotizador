## Context

El borrador ya guarda el desglose de sus referencias. Las fotos de catálogo viven en KV y sus enlaces en registros D1. El dispositivo conserva una copia cifrada de las fotos que toma.

## Goals / Non-Goals

Resolver tres deudas de #128 y registrar los gates de QA comprobables. Pedidos y las cuentas definitivas quedan fuera del cambio.

## Decisions

- Comparar los factores guardados en el borrador con los actuales de «Mis precios», en el mismo orden que usa el cálculo. Aplicar el cambio solo al tocar «Usar los precios de hoy». Conservar el precio escrito a mano.
- Mantener una animación de entrada por montaje y el mismo valor animado al cambiar el texto. La salida del teléfono parte de la opacidad y la posición actuales. En la web el aviso se quita de inmediato. Respetar la preferencia de movimiento reducido.
- Recordar los rechazos definitivos de fotos en el almacenamiento cifrado. Mostrar el aviso junto a la foto actual, con las acciones existentes para reemplazarla.

## Alcance diferido

La limpieza automática de fotos queda fuera del cambio y `debt-bd132967e1a2` sigue abierta. La revisión adversarial de #128 (B-01 y M-01) identificó riesgos para los borradores sin conexión y los respaldos de D1. [E-018](../../../../docs/residencia/evidence/E-018-pay-product-debt.md#decisión-de-la-revisión-adversarial)
