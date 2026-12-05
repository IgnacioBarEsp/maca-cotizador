## Why

Elegir un tamaño dentro del cotizador redondea hoy cada cantidad a tres decimales antes de calcular, mientras abrir ese mismo tamaño desde Catálogo conserva hasta siete decimales exactos. En pruebas de línea base (`0.5 × 1.3333` con un insumo de `$480.00`), ambas rutas guardaron borradores con `34` centavos de diferencia (`0.66665` frente a `0.667`), y una cantidad positiva válida de catálogo (`0.001 × 0.2 = 0.0002`) falló al elegir el tamaño en el cotizador.

Issue de origen [#180](https://github.com/IgnacioBarEsp/maca-cotizador/issues/180).

## What Changes

- Conservar hasta siete decimales exactos al escalar cantidades en `resizeDraft` (`product/app/src/quote/repository.ts`) cuando el resultado es un decimal finito exacto dentro del diccionario de datos (`decimalPattern(7)`), manteniendo tres decimales cuando una edición manual posterior y una división no exacta dejan un decimal periódico.
- Mantener en memoria la base racional sin redondeo entre cambios sucesivos de tamaño para evitar deriva por redondeos intermedios, invalidando esa base en cuanto la florista edita manualmente las líneas y preservando ajustes adicionales, líneas agregadas, precio manual y cotizaciones enviadas congeladas.
- Admitir cantidades de cotización de hasta siete decimales en el editor (`parseQuoteQuantity` en `product/app/src/catalog/format.ts` y `QuoteFlow.tsx`) conforme al diccionario de cotizaciones.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-quoting` garantiza la paridad de cantidades representables e importes al centavo entre abrir un tamaño desde Catálogo y cambiar al mismo tamaño en el cotizador.

## Impact

Superficies declaradas de documentación e interfaz (`product/app/src/quote/repository.ts`, `product/app/src/catalog/format.ts`, `product/app/src/ui/QuoteFlow.tsx` y sus pruebas). Se reutilizan `Rational`, `storedNumbers`, `openBouquetQuote` y las reglas vigentes del diccionario en `product/shared` sin cambios en `product/shared`, Worker ni D1.

La evidencia se registrará en [E-027](../../../../docs/residencia/evidence/E-027-keep-quote-size-price-consistent.md). El retroceso consiste en revertir el cambio en `product/app` manteniendo intactos los registros almacenados y el Worker.
