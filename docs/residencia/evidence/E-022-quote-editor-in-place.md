# E-022 — Editor de cotización en el lugar

[#164](https://github.com/IgnacioBarEsp/maca-cotizador/issues/164). Evidencia del change `quote-editor-in-place` con recetas y clientas ficticias.

## Línea base

Worktree limpio en `5fb02cd` antes de editar la app. El gate de propuesta dio 13 PASS, 0 FAIL y 0 EXCEPTION. Los tres paquetes tienen sus dependencias instaladas con `npm ci`.

| Validación | Resultado |
|---|---|
| App | PASS · 45 archivos, 471 pruebas de Vitest y 9 de Node |
| Typecheck de app | PASS |
| Shared | PASS · 10 archivos, 103 pruebas |
| Instalación de app | WARN · `glob@11.1.0` obsoleto y 13 avisos de auditoría de dependencias existentes (1 bajo, 7 moderados, 4 altos y 1 crítico) |

PASS · OpenSpec 1.6.0 validó el change con --strict antes de editar la app.

## Verificación funcional de la primera entrega

| Validación | Resultado |
|---|---|
| App | PASS · 46 archivos, 476 pruebas de Vitest y 9 de Node |
| Shared | PASS · 10 archivos, 103 pruebas |
| Typecheck | PASS · App y shared |
| OpenSpec 1.6.0 estricto | PASS · 18 de 18 |
| Project OS, pruebas de diseño y residencia | PASS · `project-os:check`, 17 pruebas de diseño y 24 del validador de residencia |
| Edge a 360 × 800 | PASS · 5 comprobaciones del editor y 35 de regresión de Clientes y Ajustes. El recorrido del editor registró 0 errores y 0 avisos |
| Android físico | SKIP · queda para el siguiente lote |
| Git en Windows | WARN · Git anunció la normalización de finales CRLF a LF en los archivos nuevos. El diff preparado pasó git diff --cached --check |

La prueba de render cubre el corte entre cuatro y cinco filas, la ganancia en centavos y las acciones de reposo. El contrato visual detecta mutaciones que reintroducen chips, segmentos, eyebrows o un fondo o borde alrededor de las cifras. El repositorio comprueba descarte con un guardado en curso, reintento y rechazo ante un borrador cambiado desde otra cuenta. Edge también comprueba que mirar y volver no escribe, que la clienta queda vinculada a un solo borrador y que la copia de la receta conserva el ramo de origen.

### Comparación al centavo

El recorrido monta la app con Expo y la misma receta ficticia en Edge. `MACA_EDITOR_BASELINE` ejecuta el repositorio de cotización de `5fb02cd` en el directorio temporal del recorrido. El modo normal compara precio, costo y todas las referencias contra el [registro de la versión anterior](E-022/precios-5fb02cd.json). También coteja el importe y la ganancia visibles en cada estado.

| Caso | Precio en centavos | Ganancia en centavos | Diferencia de precio y ganancia |
|---|---:|---:|---:|
| Receta de cinco líneas | 48823 | 28685 | 0 |
| Un tallo más | 51164 | 30126 | 0 |
| Sustitución por rosa blanca | 53425 | 31517 | 0 |
| Alta de un insumo | 56415 | 33357 | 0 |
| Tamaño Grande | 97647 | 57371 | 0 |
| Grande con temporada | 119824 | 71018 | 0 |
| Precio escrito y motivo | 48015 | −791 | 0 |

### Capturas de Edge

[Editor](E-022/edge-editor.png) · [Búsqueda](E-022/edge-busqueda.png) · [Tamaño](E-022/edge-tamano.png) · [Motivo](E-022/edge-motivo.png) · [Clienta](E-022/edge-clienta.png) · [Vista previa](E-022/edge-vista-previa.png) · [Regreso](E-022/edge-regreso.png).

Ramo, cantidades, importes y clientas ficticios. La foto es la [demo de rosas rojas de la landing](../../../landing/assets/fotos/demo-rosas-rojas.webp).

### Autoauditoría del paso 5

| Medida | Editor en reposo |
|---|---|
| Paso 0 | Corregir el título ayuda a reconocer la tarea. La edición de receta y clienta también requiere mover las acciones a sus filas. La florista ajusta tallos e insumos según lo que pidió su clienta y comprueba cuánto cobra y gana. Fuente [E-015](E-015-build-quoter.md) y [#164](https://github.com/IgnacioBarEsp/maca-cotizador/issues/164). |
| Elementos visibles | PASS · 12. Regreso, título, nombre, foto, bloque de precio y ganancia, temporada, tamaño, receta, «Ver las 5 flores e insumos», «Agregar flor o insumo», «Para» y «Ver tarjeta». |
| Ayudas y línea de propósito | PASS · 0 y 0. |
| Dorado | 0 en reposo. P1 lleva el precio al fondo y P2 usa check de tinta para las opciones. |
| Fondos, píldoras y datos repetidos | PASS · 0 recuadros en el precio, 0 píldoras, chips, segmentos o eyebrows, 0 datos repetidos en reposo. |
| Tamaños | PASS · Título 28, precio 34 y ganancia 22 en serif, nombre de ingrediente 18, cantidad 20, unidad 10.5 y acción 15.5. |
| Contraste | PASS · Sobre crema, tinta 8.20:1, texto secundario 5.04:1, acción azul 4.84:1 y subrayado 3.14:1. |
| Objetivos de 48 px | PASS · Precio, nombre, stepper, tamaño, «Para», «Agregar flor o insumo» y «Ver tarjeta» medidos en Edge. |
| Recién llegado | SKIP · falta una prueba con una persona. |
| Señal en frío de la primera entrega | FALLA de interpretación. El juez automático imprimió PASA. La respuesta entendió la edición, pero leyó la acción como «Enviar la cotización final al cliente». La acción prepara la vista previa y pide clienta si falta. Ignacio respondió cambiando la etiqueta a «Ver tarjeta»; su señal está en «Señales con «Ver tarjeta»». |
| Primer vistazo de la primera entrega | PASA. Vio la foto, las cifras y después los controles de la receta. |

Se ejecutó `npm run design:cold-open` con Gemma local y `--orden 'precio final grande y ganancia debajo, justo bajo la foto|filas de receta con cantidad|Lista para enviar abajo a la derecha'`. En la primera corrida el juez marcó FALLA por el mismo equívoco. El [JSON del primer editor en f955c8c](https://github.com/IgnacioBarEsp/maca-cotizador/blob/f955c8c0f0e8572909524723bf31e94b693aa3b4/docs/residencia/evidence/E-022/edge-editor.png.frio.json) conserva el dictamen automático y la respuesta literal. `lms unload --all` descargó el modelo al terminar.

### Revisión de código y diseño

| Hallazgo | Severidad | Evidencia |
|---|---|---|
| Una actualización de la sesión recreaba el guardado automático y podía dejar un borrador tras Descartar. | Major · corregido | El editor conserva un escritor por montaje y utiliza la sesión vigente. Edge comprueba un solo borrador y su estado cancelado después del descarte. |
| Descartar con una escritura activa podía guardar también la edición que estaba en cola. | Major · corregido | El repositorio espera la operación activa, descarta la cola y conserva el reintento si falla la cancelación. |
| Percepción de que «Lista para enviar» envía de inmediato. | Major de diseño · decidido por Ignacio | Ignacio eligió «Ver tarjeta» para el pie (D-01 y R-07, abajo). |
| El prototipo muestra las pestañas y la ruta de edición existente usa un flujo con regreso. | Question · decidido | El editor conserva solo el regreso de las vistas internas («Barra de pestañas», abajo). |

La segunda mitad de la revisión comparó las capturas con B y P1–P6. Se verificaron el precio sobre el fondo, el tamaño y el motivo por filas, el alta de 134-A, los subrayados con lápiz y la confirmación junto al regreso. Las decisiones de la revisión posterior se registran abajo.

## Correcciones de las revisiones de código y diseño

Las revisiones independientes de Codex y Antigravity se hicieron sobre `f955c8c`. La tabla registra la respuesta a cada hallazgo.

| Hallazgo | Estado | Resultado y evidencia |
|---|---|---|
| R-01 · Revocación con escritura en cola | Corregido en el saneamiento | Detectado sobre la base `5fb02cd`. El motor invalida las mutaciones dentro de la cola y el editor conserva el ámbito de datos vigente. |
| R-02 · Regreso de Venta en tienda | Corregido | El padre recibe el borrador guardado, con su ID, antes de abrir la venta. Edge ajusta 12 → 13, regresa y vuelve a editar a 14. El almacén conserva un solo ID y una sola creación. |
| R-03 · Fallo de Descartar | Corregido | «Seguir editando» rearma la edición pendiente en el mismo escritor. Repositorio y Edge verifican la escritura por el temporizador sin llamar a `flush()`. Se conserva la protección ante cambios de otra cuenta. |
| R-04 · Cantidad inválida plegada | Corregido | Edge escribe 0 en la quinta fila, pliega y verifica que «Ver tarjeta» y Regresar abren la receta y enfocan esa cantidad. «Guardar borrador» aparece después de corregirla. |
| R-05 · Edición durante la confirmación | Corregido | Edge comprueba que el stepper, la cantidad escrita, el precio y las filas quedan bloqueados. «Seguir editando» devuelve el foco al regreso y reactiva la edición. |
| R-06 · Foco y teclado | Corregido | Edge recorrió tamaño y motivo con flechas, cerró búsquedas y motivo con Escape y comprobó el retorno al control que abrió cada bloque, incluida la misma fila al cambiar rosas rojas por blancas. |
| R-07 · Se confunde preparar con enviar | Decidido por Ignacio | «Ver tarjeta» es la acción del editor. La prueba nueva dejó de atribuirle envío inmediato y sigue sin identificar la vista previa. |
| R-08 · Recuadro exterior | Corregido | El contrato visual comprueba los antecesores del bloque de precio. Los controles negativos añaden un envoltorio con fondo, borde o estilo de hoja de estilos y provocan el fallo esperado. |
| D-01 · Etiqueta de la acción | Corregido por decisión de Ignacio | El editor dice «Ver tarjeta». Edge comprueba «Lista para enviar» como título de la vista previa. |
| D-02 · Venta como elemento 13 | Corregido | «Venta en tienda» solo aparece con «Para» abierto, debajo de la búsqueda y del alta. [Captura de Para](E-022/edge-clienta.png). |
| D-03 · Buscadores distintos | Corregido | Ambos reutilizan la caja B. Edge verifica que el input no tiene contorno y que el contenedor indica el foco. Se conserva la fila de alta de 134-A. [Búsqueda de insumos](E-022/edge-busqueda.png). |
| D-04 · Texto de lista larga | Decidido | Sigue «Ver las N flores e insumos», en línea con el total elegido por Ignacio en 134-A. |
| D-05 · Guardar como ramo nuevo | Corregido | Está junto a las acciones de la vista previa. El nombre se edita subrayado y con lápiz. Guardar y Cancelar son acciones de texto. [Captura de edición](E-022/edge-guardar-ramo.png). |
| D-06 · Motivo obligatorio | Corregido | El motivo obligatorio omite «Sin motivo» y deja 12 px de aire sobre la fila siguiente al desplegarse. [Captura del motivo](E-022/edge-motivo.png). |
| D-07 · Filete del pie fijo | Decidido | El pie queda liso. Las vistas de Precios y la ficha de 134-A usan `Screen` sin pie fijo con filete. |
| D-08 · Confirmación P6 | Corregido | La pregunta se conserva. «Descartar» va en rojo de texto, las tres acciones caben en una línea a 360 px y un filete cierra la franja. [Captura del regreso](E-022/edge-regreso.png). |
| D-09 · Alineación y lápiz | Corregido | El «+» va a ras de la receta. El subrayado sigue el ancho medido del importe y el lápiz mide 14 px. La ganancia tiene 4 px de margen superior. [Captura del editor](E-022/edge-editor.png). |
| D-10 · Fila «Precios de temporada» | Minor aceptado | Se mantiene la fila aprobada por Ignacio para su siguiente revisión. |
| Barra de pestañas | Decidido | El editor conserva solo el regreso de las vistas internas. |

### Decisiones registradas

- El 1 de diciembre de 2026, a las 23:20 en Ciudad de México, Ignacio eligió «Ver tarjeta» para el pie. «Lista para enviar» sigue como título de la vista previa.
- La acción de venta queda dentro de «Para» y conserva su función.
- La lista larga sigue mostrando el total, como en 134-A.
- El pie del editor conserva la superficie lisa de las referencias aprobadas.
- La pregunta «¿Descartar este borrador?» se conserva.
- «Precios de temporada» queda como Minor aceptado hasta la revisión de Ignacio.
- Las vistas internas del editor navegan con regreso.
- R-01 era deuda previa del motor compartido, registrada en [#169](https://github.com/IgnacioBarEsp/maca-cotizador/issues/169). El saneamiento se integra en #164 como D7 y declara `auth-security` y `data-migration-sync`.

### Validación de las correcciones

Las capturas vigentes se generaron en Edge a 360 × 800 con el mismo ramo ficticio y la foto demo. En reposo se conservan 12 elementos, cero líneas de ayuda y el precio y la ganancia sobre el fondo. Se mantiene la comparación de los siete casos al centavo. En ese corte quedó pendiente el lote de Android. El resultado del lote está al final de esta evidencia.

| Validación | Resultado |
|---|---|
| App | PASS · 476 pruebas de Vitest y 9 de Node, typecheck PASS |
| Shared | PASS · 103 pruebas, typecheck PASS |
| OpenSpec local estricto | PASS · 18 de 18 |
| Project OS y guion de diseño | PASS · `project-os:check` y 17 pruebas del guion |
| Edge a 360 × 800 | PASS · 10 comprobaciones del editor y 35 de Clientes y Ajustes. El recorrido del editor registró 0 errores y 0 avisos |

### Señales con «Ver tarjeta»

Se repitió `npm run design:cold-open` con Gemma local y `--orden 'precio final grande y ganancia debajo, justo bajo la foto|filas de receta con cantidad|Ver tarjeta abajo a la derecha'`. El recibo coincide por SHA-256 con la captura vigente y LM Studio quedó sin modelos tras `lms unload --all`. [Respuesta literal y dictamen automático](E-022/edge-editor.png.frio.json).

| Medida | Resultado |
|---|---|
| Prueba en frío | FALLA de interpretación. Reconoció para qué sirve el editor y dejó de atribuirle un envío inmediato. Identificó editar la receta como acción principal y preguntó «¿Qué significa 'Ver tarjeta' al final?». El juez automático imprimió PASA al tratar esa duda como secundaria. FALLA, aceptado por Ignacio: la etiqueta es la que él eligió el 1 de diciembre y se conserva (protocolo 08). |
| Primer vistazo | PASA. Vio la foto, las cifras y los controles de la receta. «Ver tarjeta» quedó fuera de las tres zonas dominantes. |

## Saneamiento de R-01

El 2 de diciembre el motor pasó a cerrar la escritura de la sesión revocada antes de borrar su copia local. La comprobación se ejecuta dentro de la cola de mutaciones. El editor conserva el ámbito con el que abrió, descarta los guardados invalidados y omite su aviso de guardado cuando la app ya está en otro ámbito. El bloqueo conserva el mismo ámbito. El Worker, el contrato de sincronización y el formato de las bases conservan sus versiones.

- **Motor compartido.** Las pruebas de estado revocado comprueban que la cola rechaza una escritura obsoleta y que quedan cero registros y operaciones pendientes. Una limpieza interrumpida se reintenta con la escritura cerrada.
- **Renovación y reapertura.** La revisión de OpenCode señaló dos bordes que se reforzaron en `07e89d7`. La renovación usa el mismo motor y la misma cola. Un motor vinculado comprueba la marca local de revocación antes de escribir. Shared ejerce ambos casos con datos ficticios. El bloqueo de app y web conserva el ámbito mientras el almacén siga abierto.
- **Editor.** El repositorio descarta los guardados invalidados y no los reintenta. Edge mantiene el mismo borrador mientras el editor se bloquea y desbloquea con un guardado pendiente.
- **Privilegios y recuperación.** Se conserva el modelo del teléfono perdido de [E-012](E-012-product-base-and-catalog.md), con una comprobación local adicional para la escritura. Las rutas, permisos y credenciales del Worker conservan su contrato. El ensayo de respaldo y restauración de E-012 sigue aplicando al formato. Revertir el PR y reinstalar la versión anterior conserva la lectura de los datos no revocados.

| Comprobación | Resultado |
|---|---|
| App | PASS · 477 de Vitest, 9 de Node y typecheck |
| Shared | PASS · 107 pruebas y typecheck |
| Worker | PASS · 123 pruebas y typecheck |
| OpenSpec local estricto | PASS · 18 de 18 |
| Edge a 360 × 800 | PASS · 11 comprobaciones del editor y 35 de Clientes y Ajustes |

## Lote de Android · 2 de diciembre de 2026

El APK de QA de `07e89d7` incluye `arm64-v8a` y `x86_64`. La firma, el hash instalado y la alineación ZIP y ELF de 16 KB de las 42 bibliotecas pasaron. La app de QA arranca en `maca_qa`, Android 15 a 360 × 800 dp, con su propio almacén cifrado y catálogo ficticio de prueba local. El SHA-256 verificado es `0ef82c2f76bb7861a1af368dc99198e92e111989d00c97e65be19ea875e80700`.

| Recorrido | Resultado |
|---|---|
| Editor #164 | PASS · Stepper de 12 a 13, reemplazo en la misma fila, búsqueda por el «+» e incorporación al borrador, selección de clienta y «Ver tarjeta». Atrás del sistema dentro del intervalo de autosave mostró la confirmación. Guardar borrador regresó al selector. |
| Clientes D2 y D12 | PASS · Nombre, nota, teléfono y canal se cambiaron en la misma ficha. Los cuatro datos se conservaron al reabrir. «Cotizar» abrió el selector de ramos y precargó a la clienta en «Para». |
| TalkBack en dispositivo físico | SKIP · Este lote verificó los recorridos táctiles y el teclado nativo en el emulador. |

Las capturas del lote se conservan en la carpeta privada. Gradle informó advertencias de APIs obsoletas en sus plugins. El APK se compiló, instaló y ejecutó con el SDK local.

La verificación cierra R-01 y las deudas de Android del editor y de Clientes. El registro conserva los tres hallazgos y sus resoluciones.

El gate de archivo pasó 17 de 17 y el plan de producto volvió a quedar activo con 3 de 5 unidades de deuda. OpenSpec integró las tres capacidades el 2 de diciembre de 2026.
