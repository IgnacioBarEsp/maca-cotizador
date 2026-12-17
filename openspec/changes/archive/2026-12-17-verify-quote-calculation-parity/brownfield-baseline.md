# Punto de partida

Corte 3380e3d1 del 17 de diciembre de 2026, antes de #434. En product/shared, TypeScript 5.9.3 sin errores y Vitest 4.1.12 con 337 pruebas en 28 archivos. OpenSpec 1.6.0 validó 43 elementos. El doctor registró 15 PASS, un WARN por sincronización GitHub sin ejecutar y 13 SKIP de perfiles inactivos, MCP e índices. El control de residencia sin selector encontró 22 cambios activos. Usar el nombre de este cambio.

- [pricing](../../../../product/shared/src/domain/pricing.ts) separa el costo con y sin factor y redondea al persistir. [quote](../../../../product/shared/src/domain/quote.ts) materializa las líneas y verifica las cifras.
- [dictionary](../../../../product/shared/src/domain/dictionary.ts) requiere precio entero a partir de cero. [order](../../../../product/shared/src/domain/order.ts) proyecta una instantánea, sin seleccionar alternativas.
- [Pruebas anteriores](../../../../product/shared/test/quote.test.ts) y [spec activa](../../../specs/product-quoting/spec.md). El motivo para precio bajo es opcional en el código de este corte y obligatorio en parte de la spec activa. El caso de paridad no resuelve ese desfase ni modifica la política.

La única ruta de implementación prevista es product/shared/test/quote-parity.test.ts. No toca los archivos de #416 ni las seis guías y no incorpora datos del taller.
