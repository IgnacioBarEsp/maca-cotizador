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

## Risks / Trade-offs

La prueba de diseño conserva el saldo plano y las filas del cierre. Su control negativo de margen ahora comprueba los 20 dp del pie fijo. El control del comprobante sigue exigiendo una fila en pedidos activos y el comprobante de un pedido entregado usa la posición principal de F′. La barra representa avance con texto y trazos. La tarjeta y el pie fijo son excepciones locales de P-01.

La fecha y hora programadas son valores locales de la florería. Se formatean sin convertirlos a otro huso. Se conservan los campos de recepción requeridos y el borrador de entrega se mantiene al abrir el pago. Al confirmar con saldo se registra la entrega existente, sin crear un pago. Ante una regresión, revertir el commit y comprobar que el detalle anterior lee los pedidos guardados.

## Evidencia local

| Validación | Resultado |
|---|---|
| Vitest de la app | PASS, 604 pruebas en 56 archivos. `--pool=threads --maxWorkers=2` ejecutó la suite completa tras el fallo `spawn EPERM` del pool por procesos. Incluye F-07 a F-09b, contrato visual, vocabulario y estados de entrega. |
| Tipos y OpenSpec | PASS para `npx tsc --noEmit` y para 20 validaciones estrictas de OpenSpec. |
| Recorrido web y capturas | La exportación de la app y la del recorrido ficticio compilaron. El servidor de la prueba respondió HTTP 200. SKIP para ejecución y capturas a 360 × 800. Chrome y Edge recibieron «Access is denied» en el arranque automatizado y el host de acceso a navegadores no estuvo disponible. |
| Datos del recorrido | PASS, una prueba local con el almacén ficticio verificó armar, marcar listo, liquidar sin entregar y confirmar la entrega como una escritura aparte. |
| Revisión de diseño | Verificación estática del margen de 20 dp, objetivos táctiles de al menos 48 dp, historial desplazable y etiquetas largas que se ajustan. Dorado de texto sobre crema 5,73:1 y sobre papel 6,35:1. Pendientes el contraste visual con F′, texto al 200 % y revisión con tecnología asistiva. |
| Archivo | FAIL en el gate de residencia. Hay otro change activo y el verificador no pudo consultar Git mediante su subproceso. La revisión adversarial independiente de código y diseño sigue pendiente. |
