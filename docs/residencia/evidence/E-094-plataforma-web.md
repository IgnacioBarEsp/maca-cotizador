# E-094 · Pedido de plataforma

[#94](https://github.com/IgnacioBarEsp/maca-cotizador/issues/94) · F-08 · P-128 · D-017 y D-049 Q3.

| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | Recorrido «Pedido de plataforma», «Captura manual» y «Agendar plataforma» del HTML v1.17. |
| Huecos y ubicación | Agenda abre el editor. El importe y la receta se resuelven antes de continuar. Los datos de entrega y el folio van en su segunda pantalla. |
| Alcance | Un registro por folio externo activo del taller. La fecha, receta y saldo abren el mismo pedido en Agenda y Compras. |
| Símbolo | «Continuar con la entrega» y «Agregar a la agenda» nombran la acción. El aviso de coincidencia permite ver el pedido existente. |
| Familia | Pantallas y controles de Cotizar y Apartar en modo plataforma. Las dos etapas son las del HTML elegido. |

**Fuente aprobada.** HTML v1.17, editor 4482, entrada en Agenda 4862, formulario 4711 y validación de folio 4769–4774. Edge y WebKit recorrieron un pedido ficticio de recogida y otro a domicilio sin red exterior. El primero quedó confirmado con su saldo completo. El segundo sumó envío al importe y pidió el motivo de la excepción.

**Decisión de identidad.** El folio externo es obligatorio. Se compara tras normalizar mayúsculas, acentos y espacios. La coincidencia de folio activo del taller tiene prioridad frente a una coincidencia por fecha, comprador e importe. Esta última ofrece confirmar otro pedido. El requisito anterior permitía folio vacío. #94 registra el cambio aprobado para la web v1.17 y conserva el alcance manual de D-017.

**Correcciones de integración.** Al abrir un aviso por folio, la única salida de avance es revisar el pedido existente. El servidor preserva la misma regla ante guardados simultáneos. El folio se anuncia como obligatorio y recibe foco si falta. Las advertencias de turno anuncian cambios. El borde del folio alcanza el mínimo de contraste y el pie conserva 20 px de margen en teléfono.

**Medidas de referencia.** A 360 × 800, Edge y WebKit refluyeron sin desborde con texto al 200 %. Campos de al menos 48 px. «Continuar» llega a 107 px al 200 %, «Agregar» a 65 px. Ocho acciones en recogida para una compradora sin ficha. Cinco más al elegir domicilio y los datos básicos, más fecha, cargo o motivo si corresponde. La aplicación conectada se verificó con un taller ficticio.

## Verificación en la aplicación

El paquete web v4 de laboratorio conservó el formulario ante un rechazo. Contra un folio repetido, el diálogo quedó por encima del formulario y ofreció revisar el pedido existente. Los controles quedaron bloqueados mientras se esperaba el acuse. El motivo de excepción recibió el foco cuando faltaba.

Edge y WebKit a 360 × 800 con texto al 200 % comprobaron que el acuse inicial y el reintento devolvieron el foco visible al resumen del pedido. La cola quedó en cero. [Edge inicial](../ux/propuestas/plataforma-94/edge-foco-ack-inicial-200.png) · [Edge reintento](../ux/propuestas/plataforma-94/edge-foco-ack-reintento-200.png) · [WebKit inicial](../ux/propuestas/plataforma-94/webkit-foco-ack-inicial-200.png) · [WebKit reintento](../ux/propuestas/plataforma-94/webkit-foco-ack-reintento-200.png).

Tras integrar Editar entrega, pasaron el tipado de app y Worker, 104 pruebas focales de app y 68 de Worker. Estas cubren el folio vigente, la reserva tras cancelación y reactivación, el ámbito, los guardas de época y el respaldo. Las 22 pruebas aisladas de Plataforma y Editar entrega pasaron sin el aviso. El conjunto de 25 pruebas de retención y respaldo lo reproduce con y sin el cambio de Plataforma, y conserva todos sus resultados satisfactorios.

El iPhone físico permanece diferido por indicación de Ignacio. La publicación de plataforma depende del corte p6 de [#628](https://github.com/IgnacioBarEsp/maca-cotizador/issues/628).

En el paquete v5, Edge y WebKit conservaron el mismo folio. Editar entrega abrió el formulario con el día y hora guardados y devolvió el foco a «Editar entrega» al volver. [Edge con ACK](../ux/propuestas/plataforma-94/edge-plataforma-foco-post-ack-200.png) · [WebKit con ACK](../ux/propuestas/plataforma-94/webkit-plataforma-foco-post-ack-200.png).

Con un folio distinto y la misma compradora, fecha e importe, «Ver pedido existente» abrió el pedido original sin crear otro. «Crear otro pedido» guardó una sola operación y abrió el segundo folio confirmado tras el acuse. Compras mostró 4 tallos por pedido, 8 en total, una sola vez por folio. [Revisión](../ux/propuestas/plataforma-94/edge-coincidencia-blanda-200.png) · [Confirmación](../ux/propuestas/plataforma-94/edge-confirmar-distinto-200.png) · [Compras](../ux/propuestas/plataforma-94/edge-compras-despues-200.png).

La revisión estática independiente de la integración tuvo cero Blockers y Majors. Registró como Minor que parte del formulario de captura conserva componentes en paralelo con Editar entrega. Se preservan ambos recorridos. El circuito D-063 siguiente conserva el lector con escrituras de plataforma pausadas y permite volver a él tras activar.

El paquete v6 integra Avisos. En Edge al 200 %, el acuse de plataforma enfoca el resumen. Abrir un pedido desde Avisos enfoca el mismo resumen y «Volver a Avisos» devuelve el foco a su fila. Pasaron el tipado y 82 pruebas focales después de esta integración. [Plataforma con Avisos activo](../ux/propuestas/plataforma-94/edge-plataforma-ack-con-avisos-200.png).
