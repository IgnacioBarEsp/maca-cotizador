# Tareas de refresh-quote-entry-checks (#249)

## 1. Implementación

- [x] 1.1 Registrar la línea base y el delta de `product-experience` a partir de `HomeScreen.tsx`.
- [x] 1.2 Corregir la ruta de la foto en seis recorridos, con la línea de `test-quote-entry` idéntica a la del PR #248, y la de `test-quote-editor`.
- [x] 1.3 Poner al día las esperas listadas en el [diseño](design.md#decisions).
- [x] 1.4 Corregir la fecha de un pago pendiente con `formatShopDate` y su prueba de regresión.
- [x] 1.5 Medir los campos de la ficha de la clienta y dejar su alto como fallo conocido de #250.
- [x] 1.6 Acelerar la prueba de `designContract.test.ts` que se agotaba.

## 2. Evidencia

- [x] 2.1 Correr en Edge los siete recorridos tocados ([diseño](design.md#evidencia-local)).
- [x] 2.2 Correr Vitest y OpenSpec estricto.
- [x] 2.3 Revisión adversarial desde un contexto limpio, con el Major y los 5 Minor corregidos ([diseño](design.md#revisión-adversarial)).
- [x] 2.4 Ensayar el rollback, completar [E-055](../../../../docs/residencia/evidence/E-055-quote-entry-checks-archive.md) y revisar las guías de residencia.
