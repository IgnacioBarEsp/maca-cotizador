# E-071 — Ramo, Envío y Total en el comprobante del pedido, P-15 A′

El 11 de diciembre de 2026 se programó P-15 A′ en la rama `nube/p15-comprobante-envio-codigo` ([change](../../../openspec/changes/show-receipt-shipping-breakdown/design.md)). En un envío con costo, el comprobante se lee como una suma: «Ramo · $800.00», «Envío · $150.00» y al final «Total» con $950.00, en la tarjeta, el PNG y el texto. Datos ficticios. Esta evidencia está abierta: faltan la crítica externa, las capturas y la revisión adversarial.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Elegido por delegación | P-15 A′ (orquestador) | Fila en la [galería](../ux/11-galeria.md#pantallas). |
| Una sola fuente | PASS por construcción | La tarjeta y `receiptText` usan `receiptBreakdownLines` de la proyección pública; el PNG es la captura de la tarjeta. |
| Lo que sale del teléfono | PASS en pruebas escritas | Solo el monto del ramo y el costo del envío, que paga la clienta. `receipt.test.ts` sigue buscando los centinelas de receta, costos y datos privados. |
| Anticipo, total, pagado y saldo | Sin cambio | El diff no toca `payments.ts`, `OrderWizard.tsx` ni `repository.ts`. |
| Estados | Pruebas escritas | Envío con costo, recolección, envío sin costo y cifras que no cuadran. |
| Pruebas de regresión | SKIP | Ver «Pruebas» abajo. |
| Revisión visual a 360 × 800, 320 × 560 y 200 % | SKIP | Sin navegador para la app en esta sesión; queda para el orquestador. |
| Crítica externa | SKIP | Codex sobre esta versión, antes de fusionar (orquestador). |
| Revisión adversarial | SKIP | Pendiente, desde un contexto limpio. |
| Rollback | Por construcción | Revertir el commit; no hay campos guardados nuevos. |

## Pruebas

Pendiente de correr: TypeScript, Vitest de la app, las pruebas de node de la app y OpenSpec estricto. Las pruebas nuevas están escritas para fallar sin el cambio (la lista de campos permitidos, la suma en el texto y la tarjeta), pero todavía no se comprobó que fallen.
