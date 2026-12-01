# E-021 — Clientes como personas (#134-A)

Change `client-relationships`. Avanza [#134](https://github.com/IgnacioBarEsp/maca-cotizador/issues/134) sin cerrarlo, porque 134-B y 134-C conservan su alcance. Las pruebas y capturas usan solo personas, teléfonos y ramos ficticios.

## Preparación

- PASS · 0.1. #121 se fusionó el 1 de diciembre de 2026 mediante #162 y no hay otro change activo. A #134 se le agregó el bloque `project-os-readiness:pre-propose` de 134-A sin reemplazar su texto. `npm run sdd:ready:propose -- --issue 134` obtuvo 13 PASS, 0 FAIL y 0 EXCEPTION. El borrador revisado pasó a `openspec/changes/client-relationships/` y la validación estricta es válida.

## Línea base

`npm test` sobre `main` en [6e090f8](https://github.com/IgnacioBarEsp/maca-cotizador/commit/6e090f8), antes de tocar código.

| Paquete | Archivos Vitest | Pruebas Vitest | Pruebas Node | Typecheck |
|---|---:|---:|---:|---|
| Shared | 10 | 103 | — | — |
| App | 42 | 397 | 9 | PASS |

- PASS · 0.2. Las cifras se tomaron en el worktree limpio del change, después de `npm ci`. No reutilizan las de E-019 ni las de E-020.

## Implementación · 1 de diciembre de 2026, CST

| Tarea | Resultado | Evidencia |
|---|---|---|
| 1.1 | PASS | `quote/repository.test.ts` recupera el `createdAt` almacenado al leer y después de editar una ficha. |
| 1.2 | PASS | Las pruebas de lectura en `quote/repository.test.ts` y `order/repository.test.ts` cubren ids conocidos, huecos sin id, borrados y el contador previo. Un pago ilegible aumenta el contador global de Pedidos sin marcar una ficha. |
| 1.3 | PASS | `clientRelationship.test.ts` comprueba 5 de 8, proporción 0.625, prioridad y singular/plural del dato de lista, enviados que cambiaron de estado y exclusión de borradores y ventas nunca enviadas. |
| 1.4 | PASS | La misma suite fija los bordes 0, 1, 2, 5 y 6, excluye cancelados y práctica, cuenta entregas pendientes de sincronizar y deduplica el numerador por `quoteId`. |
| 1.5 | PASS | La suite pura comprueba orden por alta e id, supresión de cotizaciones representadas y huecos conocidos/globales. Edge verifica los avisos, que solo se anuncia vacío con lectura íntegra y que no salen «0 de 0» ni NaN. |
| 2.1 | PASS | Edge comprueba serif, dato por fila, búsqueda por nombre sin acento y por teléfono, alta, retorno y la misma fila en el selector de una cotización. La alternativa A aprobada y D10 resuelven la discrepancia con la inicial mencionada en D1. |
| 2.2 | PASS | Contrato visual, recorrido Edge y [ficha 5 de 8](E-021/edge-ficha-5-de-8.png) comprueban la secuencia aprobada y el listón de tinta al 62.5 %. |
| 2.3 | PASS | Edge abre ambos campos con foco, cancela el cambio de nombre, guarda la nota y vuelve a la ficha. Comprueba validación, duplicado, teléfono normalizado y cambio de canal. La prueba de repositorio conserva cambios de la socia al guardar sobre la base vista. |
| 2.4 | PASS | `clientRelationship.test.ts` cubre los seis canales y el cambio de mes y día a medianoche en `America/Mexico_City`. |
| 3.1 | PASS | `clientContact.test.ts` espía únicamente `https://wa.me/525550000001` y `tel:+525550000001`. Edge comprueba desactivación sin teléfono, nombres accesibles y objetivos de 48 px. |
| 3.2 | PASS | Edge comprueba la cancelación del selector, la ficha de regreso y cero escrituras al abrir y salir. Si se edita, guarda un solo borrador con el id de Lía. |
| 3.3 | PASS | Edge entra al pedido y a la cotización desde el historial y regresa a la misma ficha. La versión del ramo convertido aparece como Pedido. |
| 4.1 | PASS | El contraste medido del subrayado sobre crema es 3.14:1. La ficha reutiliza el moño de `OrderKit`, los divisores dependen de la cantidad de filas y los controles comprobados en Edge miden al menos 48 × 48 px. |
| 4.2 | PASS | `designContract.test.ts` verifica la pieza presentacional y detecta mutaciones de orden, tipo, subrayado, moño, recortes, datos de pedidos/cotizaciones y patrones prohibidos. |
| 4.3 | PASS | Vocabulario, accesibilidad aplicable de app y Edge. El recorrido de Clientes registró 0 errores y 0 avisos. La suite de rutas de Ajustes también pasó. |
| 5.1 · Edge | PASS | Cinco capturas de 360 × 800 enlazadas abajo. |
| 5.1 · Galaxy S21 | SKIP | Capturas físicas pendientes. |
| 5.2 · Edge | PASS | Autoauditoría de la lista y la ficha registrada abajo. |
| 5.2 · Galaxy S21 | SKIP | La autoauditoría física depende de las capturas del S21. |
| 5.3 | SKIP | Pendiente el veredicto de una persona ajena a la implementación. |
| 6.1 | PASS | Suites completas, typecheck y OpenSpec estricto en la tabla de regresión. |
| 6.2 | SKIP | Pendiente la revisión adversarial independiente de código y diseño. |
| 6.3 | SKIP | Pendientes la preparación de archivo, el archivo, el PR y CI. |

## Regresión

| Paquete | Archivos Vitest, 0.2 → 6.1 | Pruebas Vitest, 0.2 → 6.1 | Pruebas Node | Resultado |
|---|---:|---:|---:|---|
| Shared | 10 → 10 | 103 → 103 | — | PASS |
| App | 42 → 44 | 397 → 436 | 9 → 9 | PASS |

- PASS · `npm run typecheck` de la app y `npm run openspec:validate` con OpenSpec local 1.6.0, 18 de 18 válidos.
- PASS · `node --test scripts/test-client-relationships.mjs`, 6 de 6. `node --test scripts/test-settings-routes.mjs`, 10 de 10. Ambos usan `MACA_PLAYWRIGHT_MODULE`. Para grabar las capturas de Clientes, usar `MACA_CLIENT_CAPTURE_DIR=../../docs/residencia/evidence/E-021` desde `product/app`.

## Capturas de Edge

- [Lista](E-021/edge-lista.png)
- [Ficha 5 de 8](E-021/edge-ficha-5-de-8.png)
- [Nombre enfocado](E-021/edge-editor-nombre.png)
- [Nota enfocada](E-021/edge-editor-nota.png)
- [Cotización preasignada](E-021/edge-cotizacion-preasignada.png)

Las cinco capturas se reprodujeron desde `49a2af9` con el mismo SHA-256.

La lista reproduce la alternativa A con nombre serif y dato a la derecha. Conserva la búsqueda por teléfono con el texto visible «Buscar por nombre» del prototipo y un nombre accesible que incluye el teléfono. La ficha conserva la secuencia, los tamaños y el moño de la casa. El moño y los iconos se dibujan con las piezas de la app. El historial de 5 de 8 y seis entregas tiene nueve filas ficticias, frente a las tres del prototipo. El botón «+» sigue al historial y se alcanza al desplazar. En la revisión con Ignacio queda esta pregunta. ¿Debe la ficha conservar las pestañas de la app?

El formulario y la cotización usan sus pantallas existentes. Las dos capturas del editor enseñan el foco y los controles originales. La cotización está desplazada hasta «Para tu cliente» para mostrar la preasignación. La foto procede de `landing/assets/fotos/demo-rosas-pastel.webp`.

### Autoauditoría del paso 5

| Medida | Lista | Ficha |
|---|---|---|
| Paso 0, dato o modelo mental | Cambiar un nombre no resuelve el dato que falta. La florista reconoce a la persona por su nombre y por lo que le ha pedido. Fuente D1, D5 y alternativa A aprobada. | La florista reconoce a Lía por su nivel, la vía de contacto, su nota y sus ramos. Las unidades son pedidos entregados y cotizaciones enviadas. Fuente #134, D2 a D7 y ficha aprobada. |
| Elementos visibles, máximo 12 | PASS · 4. Título, búsqueda, lista y «+». | PASS · 10 en la apertura. Regreso, nombre, nivel, contacto desde, dos acciones de contacto, listón, cifra, nota e historial. El historial creciente cuenta como una lista según el protocolo. |
| Ayudas y línea de propósito | PASS · 0 y 0. | PASS · 0 y 0. |
| Dorado | PASS · 1, dato con moño de la clienta de casa del ejemplo. | PASS · 1, moño con nivel. |
| Tarjetas, píldoras y repeticiones | PASS · 0, 0 y 0. | PASS · 0, 0 y 0. |
| Tamaño de texto | PASS · título 30, nombre 19.5, dato 13.5. | PASS · nombre 32, nota 16, historial 16.5/12.5, cifra 17. |
| Contraste en crema | PASS · tinta 8.20:1, texto secundario 5.04:1, dorado 5.73:1. | PASS · mismos contrastes y subrayado 3.14:1. |
| Objetivos de 48 px | PASS · búsqueda, filas y «+» medidos en Edge. | PASS · edición, contacto, regreso, historial y «+» medidos en Edge. |
| Recién llegado | SKIP · por comprobar con una persona ajena a la implementación. | SKIP · por comprobar con una persona ajena a la implementación. |
| Prueba en frío | FAIL · FALLA. Identificó la lista y leyó el alta como acción principal. | PASS · PASA. Reconoció la ficha, el historial y WhatsApp. |
| Primer vistazo | PASS · PASA. El título atrajo la mirada antes del alta. | PASS · PASA. El nombre atrajo primero la mirada. |

### Prueba en frío y primer vistazo

`npm run design:cold-open` con `--orden` en las cinco capturas, usando un solo modelo en LM Studio, `google/gemma-4-12b-qat`. En la lista se esperaba que la acción principal fuese abrir una ficha existente. Se conserva el veredicto de cada prueba para la revisión con Ignacio.

| Captura | Prueba en frío | Primer vistazo | Registro |
|---|---|---|---|
| Lista | FAIL · FALLA. Reconoció el propósito, interpretó el alta como acción principal y no identificó el moño. | PASS · PASA. Vio el título, el moño y las pestañas. | [JSON](E-021/edge-lista.png.frio.json) |
| Ficha | PASS · PASA. Reconoció la consulta de historial y el contacto directo por WhatsApp o llamada. | PASS · PASA. Vio primero el nombre. | [JSON](E-021/edge-ficha-5-de-8.png.frio.json) |
| Editor, nombre | PASS · PASA. Reconoció la edición y el guardado. | FAIL · FALLA. El botón de guardar se vio antes del campo. | [JSON](E-021/edge-editor-nombre.png.frio.json) |
| Editor, nota | PASS · PASA. Reconoció la edición y el guardado. | FAIL · FALLA. El botón de guardar se vio antes del campo. | [JSON](E-021/edge-editor-nota.png.frio.json) |
| Cotización preasignada | FAIL · FALLA. Entendió que la acción enviaba o guardaba la cotización, cuando abre la revisión previa. | FAIL · FALLA. El precio y el botón se vieron antes que la clienta asignada. | [JSON](E-021/edge-cotizacion-preasignada.png.frio.json) |

Balance de las señales. Prueba en frío, 3 PASS y 2 FAIL. Primer vistazo, 2 PASS y 3 FAIL. Queda pendiente revisar los FAIL con Ignacio. Los cinco registros coinciden con el SHA-256 de sus PNG. Al terminar, `lms unload --all` descargó el único modelo y `lms ps` confirmó que no quedaban modelos cargados.
