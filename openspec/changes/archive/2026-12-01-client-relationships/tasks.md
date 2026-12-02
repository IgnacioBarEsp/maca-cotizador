Issue de origen: [#134](https://github.com/IgnacioBarEsp/maca-cotizador/issues/134). **Advances:** #134-A. **No cierra:** #134, porque 134-B y 134-C quedan fuera.

Cada tarea se marca solo cuando su evidencia existe. Toda la evidencia se registra en `docs/residencia/evidence/E-021-client-relationships.md` y sus anexos.

## 0. Preparación

- [x] 0.1 Después de fusionar #121, comprobar que no hay otro change grande activo, llevar este borrador a `openspec/changes/client-relationships/` y verificar Historia Original, Enriquecida y bloque `project-os-readiness:pre-propose` de #134.
  - **Evidencia esperada en E-021:** `npm run sdd:ready:propose -- --issue 134` con resultado completo; cualquier FAIL o EXCEPTION impide aplicar.
- [x] 0.2 Confirmar el commit de `main` y registrar la línea base de pruebas antes de tocar código, sin reutilizar las cifras de E-019 como si fueran nuevas.
  - **Evidencia esperada en E-021:** commit, archivos y cantidades de `npm test` en `product/app` y `product/shared`.

## 1. Proyecciones y reglas puras de relación

- [x] 1.1 Ampliar `ClientRecord` y `readClient` con `createdAt`, sin tocar `ClientInput`, el diccionario compartido ni el Worker.
  - **Evidencia esperada en E-021:** prueba de repositorio que lee una ficha ficticia y conserva su instante; suites existentes de clientes sin regresión.
- [x] 1.2 Proyectar los ids de clientes con cotizaciones/pedidos ilegibles y el caso sin `clientId` legible, separando pagos y conservando los contadores globales actuales.
  - **Evidencia esperada en E-021:** casos positivos y negativos para registro asociado, no asociado, tombstone, spike excluido y pago ilegible sin efecto en las cifras.
- [x] 1.3 Crear la función pura de relación con `sentQuotes`, `eligibleOrders`, `deliveredOrders`, `quoteCount`, `orderCount`, conversión, dato de lista y nivel de D4/D5.
  - **Evidencia esperada en E-021:** pruebas con datos ficticios para 5 de 8, `sentAt` frente a estado actual, aceptada sin pedido, `order.quoteId`, doble pedido de una cotización, otra clienta y denominador cero.
- [x] 1.4 Cubrir los bordes de pedidos y niveles: Nueva 0 y 1, Frecuente 2 y 5, Clienta de casa 6; cancelados y prácticas excluidos; entregado vinculado aún `pending` incluido; conversión pendiente incluida y cancelada excluida.
  - **Evidencia esperada en E-021:** tabla de casos límite en PASS y casos negativos que impiden contar cancelados/prácticas.
- [x] 1.5 Implementar la cronología de D7 y los avisos de D6, incluida la ausencia de «0 de 0», NaN o afirmaciones de vacío cuando la lectura es parcial.
  - **Evidencia esperada en E-021:** pruebas de orden/desempate, conversión sin fila duplicada, cancelado fuera de cifras, ilegible atribuido y no atribuido.

## 2. Lista y ficha aprobadas

- [x] 2.1 Extraer lista/ficha a una pieza presentacional separada del formulario. La lista muestra el nombre en serif, el dato prioritario de D1 y, en las clientas de casa, el moño de la ficha (alternativa A de `prototipo-134-lista.html`), conserva búsqueda/alta y no contiene precios, saldos, folios ni estados.
  - **Evidencia esperada en E-021:** prueba de render con «Lía Ficticia» y casos «2 pedidos», «1 cotización» y «Nueva»; aserciones negativas para importes/estados.
- [x] 2.2 Evidencia histórica del orden original, actualizado por 2.9: nombre serif, moño/nivel, canal/desde, Escribir/Llamar, listón y «N de M», nota, historial y «+». Sin rótulo «Sus ramos», tarjetas, píldoras ni líneas de ayuda.
  - **Evidencia esperada en E-021:** prueba de render con 5 de 8 y autoauditoría del ejemplo con 12 elementos, 0 ayudas, un momento dorado y 0 repeticiones.
- [x] 2.3 Evidencia histórica, sustituida por 2.8. La primera implementación abrió `ClientForm` con nombre o nota enfocados y conservó validación, duplicados y concurrencia.
  - **Evidencia esperada en E-021:** pruebas de foco/origen de apertura y guardado con base; prueba existente de teléfono repetido en PASS.
- [x] 2.4 Dar formato al canal y al mes de `createdAt` en la zona del taller para todos los canales existentes, sin agregar `llamada`, `recomendacion`, cumpleaños ni descubrimiento.
  - **Evidencia esperada en E-021:** casos de WhatsApp, Instagram, Facebook, visita, plataforma, otro y cambio de mes por zona horaria, todos ficticios.

- [x] 2.5 Evidencia histórica, sustituida por 2.9 en la ficha. Con más de 4 movimientos, D11 mostraba los 3 más recientes, la fila «Ver sus N ramos ›» y el «+» debajo. Con 4 o menos se mostraban todos.
  - **Evidencia esperada en E-021:** pruebas de render con 3, 4, 5 y 9 movimientos; recorrido de Edge que despliega la lista y alcanza el «+» sin desplazar al abrir; captura nueva de la ficha.
- [x] 2.6 Aplicar D11 en Precios y descuentos (E1): con más de 4 precios, mostrar la base y los 2 siguientes, «Ver tus N precios ›», «+» y «Calcular porcentaje ›». Desplegar la lista sola si se agrega una fila con «+», si G1 inserta un precio fuera de las 3 visibles o si una selección, edición o deshacer cae en una fila oculta.
  - **Evidencia esperada en E-021:** pruebas con 3, 4, 5 y 10 precios; los recorridos de Edge de Ajustes siguen pasando y un caso nuevo cubre la inserción de G1 en la quinta posición y el deshacer de una fila oculta; captura nueva de E1 con muchos precios.
- [x] 2.7 Subir el «+» de la lista de Clientes a la fila del título (D11). La lista no se recorta.
  - **Evidencia esperada en E-021:** prueba de que el «+» es alcanzable sin desplazar con 30 clientas ficticias; captura nueva de la lista.

- [x] 2.8 Aplicar la D2 revisada: el nombre, la nota, el teléfono y el canal se editan en el lugar; una clienta nueva se crea en una ficha vacía desde Clientes y en una fila «+» desde «¿Para quién es?». Retirar `ClientForm` de los tres caminos y conservar la validación, la normalización, el duplicado, la base y C-02.
  - **Evidencia esperada en E-021:** pruebas de render y de repositorio por campo, incluidos el nombre vacío, el teléfono duplicado, el conflicto con la socia y el cambio de canal; recorridos de Edge sin ninguna pantalla de formulario; capturas nuevas de la ficha editando, la ficha nueva vacía y el selector con la fila «+»; prueba en frío; antes y después con lápiz para la pregunta a Ignacio.

- [x] 2.9 Aplicar D12 a la ficha de Clientes y al «+» de la lista. Agrupar Cotizar con Escribir y Llamar, mostrar el historial completo, sumar los lápices, abrir el canal en una ventana pequeña y reservar el moño a Clienta de casa.
  - **Evidencia esperada en E-021:** contrato negativo para el «+» y «Ver …» de la ficha, recorridos de Edge, cinco capturas a 360 × 800 y sus pruebas en frío y de primer vistazo. La comparación de subrayados vive en la fixture.

## 3. Contacto y nueva cotización

- [x] 3.1 Agregar el ayudante de contacto y el icono de teléfono. Escribir abre `wa.me` con el E.164 sin `+`; Llamar abre `tel:` con E.164; sin teléfono quedan desactivados y con objetivo de 48 px.
  - **Evidencia esperada en E-021:** URLs exactas con teléfono ficticio, estado desactivado y aserción de que no hay mensaje prellenado, hoja de compartir ni envío automático.
- [x] 3.2 Conectar Cotizar (antes «+») al selector de ramos y preasignar `clientId` con el borrador existente. Conservar «solo mirar no guarda» y el regreso a la ficha al cancelar o salir.
  - **Evidencia esperada en E-021:** prueba de ruta/render que abre una cotización para Lía Ficticia sin pedir otra vez la clienta, y prueba de cancelación sin nuevo registro.
- [x] 3.3 Mantener el historial tocable hacia cotización/pedido y el regreso a Clientes.
  - **Evidencia esperada en E-021:** rutas actualizadas en PASS y recorrido físico/web registrado sin datos reales.

## 4. Contrato visual y accesibilidad

- [x] 4.1 Agregar el token sólido del subrayado, reutilizar el moño de `OrderKit` como único dorado y aplicar serif, listón de tinta, divisores condicionados y objetivos de 48 px del diseño.
  - **Evidencia esperada en E-021:** medición de contraste del subrayado ≥ 3:1 sobre crema, texto ≥ 4.5:1 e indicadores ≥ 3:1; auditoría de objetivos.
- [x] 4.2 Ampliar `designContract.test.ts` para la pieza de Clientes: serif, moño único, subrayado, orden de la ficha y ausencia de `formatMoney`, `paymentSummary`, folios, estados, tarjetas, píldoras, eyebrows, `rgba`, interletrado negativo, punto final y recortes.
  - **Evidencia esperada en E-021:** contrato en PASS y mutaciones negativas sobre una copia que demuestran que un precio/estado o patrón genérico reintroducido hace fallar la prueba.
- [x] 4.3 Ejecutar vocabulario y pruebas de accesibilidad aplicables; clasificar cualquier aviso inesperado en vez de silenciarlo.
  - **Evidencia esperada en E-021:** resultados y clasificación de warnings; nombres accesibles sin texto de instrucciones adicional.

## 5. Capturas y prueba del recién llegado

- [x] 5.1 Capturar en **Edge a 360 × 800 px** y en el **Galaxy S21 físico** la lista, la ficha 5 de 8, el editor abierto al tocar nombre/nota y la cotización preasignada. Comparar la ficha con `prototipo-134-ficha.html`; documentar cualquier diferencia. Usar solo Lía Ficticia y ramos/teléfonos ficticios.
  - **Evidencia esperada en E-021:** PNG lado a lado para ambos entornos, versión/commit de la compilación y apertura verificada de cada imagen; ningún dato real de clientas.
  - Cierre: Edge a 360 × 800 en cada ronda, la última con D12. En el S21 se probaron la lista y la ficha con los APK de `fc63190` y `a32d72b`; la edición en el lugar (D2 y D12) va en el lote físico por decisión de Ignacio y queda como deuda menor.
- [x] 5.2 Completar en ambas capturas la autoauditoría del protocolo: ≤12 elementos en el ejemplo, 0 ayudas, un dorado, 0 tarjetas/píldoras/repeticiones, contraste y objetivos de 48 px.
  - **Evidencia esperada en E-021:** tabla por vista con PASS/FAIL real; los estados de error o integridad se registran por separado del diseño base.
  - Cierre: autoauditoría de la lista y la ficha en E-021 (Edge y S21), y de D12 en su sección.
- [x] 5.3 Realizar la **prueba del recién llegado** con una persona que no haya participado en la implementación: durante 5 segundos ve la ficha ficticia y nombra qué hacen nombre, nota, Escribir, Llamar y Cotizar sin explicación previa.
  - **Evidencia esperada en E-021:** fecha, contexto y respuestas observadas; FAIL si necesita ayuda, sin convertir una autoevaluación del implementador en PASS.
  - Cierre: WARN parcial con una persona ajena (nota de voz transcrita en local); su sugerencia del lápiz se adoptó en D12.

## 6. Verificación, revisión y cierre

- [x] 6.1 Ejecutar suites completas de `product/app` y `product/shared`, `typecheck` y validación estricta de OpenSpec; comparar con 0.2.
  - **Evidencia esperada en E-021:** comandos, cifras y resultado, sin pruebas perdidas; `SKIP` nunca se contará como PASS.
- [x] 6.2 Hacer revisión adversarial independiente de código y diseño, incluidos los pasos 0–5 del protocolo, privacidad, fórmulas, límites de nivel, ilegibles y regresiones de edición/navegación.
  - **Evidencia esperada en E-021:** informe con hallazgos Blocker/Major/Minor/Question y 0 Blocker/0 Major abiertos antes de cerrar.
  - Cierre: dos revisiones independientes de código (C-01 a C-06 y D-01 a D-06) y dos de diseño con Gemini, todo corregido; D-05 lo cerró Ignacio al elegir el lápiz en D12. 0 Blockers y 0 Majors abiertos.
- [x] 6.3 Escribir `readiness.json`, ejecutar `npm run sdd:ready:archive -- --change client-relationships --run-local`, archivar con el OpenSpec local fijado y sincronizar specs. Cerrar mediante PR/CI, dejando #134 abierto para B/C.
  - **Evidencia esperada en E-021:** salida del gate, specs sincronizadas, checks del PR y enlace de fusión; checks ausentes/cancelados no son éxito.
  - Cierre: readiness.json con referencias a E-021, revisión de las seis guías (04 actualizada) y deuda capturada (verificación física de D2 y D12). El gate se repite tras esta marca; el archivo y el PR siguen.
