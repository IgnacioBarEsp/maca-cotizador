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
2. Ante un problema de importes, guardar «Como en tu Excel» con el Worker v3. Ante pérdida de datos, suspender las escrituras de precios y recuperar el par en v3. Las operaciones pendientes de precios heredadas se revisan desde su propuesta, a partir del estado vigente.
3. Para volver al Worker anterior, mantener las escrituras detenidas, respaldar el par completo y proyectar únicamente `setting/global` a los cuatro campos anteriores. Verificar los factores propios y las bandejas antes de reabrir. Los snapshots enviados se conservan. Al volver a v3, restaurar los valores respaldados y conciliar las ediciones posteriores antes de reabrir.

## Pantalla y cotizaciones

- PASS · 3.1. `pricingPreview.test.ts` y `settingsRows.test.ts` verifican que cada opción muestre el mismo resultado que Cotizar ($416/$360), que Ajustes muestre el modo, que los adicionales se sumen aparte y que sin un ramo calculable se conserve el modo sin presentar importes de muestra. La persistencia local se comprueba con `catalog/repository.test.ts`, incluido el rechazo de un formulario abierto sobre precios anteriores.
- PASS · 3.2 en el diseño anterior. La hoja admite alta, edición, quitar una referencia secundaria y reasignar el precio completo. El contrato visual se ejecutó con una mutación que introduce un chip. Se probaron los cinco cruces hápticos con vibración y con la preferencia desactivada, sin redondear el porcentaje de partida.
- PASS · 3.3. App prueba la procedencia de modo guardada en la primera referencia y el aviso con factores iguales. Recalcular respeta los materiales de temporada, mantiene importe y motivo manuales y actualiza la sugerencia automática. «Hacer otra versión» captura el modo vigente. El Worker local rechaza reescribir las referencias de una enviada.
- PASS · App: 363 pruebas de Vitest y 9 de Node más typecheck. Server: 18 pruebas dirigidas de precios y cotizaciones más typecheck.

## Comparación con Excel

- PASS · 4.1. En la pestaña principal de una copia temporal de `COTIZADOR.xlsx` (SHA-256 de ingreso `0868CE560C57…`), se sustituyeron las entradas por el ramo de dos tallos del fixture y se dejaron en cero las demás cantidades y adicionales. Se recalcularon nueve archivos con LibreOffice 26.8.2.2 en modo headless. El libro fuente conservó su hash. La app se verificó mediante `openBouquetQuote` en la versión 0.4.0 de la rama, código de `3a6139d`.
- Método · Se leyó el costo de la celda N8 y cada referencia de N4, con su propio factor en Q28 y un recálculo por referencia. N4 conserva la operación original. Para la base del caso 3 se agregó a la copia una celda de prueba con `N8 + N8 × (Q28 − 1)`. Los resultados se compararon al centavo y se verificaron en `pricingPreview.test.ts`.

| Caso | Factores | Costo hoja / app | Referencias hoja | Referencias app | Diferencia por costo y referencia |
|---|---|---|---|---|---|
| 1. Factores de partida | 2.6 / 1.8 / 1.75 | $200.00 / $200.00 | $520.00 / $360.00 / $350.00 | $520.00 / $360.00 / $350.00 | $0.00 / $0.00 / $0.00 / $0.00 |
| 2. Niveles 100/90/60 | 2.6 / 2.34 / 1.56 | $200.00 / $200.00 | $520.00 / $468.00 / $312.00 | $520.00 / $468.00 / $312.00 | $0.00 / $0.00 / $0.00 / $0.00 |
| 3. Completo con costo más margen | 2.5 / 2.34 / 1.56 | $200.00 / $200.00 | $500.00 / $468.00 / $312.00 | $500.00 / $468.00 / $312.00 | $0.00 / $0.00 / $0.00 / $0.00 |

- WARN · La pestaña principal conserva una relación entre sus tres columnas originales: la base suma las otras dos. Por eso tres factores independientes no se pueden ajustar a la vez en esas columnas. En un diagnóstico adicional con el mismo ramo ficticio, se fijaron la base en ×2.6 y una referencia en ×1.8. La columna acoplada dio $160.00 frente a $350.00 con el factor independiente ×1.75. La comparación por referencia usa la fórmula original con el factor equivalente, y el diagnóstico conserva la diferencia sin modificar el libro fuente.
- WARN · El runtime de hojas avisó que cargó WebAssembly por ArrayBuffer tras detectar un tipo de contenido distinto de `application/wasm`. Los valores de la tabla se leyeron después del recálculo en LibreOffice.
- La tabla y la interpretación quedaron en el [capítulo VI de la tesis](../tesis/capitulo-6-resultados.md#comparación-del-cálculo-con-la-hoja-del-taller).

## Documentación de producto

- PASS · 4.2. Los campos, tipos, obligación, datos personales y validaciones del par de precios y de las referencias están en el [diccionario](../10-data-model.md). D-012 y D-035 recogen los modos y el cambio de protocolo en las [decisiones del producto](../03-decisions.md). Los [criterios de aceptación](../11-acceptance-criteria.md), el [contrato visual](../ux/07-contrato-visual.md) y la [nota de versión](../nota-version-121.md) describen lo que se ve y cómo volver al cálculo de antes. Se verificaron enlaces nuevos y la ruta en dos saltos desde el [README raíz](../../../README.md) por el [índice de residencia](../README.md).

## Edge a 360 px · evidencia del diseño anterior

- PASS · Parte web de 4.3. Se exportó la app web local y se ejecutaron sus componentes en Edge 158.0.4370.45, con viewport 360 × 800, un catálogo ficticio y un almacén local sin llamadas a QA. Se verificaron el nombre y el efecto de las opciones, el cambio por teclado, descartar, agregar y marcar una promoción, elegir el precio completo, guardar como pendiente, lectura sin cuenta y recuperación tras un error simulado. La inspección frente a las pantallas 2 y 3 del prototipo v4 comprobó orden, jerarquía y ausencia de texto recortado al ancho probado.
- Revisión de controles · La inspección de las capturas permitió identificar el efecto de editar el número subrayado, comparar los modos, agregar un precio, usar un nombre sugerido, sumar o restar cinco puntos y marcar una promoción. La prueba del recién llegado independiente y la evidencia en S21 quedan abiertas en 4.3.
- WARN · Metro informó que `FORCE_COLOR` prevalecía sobre `NO_COLOR`. El bundle se generó y el recorrido de Edge terminó sin excepciones de página.

| Vista | Captura |
|---|---|
| Ajustes y modo activo | [Edge · portada](E-020/edge-01-ajustes.png) |
| Precios y descuentos con los dos resultados | [Edge · pantalla 2](E-020/edge-02-forma-de-calcular.png) |
| Hoja de alta y pérdida visible | [Edge · pantalla 3](E-020/edge-03-agregar-precio.png) |

## Validación automática

Se ejecutaron `npm test` y `npm run typecheck` en cada paquete de producto. El Worker se probó en Miniflare.

| Paquete | Archivos Vitest | Pruebas Vitest | Pruebas Node | Typecheck |
|---|---:|---:|---:|---|
| Shared | 10 | 97 | — | PASS |
| Server | 14 | 119 | — | PASS |
| App | 41 | 370 | 9 | PASS |

- PASS · `npm run openspec:validate`, 18 válidos y 0 fallidos.
- Pendiente · La parte automática de 4.4 pasó. La revisión adversarial independiente y su cierre mantienen abierta la casilla.
- Pendiente · Capturas y revisión física en Galaxy S21, despliegue de QA del Worker y archivo (4.5).

## Correcciones de la revisión adversarial (parte A)

- PASS · B-04 en el diseño anterior. `SettingsScreen.tsx` explica en «Forma de calcular» el efecto de pasar a «Porcentajes corregidos»: con ramo calculable muestra los importes del ejemplo (80 % y el segundo precio); sin ramo muestra la diferencia por factores (× 1.8 pasa a × 2.08 en 80 %) y el paso para volver («Como en tu Excel» → «Guardar precios»). Commit `7a75ca6`.
- PASS · M-01. `PriceEditor.tsx` y `pricingPreview.ts` nombran la fila que queda fuera de rango al cambiar la base (`invalidPricingPriceNames`) y muestran un error accesible con el nombre. `pricingPreview.test.ts` cubre cero cuantizado y desborde. Commit `6e5bdbe`.
- PASS · M-03. `pricingPreview.ts` agrega `quoteStaleNotice` y `QuoteFlow.tsx` muestra aviso combinado cuando coinciden cambio de modo y cambios de catálogo, con conteo de líneas. `pricingPreview.test.ts` cubre el caso combinado. Commit `ce73957`.
- PASS · M-05. `SettingsScreen.tsx` incluye ganancia o pérdida en `accessibilityLabel` de cada fila editable mediante `priceGainLabel`; `pricingPreview.test.ts` lo cubre. Commit `eef3ab4`.
- PASS · m-01. `labels.ts` y `pricingPreview.ts` reservan el prefijo «Al» para etiquetas que son porcentaje completo; nombres libres como «14 de febrero» no lo reciben. `pricingPreview.test.ts` lo cubre. Commit `1831bde`.
- PASS · m-02. `PriceEditor.tsx` indica «Se usará en Fechas especiales» en el toggle de promoción; `SettingsScreen.tsx` muestra el moño y la misma aclaración en filas no editables. Sin implementar #135. Commit `e45c778`.
- PASS · m-04. `kit.tsx` acepta `ref` y `onKeyDown` en `Tap`; `SettingsScreen.tsx` mueve foco/selección con flechas en el radiogrupo de «Forma de calcular» usando `moveRadioIndex`. `settingsRows.test.ts` cubre la navegación. Commit `607aa39`.

Validación ejecutada en `product/app`: `npm test` 370 Vitest + 9 Node = 379 pruebas, `npm run typecheck` PASS.


## Correcciones de la revisión adversarial (parte B)

- PASS · B-01, B-02 y m-03. Edge monta el árbol real de la app con un catálogo ficticio. Se editó «Al 80 %», se recibió otra revisión con × 1.65 y promoción, y se comprobó el rechazo antes de guardar. El borrador sobrevivió al bloqueo y al cambio de pestaña. Durante el bloqueo, los campos quedaron fuera del árbol accesible. El par remoto y el moño se conservaron.
- PASS · B-03. La prueba del Worker restaura una época con una operación pendiente, una fallida y una en conflicto. Cada propuesta reaparece con su ID y el par canónico restaurado. La siguiente sincronización conserva las propuestas disponibles sin repetirlas.
- PASS · M-02. `node --test test/pricing-transition.mjs` en Server ejecuta motor y Worker anteriores de `cb76c4b` y motor y Worker v3 sobre D1 persistido. La bandeja se cierra y reabre con los dos adaptadores IndexedDB. Se pierde el ACK de una escritura real en v1, el motor anterior envía un lote v2 con pedido y pago, ambos cortes rechazan el protocolo incompatible y v3 recupera los IDs originales. El simulador somete pares de precios concurrentes a fallas de red. El ensayo de reversión proyecta los ajustes como nueva revisión para un cursor que ya avanzó y comprueba la vuelta a v3.
- PASS · M-04. El contrato falla con mutaciones de color con alfa, divisores sin guarda, dorado adicional, tarjetas, campos con borde, ayuda, hojas y alta con relleno. En Edge 158.0.4370.45, las dos opciones ocupan dos líneas cada una a 360 px con texto al 100 %, 150 % y 200 %.
- PASS · M-06 y M-07. Los pasos −/+ usaron pulsación instantánea hasta su retiro en v3.1. El [ensayo de rutas en Edge](../../../product/app/scripts/test-settings-routes.mjs) abre Cuenta desde la marca, recorre Atrás desde cotización a ficha y de las raíces a Cotizar, entra a un pedido por su ID y comprueba el límite de diez desde los controles, incluyendo reutilizar la décima plaza. Usa el adaptador de prueba del botón Atrás y del aviso de pedido.
- PASS · Parte A y v3.1. El cálculo y la identificación de filas inválidas usan los dos modos de validación. Los nombres porcentuales comparten un solo patrón. La edición en línea sustituye la hoja y sus ayudas. Las flechas cambian selección y foco sin perder el acceso con Espacio. Se verificaron × 1.8, $360 y «ganas $160» por defecto, × 2.08, $416 y «ganas $216» al elegir «Porcentajes corregidos», y la vista previa inmediata de una fila nueva. #135 conserva el diseño del control de promoción.
- PASS · Auditoría web A-1 a A-4. Sobre crema, el subrayado gris mide 3.14:1, el dorado 5.73:1 y el valor de ejemplo 3.45:1. Solo nombre y factor reciben el color tenue. En Edge se midieron objetivos de 156 × 48 px para el nombre, 60 × 48 px para el factor secundario y 100 × 48 px para el principal. «Agregar precio» tiene nombre accesible. La fila vacía se retira al dejarla. El gesto, la pulsación larga y el teclado revelan «Quitar» y se probó «Deshacer».
- PASS · Punto 5. La spec exige que la pantalla principal se entienda con su cuenta y sus valores editables. Los datos históricos aparecen en «Forma de calcular».
- PASS · Suites completas y typecheck. Shared 97, Server 120 y App 382 Vitest + 9 Node. El ensayo D4/D8 pasó aparte. OpenSpec estricto registró 18 válidos y 0 fallidos.
- WARN · Metro informó que `FORCE_COLOR` prevalecía sobre `NO_COLOR`. La exportación local y los recorridos de Edge terminaron.
- SKIP · La comparación de Edge usa capturas locales del prototipo privado con datos ficticios. Quedan pendientes la prueba con una persona que vea el diseño por primera vez, la comprobación de M-05 con TalkBack y la evidencia en Galaxy S21. La validación física de los dos teléfonos queda para el piloto.
