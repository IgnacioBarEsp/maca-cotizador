# E-071 — Ramo, Envío y Total en el comprobante del pedido, P-15 A′

El 11 de diciembre de 2026 se programó P-15 A′ en la rama `nube/p15-comprobante-envio-codigo` ([change](../../../openspec/changes/show-receipt-shipping-breakdown/design.md)). En un envío con costo, el comprobante se lee como una suma: «Ramo · $800.00», «Envío · $150.00» y al final «Total» con $950.00, en la tarjeta, el PNG y el texto. Datos ficticios. Esta evidencia está abierta: faltan la crítica externa, las capturas y la revisión adversarial.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Elegido por delegación | P-15 A′ (orquestador) | Fila en la [galería](../ux/11-galeria.md#pantallas). |
| Una sola fuente | PASS por construcción | La tarjeta y `receiptText` usan `receiptBreakdownLines` de la proyección pública; el PNG es la captura de la tarjeta. |
| Lo que sale del teléfono | PASS | Solo el monto del ramo y el costo del envío, que paga la clienta. `receipt.test.ts` sigue buscando los centinelas de receta, costos y datos privados. |
| Anticipo, total, pagado y saldo | Sin cambio | El diff no toca `payments.ts`, `OrderWizard.tsx` ni `repository.ts`. |
| Estados | PASS | Envío con costo, recolección, envío sin costo y cifras que no cuadran. |
| Pruebas de regresión | PASS | App: 806 pruebas en 3 corridas seguidas y `npm test` completo (15 de node). Shared: 125. TypeScript sin errores en app y shared. Ver «Pruebas» abajo. |
| Revisión visual a 360 × 800, 320 × 560 y 200 % | SKIP | Sin navegador para la app en esta sesión; queda para el orquestador. |
| Crítica externa | SKIP | Codex sobre esta versión, antes de fusionar (orquestador). |
| Revisión adversarial | SKIP | Pendiente, desde un contexto limpio. |
| Rollback | Por construcción | Revertir el commit; no hay campos guardados nuevos. |

## Pruebas

- `npx tsc --noEmit` en `product/app` y `product/shared`: sin errores.
- `npm test` en `product/app`: Vitest 65 archivos y 806 pruebas, más 15 pruebas de node; 806 de nuevo en dos corridas más. `npm test` en `product/shared`: 125.
- Fallan sin el cambio: con `receipt.ts` y `OrderReceiptScreen.tsx` de `main` (450c8bd) y las pruebas nuevas, fallan 5 (la lista de campos permitidos, la suma en el texto, recolección y envío sin costo, cifras que no cuadran y la tarjeta). La de recolección falla porque `receiptBreakdownLines` no existe en `main`; las demás, por lo que miden.
- `npm run openspec:validate`: 20 de 20. `npm run project-os:check`: PASS.
- `npm run residency:state:check`: FAIL esperado. Pide un issue entero y `readiness.json`, que esperan al issue de P-15.
- `npm run sdd:ready:propose`: no corre aquí; consulta el issue por GraphQL, que esta sesión no tiene.
