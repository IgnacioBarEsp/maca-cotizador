## Context

El detalle pertenece a Pedidos y cruza F-07, F-08, F-09 y F-09b. La florista identifica el ramo y el compromiso de entrega, prepara y entrega. Puede cobrar en cualquier etapa. Un cambio de etiqueta no resuelve la distancia entre el saldo y la confirmación.

## Goals / Non-Goals

El detalle conserva las acciones vigentes, los importes derivados, el historial y las validaciones de entrega. La interfaz es el único punto de cambio operativo. No hay migración, dependencia nueva, costo ni cambio de licencia.

## Decisions

| Tramo | Acción y lugar | Resultado y salida |
|---|---|---|
| F-08 | Abrir la fila desde Pedidos | Hora y persona arriba. Atrás vuelve a la lista. |
| F-09 | Avanzar desde el pie fijo | Armar, listo y entregar. Una corrección conserva el historial y exige motivo. |
| F-09 | Decidir en la hoja de entrega | Cobrar abre la hoja de pago y devuelve a la confirmación. Entregar con saldo exige una elección explícita y conserva los datos requeridos. Volver cierra sin escribir. |
| F-07 | Anotar el pago en una hoja corta | El importe actualizado se ve en la ficha. Anular con confirmación agrega el movimiento inverso. |
| F-09b | Abrir la hoja de cancelación desde la última fila | Se exige acuerdo. El pedido cancelado permanece en su lista y la cancelación es terminal. |

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | [P-01 F′](../../../docs/residencia/ux/11-galeria.md#pantallas). Gemini y Codex favorecieron F; gemma-26b favoreció E. |
| Huecos y distancia | La hora y la persona quedan junto al estado. El pie fijo deja el contenido desplazable. |
| Alcance de los patrones | Excepciones locales para tarjeta, barra, saldo acentuado y botón principal. Una sola hoja a la vez. |
| Símbolos | Los tres rótulos indican avance sin ofrecer navegación. El saldo se indica con palabras y monto. |
| Familia | Crema, serif, tinta y contorno de la casa. |

E reduce la lectura pero pliega el compromiso de entrega. D alarga el recorrido. F′ deja una sola acción principal en el pie y usa el componente de contorno para el cobro.

### Correcciones de la revisión adversarial

- **Código M1.** La propuesta de cobro sigue el saldo mientras el importe esté intacto. Si se editó, un pago o una anulación posterior conserva el texto y bloquea el guardado hasta revisar. «Liquidar restante» permite elegir el saldo nuevo con un toque. La escritura serializada vuelve a comprobar el saldo revisado al anexar el pago. Un sobrepago deliberado sigue permitido.
- **Código M2.** La pausa se anuncia dentro de la hoja y bloquea las acciones que escriben. «Volver» sigue disponible durante la pausa. Escape y Atrás también respetan la escritura en curso.
- **Diseño.** La ficha muestra una sola cifra protagonista y deja «Pagado … de …» como dato secundario. Con saldo cero o a favor, «Ver pagos» abre el historial con anulación y pago adicional deliberado. La barra indica el paso actual con un trazo más grueso y un nombre accesible. Los signos de apertura van en tinta y el dorado señala únicamente el monto adeudado.
- **Entrega y cobro.** La recolección precarga un nombre editable cuando se conoce. Los campos exigidos muestran el requisito pendiente junto a la acción y la hora inicial corresponde al momento de apertura en la florería, con formato de 12 horas. Una división separa el cobro de los datos de entrega. Web expone un diálogo con nombre y mueve el foco al encabezado al ir y volver, conservando el borrador. El pago propone la última forma vigente e incluye de nuevo el atajo de anticipo en la entrada ordinaria.
- **Lectura y alcance táctil.** Miniatura junto al título, metadatos de al menos 13 sp en gris AA y 28 dp de espacio inferior, además del pie fijo fuera del área desplazable. La variante F′ y sus excepciones locales de las reglas 2, 4 y 5 quedan registradas en [P-01](../../../docs/residencia/ux/11-galeria.md#pantallas).

Las revisiones y sus comprobaciones de cierre están en [Evidencia local](#evidencia-local). Los 25 toques pertenecen a la medición histórica. Con P-01 se estiman 23 hasta volver a medir la venta completa.

### Recuperación del recorrido de conversión

`test-order-conversion.mjs` ya fallaba antes de #235. El recorrido dependía de un WebP ausente y aún esperaba el título, el mensaje de fecha y el nombre de Atrás anteriores. La prueba usa un WebP sintético y observa el encabezado «Apartar el pedido» con los nombres debajo, como documenta A-21 en el [diseño de #208](../archive/2026-12-09-app-soul-foundations/design.md). El delta alinea el requisito de conversión con ese diseño. El recorrido completo vuelve a pasar en Edge.

## Risks / Trade-offs

La prueba de diseño conserva el saldo plano y las filas del cierre. Su control negativo de margen comprueba los 20 dp del pie fijo y el recorrido mide el margen de las filas del contenido. El comprobante aparece en una fila en pedidos activos y usa la acción principal de F′ en pedidos entregados. El contrato de sonido sigue exigiendo el sonido solo al guardar, con la comprobación del saldo en esa misma llamada desde entrega. La prueba de saldo cero exige la fila «Ver pagos» en vez del botón de cobro.

La fecha y hora programadas son valores locales de la florería. Se formatean sin convertirlos a otro huso. Se conservan los campos de recepción requeridos y el borrador de entrega se mantiene al abrir el pago. Al confirmar con saldo se registra la entrega existente, sin crear un pago. Ante una regresión, revertir el commit y comprobar que el detalle anterior lee los pedidos guardados.

## Evidencia local

Verificación del 10 de diciembre de 2026 sobre `ca9c87d` y los ajustes locales de cierre, con datos ficticios. [E-048](../../../docs/residencia/evidence/E-048-order-detail-p01-archive.md) recoge el cierre de accesibilidad y la recuperación del recorrido de conversión.

| Validación | Resultado |
|---|---|
| Vitest, TypeScript y OpenSpec | PASS. 607 pruebas en 56 archivos de la app y TypeScript sin errores. OpenSpec estricto se reejecuta en el gate. |
| Recorridos en Edge | PASS. Detalle con cuatro pedidos ficticios y comprobante. Se verificaron el sobrepago, la pausa, la escritura en curso, la corrección y la cancelación al reabrir. El recorrido exige que se conserven el importe y la forma guardados durante sync, tanto al conservar Efectivo como al elegir Depósito. El comprobante recupera errores de imagen y conserva el pie fijo. |
| Roles, nombres y teclado en web | PASS. Pedidos abre la ficha por nombre accesible con folio. Una sola hoja con rol y nombre de diálogo, foco en el encabezado y regreso a la entrega con el borrador. Se comprobaron textos de campo, botón y radio por rol y nombre, alertas, pista de hora asociada, Escape, Atrás, Espacio y cierre por teclado. El recorrido mide el margen lateral y un objetivo de al menos 48 px en la hoja pequeña. |
| Capturas y tamaños | PASS en Edge. Se guardaron 13 PNG con «Por armar», «Listo con saldo», la hoja de entrega y «Entregado» a 360 × 800, más la hoja a 320 × 560 y a ese tamaño con el texto al 200 % simulado. La fecha completa se ajusta a varias líneas cuando hace falta. «Entregar con saldo pendiente» y «Volver» conservan sus etiquetas completas y quedan accesibles por desplazamiento vertical. |
| Tecnología asistiva | PASS de la revisión web en Edge. Se verificaron roles, nombres, foco y exposición de los anuncios como `alert` y `status` en el navegador. Lector real y Galaxy S21 en SKIP para el lote de APK con TalkBack. |
| Estados y red restringida | PASS en Edge. Una fixture local del recorrido pasó por «Abriendo MACA…» y volvió a la app, mostró «No encontré pedidos con esa búsqueda» y permitió guardar un abono ficticio con Edge offline. Se comprobó que una solicitud nueva fallaba sin red y que el importe y la forma se conservaban al reabrir la ficha. El recorrido también induce un fallo de escritura y comprueba la recuperación. |
| Rollback | PASS. En una copia aislada se restauraron los 17 archivos modificados a su contenido de `7f10f97`, se verificó el SHA de cada blob restaurado y se retiraron los ocho archivos añadidos por #235. Vitest de la app anterior pasó 601 pruebas en 56 archivos. Se reutilizaron las dependencias locales y los casos de lectura de pedidos y pagos pasaron. |

### Comparación con P-01 F′

| Pregunta de [08](../../../docs/residencia/ux/08-protocolo-de-diseno.md) | Observación en las capturas |
|---|---|
| Huecos y distancia | Hora, persona y avance aparecen en el primer vistazo. El cobro queda junto al importe en la ficha y la hoja, y el siguiente paso sigue visible en el pie. |
| Patrones | Como registra [P-01](../../../docs/residencia/ux/11-galeria.md#pantallas), la estructura F de tres pasos conserva sus excepciones locales en F′. El cobro usa contorno, la entrega queda bajo sus campos y el botón lleno se reserva al pie. Una división separa el pago del registro de entrega. |
| Símbolos | El grosor indica la etapa actual y las etiquetas nombran cada etapa. El dorado acentúa el importe adeudado junto a «Falta cobrar». Las filas desplegables mantienen el signo junto a su nombre. |
| Familia | Fondo crema, encabezado serif, texto tinta y contornos son coherentes con las capturas de [Clientes](../../../docs/residencia/evidence/E-019/qa-07-clientes.png) y [Precios y descuentos](../../../docs/residencia/evidence/E-020/edge-e1-reposo.png). |

### Revisión adversarial de código y diseño

- CX-A01r revisó el saldo obsoleto y la salida durante una pausa. Gemini-A01r revisó la doble cifra de deuda, la invitación a cobrar en cero, los campos obligatorios, los metadatos y la jerarquía visual.
- CX-A01r2 confirmó las correcciones de código y encontró un Major adicional en el método de pago durante sync. Gemma-A01r2 registró el contraste de metadatos y la señal de edición como observaciones menores tras el contraste con las capturas.
- CX-A01r3 confirmó por inspección que `ca9c87d` corrige ese Major y el mensaje de sobrepago. No encontró Blockers ni Majors nuevos en el ajuste. El recorrido de esta entrega ejecutó las dos regresiones de método con comprobación del asiento persistido y completó el cotejo visual de P-01.

### Validación documental

Se verificaron destinos y anclas relativos de los Markdown modificados por #235. Desde el README del repositorio se llega al índice de residencia en un salto y al protocolo 08, al mapa de flujos 10, a la galería 11 y a E-048 en dos. El índice de ingeniería y su mapa de contexto mantienen la precedencia de código, specs y evidencia local. E-048 registra la elección de F′, las comprobaciones en Edge y el alcance pendiente del lote de APK. Los ejemplos y las capturas del recorrido usan datos ficticios.
