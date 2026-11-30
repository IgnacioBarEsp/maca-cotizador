# E-020 — Precios y descuentos (#121)

## Alcance comprobado

- PASS · 1.1. El gate de [#121](https://github.com/IgnacioBarEsp/maca-cotizador/issues/121) obtuvo 13 PASS y 0 FAIL en la fase de propuesta. Confirmó el item del proyecto Residencia MACA 2026, la dependencia #126 cerrada y las cuatro superficies. La línea base de implementación es [f5e2a62](https://github.com/IgnacioBarEsp/maca-cotizador/commit/f5e2a62), que incorpora la revisión de Claude y la decisión sobre el ejemplo de cada modo.

## Línea base

`npm test` en los paquetes de producto al iniciar la implementación.

| Paquete | Archivos Vitest | Pruebas Vitest | Pruebas Node | Resultado |
|---|---:|---:|---:|---|
| Shared | 9 | 93 | — | PASS |
| Server | 13 | 115 | — | PASS |
| App | 40 | 346 | 9 | PASS |

- WARN · El primer arranque de Server no encontró Vitest. `npm ci --no-audit --no-fund` restauró las dependencias fijadas y npm mencionó scripts de instalación de esbuild y workerd fuera de su lista explícita. La suite se ejecutó con las versiones fijadas sin cambiar manifiestos.
- Fixture · Ramo ficticio de dos tallos, paquete de $300 con tres unidades. Costo exacto $200. Con la base × 2.6, el completo cuesta $520. Con porcentaje 80 y factor propio × 1.8, las referencias son $416 y $360 respectivamente.

## Preparación y cálculo compartido

- PASS · 1.2. `workshop-pricing.test.ts` verifica la semilla 100/80/75, nombres libres, coma decimal, extremos de proporción, 1.11105 → 1.1111, retorno a la base inicial, base única, 11 precios, IDs repetidos, marca inválida y rechazo de cero cuantizado o desborde. Las suites existentes verifican adicionales a su propio precio y redondeo al centavo.
- PASS · 1.3. `catalog/repository.test.ts` verifica lectura repetible, ninguna operación al leer, el guardado conjunto de la lista y el modo, y la conservación del factor previo al cambiar de forma de calcular. Catálogo y Cotizar reciben el resolvedor de factores efectivos desde el mismo catálogo cargado.
- PASS · Shared: 97 pruebas. App: 346 de Vitest y 9 de Node. Ambos paquetes pasaron `npm run typecheck`.

## Persistencia, contrato y transición

- PASS · 2.1. `server/test/pricing.test.ts` comprueba escrituras locales antes de la red, cadena propia, ACK perdido, convergencia entre dos clientes enlazados de prueba, edición simultánea y conservación de la propuesta perdedora. Rechaza lista o modo por separado y conserva el par al guardar vigencia y anticipo. Los adaptadores SQLite e IndexedDB conservan ambos campos y el ID de la captura al recrear el almacén.
- PASS · 2.2. El Worker local responde 426 antes de entregar o aplicar datos a v1/v2. La app v3 conserva el outbox si el Worker remoto rechaza su sobre. En pruebas, el Worker v3 reconoce un ID heredado aplicado y deja uno pendiente como conflicto recuperable. Se verificaron pedidos y cotizaciones sobre v3.
- PASS · 2.3. Miniflare abortó un lote de D1 en mitad de la escritura y el reintento conservó el mismo ID. Se ensayó sobre datos ficticios la proyección de ajustes a cuatro campos y la restauración del par respaldado. El ensayo SQLite usa el adaptador sobre Node y el ensayo IndexedDB usa `fake-indexeddb`. No se copiaron registros privados ni se modificaron las reglas de retención.
- PASS · Server: cuatro suites dirigidas, 38 pruebas y typecheck. App: 348 de Vitest, 9 de Node y typecheck. Shared: 97 pruebas y typecheck.

### Corte y recuperación en QA

La ventana aprobada en [f5e2a62](https://github.com/IgnacioBarEsp/maca-cotizador/commit/f5e2a62) es una sesión de QA para activar primero el Worker v3 y actualizar después la app del S21. La ventana de los teléfonos de MACA corresponde al piloto.

1. Registrar versión del Worker y de la app, revisar bandejas y respaldar en privado los ajustes y las capturas pendientes. Verificar el mínimo 3 y la recepción de pedidos y cotizaciones con datos de QA.
2. Ante un problema de importes, guardar «Porcentajes de antes» con el Worker v3. Ante pérdida de datos, suspender las escrituras de precios y recuperar el par en v3. Las operaciones pendientes de precios heredadas se revisan desde su propuesta, a partir del estado vigente.
3. Para volver al Worker anterior, mantener las escrituras detenidas, respaldar el par completo y proyectar únicamente `setting/global` a los cuatro campos anteriores. Verificar los factores propios y las bandejas antes de reabrir. Los snapshots enviados se conservan. Al volver a v3, restaurar los valores respaldados y conciliar las ediciones posteriores antes de reabrir.

## Pantalla y cotizaciones

- PASS · 3.1. `pricingPreview.test.ts` y `settingsRows.test.ts` verifican que cada opción muestre el mismo resultado que Cotizar ($416/$360), que Ajustes muestre el modo, que los adicionales se sumen aparte y que sin un ramo calculable se conserve el modo sin presentar importes de muestra. La persistencia local se comprueba con `catalog/repository.test.ts`, incluido el rechazo de un formulario abierto sobre precios anteriores.
- PASS · 3.2. La hoja admite alta, edición, quitar una referencia secundaria y reasignar el precio completo. El contrato visual se ejecutó con una mutación que introduce un chip. Se probaron los cinco cruces hápticos con vibración y con la preferencia desactivada, sin redondear el porcentaje de partida.
- PASS · 3.3. App prueba la procedencia de modo guardada en la primera referencia y el aviso con factores iguales. Recalcular respeta los materiales de temporada, mantiene importe y motivo manuales y actualiza la sugerencia automática. «Hacer otra versión» captura el modo vigente. El Worker local rechaza reescribir las referencias de una enviada.
- PASS · App: 363 pruebas de Vitest y 9 de Node más typecheck. Server: 18 pruebas dirigidas de precios y cotizaciones más typecheck.
