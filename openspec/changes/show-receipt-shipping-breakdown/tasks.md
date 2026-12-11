# Tareas de show-receipt-shipping-breakdown (P-15)

## 1. Implementación

- [x] 1.1 Agregar `items` y `shipping` a la proyección pública del comprobante, solo en un envío con costo que cuadra con el total.
- [x] 1.2 Mostrar «Ramo» y «Envío» antes del «Total» en la tarjeta (y por lo tanto en el PNG) y en el texto compartido.
- [x] 1.3 Pruebas que fallan sin el cambio: texto, proyección y tarjeta, con y sin envío con costo.

## 2. Evidencia

- [ ] 2.1 TypeScript, Vitest y las pruebas de node de la app; OpenSpec estricto ([E-071](../../../docs/residencia/evidence/E-071-receipt-shipping-breakdown-p15.md)).
- [ ] 2.2 Crítica externa de Codex sobre esta versión (orquestador).
- [ ] 2.3 Capturas de Edge a 360 × 800, 320 × 560 y 200 % con datos ficticios.
- [ ] 2.4 Revisión adversarial de código y diseño desde un contexto limpio.
- [ ] 2.5 Issue de P-15, gate de propuesta y readiness completo.

## 3. Archivo

- [ ] 3.1 Gate de archivo y archivo con el OpenSpec local.
