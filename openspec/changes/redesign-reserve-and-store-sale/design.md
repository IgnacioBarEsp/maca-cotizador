## Context

La [galería](../../../docs/residencia/ux/11-galeria.md#pantallas) registra la elección de P-02 A. La disposición y las reversiones siguen [F-06 y F-06b](../../../docs/residencia/ux/10-flujos.md) y el [protocolo 08](../../../docs/residencia/ux/08-protocolo-de-diseno.md).

## Decisions

- Apartar usa el campo de fecha de la casa en la parte superior. La fecha válida habilita la confirmación si también se cumplen las reglas de modalidad y anticipo. El importe y el total comparten la fila de anticipo. Se conservan la edición de hora, entrega, destinataria y tarjeta y el motivo de excepción. El detalle de P-01 recibe el aviso de guardado.
- La venta en tienda usa su propia pantalla desde ambas entradas existentes. Propone efectivo, permite elegir la forma, muestra el importe completo y la entrega inmediata, y registra con una acción. Nombre y nota de pago quedan en un apartado opcional. El detalle funciona como resultado y lugar para corregir.
- La ronda planteó una transacción para todo el cierre. El contrato vigente de creación solo admite estados iniciales y [#238](https://github.com/IgnacioBarEsp/maca-cotizador/issues/238) acota el alcance al cliente. La operación de conversión conserva su lote atómico de pedido, cotización y pago. El cliente encadena las transiciones de recolección que acepta el Worker y abre el detalle solo cuando termina. En un reintento del mismo intento reutiliza el folio y el pago y retoma el último estado guardado. Si se cerró la app durante la escritura, el pedido existente se puede localizar y completar por P-01.
- Al reabrir «Venta en tienda» tras reiniciar, la pantalla busca en lo guardado una venta de mostrador inconclusa del mismo ramo o cotización, con su pago completo y sin correcciones. Muestra su folio, su estado guardado y el día en que se registró, y ofrece «Continuar la venta anterior» o «Venta nueva». Continuar reutiliza ese pedido y ese pago. «Venta nueva» registra otra venta física con su propio folio y pago.
- Apartar rechaza una fecha de entrega anterior al día del taller (Ciudad de México) con un aviso de error y deja «Confirmar pedido» deshabilitado. Al confirmar vuelve a leer el día, así que una pantalla abierta al pasar la medianoche avisa en lugar de guardar una fecha que ya pasó. El campo de fecha muestra el año siempre que omitirlo cambiaría la fecha al volver a leerla.
- Venta que cruza la medianoche: el pago y la entrega toman la fecha del primer intento que llegó a escribirse. Si el primer intento falla antes de escribir y la florista reintenta después de la medianoche, la venta queda con la fecha del reintento, porque nada del intento anterior quedó guardado. Una vez escrita la creación, los reintentos conservan la fecha y la hora originales.
- Un pedido conserva «Por guardar en tu cuenta» y «Volver a intentar» mientras tenga transiciones en la cola, aunque el servidor ya haya confirmado su creación.
- Las secciones opcionales de la venta se abren de una en una y el grupo «Forma de pago» se recorre con flechas.
- La agenda deja fuera las ventas entregadas en sus vistas de día y conserva la búsqueda global. Una corrección de estado con motivo vuelve a incluir un pedido activo.

## Revisión visual

| Revisión visual | P-02 A |
|---|---|
| Elegido por delegación P-02 | P-02 A, registrada por el orquestador tras las críticas de Gemma y GLM. |
| Huecos y distancia | Fecha visible arriba, anticipo junto al total y acción inmediatamente debajo del formulario. En mostrador, el total precede al pago y la entrega. |
| Alcance de los patrones | Campo de fecha compartido, fila con check para elegir la forma, aviso de la casa y una acción de contorno por pantalla. |
| Símbolos | El check señala una opción elegida. «Ya entregado» expresa el estado con palabras. |
| Familia | Crema plana, título y cifra en serif, datos en sans y contorno en tinta. |

## Risks / Trade-offs

El registro local y la sincronización pueden interrumpirse entre la conversión y la entrega. El pedido pagado conserva su folio y las transiciones confirmadas. El detalle ofrece corrección con motivo y anulación del pago con confirmación. Revertir el PR restaura las pantallas anteriores y conserva los registros existentes.

## Evidencia local

| Comprobación | Resultado |
|---|---|
| Vitest y TypeScript | PASS. 620 pruebas de App en 56 archivos y 9 de scripts. TypeScript sin errores. Incluye reintento tras interrumpir una transición de venta, retomar la venta tras reabrir sin el ID anterior y registrar una venta nueva del mismo ramo, aviso de pendiente con transiciones en cola tras confirmar la creación, fecha que se lee igual tras salir dos veces del campo, persistencia del pago y reversión. |
| Edge | PASS a 360 × 800 y 320 × 560, cero errores de consola. Apartar en 6 y 22 toques. Venta en tienda en 3 y 8. Se comprobó la venta usual sin red, la búsqueda por folio, la corrección con motivo y la anulación. Tras las correcciones de la revisión independiente: fechas de 2027, rechazo de ayer y de una fecha pasada del mismo año, rechazo al cruzar la medianoche con la pantalla abierta, texto de fecha estable tras dos salidas con y sin año, domicilio cambiado a recolección sin datos de envío, flechas en «Forma de pago», una sola sección abierta, «Sin anticipo» a 20 px del borde con texto al 200 % y venta interrumpida que se continúa tras reiniciar la interfaz o se sustituye por una venta nueva, con un pago por pedido. |
| Accesibilidad web | PASS en las comprobaciones de margen, objetivos táctiles, texto simulado al 200 %, nombres, roles, navegación por teclado y devolución del foco. Prueba física y lector de pantalla real en SKIP. |
| Worker local | PASS. Suite de pedidos y prueba temporal de compatibilidad, 14 pruebas. La venta y las dos reversiones se aplicaron a D1 con el contrato vigente. |
| OpenSpec y deuda | PASS. 19 de 19 en OpenSpec estricto. El plan de deuda quedó en 4/5. |
| Documentación | PASS. Se verificaron enlaces y anclas relativos, la revisión de las seis guías y el acceso al protocolo, al mapa y a la galería en dos saltos desde el README. |
| Rollback | PASS. Una copia aislada de la base `f418875` pasó 607 pruebas en 56 archivos. El protocolo compartido y el Worker conservan los mismos archivos que la base. La lectura de pedidos solo añade la consulta de la cola local y no cambia los registros guardados. |

Los recorridos de `product/app/scripts/test-order-conversion.mjs` usan un catálogo ficticio. Las capturas de los 16 estados y la hoja de contacto quedan en el directorio privado de P-02.

### Revisión adversarial local

- **Código.** Se comprobó que el reintento retoma el mismo pedido y conserva pago, folio y fecha de entrega. La reversión conserva el asiento original y la corrección requiere motivo. Una interrupción puede dejar visible el último estado persistido; P-01 permite completar ese pedido.
- **Diseño.** La comparación con A confirmó la cercanía de fecha, anticipo y acciones. Se corrigió el recorte del control Atrás con texto ampliado, se verificó contraste del subrayado de la fecha y se repitieron las capturas. La entrega usa una etiqueta y la marca de selección se reserva a la forma de pago.
- **Cierre.** La revisión local, las comprobaciones automáticas y el ensayo de rollback quedaron completos. La revisión independiente sigue en las [tareas](tasks.md).
