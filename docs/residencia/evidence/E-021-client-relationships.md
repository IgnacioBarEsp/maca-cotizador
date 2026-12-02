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
| 2.3 | PASS · histórica | La primera implementación probó el foco y el guardado del editor. La decisión posterior de Ignacio sustituyó ese recorrido por 2.8. |
| 2.4 | PASS | `clientRelationship.test.ts` cubre los seis canales y el cambio de mes y día a medianoche en `America/Mexico_City`. |
| 2.5 | PASS | Edge abre historiales de 3, 4, 5, 9 y 10 movimientos. Con 9 se ven los 3 más recientes, «Ver sus 9 ramos» y el «+» sin desplazar. Al desplegar, aparecen los nueve en orden. |
| 2.6 | PASS | Edge cubre 3, 4, 5, 9 y 10 precios, alta con foco, selección y edición tras reordenar, inserción de G1 en sexta posición con resaltado temporal y deshacer con la fila restaurada a la vista. Se conserva el máximo de diez precios. |
| 2.7 | PASS | Con 30 clientas ficticias en Edge, el «+» mide 48 × 48 px en la fila del título. Las 30 filas siguen disponibles, y la búsqueda encuentra la última clienta de prueba. |
| 3.1 | PASS | `clientContact.test.ts` espía únicamente `https://wa.me/525550000001` y `tel:+525550000001`. Edge comprueba desactivación sin teléfono, nombres accesibles y objetivos de 48 px. |
| 3.2 | PASS | Edge comprueba la cancelación del selector, la ficha de regreso y cero escrituras al abrir y salir. Si se edita, guarda un solo borrador con el id de Lía. |
| 3.3 | PASS | Edge entra al pedido y a la cotización desde el historial y regresa a la misma ficha. La versión del ramo convertido aparece como Pedido. |
| 4.1 | PASS | El contraste medido del subrayado sobre crema es 3.14:1. La ficha reutiliza el moño de `OrderKit`, los divisores dependen de la cantidad de filas y los controles comprobados en Edge miden al menos 48 × 48 px. |
| 4.2 | PASS | `designContract.test.ts` verifica la pieza presentacional y detecta mutaciones de orden, tipo, subrayado, moño, recortes, datos de pedidos/cotizaciones y patrones prohibidos. |
| 4.3 | PASS | Vocabulario, accesibilidad aplicable de app y Edge. El recorrido de Clientes registró 0 errores y 0 avisos. La suite de rutas de Ajustes también pasó. |
| 5.1 · Edge | PASS | Cinco capturas de 360 × 800 enlazadas abajo. |
| 5.1 · Galaxy S21 | PASS | APK de QA de `fc63190` y luego de `a32d72b`, con el hash verificado en el teléfono. La lista muestra el «+» arriba, y la ficha con 4 movimientos los muestra todos con el «+» a la vista. La cuenta de QA tiene datos de prueba mezclados, así que las capturas físicas quedan privadas. |
| 5.2 · Edge | PASS | Autoauditoría de la lista y la ficha registrada abajo. |
| 5.2 · Galaxy S21 | PASS con un hallazgo | Se mantienen los tamaños, el moño único y los objetivos de 48 px. Con un nombre de dos líneas, el dato se partía a media palabra (S-01); se corrigió en `a32d72b` y se verificó en el teléfono. |
| 5.3 | WARN · parcial | Una persona que no participó vio 5 segundos la ficha ficticia de Edge, sin explicación. Nombró Escribir y Llamar, leyó el historial como pedidos, reconoció «Ver sus 9 ramos» y entendió el «+» como agregar uno más. Del nombre y la nota subrayados dijo que, para alguien de su edad, el subrayado indica que se puede seleccionar, y propuso un ícono de editar para personas mayores. Su respuesta, en una nota de voz, se transcribió en local. Ignacio pidió después la edición en línea (ver D2). |
| 6.1 | PASS | Suites completas, typecheck y OpenSpec estricto en la tabla de regresión. |
| 6.2 | WARN | Revisión independiente de código registrada abajo. Queda abierta la revisión de diseño y de las señales de Edge con Ignacio. |
| 6.3 | SKIP | Pendientes la preparación de archivo, el archivo, el PR y CI. |

## Regresión

| Paquete | Archivos Vitest, 0.2 → inicial → D11 | Pruebas Vitest, 0.2 → inicial → D11 | Pruebas Node | Resultado |
|---|---:|---:|---:|---|
| Shared | 10 → 10 → 10 | 103 → 103 → 103 | — | PASS |
| App | 42 → 44 → 45 | 397 → 436 → 453 | 9 → 9 → 9 | PASS |

- PASS · `npm run typecheck` de app y shared. `npm run openspec:validate` con OpenSpec local 1.6.0, 18 de 18 válidos.
- PASS · `node --test scripts/test-client-relationships.mjs`, 11 de 11. `node --test scripts/test-settings-routes.mjs`, 14 de 14. Ambos usan `MACA_PLAYWRIGHT_MODULE`. Para grabar las capturas en un directorio temporal desde `product/app`, usar `MACA_CLIENT_CAPTURE_DIR` y `MACA_PRICE_CAPTURE_DIR`.

## Revisión independiente de código

Sobre `b9db611`, respecto a `6e090f8`, la revisión encontró **0 Blockers, 2 Majors, 4 Minors y 0 Questions**. Las siguientes verificaciones ejercitan las correcciones. La validación física sigue pendiente.

| ID | Severidad | Resultado | Corrección y prueba |
|---|---|---|---|
| C-01 | Major | PASS | Las enviadas sin `references` o `lines` avisan de lectura parcial con y sin `clientId`. Pruebas de repositorio y Edge comprueban la exclusión del spike, el contador de Cotizar y la ausencia de «Nueva» o de vacío falso. |
| C-02 | Major | PASS | La guarda en la lectura y dentro de `engine.update` compara cada campo propuesto con su base, permite coincidencias y conserva ediciones en campos distintos. Edge simula la edición remota y verifica el aviso con el tono de Precios y la reapertura del campo con el valor actual. |
| C-03 | Minor | PASS | El pedido suprime la cotización cuando aparece en esa cronología. La prueba invierte el caso `c` y conserva el numerador global por `quoteId`. |
| C-04 | Minor | PASS | En Edge, las fichas se alimentan con total, saldo, folio y estados ficticios. El contrato rechaza en la lista y en la ficha las mutaciones que vuelven a mostrar un importe o un estado literal, o que reconstruyen los datos con un ayudante de nombre neutro. |
| C-05 | Minor | PASS | Los recorridos de Edge cubren «Lista para enviar» desde el «+» de Lía y desde Cotizar sin clienta. Tras cancelar se comprueba que no hay escrituras y al elegir ficha se abre «Para Lía Ficticia». El espía no registra acciones externas. |
| C-06 | Minor | PASS | Los instantes imposibles se muestran como canal solo. Las pruebas también cubren año bisiesto, fracciones de segundo y cambio de mes en la zona del taller. |

## Capturas de Edge

- [Lista](E-021/edge-lista.png)
- [Ficha 5 de 8](E-021/edge-ficha-5-de-8.png)
- [Nombre enfocado](E-021/edge-editor-nombre.png)
- [Nota enfocada](E-021/edge-editor-nota.png)
- [Cotización preasignada](E-021/edge-cotizacion-preasignada.png)
- [E1 con nueve precios ficticios](E-021/edge-e1-lista-larga.png)

Las capturas del editor y la cotización se conservan de `49a2af9`. La lista y la ficha se actualizaron con D11, junto con la captura nueva de E1. Los recorridos vigentes de edición aparecen en la sección de D2 revisada.

La lista mantiene la alternativa A con nombre serif y dato a la derecha, búsqueda por nombre o teléfono y «+» junto al título. La ficha conserva la secuencia, los tamaños y el moño de la casa. D11 devuelve la vista inicial de tres ramos del prototipo y deja «Ver sus 9 ramos» y el «+» a la vista sin desplazar. En la revisión con Ignacio queda esta pregunta. ¿Debe la ficha conservar las pestañas de la app?

Las dos capturas históricas del editor enseñan el foco y los controles de 2.3. La cotización está desplazada hasta «Para tu cliente» para mostrar la preasignación. La foto procede de `landing/assets/fotos/demo-rosas-pastel.webp`.

En E1 la florista revisa el precio base y cómo cambian los otros precios con su factor. Fuente D11 y el diseño de #121. Edge muestra diez elementos al inicio. Regreso, título, foto, costo de ejemplo, tres filas de precio, despliegue, «+» y cálculo. Las dos filas con chevron y el «+» usan objetivos de 48 px. Se conservan el texto, los divisores y la superficie de E1. La foto es la imagen de demostración del repositorio.

### Autoauditoría del paso 5

| Medida | Lista | Ficha |
|---|---|---|
| Paso 0, dato o modelo mental | Cambiar un nombre no resuelve el dato que falta. La florista reconoce a la persona por su nombre y por lo que le ha pedido. Fuente D1, D5 y alternativa A aprobada. | La florista reconoce a Lía por su nivel, la vía de contacto, su nota y sus ramos. Las unidades son pedidos entregados y cotizaciones enviadas. Fuente #134, D2 a D7 y ficha aprobada. |
| Elementos visibles, máximo 12 | PASS · 4. Título, búsqueda, lista y «+». | PASS · 12 en la apertura. Regreso, nombre, nivel, contacto desde, dos acciones de contacto, listón, cifra, nota, historial, «Ver sus 9 ramos» y «+». El historial creciente cuenta como una lista según el protocolo. |
| Ayudas y línea de propósito | PASS · 0 y 0. | PASS · 0 y 0. |
| Dorado | PASS · 1, dato con moño de la clienta de casa del ejemplo. | PASS · 1, moño con nivel. |
| Tarjetas, píldoras y repeticiones | PASS · 0, 0 y 0. | PASS · 0, 0 y 0. |
| Tamaño de texto | PASS · título 30, nombre 19.5, dato 13.5. | PASS · nombre 32, nota 16, historial 16.5/12.5, cifra 17. |
| Contraste en crema | PASS · tinta 8.20:1, texto secundario 5.04:1, dorado 5.73:1. | PASS · mismos contrastes y subrayado 3.14:1. |
| Objetivos de 48 px | PASS · búsqueda, filas y «+» medidos en Edge. | PASS · edición, contacto, regreso, historial, despliegue y «+» medidos en Edge. |
| Recién llegado | SKIP · por comprobar con una persona ajena a la implementación. | SKIP · por comprobar con una persona ajena a la implementación. |
| Prueba en frío | FAIL · FALLA. Identificó la lista y leyó el alta como acción principal. | FAIL · FALLA. Identificó la ficha y leyó el contacto como acción principal. Señales de la primera ronda, aceptado por Ignacio el 1 de diciembre: la ficha se rehízo con D2 y D12, y la lista quedó con el «+» gris. |
| Primer vistazo | PASS · PASA. El título atrajo la mirada antes del alta. | PASS · PASA. El nombre atrajo primero la mirada. |

### Prueba en frío y primer vistazo

`npm run design:cold-open` con `--orden`, usando un solo modelo en LM Studio, `google/gemma-4-12b-qat`. Se repitió en las tres capturas de D11. En la lista se esperaba abrir una ficha existente y en la ficha se puso a prueba el «+» ahora visible. Se conserva el veredicto observado para la revisión con Ignacio.

| Captura | Prueba en frío | Primer vistazo | Registro |
|---|---|---|---|
| Lista | FAIL · FALLA. Reconoció el propósito, interpretó el alta como acción principal y no identificó el moño. | PASS · PASA. Vio el título, el moño y las pestañas. | [JSON](E-021/edge-lista.png.frio.json) |
| Ficha | FAIL · FALLA. Reconoció el historial y el contacto, y eligió contactar antes que cotizar. | PASS · PASA. Vio primero el nombre. | [JSON](E-021/edge-ficha-5-de-8.png.frio.json) |
| Editor, nombre | PASS · PASA. Reconoció la edición y el guardado. | FAIL · FALLA. El botón de guardar se vio antes del campo. | [JSON](E-021/edge-editor-nombre.png.frio.json) |
| Editor, nota | PASS · PASA. Reconoció la edición y el guardado. | FAIL · FALLA. El botón de guardar se vio antes del campo. | [JSON](E-021/edge-editor-nota.png.frio.json) |
| Cotización preasignada | FAIL · FALLA. Entendió que la acción enviaba o guardaba la cotización, cuando abre la revisión previa. | FAIL · FALLA. El precio y el botón se vieron antes que la clienta asignada. | [JSON](E-021/edge-cotizacion-preasignada.png.frio.json) |
| E1 con nueve precios | PASS · PASA según el juez. Reconoció qué edita la pantalla, pero describió el alta como acción y dejó una duda sobre la calculadora. | PASS · PASA. La foto atrajo primero la mirada. | [JSON](E-021/edge-e1-lista-larga.png.frio.json) |

En las tres capturas de D11, la prueba en frío obtuvo 1 PASS y 2 FAIL. Primer vistazo obtuvo 3 PASS. Queda pendiente revisar los FAIL con Ignacio. Los registros coinciden con el SHA-256 de sus PNG. Al terminar, `lms unload --all` descargó el único modelo y `lms ps` confirmó que no quedaban modelos cargados.

## S-01 · Dato de Clientes en el Galaxy S21

- FAIL · En el Galaxy S21, el APK de `fc63190` partió la etiqueta «1 cotización» a media palabra junto a un nombre ficticio de dos líneas. La fila repartía la reducción de ancho entre el nombre y el dato. La causa estaba en el diseño de la fila, así que cambiar el nombre o la cifra habría ocultado el problema.
- PASS · La florista reconoce a la clienta por su nombre y lee a la derecha cuántos pedidos o cotizaciones lleva. En la ficha consulta el título, la fecha y el tipo de cada ramo. Fuentes D1, D7, D10 y el hallazgo del S21.
- PASS · El dato reserva su ancho y el nombre usa el espacio restante con un máximo de dos líneas. Si el nombre excede ese espacio, la fila mantiene el nombre completo en su etiqueta accesible. El historial reserva también todo el ancho de «Pedido» o «Cotización».
- PASS · Edge a 360 × 800 midió dos líneas para el nombre ficticio y una sola línea completa para «2 cotizaciones». En la ficha, el título largo ocupa más de una línea y «Cotización» sigue en una sola. El contrato detecta la reintroducción de encogimiento o ancho máximo y cambios al límite de dos líneas. [Lista](E-021/edge-s01-nombre-largo.png) · [Historial](E-021/edge-s01-historial-largo.png)
- PASS · La lista muestra 4 elementos y la ficha 11 según el presupuesto del protocolo, con 0 líneas de ayuda. Los tamaños, colores y objetivos de 48 px reutilizan las medidas de la auditoría de D11.
- PASS · App 45 archivos, 458 Vitest y 9 Node. Shared 10 archivos y 103 pruebas. Typecheck de ambos y OpenSpec estricto 18 de 18. Edge 12 de 12 en Clientes y 14 de 14 en Ajustes.
- PASS · Comprobación física de S-01 con el APK de `a32d72b`, registrada en 5.2.

| Captura S-01 | Prueba en frío | Primer vistazo |
|---|---|---|
| [Lista](E-021/edge-s01-nombre-largo.png.frio.json) | FAIL · FALLA. Identificó el registro de clientas y sus cifras. Interpretó el alta como acción principal. | PASS · PASA. Vio primero el título. |
| [Historial](E-021/edge-s01-historial-largo.png.frio.json) | PASS · PASA. Reconoció la ficha y que tocar una fila abre el detalle de la cotización. | PASS · PASA. Vio primero el nombre. |

Las señales se tomaron con `google/gemma-4-12b-qat` como único modelo de LM Studio. `lms unload --all` lo descargó al terminar.

## 2.8 · D2 revisada, edición en el lugar

La florista corrige el dato que está mirando, completa una ficha al conocer el nombre o agrega el nombre a la cotización en curso. El problema de D2 era el cambio de pantalla al editar. Cambiar un nombre o una etiqueta habría conservado ese desvío. Fuente D2 revisada y «Editar en el lugar» del protocolo 08.

| Recorrido | Resultado | Evidencia |
|---|---|---|
| Nombre y nota | PASS | Edge comprueba foco, posición y serif de 32 en el nombre, guardado con Enter o al salir, nombre vacío restaurado y nota vacía borrada. [Nombre en edición](E-021/edge-ficha-nombre-en-edicion.png) |
| Teléfono | PASS | Edge comprueba teclado telefónico, rechazo de número inválido, normalización E.164, borrado y aviso con «Usar esa ficha». |
| Canal | PASS | Edge mide las seis opciones de 48 px y comprueba el check de tinta, la selección con teclado, el guardado y el repliegue. La ficha muestra las opciones debajo del canal y repliega temporalmente los datos de relación para respetar el presupuesto. [Canal desplegado](E-021/edge-ficha-canal-desplegado.png) |
| Alta desde Clientes | PASS | Una ficha vacía enfoca «Nombre», con «Canal», «Teléfono» y «Nota» subrayados. Edge confirma que volver sin nombre no escribe, que confirmar crea una sola ficha y que luego se puede llenar cada dato. [Ficha vacía](E-021/edge-ficha-nueva-vacia.png) |
| Alta desde Cotizar | PASS | El selector muestra la fila con «+» y el nombre escrito cuando no hay coincidencia exacta. Edge comprueba que tocarla crea y asigna a Ágata Ficticia y llega a su revisión. Las búsquedas por teléfono o con coincidencia exacta lo omiten. [Alta en el selector](E-021/edge-selector-alta-en-linea.png) |
| Concurrencia | PASS | `repository.test.ts` comprueba los cuatro parches de un campo, el duplicado y las revisiones en el mismo campo y en campos distintos. Edge comprueba el aviso de C-02, la conservación del borrador y que se puede volver al valor vigente con Escape. |
| Contrato visual | PASS | Las mutaciones detectan una pantalla de formulario, el subrayado perdido y controles genéricos. Los recorridos verifican que la ficha o el selector siguen en su lugar durante las acciones. |
| Prueba física | SKIP | D2 revisada queda para el siguiente lote en S21. |

La [ficha sin lápiz](E-021/edge-ficha-sin-lapiz.png) muestra la implementación y la [ficha con lápiz](E-021/edge-ficha-con-lapiz.png) es una variante exclusiva de la fixture de Edge. ¿El lápiz de tinta junto a cada valor ayuda a reconocer lo editable? Queda como pregunta para Ignacio.

| Autoauditoría D2 a 360 × 800 | Resultado observado |
|---|---|
| Elementos visibles | PASS · ficha 12, canal desplegado 11, ficha vacía 5 con los ejemplos de la segunda revisión, selector 4. El listón y su cifra muestran la misma relación en un solo grupo. |
| Jerarquía y color | PASS · serif 32 en el nombre, contraste y tamaños de la ficha, un solo moño en la ficha de Lía. Canal y variante usan tinta. |
| Ayudas, duplicados e interfaz genérica | PASS · 0 líneas de ayuda, 0 datos repetidos, 0 tarjetas, 0 píldoras y 0 botones con relleno. |
| Objetivos | PASS · mínimo 48 px para campo y acciones comprobados en Edge. |
| Recién llegado | SKIP · El resultado de 5.3 corresponde a la versión previa a D2 revisada. |

PASS · App 45 archivos, 468 pruebas Vitest y 9 Node. Shared 10 archivos y 103 pruebas. Typecheck de ambos y OpenSpec estricto 18 de 18. Edge 16 de 16 en Clientes y 14 de 14 en Ajustes.


### Prueba en frío

| Captura | Resultado | Qué interpretó |
|---|---|---|
| [Nombre en edición](E-021/edge-ficha-nombre-en-edicion.png.frio.json) | FAIL · FALLA | Entendió que podía consultar la ficha y abrir WhatsApp. Pasó por alto la edición activa. |
| [Canal desplegado](E-021/edge-ficha-canal-desplegado.png.frio.json) | FAIL · FALLA | Esperó abrir el perfil de una red social al tocar un canal. |
| Ficha nueva en 95c52ac | PASS · PASA | Reconoció el alta al escribir y guardar el nombre. La prueba vigente con ejemplos está en la segunda revisión. |
| [Alta en el selector](E-021/edge-selector-alta-en-linea.png.frio.json) | PASS · PASA | Reconoció el propósito de elegir o registrar a alguien y asignar a Ágata. Expresó duda sobre si el «+» abriría un formulario. |
| [Ficha sin lápiz](E-021/edge-ficha-sin-lapiz.png.frio.json) | PASS · PASA | Al tocar el nombre, dudó entre que no ocurriera nada y poder editar la ficha. |
| [Ficha con lápiz](E-021/edge-ficha-con-lapiz.png.frio.json) | PASS · PASA | Identificó la edición con más certeza y anticipó que se abriría otra pantalla. |

El juez marcó ambas fichas como PASA. Las respuestas sobre tocar el nombre todavía dejan abierta la pregunta para Ignacio. También quedan para su revisión los dos FALLA de edición.

### Primer vistazo

PASS · Las seis capturas de la primera corrida de D2 obtuvieron PASA con un orden explícito. En las cinco fichas se vio primero el nombre o su campo. En el selector se vio primero la búsqueda, seguida del título. La acción quedó detrás de lo importante en los seis registros.

Los SHA-256 de los seis registros coinciden con sus capturas de 360 × 800. LM Studio corrió las pruebas con un solo modelo, google/gemma-4-12b-qat. Al terminar, lms unload --all lo descargó y lms ps confirmó que no quedaban modelos cargados.

## Segunda revisión de 134-A

La revisión independiente de código de 95c52ac registró 0 Blockers, 4 Majors, 1 Minor y 1 Question. D-01 a D-04 se corrigieron. D-06 quedó precisado en D2. En esa ronda quedó 1 Major para Ignacio, D-05. Su decisión posterior y las nuevas pruebas están en D12.

| Hallazgo | Comprobación |
|---|---|
| D-01 · Major | PASS · El botón de regreso y Atrás del sistema esperan el guardado. Edge simula Atrás con el guardado ya iniciado por desenfoque. Si hay conflicto o error, quedan la ficha, el aviso y el texto escrito. Si se guarda, regresa a la lista. |
| D-02 · Major | PASS · Edge activa otro campo y el canal con un clic directo, con y sin desenfoque previo. Cuenta un solo parche de nombre y confirma que el siguiente control se abre tras el éxito. Si falla, el borrador queda disponible para corregirlo o confirmar de nuevo. |
| D-03 · Major | PASS · Edge intercala una revisión de «Agata Carrera» justo antes de escribir «Ágata  Carrera». El selector se actualiza y solo asigna después de que la florista elige. La prueba de repositorio conserva el alta de homónimas desde Clientes. |
| D-04 · Minor | PASS · Edge comprueba el foco y el siguiente Tab después de guardar por teclado, plegar el canal y desplegar el historial. |
| D-05 · Major | Cerrado por D12. Ignacio revisó la prueba en frío con FALLA del nombre en edición y del canal desplegado y eligió el lápiz con subrayado: aceptado por Ignacio el 1 de diciembre. Con D12, la ficha pasa la prueba en frío y el primer vistazo. [Sin lápiz](E-021/edge-ficha-sin-lapiz.png) · [Con lápiz](E-021/edge-ficha-con-lapiz.png) |
| D-06 · Question | PASS · D2 precisa que el aviso aparece si la revisión de la socia sobre el mismo campo ya llegó a este teléfono. Si ambas editaron sin recibir el cambio de la otra, se aplica el último valor aceptado por campo. La reconciliación sigue el protocolo vigente. |

### Segunda revisión de diseño

La evaluación conjunta dejó 0 Blockers abiertos y un Major válido, la ficha vacía sin los ejemplos del resto de la ficha. La florista da de alta con el nombre y completa lo demás conforme lo conoce. Cambiar el nombre del primer campo habría dejado ocultos los otros datos. Fuente D2 revisada y el patrón «Editar en el lugar».

| Hallazgo | Resultado |
|---|---|
| Gemini #1 y #3 | El conteo excluye la barra de pestañas y agrupa los datos relacionados según el protocolo. El «+» de la ficha usa el patrón de la casa. |
| Gemini #2 · Major | PASS · Después del nombre se ven «Canal», «Teléfono» y «Nota», subrayados y en el orden de una ficha llena. La ficha tiene 5 elementos y 0 líneas de ayuda. Edge mide los objetivos de 48 px, confirma que no hay escritura sin nombre y completa los tres datos después del alta. [Ficha nueva a 360 × 800](E-021/edge-ficha-nueva-vacia.png) |
| Gemini #4 · Minor | «5 de 8» cuenta cotizaciones enviadas convertidas y «Ver sus 9 ramos» cuenta el historial. El rótulo queda para decisión de Ignacio. |
| Gemini #5 y #6 | Edge comprueba que la fila «+» crea y asigna. El listón conserva el gesto aprobado. |
| Gemini #7 | La revisión encontró que el lápiz ayuda a reconocer la edición. En la prueba por captura el modelo anticipó otra pantalla. Ignacio decide con la comparación de D-05. |

Las capturas regeneradas coincidieron con la corrida anterior salvo la ficha nueva. Los ejemplos se muestran antes de escribir. Se pueden editar cuando se confirma el nombre. SKIP · Atrás se simuló en Edge. La verificación física de D2 queda para un lote posterior y sigue pendiente la prueba con una florista en esta versión.

### Suites

PASS · App 45 archivos, 469 pruebas Vitest y 9 Node. Shared 10 archivos y 103 pruebas.

### Tipos y OpenSpec

PASS · Typecheck de App y Shared. OpenSpec estricto 18 de 18.

### Edge

PASS · Clientes 20 de 20 y Ajustes 14 de 14. Sin avisos inesperados de consola.

### Prueba en frío de la ficha nueva

FAIL · FALLA. El modelo reconoció el registro de una clienta y que la información aparecía en Clientes. Pasó por alto que se confirma el nombre primero y preguntó qué significa «Canal». Queda como señal para revisión de Ignacio. [Registro](E-021/edge-ficha-nueva-vacia.png.frio.json)

### Primer vistazo de la ficha nueva

PASS · PASA. Con el orden esperado de nombre, ejemplos y regreso, vio primero «Nombre». La acción quedó detrás. El SHA-256 del registro coincide con la captura. Se descargó el único modelo de LM Studio al terminar y se comprobó que no quedó ninguno cargado.

## D12 · Tercera ronda de la ficha de Clientes

La florista reconoce a la persona por su nombre, corrige el dato que está mirando y cotiza para ella desde la misma ficha. Cambiar una etiqueta habría dejado la acción al final del historial. D12, aprobada por Ignacio, reúne Cotizar con el contacto y conserva el historial como una cronología que se recorre con el scroll.

| Recorrido | Evidencia |
|---|---|
| Cotizar | PASS · Escribir, Llamar y Cotizar están en la misma fila. Cotizar abre el selector de ramos con Lía preasignada. Cancelar o mirar sin editar conserva el almacén. Una edición real crea el borrador asociado a Lía. |
| Historial | PASS · Edge recorre hasta el último movimiento con 3, 4, 5, 9 y 10 filas. El contrato falla en copias que reintroducen «+» o «Ver …» en la ficha. |
| Lápices | PASS · Cuatro lápices de tinta de 14 px. Edge abre nombre, teléfono y nota desde sus lápices y mantiene la edición en el lugar. El lápiz del canal abre la ventana. |
| Canal | PASS · Ventana de 264 × 296 px sobre la ficha, con seis opciones y el check en tinta. Edge comprueba el nombre accesible, Escape, foco y siguiente Tab. La selección emite un parche de un campo. Con C-02 la ventana sigue abierta con el aviso y el canal vigente. [Ventana](E-021/edge-ficha-d12-ventana-canal.png) |
| Nivel | PASS · Edge comprueba el moño y el texto dorado en Clienta de casa y el texto normal en Frecuente y Nueva. |
| Lista | PASS · El «+» gris de 48 px queda junto al título con 30 clientas. [Lista](E-021/edge-lista-d12-plus-gris.png) |
| Alta | PASS · «Nombre» enfocado y ejemplos de canal, teléfono y nota en orden, con lápices. Salir sin nombre conserva el almacén. [Ficha nueva](E-021/edge-ficha-d12-nueva-vacia.png) |

Ignacio puede comparar la misma ficha en reposo. **A** es la app con subrayado y lápiz. **B** usa solo el lápiz en la fixture de Edge. [A · Subrayado y lápiz](E-021/edge-ficha-d12-subrayado-lapiz.png) · [B · Solo lápiz](E-021/edge-ficha-d12-solo-lapiz.png)

| Autoauditoría a 360 × 800 | Resultado |
|---|---|
| Elementos visibles | PASS · Ficha 11, ventana 6, lista 4 y ficha nueva 5. El historial cuenta como una lista de datos propios y la barra de pestañas queda fuera del conteo. |
| Texto y adornos | PASS · 0 líneas de ayuda o de propósito, 0 datos repetidos, 0 tarjetas de contenido y 0 píldoras. Se conservaron las tipografías y tamaños aprobados. |
| Dorado, contraste y objetivos | PASS · Un momento dorado en Clienta de casa. Contraste verificado en texto activo, tinta y subrayado. Las acciones, los campos editables y las seis filas de canal tienen objetivo mínimo de 48 px. |
| Recién llegado y Galaxy S21 | SKIP · La prueba con una persona y la verificación física corresponden a una ronda posterior. Las capturas y pruebas de esta ronda se hicieron en Edge con datos ficticios. |

### Suites

PASS · App 45 archivos, 471 pruebas Vitest y 9 Node. Shared 10 archivos y 103 pruebas.

### Tipos y OpenSpec

PASS · Typecheck de App y Shared. OpenSpec estricto 18 de 18.

### Edge

PASS · Clientes 21 de 21 y Ajustes 14 de 14. D11 continúa en Precios y descuentos. Sin avisos inesperados de consola.

### Prueba en frío

| Captura | Resultado | Qué interpretó |
|---|---|---|
| [A · Subrayado y lápiz](E-021/edge-ficha-d12-subrayado-lapiz.png.frio.json) | PASS · PASA | Reconoció Cotizar para Lía y que tocar su nombre permite editar. Anticipó una pantalla aparte. |
| [B · Solo lápiz](E-021/edge-ficha-d12-solo-lapiz.png.frio.json) | PASS · PASA | Reconoció Cotizar para Lía y que tocar su nombre permite editar. También anticipó una pantalla aparte. |
| [Ventana](E-021/edge-ficha-d12-ventana-canal.png.frio.json) | PASS · PASA | Reconoció el cambio de canal. Dudó si una opción se guardaba al tocarla. |
| [Lista](E-021/edge-lista-d12-plus-gris.png.frio.json) | FAIL · FALLA | Reconoció el registro y sus cifras. Tomó el alta como acción principal. |
| [Ficha nueva](E-021/edge-ficha-d12-nueva-vacia.png.frio.json) | PASS · PASA | Reconoció el alta al escribir el nombre y preguntó cómo confirmar. |

Cuatro de cinco capturas obtuvieron PASA. La observación de que se abriría otra pantalla fue igual para A y B. La elección del subrayado y el FALLA de la lista quedan para Ignacio.

### Primer vistazo

PASS · En las variantes A y B se vio el nombre antes que la fila de acciones. En la lista se vio primero el encabezado y en la ficha nueva, «Nombre». FAIL · En la ventana del canal se distinguió el recuadro, sin reconocer los nombres de las opciones entre las primeras zonas. Cuatro de cinco capturas obtuvieron PASA. El FALLA de la ventana queda para Ignacio.

Los cinco registros incluyen el orden esperado y coinciden por SHA-256 con las capturas de 360 × 800. Se descargó el único modelo de LM Studio al terminar y se comprobó que no quedó ningún modelo cargado.

## Decisiones de Ignacio después de D12 (1 de diciembre de 2026)

- **Variante del lápiz:** subrayado y lápiz, que es lo que queda en la app ([captura](E-021/edge-ficha-d12-subrayado-lapiz.png)). D-05 se cierra: Ignacio revisó las pruebas en frío y eligió el lápiz. Con D12, la ficha nueva y las dos variantes pasan la prueba en frío y el primer vistazo.
- **Señales aceptadas por Ignacio:**
  - La lista con el «+» gris falla la prueba en frío: el modelo sigue leyendo el «+» como acción, porque es el único control explícito. Las filas son el contenido.
  - La ventana del canal abierta falla el primer vistazo: la ventana activa llama la atención mientras se elige.
- **Canales nuevos** (llamada, SMS, página web, X, Telegram): pasan a 134-B, porque cambian el modelo compartido.
- **Patrones P1 a P6** del protocolo 08: aprobados por Ignacio.
- **SKIP:** la verificación física de D2 y D12 en el S21 o en el emulador va en el siguiente lote de pantallas, por decisión de Ignacio. Queda registrada como deuda menor.
