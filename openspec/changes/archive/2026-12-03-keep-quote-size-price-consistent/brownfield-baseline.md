# Línea base de Mantener el mismo precio al cambiar de tamaño

El corte parte de `3a30373` (`origin/main`), con `#164` cerrado (DoR 13/13 en `#180`).

- `product/shared/src/domain/catalog.ts` (`recipeLines`) calcula cantidades escaladas con `toFixed(7)` recortado y `dictionary.ts` admite hasta `7` decimales en `quote.lines[].qty`.
- `product/app/src/quote/repository.ts` (`resizeDraft`) redondea cada cantidad a `3` decimales (`toFixed(3)`), provocando `34` centavos de diferencia frente a `openBouquetQuote(..., variant.id)` en `0.5 × 1.3333` (`0.667` contra `0.66665`) y rechazando `0.001 × 0.2 = 0.0002` como cero.
- `product/app/src/ui/QuoteFlow.tsx` valida las cantidades editadas en líneas de cotización con `parseQuantity` (`3` decimales) en lugar de admitir hasta `7` decimales como el diccionario de `quote`.
- Las pruebas base del corte pasan 477 Vitest + 9 Node en App y 107 en Shared. [Evidencia E-027](../../../../docs/residencia/evidence/E-027-keep-quote-size-price-consistent.md).
