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
2. **Registro en memoria por línea (`WeakMap`).** Cada línea conserva su cantidad base exacta mientras sigue en edición. Modificar una línea reinicia su propia base y las otras conservan la suya. Al reabrir se usa la cantidad guardada. El formato persistido se conserva.
3. **Validador explícito `parseQuoteQuantity`:** agregar `parseQuoteQuantity` (hasta 7 decimales) junto a `parseQuantity` (3 decimales para recetas) en `format.ts` y conectarlo en `QuoteFlow.tsx` para alinear la edición en pantalla con `dictionary.ts` y `resizeDraft`.
4. **Foco del editor en web.** Los paneles con `display: none` ya quedan fuera del árbol accesible. La confirmación conserva el editor visible y usa `inert` para impedir que su contenido reciba foco. El recorrido verifica el retorno de foco y mide el subrayado cuando el dato de `onLayout` llega al editor, con la tolerancia existente de tres píxeles.
5. **Entrada desde Catálogo.** La ficha del ramo pasa a la cotización el mismo identificador de variante que usa al mostrar el precio. «Normal» pasa la receta base. La elección de clienta o de ramo desde Cotizar conserva su comportamiento.

## Risks / Trade-offs

- Tras guardar y reabrir (`draftFromRecord`) desde una cantidad periódica redondeada a 3 decimales (`0.333`), volver a otro tamaño se calcula desde el número guardado en disco; el caso está acotado y probado.
- **No-change dependency:** sin cambios de esquema, paquetes ni servicios externos; retroceso simple revirtiendo los tres archivos de `product/app`.
