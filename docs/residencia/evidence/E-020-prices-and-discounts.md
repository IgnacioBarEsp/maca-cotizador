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

- PASS · 1.2. `workshop-pricing.test.ts` verifica las etiquetas heredadas 100/80/75 como entrada, nombres libres, coma decimal, extremos de proporción, 1.11105 → 1.1111, retorno a la base inicial, base única, 11 precios, IDs repetidos, marca inválida y rechazo de cero cuantizado o desborde. Las suites existentes verifican adicionales a su propio precio y redondeo al centavo.
- PASS · 1.3. `catalog/repository.test.ts` verifica lectura repetible, ninguna operación al leer, el guardado conjunto de la lista y el modo, y la lectura con factores independientes de un par v3 histórico. Catálogo y Cotizar reciben los mismos factores propios.
- PASS · Shared: 97 pruebas. App: 346 de Vitest y 9 de Node. Ambos paquetes pasaron `npm run typecheck`.

## Persistencia, contrato y transición

- PASS · 2.1. `server/test/pricing.test.ts` comprueba escrituras locales antes de la red, cadena propia, ACK perdido, convergencia entre dos clientes enlazados de prueba, edición simultánea y conservación de la propuesta perdedora. Rechaza lista o modo por separado y conserva el par al guardar vigencia y anticipo. Los adaptadores SQLite e IndexedDB conservan ambos campos y el ID de la captura al recrear el almacén.
- PASS · 2.2. El Worker local responde 426 antes de entregar o aplicar datos a v1/v2. La app v3 conserva el outbox si el Worker remoto rechaza su sobre. En pruebas, el Worker v3 reconoce un ID heredado aplicado y deja uno pendiente como conflicto recuperable. Se verificaron pedidos y cotizaciones sobre v3.
- PASS · 2.3. Miniflare abortó un lote de D1 en mitad de la escritura y el reintento conservó el mismo ID. Se ensayó sobre datos ficticios la proyección de ajustes a cuatro campos y la restauración del par respaldado. El ensayo SQLite usa el adaptador sobre Node y el ensayo IndexedDB usa `fake-indexeddb`. No se copiaron registros privados ni se modificaron las reglas de retención.
- PASS · Server: cuatro suites dirigidas, 38 pruebas y typecheck. App: 348 de Vitest, 9 de Node y typecheck. Shared: 97 pruebas y typecheck.

### Corte y recuperación en QA

La ventana aprobada en [f5e2a62](https://github.com/IgnacioBarEsp/maca-cotizador/commit/f5e2a62) es una sesión de QA para activar primero el Worker v3 y actualizar después la app del S21. La ventana de los teléfonos de MACA corresponde al piloto.

1. Registrar versión del Worker y de la app, revisar bandejas y respaldar en privado los ajustes y las capturas pendientes. Verificar el mínimo 3 y la recepción de pedidos y cotizaciones con datos de QA.
2. Ante un problema de importes, cotejar los factores guardados con la hoja y la versión de la app. Ante pérdida de datos, suspender las escrituras de precios y recuperar el par en v3. Las operaciones pendientes de precios heredadas se revisan desde su propuesta, a partir del estado vigente.
3. Para volver al Worker anterior, mantener las escrituras detenidas, respaldar el par completo y proyectar únicamente `setting/global` a los cuatro campos anteriores. Verificar los factores propios y las bandejas antes de reabrir. Los snapshots enviados se conservan. Al volver a v3, restaurar los valores respaldados y conciliar las ediciones posteriores antes de reabrir.

## Pantalla y cotizaciones

- PASS · 3.1. `pricingPreview.test.ts` y `settingsRows.test.ts` verifican el costo del ramo y «Al 69 %» a $360 tanto en E1 como al cotizar. La segunda referencia conserva $350 y muestra «Al 67 %». Los adicionales conservan su precio. Sin ramo calculable, el lector omite el ejemplo inventado. La prueba de Edge comprueba el rechazo de un borrador iniciado sobre precios anteriores.
- PASS · 3.2. Edge prueba alta, edición y selección, arrastre y teclado de la regla, eliminación y deshacer. La prueba del contrato visual incluye mutaciones del color efectivo. La vibración física queda para el S21.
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
- La tabla y la interpretación quedaron en el [capítulo VI de la tesis](../tesis/capitulo-6-resultados.md#62-comparación-del-cálculo-con-la-hoja-del-taller).

## Documentación de producto

- PASS · 4.2. Los campos, tipos, obligación, datos personales y validaciones del par de precios y de las referencias están en el [diccionario](../10-data-model.md). D-012 y D-035 recogen los modos y el cambio de protocolo en las [decisiones del producto](../03-decisions.md). Los [criterios de aceptación](../11-acceptance-criteria.md), el [contrato visual](../ux/07-contrato-visual.md) y la [nota de versión](../nota-version-121.md) describen la tabla E1, los factores independientes y la recuperación técnica. Se verificaron enlaces nuevos y la ruta en dos saltos desde el [README raíz](../../../README.md) por el [índice de residencia](../README.md).

## Reverificación independiente de 71a4f53

La corrección técnica está en el commit `dfa2a96`. La revisión de código se cotejó con la auditoría E1 de abajo.

- PASS · B-03, N-01 y N-02. El Worker v3 consulta recibos de precios por dispositivo y época a través de un parámetro opcional de pull. El motor distingue un ACK perdido cuyo recibo sigue en el respaldo de una operación sin recibo. La recuperación vuelve a mostrar únicamente la propuesta sin recibo. Una respuesta real `bad_fields:factors:par` conserva el identificador, el parche y el motivo en la bandeja de fallos. Cuenta permite revisar la propuesta con los precios guardados.
- PASS · N-03. Renombrar o ajustar una fila deja intactos los porcentajes existentes. Un fixture de cuatro campos con «0.001 %» conserva su porcentaje inicializado al editar la fila de 75 %. El lector usa factores independientes y conserva la configuración almacenada hasta un guardado explícito.
- PASS · M-02. El ensayo con motor y Worker anteriores de `cb76c4b`, Worker v3, D1 persistido e IndexedDB conserva los IDs. El Worker anterior rechaza el sobre v3 y acepta una edición antigua real durante la reversión. Al volver a v3 con un cursor anterior, esa edición es canónica y la escritura v3 no reconocida queda para revisar.
- PASS · M-04 y N-06. Las mutaciones del contrato inspeccionan los estilos de elementos de interfaz en reposo y selección. Fallan si se agrega un fondo en el estilo en línea del «+», si el dorado se aplica fuera de la selección o si se reintroducen tarjeta, cuenta, eyebrow o instrucciones.
- PASS · M-05 web, m-02, N-04 y N-08. El ensayo montado de Edge comprueba el nombre accesible de la ganancia y el moño identificado. Abrir Cuenta desde Catálogo conserva el borrador. El bloqueo oculta los campos, el nombre y el importe, y quita el foco del árbol privado.
- PASS · N-07. El contrato común aplica dos páginas con el mismo opId y comprueba que la segunda reemplaza el conflicto en memoria, IndexedDB y SQLite.

## Edge E1 anterior a v3.12 a 360 × 800

Se montaron las rutas de la app con un catálogo ficticio, el ramo de $200 y Edge 158.0.4370.45. La foto y el costo dan contexto a tres precios. La base está al principio. En «Al 80 %», «costo × 1.80» muestra venta de $360 y ganancia de $160. Un paso por flecha lo lleva a $370 y $170. También se comprobó arrastre, cambio de fila, pulsación larga, deslizamiento, quitar y deshacer, foco de la fila vacía y límite de diez.

| Comprobación | Resultado | Evidencia |
|---|---|---|
| Vista inicial y selección | PASS | [Reposo](E-020/edge-e1-reposo.png) · [Al 80 % seleccionado](E-020/edge-e1-seleccion.png) |
| Prueba en frío · reposo | FALLA, aceptado por Ignacio el 30 de noviembre | Entendió que ajusta los niveles del taller y que «+» agrega un precio. El juez esperaba que identificara el ejemplo del ramo. Ignacio eligió E1 como tabla de precios del taller. [Registro](E-020/edge-e1-reposo.png.frio.json) |
| Primer vistazo · reposo | PASA | Vio foto → tres filas con números a la derecha → navegación. No vio «+» entre las primeras zonas. La regla anterior rechazaba la lectura cuando la columna quedaba sin clasificar. El registro conserva ese resultado. [Registro](E-020/edge-e1-reposo.png.frio.json) |
| Prueba en frío · selección | FALLA, aceptado por Ignacio el 30 de noviembre | Identificó que la barra ajusta el multiplicador, pero lo interpretó como un ajuste general. Ignacio eligió E1 con realce de la fila editada. [Registro](E-020/edge-e1-seleccion.png.frio.json) |
| Primer vistazo · selección | PASA | Vio foto → franja dorada de la fila elegida → navegación. «Quitar» no precedió a la fila. [Registro](E-020/edge-e1-seleccion.png.frio.json) |

## Auditoría E1

| Medida | Resultado |
|---|---|
| Elementos visibles | 9 en reposo y 11 con selección, contando por grupos del prototipo |
| Líneas de ayuda y línea de propósito añadida | 0 |
| Momentos dorados | 0 en reposo y 1 al seleccionar |
| Tarjetas blancas, píldoras, chips, badges o eyebrows | 0 |
| Datos repetidos entre la cuenta superior y la lista | 0 |
| Prueba del recién llegado | Gemma vio solo las capturas. Reconoció los precios, las ganancias y el alta en reposo. En selección, el primer intento identificó solo el alta. Tras llevar la regla a todo el ancho del panel y alinear «Quitar» abajo a la derecha como en E1, la segunda lectura reconoció el ajuste. Persisten dudas sobre «costo ×» y el guardado. |
| Contraste | El nombre normal da 7.35:1 y el dato gris 4.52:1 sobre la selección. El ejemplo tenue da 3.09:1. El subrayado seleccionado usa #5A6F81 sobre #F1E5C3 (4.16:1). Fuera del dorado se mantiene #7D8A96 sobre crema (3.14:1). El contrato detecta si se repone el gris anterior en la selección. |
| Objetivos | Regla, nombre editable, «+» y «Quitar» de al menos 48 px |
| Movimiento | Entrada de 260 ms con altura, opacidad y desplazamiento de 6 px. Desplazamiento entre precios de 280 ms. Con movimiento reducido, la entrada usa opacidad. |

## Validación y pendientes

| Paquete | Vitest | Node | Typecheck |
|---|---:|---:|---|
| Shared | 99 | — | PASS |
| Server | 123 | — | PASS |
| App | 388 | 9 | PASS |

- PASS · OpenSpec estricto, 18/18. Arnés de diseño y estado de residencia, 41 pruebas. La matriz D4/D8 y los seis recorridos de Edge pasan por separado.
- WARN · En una exportación de ensayo el primer escenario de Edge agotó el tiempo de arranque. El recorrido completo pasó en la repetición y en la exportación con las capturas finales.
- Pendiente · Galaxy S21, TalkBack y la lectura de una persona que no diseñó las pantallas, a cargo de Claude. Quedan abiertas la verificación física M-05 y el archivo. La comprobación del corte con dos teléfonos físicos queda para el piloto.

## Edge v3.12 a 360 × 800

Las floristas cambian el factor que ya cobran y comparan la venta y la ganancia, según D-012 y el [paso 0 del protocolo](../ux/08-protocolo-de-diseno.md#paso-0-el-problema-y-el-modelo-mental-antes-de-dibujar). Para el ramo de $200, la etiqueta heredada «80 %» pasa a «Al 69 %» con × 1.80 y $360. «Al 67 %» conserva × 1.75 y $350. Los nombres libres y las cotizaciones congeladas conservan su texto. La lectura del registro antiguo no escribe en la bandeja. El primer guardado explícito persiste la lista. Los tres ensayos D7 conservan sus importes.

G1 calcula una referencia a partir del precio completo. El recorrido montado verificó × 2.08, venta de $416 y ganancia de $216 al 80 %, ajuste compartido del completo, arrastre mediante la regla, teclado, entrada numérica y alta por factor. El botón queda apagado al 100 %, ante un nombre repetido y al llegar a diez precios. El fondo dorado de la fila agregada se desvanece en un segundo. Con movimiento reducido, aparece y se quita sin animación. El ensayo también comprobó que el guardado mantiene el ID de la referencia heredada.

| Estado | Captura de la App | Prototipo aprobado |
|---|---|---|
| E1 · lista | [Edge](E-020/edge-e1-nombres.png) | L.png |
| G1 · 80 % | [Edge](E-020/edge-g1-80.png) | C.png |
| G1 · 100 % | [Edge](E-020/edge-g1-100.png) | C100.png |

| Autoauditoría | E1 y G1 |
|---|---|
| Elementos visibles | E1 tiene 9 grupos en reposo y 11 al elegir una fila. G1 tiene 8 en reposo y 9 con la regla del completo desplegada. La barra de pestañas queda fuera del conteo. |
| Ayuda, línea de propósito, tarjetas, píldoras, chips, distintivos y encabezados auxiliares | 0 |
| Momentos dorados | Uno en E1 al seleccionar o agregar desde G1. Cero dentro de G1. |
| Datos repetidos | Sin bloque repetido entre el ejemplo y la lista. Al 100 %, la venta coincide con el precio completo y el botón apagado identifica la referencia que ya existe. |
| Modelo mental y dato | El factor que las floristas ya cobran determina el nombre inicial. G1 conserva el precio completo como referencia para calcular otro nivel. |
| Texto, contraste y objetivos | Resultado de G1 en serif de 24 px, botón de 17 px con 52 px de alto y regla de 48 px. El texto gris sobre crema da 5.04:1, el subrayado editable 3.14:1 y la aguja 8.20:1. El botón apagado conserva el texto gris y atenúa su contorno. |
| Persona recién llegada | Las observaciones automáticas se registran abajo. Lectura humana pendiente con Claude. |

| Señal | Veredicto | Qué vio Gemma 4 12B |
|---|---|---|
| Prueba en frío · lista | PASA | Identificó la configuración de precios del taller y que «+» agrega un nivel. Preguntó cómo se usa el porcentaje al cotizar. [Registro](E-020/edge-e1-nombres.png.frio.json) |
| Primer vistazo · lista | PASA | Vio el ramo, después los números oscuros de las filas y luego la barra de pestañas. El «+» quedó fuera de las primeras zonas. [Registro](E-020/edge-e1-nombres.png.frio.json) |
| Prueba en frío · G1 al 80 % | PASA | Identificó que calcula una referencia a partir del precio completo y que «Agregar» la guarda para próximas cotizaciones. [Registro](E-020/edge-g1-80.png.frio.json) |
| Primer vistazo · G1 al 80 % | PASA | Vio primero el texto grande y oscuro, después el rectángulo con borde y al final la barra de pestañas. [Registro](E-020/edge-g1-80.png.frio.json) |
| Prueba en frío · G1 al 100 % | PASA | Reconoció la consulta del precio completo y la ganancia. Describió la acción como confirmar el precio completo y preguntó si el botón cambia con la regla. [Registro](E-020/edge-g1-100.png.frio.json) |
| Primer vistazo · G1 al 100 % | PASA | Vio primero el texto grande y oscuro, después el rectángulo inferior con borde y al final la barra de pestañas. [Registro](E-020/edge-g1-100.png.frio.json) |

## Correcciones de la revisión de código del 1 de diciembre de 2026

La revisión de `c78b386` registró **0 Blockers, 0 Majors, 3 Minors y 1 Question**. La hizo el mismo autor de D y E. La revisión independiente sigue pendiente.

| Hallazgo | Corrección verificada |
|---|---|
| R-01 · Minor | Los nombres se resuelven sobre la lista final y los empates se evalúan por orden. Shared prueba un nombre liberado, un empate de redondeo, una colisión que permanece y un intercambio de nombres. |
| R-02 · Minor | Android recibe el rango interno 100–500 y el factor decimal como texto accesible. Web conserva los decimales en ARIA. Hay pruebas unitarias de ambos casos y una comprobación de ARIA en Edge. |
| R-03 · Minor | El cálculo comprueba el costo y las referencias antes de convertir los centavos exactos a `Number`. La vista previa omite los importes no calculables y la cotización rechaza el desborde. Las pruebas cubren el máximo de 9,007,199,254,740,991 centavos y el primer centavo fuera de rango, además de la conservación del borrador y su bandeja al rechazar un recálculo. |
| R-04 · Question | Edge comprueba que 49, 101 y 81.5 al confirmar, y 100.5 al salir del campo, conservan el porcentaje, el factor, la ganancia y el alta. |

- PASS · Shared 103 pruebas, Server 123 y App 393 de Vitest y 9 de Node. Pasaron los tres typechecks, OpenSpec estricto 18/18, Edge 7/7 y la transición D4/D8 1/1.
- PASS · Las tres capturas nominales de E1 y G1 a 360 × 800 en Edge tienen el mismo SHA-256 que las de la sección anterior.
- Pendiente · Galaxy S21 con TalkBack, revisión independiente y archivo del cambio.

## Correcciones de la revisión independiente del 1 de diciembre de 2026

La revisión de `c78b386` registró **0 Blockers, 3 Majors, 4 Minors y 0 Questions**. La corrección G parte de `14f2bbd`.

| Hallazgo | Corrección y prueba |
|---|---|
| I-01 · Major | La proyección de v3 reconoce los IDs de semilla con sus etiquetas y porcentajes originales. Aplica la regla de nombres de la lista final y conserva porcentajes, IDs, promoción, factores y nombres elegidos. Un fixture del formato anterior verifica E1, el alta al 80 %, la lectura sin operaciones y una cotización enviada con sus nombres e importes congelados. |
| I-02 · Major | G1 señala el campo inválido y desactiva el alta durante la edición. Edge prueba borrado, 49, 101, fracciones y pérdida de foco. El clic iniciado sobre el alta apagada tampoco agrega. Al salir vuelve el último porcentaje confirmado. |
| I-03 · Major | Una sola regla visible y enfocada. Edge confirma que al cerrar la del completo reaparecen el valor y el foco del porcentaje. |
| I-04 · Minor | Consultar adopta el par entrante sin crear un borrador. Una edición real conserva el par visto, incluso al entrar en G1 con un borrador de E1. Edge ejercita ambos recorridos y la guarda de revisión. |
| I-05 · Minor | G1 anuncia el mismo factor que guarda, con dos a cuatro decimales. Edge coteja × 2.1995, venta de $439.90, ganancia de $239.90 y la fila E1 en × 2.20. |
| I-06 · Minor | La regla enfocada en Android recibe las flechas físicas por un módulo Expo local. El mapa compartido de cuatro flechas tiene prueba unitaria, Edge prueba el ajuste de ambas reglas y compiló el módulo Kotlin de release. Queda la verificación física con teclado y TalkBack. |
| I-07 · Minor | Verificado con la corrección de F. El caso de 9,999,999,999,999,001 centavos se rechaza antes de la conversión. La cobertura de borde exacto, primer centavo fuera y borrador preservado pasó. |

- PASS · Shared 103, Server 123 y App 397 pruebas de Vitest y 9 de Node. Los tres typechecks pasaron. Edge 10/10, OpenSpec estricto 18/18 y transición D4/D8 1/1.
- PASS · Las capturas nominales E1 y G1 al 80 % y 100 % conservan su SHA-256. En G1 siguen ocho grupos de elementos, una regla visible por estado, cero líneas de ayuda y cero adornos nuevos. El importe y la ganancia conservan la jerarquía y los tamaños aprobados.

| Señal a 360 × 800 | Veredicto | Observación y evidencia |
|---|---|---|
| Prueba en frío · regla del completo | FALLA, aceptado por Ignacio para el diseño G1 | Gemma reconoció el cálculo y entendió el alta como guardar un descuento. Confundió el alcance de la regla superior. [Captura](E-020/edge-g1-regla-completo.png) · [Registro](E-020/edge-g1-regla-completo.png.frio.json) |
| Primer vistazo · regla del completo | PASA | Vio primero el número grande, luego la regla y después el título. [Registro](E-020/edge-g1-regla-completo.png.frio.json) |
| Prueba en frío · factor preciso | PASA | Reconoció el cálculo por porcentaje y el alta de una referencia para otras cotizaciones. [Captura](E-020/edge-g1-factor-preciso.png) · [Registro](E-020/edge-g1-factor-preciso.png.frio.json) |
| Primer vistazo · factor preciso | PASA | Vio el título, luego los números grandes y al final el botón. [Registro](E-020/edge-g1-factor-preciso.png.frio.json) |

Quedan la lectura humana, el Galaxy S21 con TalkBack y teclado físico, y el archivo.

## Galaxy S21 del 1 de diciembre de 2026

Se instaló el APK de release 0.4.0 de `8eb441b` como app de QA (`com.residencia.maca.settingsqa`, SHA-256 `45dd596fe6286ac0…`). El teléfono tiene Android 15 a 360 × 800 dp y TalkBack 15.1. Ignacio entró con la cuenta de QA. Esa cuenta usa el catálogo real del taller, así que las capturas del S21 quedan en la carpeta privada y no se versionan. Esta sección no registra importes.

| Comprobación | Resultado |
|---|---|
| App anterior antes de instalar | PASS. Mostraba «Actualiza la app para seguir guardando» con la bandeja vacía, según el orden Worker → app de D8. |
| E1 en reposo | PASS. «Al 100 %», «Al 69 %» y «Al 67 %» con × 2.60, × 1.80 y × 1.75, cada fila con su venta y su ganancia. |
| G1 al 80 % y al 100 % | PASS. Al 80 % muestra × 2.08 y «Agregar «Al 80 %» con × 2.08». Al 100 % el alta queda apagada con «Ya es tu precio al 100 %». Un porcentaje que ya existe la apaga con «Ya tienes «Al 67 %»». |
| I-03 · una regla | PASS. Al abrir la regla del completo se oculta la del porcentaje. Al cerrarla, esa regla vuelve con su valor. |
| I-04 · sin borrador | PASS. Abrir G1, mover la regla y salir no deja borrador ni pendientes. |
| I-06 · flechas | PASS. Con la regla enfocada por Tab, las teclas que adb inyecta como teclado la llevan de 80 a 81, luego a 79 y de vuelta a 80, y el alta sigue al valor. No había un teclado Bluetooth; las teclas recorren el mismo camino que las de un teclado de hardware. |
| I-02 · entrada inválida | PASS. 49 y 101 apagan el alta, y la regla y el factor se quedan en el porcentaje confirmado. Al pasar el foco con Tab, el campo vuelve a ese porcentaje. |
| S-01 · Minor | En Android, ocultar el teclado o tocar fuera no quita el foco al campo. «Al 101» sigue visible junto al factor del porcentaje confirmado hasta que el foco cambia. El alta sigue apagada. Queda registrado como deuda. |
| S-02 · Minor | TalkBack anuncia la regla del completo como «260, Ajustar tu precio completo, 2.60, Slider». El nombre lleva el decimal, pero el estado lee el entero interno que se introdujo con R-02. Queda registrado como deuda. |
| S-03 · Question | Mientras se edita, el valor de respaldo es el porcentaje confirmado al entrar al campo. No es el último válido que se escribió: de 80 a 49 regresa a 67. La decisión queda para Ignacio en el PR. |
| TalkBack | WARN. Los toques que inyecta adb no respetan la exploración táctil y activaron controles. El borrador resultante se descartó sin guardarse y sin dejar pendientes. Se escucharon el regreso, la regla del completo y la venta con la ganancia. Faltan la indicación «Escribe un entero de 50 a 100.» y el orden del foco con el lector. El árbol accesible sigue este orden: título, regreso, precio completo, porcentaje, factor, resultado, regla y alta. |
| Lectura de Claude | PASS, sin ser independiente. En E1, los niveles se leen como precios del taller con su venta y su ganancia, «+» agrega un nivel y «Calcular porcentaje» abre la calculadora. En G1, el porcentaje, el factor y el alta se entienden a la primera. El alcance de la regla del completo es menos claro, como en la prueba en frío. |

## Mitad de diseño de la revisión adversarial

Gemini revisó desde un chat aparte las capturas de Edge de E1 y de G1 al 80 % y al 100 %. Claude clasificó cada hallazgo contra el diseño que aprobó Ignacio.

| Hallazgo | Clasificación |
|---|---|
| «× 2.60» editable en G1 cambia el precio completo desde la calculadora | Gemini lo marcó como Blocker. Pasa a Question para Ignacio en el PR: dejarlo editable, como se aprobó, o solo de lectura, con la base editable en la primera fila de E1. |
| Filas de E1 que no parecen editables y botón de contorno dominante | Major según Gemini, no aplica: es el diseño aprobado, y el primer vistazo y la prueba en frío pasaron. |
| Duplicar «Al 69 %» | Question resuelta: el alta se apaga con «Ya tienes «Al 69 %»». |
| «costo ×» en E1 frente a «×» en G1 | Minor opcional. |
| Tamaño del enlace de regreso | Minor del encabezado común, que este change no modifica. |
| 51 marcas en 360 px y «+» junto a «Calcular porcentaje» | Minor y observación sobre el diseño aprobado. |

Resultado: 0 Blockers y 0 Majors abiertos. Queda la Question sobre «× 2.60».

## Decisiones de Ignacio en el PR del 1 de diciembre de 2026

| Pregunta | Decisión y efecto |
|---|---|
| «× 2.60» en G1 | Queda de solo lectura. G1 muestra «Sobre tu precio completo · $520 (× 2.60)» en gris, sin control, y la base se edita solo en la primera fila de E1. G1 lee el mismo borrador. Con esto desaparecen la regla del completo, el caso I-03 de dos reglas y la deuda S-02, porque ya no hay una regla decimal en G1. La spec `product-experience` y el patrón de referencia callada del protocolo 08 se actualizaron. |
| Módulo nativo de flechas | Se queda. Funcionó en el S21. |
| Mensaje visible para un % inválido | No se agrega. Se mantienen el botón apagado, el regreso al valor confirmado y la indicación accesible. |
| S-03 · valor de respaldo | Se acepta como está: el valor de antes de editar. |

- PASS · App: 397 pruebas de Vitest y 9 de Node, más el typecheck. Edge 10/10.
- Cambios en las pruebas de Edge: G1 comprueba una sola regla y que no haya control de base. La base sube a × 2.65 desde la primera fila de E1 y G1 calcula × 2.12 con ese borrador. El factor exacto × 2.1995 al 83 % parte de la base editada en E1.
- Capturas de Edge: se regeneraron E1 y G1 con la foto de demostración versionada `landing/assets/fotos/demo-rosas-pastel.webp`. Las capturas anteriores de E1 usaban una foto de la carpeta privada del prototipo. En las capturas históricas `edge-e1-reposo` y `edge-e1-seleccion`, que ya no se pueden regenerar, esa foto quedó cubierta. `edge-g1-regla-completo.png` se conserva como registro del diseño anterior.

| Señal a 360 × 800 | Prueba en frío | Primer vistazo |
|---|---|---|
| [E1 · lista](E-020/edge-e1-nombres.png) | PASA | PASA |
| [G1 · 80 %](E-020/edge-g1-80.png) | PASA | PASA |
| [G1 · 100 %](E-020/edge-g1-100.png) | FALLA en dos corridas. El modelo no explica por qué el alta está apagada. Queda como señal sobre un diseño aprobado por Ignacio. | PASA |
| [G1 · factor preciso](E-020/edge-g1-factor-preciso.png) | PASA | PASA |

- SKIP · El S21 no se volvió a probar para este cambio. Conserva el APK de `8eb441b`, y el cambio, que quita un control de G1, se verificó en Edge.
