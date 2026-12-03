## Context

Al abrir un ramo con tamaño desde Catálogo (`openBouquetQuote`), `recipeLines` multiplica en `Rational` y formatea hasta 7 decimales (`decimalPattern(7)` en `dictionary.ts`). En cambio, `resizeDraft` multiplicaba la cantidad actual por la razón entre multiplicadores y redondeaba incondicionalmente a 3 decimales, introduciendo diferencias en centavos y ceros falsos en cantidades pequeñas válidas, además de acumular error en cambios encadenados.

## Goals / Non-Goals

- **Goals:**
  - Garantizar paridad al centavo y en cantidades representables entre abrir un tamaño directamente desde Catálogo y elegir el mismo tamaño dentro de `QuoteFlow`.
  - Conservar la base racional exacta en memoria durante cambios sucesivos de tamaño para evitar deriva de redondeo.
  - Preservar ediciones manuales de líneas, líneas agregadas, ajustes (`ajuste`), precio final manual y validaciones de cero/límite numérico sin alterar cotizaciones enviadas.
  - Permitir validar y editar cantidades de hasta 7 decimales en `QuoteFlow` mediante `parseQuoteQuantity`, sin modificar los 3 decimales de recetas de catálogo ni el protocolo de `product/shared`.
- **Non-Goals:**
  - No rediseñar `QuoteFlow`, Catálogo ni Ficha del ramo.
  - No recalcular ni mutar cotizaciones ya enviadas ni modificar formatos en `dictionary.ts`.

## Decisions

1. **Precision exacta de 7 decimales con respaldo de 3 para divisiones periódicas:** `formatScaledQuantity` compara la representación exacta a 7 decimales (`Rational.fromDecimal(exact7).compare(target) === 0`) antes de usar 7 decimales; si una edición manual previa seguida de una división (p. ej. `1 / 3` tras pasar de `Triple` a `Normal`) produce un decimal periódico no representable exactamente en 7 cifras, conserva 3 decimales (`0.333`) para mantener compatibilidad con `saveQuoteAsModel` y la prueba histórica de tres decimales.
2. **Registro en memoria por referencia del arreglo de líneas (`WeakMap`):** mantener un `WeakMap<readonly QuoteSnapshotLine[], readonly (Rational | null)[]>` en `repository.ts` evita contaminar registros persistidos con tipos no serializables (`BigInt`), preserva igualdad estructural en snapshots serializados y reinicia automáticamente la referencia base ante cualquier edición manual de `lines` o reapertura con `draftFromRecord`.
3. **Validador explícito `parseQuoteQuantity`:** agregar `parseQuoteQuantity` (hasta 7 decimales) junto a `parseQuantity` (3 decimales para recetas) en `format.ts` y conectarlo en `QuoteFlow.tsx` para alinear la edición en pantalla con `dictionary.ts` y `resizeDraft`.

## Risks / Trade-offs

- Tras guardar y reabrir (`draftFromRecord`) desde una cantidad periódica redondeada a 3 decimales (`0.333`), volver a otro tamaño se calcula desde el número guardado en disco; el caso está acotado y probado.
- **No-change dependency:** sin cambios de esquema, paquetes ni servicios externos; retroceso simple revirtiendo los tres archivos de `product/app`.
