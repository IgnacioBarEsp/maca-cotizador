# Tareas de show-receipt-shipping-breakdown (P-15)

## 1. Implementación

- [x] 1.1 Agregar `items` y `shipping` a la proyección pública del comprobante, solo en un envío con costo que cuadra con el total.
- [x] 1.2 Mostrar «Ramo» y «Envío» antes del «Total» en la tarjeta (y por lo tanto en el PNG) y en el texto compartido.
- [x] 1.3 Pruebas que fallan sin el cambio: texto, proyección y tarjeta, con y sin envío con costo.

## 2. Evidencia

- [x] 2.1 TypeScript, Vitest y las pruebas de node de la app; OpenSpec estricto. Corrida vigente sobre `ea07e93`: 821 pruebas en 3 corridas ([E-071](../../../../docs/residencia/evidence/E-071-receipt-shipping-breakdown-p15.md#pruebas)).
- [x] 2.2 Crítica externa de Codex sobre `1fded85a`: 0 Blocker, 0 Major, 4 Minor y 1 Question; corregidos ([E-071](../../../../docs/residencia/evidence/E-071-receipt-shipping-breakdown-p15.md)). Gana A′.
- [x] 2.3 Capturas de Edge a 360 × 800, 320 × 560 y 200 % con datos ficticios.
- [x] 2.4 Revisión adversarial de código y diseño desde un contexto limpio: 0 Blocker, 0 Major, 5 Minor, 3 Question; Minor 1 a 4 corregidos en `ea07e93` y los docs ([E-071](../../../../docs/residencia/evidence/E-071-receipt-shipping-breakdown-p15.md#revisión-adversarial)).
- [x] 2.5 Issue [#281](https://github.com/IgnacioBarEsp/maca-cotizador/issues/281) en la propuesta, la revisión de residencia y `readiness.json`. El gate de propuesta no corre en la nube (GraphQL); el issue se leyó por la API REST.
- [x] 2.6 Con las capturas, marcar en `readiness.json` la revisión visual, la de tamaños y la comparación con la galería, y agregar un envío con costo a `test-order-receipt.mjs` (Minor 5).

## 3. Archivo

- [x] 3.1 Gate de archivo (16 PASS antes de marcar esta tarea) y archivo con el OpenSpec local.
