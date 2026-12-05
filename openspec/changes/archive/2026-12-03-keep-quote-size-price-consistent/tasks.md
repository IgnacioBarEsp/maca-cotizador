## 1. Línea base y contrato

- [x] 1.1 Documentar la línea base de `#180` (`3a30373`), los casos reproducidos (`0.5 × 1.3333` y `0.001 × 0.2`) y validar `openspec` estricto.

## 2. Implementación

- [x] 2.1 Actualizar `resizeDraft`, `repriceDraft`, `toggleSeasonPrices` y `openBouquetQuote` en `product/app/src/quote/repository.ts` con seguimiento racional exacto por objeto de línea, validación compartida de rango y formato exacto de hasta 7 decimales (manteniendo 3 en divisiones periódicas > 0.0005 para copiar al catálogo).
- [x] 2.2 Agregar `parseQuoteQuantity` y `stepQuantity` exacto con `Rational` en `product/app/src/catalog/format.ts`, conectar `Stepper` en `kit.tsx` y proteger cantidades inválidas pendientes en `QuoteFlow.tsx`.

## 3. Pruebas, revisión adversarial y cierre

- [x] 3.1 Cubrir en `repository.test.ts` y `format.test.ts` paridad exacta desde Catálogo y Cotizar, cantidades pequeñas (`0.0002`, `0.0000667`), pasos de `Stepper` exactos, cambios sucesivos y reapertura, preservación de líneas editadas/ajustes/precio manual y casos negativos en ambas rutas.
- [x] 3.2 Ejecutar revisión adversarial independiente con Codex CLI (`gpt-6.2-sol`), corregir hallazgos, redactar `E-027`, completar `readiness.json` y `residency-state-review.json`, validar todo y hacer commit.
