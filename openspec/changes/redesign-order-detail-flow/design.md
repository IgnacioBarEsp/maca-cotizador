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

| Elección | Huecos y distancia | Patrones | Símbolos | Familia |
|---|---|---|---|---|
| Elegido por delegación, [P-01 F′](../../../docs/residencia/ux/11-galeria.md#pantallas). Gemini y Codex favorecieron F; gemma-26b favoreció E. | La hora y la persona quedan junto al estado. El pie fijo deja el contenido desplazable. | Excepciones locales para tarjeta, barra, saldo acentuado y botón principal. Una sola hoja a la vez. | Los tres rótulos indican avance sin ofrecer navegación. El saldo se indica con palabras y monto. | Crema, serif, tinta y contorno de la casa. |

E reduce la lectura pero pliega el compromiso de entrega. D alarga el recorrido. F′ deja una sola acción principal en el pie y usa el componente de contorno para el cobro.

### Correcciones de la revisión adversarial

- **Código M1.** La propuesta de cobro sigue el saldo mientras el importe esté intacto. Si se editó, un pago o una anulación posterior conserva el texto y bloquea el guardado hasta revisar. «Liquidar restante» permite elegir el saldo nuevo con un toque. La escritura serializada vuelve a comprobar el saldo revisado al anexar el pago. Un sobrepago deliberado sigue permitido.
- **Código M2.** La pausa se anuncia dentro de la hoja y bloquea las acciones que escriben. «Volver» sigue disponible durante la pausa. Escape y Atrás también respetan la escritura en curso.
- **Diseño.** La ficha muestra una sola cifra protagonista y deja «Pagado … de …» como dato secundario. Con saldo cero o a favor, «Ver pagos» abre el historial con anulación y pago adicional deliberado. La barra indica el paso actual con un trazo más grueso y un nombre accesible. Los signos de apertura van en tinta y el dorado señala únicamente el monto adeudado.
- **Entrega y cobro.** La recolección precarga un nombre editable cuando se conoce. Los campos exigidos muestran el requisito pendiente junto a la acción y la hora inicial corresponde al momento de apertura en la florería, con formato de 12 horas. Una división separa el cobro de los datos de entrega. Web expone un diálogo con nombre y mueve el foco al encabezado al ir y volver, conservando el borrador. El pago propone la última forma vigente e incluye de nuevo el atajo de anticipo en la entrada ordinaria.
- **Lectura y alcance táctil.** Miniatura junto al título, metadatos de al menos 13 sp en gris AA y 28 dp de espacio inferior, además del pie fijo fuera del área desplazable. La variante F′ y sus excepciones locales de las reglas 2, 4 y 5 quedan registradas en [P-01](../../../docs/residencia/ux/11-galeria.md#pantallas).

Las dos revisiones originales ya cubren código y diseño. Sus hallazgos correctivos aplicables se atendieron en la segunda ronda. La comparación humana de las capturas y el lector de pantalla quedan pendientes para el cierre. Los 25 toques pertenecen a la medición histórica. Con P-01 se estiman 23 hasta volver a medir la venta completa.

### Deuda del recorrido de conversión

`test-order-conversion.mjs` ya fallaba antes de #235. La revisión de código comprobó que el recorrido exige copiar un WebP de demostración ausente en ambos árboles y espera un título con ramo y clienta, mientras `OrderWizard` muestra «Apartar el pedido» en ambos. La spec activa de conversión pide ramo y clienta en el título. Queda pendiente reconciliar esa divergencia y hacer autónoma la prueba con un recurso sintético. El recorrido se mantuvo fuera del alcance correctivo. Para el comprobante se generó un WebP sintético dentro de su propia fixture.

## Risks / Trade-offs

La prueba de diseño conserva el saldo plano y las filas del cierre. Su control negativo de margen comprueba los 20 dp del pie fijo y el recorrido mide el margen de las filas del contenido. El comprobante aparece en una fila en pedidos activos y usa la acción principal de F′ en pedidos entregados. El contrato de sonido sigue exigiendo el sonido solo al guardar, con la comprobación del saldo en esa misma llamada desde entrega. La prueba de saldo cero exige la fila «Ver pagos» en vez del botón de cobro.

La fecha y hora programadas son valores locales de la florería. Se formatean sin convertirlos a otro huso. Se conservan los campos de recepción requeridos y el borrador de entrega se mantiene al abrir el pago. Al confirmar con saldo se registra la entrega existente, sin crear un pago. Ante una regresión, revertir el commit y comprobar que el detalle anterior lee los pedidos guardados.

## Evidencia local

| Validación | Resultado |
|---|---|
| Vitest de la app | PASS, 607 pruebas en 56 archivos. Incluye F-07 a F-09b, contrato visual, pausa, forma de pago vigente y rechazo de saldo obsoleto dentro de la escritura local. |
| Tipos y OpenSpec | PASS para `npx tsc --noEmit` y para 20 validaciones estrictas de OpenSpec. |
| Recorridos en Edge | PASS, dos guiones con datos ficticios. Detalle en cuatro pedidos con pausa, pago y anulación recibidos por sync, sobrepago, corrección y cancelación guardadas y comprobadas al reabrir. Comprobante a 360 × 800 y 320 × 560, permisos de foto, errores recuperables y compartir. |
| Capturas y accesibilidad web | 13 capturas privadas del detalle, incluidas las cuatro de P-01 y la hoja a 320 × 560 con texto duplicado por simulación. PASS del diálogo único, foco al cambiar de hoja, teclado, márgenes y objetivos táctiles medidos, y controles accesibles por desplazamiento a 320 × 560. SKIP de comparación visual, lector de pantalla y verificación nativa. |
| Archivo | SKIP en este encargo. El gate consulta Git. El archivo queda a cargo del orquestador. |
