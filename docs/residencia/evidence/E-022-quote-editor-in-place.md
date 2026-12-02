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

## Verificación funcional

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
| Elementos visibles | PASS · 12. Regreso, título, nombre, foto, bloque de precio y ganancia, temporada, tamaño, receta, «Ver las 5 flores e insumos», «Agregar flor o insumo», «Para» y «Lista para enviar». |
| Ayudas y línea de propósito | PASS · 0 y 0. |
| Dorado | 0 en reposo. P1 lleva el precio al fondo y P2 usa check de tinta para las opciones. |
| Fondos, píldoras y datos repetidos | PASS · 0 recuadros en el precio, 0 píldoras, chips, segmentos o eyebrows, 0 datos repetidos en reposo. |
| Tamaños | PASS · Título 28, precio 34 y ganancia 22 en serif, nombre de ingrediente 18, cantidad 20, unidad 10.5 y acción 15.5. |
| Contraste | PASS · Sobre crema, tinta 8.20:1, texto secundario 5.04:1, acción azul 4.84:1 y subrayado 3.14:1. |
| Objetivos de 48 px | PASS · Precio, nombre, stepper, tamaño, «Para», «Agregar flor o insumo» y «Lista para enviar» medidos en Edge. |
| Recién llegado | SKIP · falta una prueba con una persona. |
| Prueba en frío | FALLA de interpretación. El juez automático imprimió PASA. La respuesta entendió la edición, pero leyó la acción como «Enviar la cotización final al cliente». La acción prepara la vista previa y pide clienta si falta. |
| Primer vistazo | PASA. Vio la foto, las cifras y después los controles de la receta. |

Se ejecutó `npm run design:cold-open` con Gemma local y `--orden 'precio final grande y ganancia debajo, justo bajo la foto|filas de receta con cantidad|Lista para enviar abajo a la derecha'`. En la primera corrida el juez marcó FALLA por el mismo equívoco. El [JSON de la captura final](E-022/edge-editor.png.frio.json) conserva el dictamen automático y la respuesta literal. `lms unload --all` descargó el modelo al terminar.

### Revisión de código y diseño

| Hallazgo | Severidad | Evidencia |
|---|---|---|
| Una actualización de la sesión recreaba el guardado automático y podía dejar un borrador tras Descartar. | Major · corregido | El editor conserva un escritor por montaje y utiliza la sesión vigente. Edge comprueba un solo borrador y su estado cancelado después del descarte. |
| Descartar con una escritura activa podía guardar también la edición que estaba en cola. | Major · corregido | El repositorio espera la operación activa, descarta la cola y conserva el reintento si falla la cancelación. |
| Percepción de que «Lista para enviar» envía de inmediato. | Major de diseño · pregunta para Ignacio | Se mantuvo el texto aprobado. ¿Conviene conservarlo después de ver la respuesta en frío? |
| El prototipo muestra las pestañas y la ruta de edición existente usa un flujo con regreso. | Question | Se conservó el regreso de la ruta. ¿Deben aparecer también las pestañas dentro del editor? |

La segunda mitad de la revisión comparó las capturas con B y P1–P6. Se verificaron el precio sobre el fondo, el tamaño y el motivo por filas, el alta de 134-A, los subrayados con lápiz y la confirmación junto al regreso. El cierre de revisión con Ignacio queda pendiente.
