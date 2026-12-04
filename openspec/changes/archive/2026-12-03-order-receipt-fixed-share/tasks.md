## 1. Línea base y contrato

- [x] 1.1 Documentar la línea base de `#173` (`3a30373`), variante B aprobada el 2 de diciembre y validar `openspec` estricto.

## 2. Implementación

- [x] 2.1 Añadir variante `plain` a `AmountPanel` en `product/app/src/ui/kit.tsx` sin alterar `amountPanel` en otras pantallas ni `designContract.test.ts`.
- [x] 2.2 Actualizar `OrderReceiptScreen.tsx` con el diseño B: folio limpio, regalo dorado único, casilla opcional accesible desmarcada por defecto, pie fijo «Compartir» (`>= 48 px`) fuera del scroll, recuperación a comprobante sin foto ante URI vacía/fallida, tokens monotónicos ante toques rápidos y respaldo habilitado «Compartir texto».

## 3. Evidencia, revisión y cierre

- [x] 3.1 Actualizar pruebas en `OrdersComponents.test.ts` / `receipt.test.ts` y crear recorrido Edge (`test-order-receipt.mjs` a `360×800` y `320×560`).
- [x] 3.2 Ejecutar Gemma 4 (`--orden` y descarga inmediata), revisión adversarial de Codex CLI en ambas mitades, corregir hallazgos, redactar `E-031`, completar cierre SDD y hacer commit.
