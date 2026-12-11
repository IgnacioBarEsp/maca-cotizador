## Context

La [galería](../../../docs/residencia/ux/11-galeria.md#pantallas) registra la elección de P-02 A. La disposición y las reversiones siguen [F-06 y F-06b](../../../docs/residencia/ux/10-flujos.md) y el [protocolo 08](../../../docs/residencia/ux/08-protocolo-de-diseno.md).

## Decisions

- Apartar usa el campo de fecha de la casa en la parte superior. La fecha válida habilita la confirmación si también se cumplen las reglas de modalidad y anticipo. El importe y el total comparten la fila de anticipo. Se conservan la edición de hora, entrega, destinataria y tarjeta y el motivo de excepción. El detalle de P-01 recibe el aviso de guardado.
- La venta en tienda usa su propia pantalla desde ambas entradas existentes. Propone efectivo, permite elegir la forma, muestra el importe completo y la entrega inmediata, y registra con una acción. Nombre y nota de pago quedan en un apartado opcional. El detalle funciona como resultado y lugar para corregir.
- La ronda planteó una transacción para todo el cierre. El contrato vigente de creación solo admite estados iniciales y [#238](https://github.com/IgnacioBarEsp/maca-cotizador/issues/238) acota el alcance al cliente. La operación de conversión conserva su lote atómico de pedido, cotización y pago. El cliente encadena las transiciones de recolección que acepta el Worker y abre el detalle solo cuando termina. En un reintento del mismo intento reutiliza el folio y el pago y retoma el último estado guardado. Si se cerró la app durante la escritura, el pedido existente se puede localizar y completar por P-01.
- Al reabrir «Venta en tienda» tras reiniciar, la pantalla busca en lo guardado una venta de mostrador inconclusa del mismo ramo o cotización, con su pago completo y sin correcciones. Muestra su folio, su estado guardado y el día en que se registró, y ofrece «Continuar la venta anterior» o «Venta nueva». Continuar reutiliza ese pedido y ese pago. «Venta nueva» registra otra venta física con su propio folio y pago.
- Solo se ofrece una venta que esta misma pantalla empezó hoy (día del taller, Ciudad de México). Antes de la primera escritura, la venta deja una marca local del teléfono (`storeSalesOpen`: ID del pedido y día) que se borra al quedar entregada; la marca no viaja al Worker ni cambia el diccionario. Además, el pedido debe haberse creado hoy y tener hoy como fecha de entrega. Un pedido de mostrador pagado completo del flujo anterior («Guardar venta» con fecha de recolección futura) nunca tiene marca, así que sigue en la agenda sin cambios. Una venta interrumpida de un día anterior deja de ofrecerse y se resuelve en su detalle (P-01).
- En Apartar, una fecha sin año que quedaría más de un mes atrás se lee como la siguiente ocurrencia: «15 de junio» escrito en diciembre es junio del año siguiente. Una fecha del último mes, como ayer, sigue en el pasado y se rechaza, para no mover un error de un día a un año después.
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

## Respuestas de la revisión independiente 2

- **Q-1 · Tope de escala del título.** No hay tope: `Title` no usa `maxFontSizeMultiplier`. React Native Web lo dibuja como `h1`, y la simulación del 200 % del recorrido solo ampliaba `div`, `input` y `textarea`, así que el título quedaba sin ampliar en la captura. El recorrido ahora amplía también `h1` a `h6`; con eso el título queda por encima del cuerpo y de la fecha.
- **Q-2 · Pago en cola sin operación de pedido.** `readOrders` marca «Por guardar en tu cuenta» solo con operaciones de pedido. Un pago agregado después queda cubierto por el indicador global de cambios por guardar de la barra (`pending` cuenta toda la cola) y por la revisión de pagos del detalle. No afecta a la venta en tienda, donde pedido y pago se crean en la misma operación. Marcar el pedido por sus pagos en cola queda fuera de #238.
- **MI-3 y MI-4 quedan para una ronda de diseño.** Quitar «Pago recibido · Todo» y «Ya entregado» cambia lo que la variante elegida P-02 A muestra antes de la acción, y mover «Continuar sin anticipo» cambia dónde vive una acción (regla 9). Las dos piden elegir una variante según el protocolo 08 y no se resuelven en esta corrección.

## Risks / Trade-offs

El registro local y la sincronización pueden interrumpirse entre la conversión y la entrega. El pedido pagado conserva su folio y las transiciones confirmadas. El detalle ofrece corrección con motivo y anulación del pago con confirmación. Revertir el PR restaura las pantallas anteriores y conserva los registros existentes.

## Evidencia local

| Comprobación | Resultado |
|---|---|
| Vitest y TypeScript | PASS. 622 pruebas de App en 56 archivos tras la revisión independiente 2 (antes 620) y 9 de scripts. TypeScript sin errores. Incluye reintento tras interrumpir una transición de venta, retomar la venta tras reabrir sin el ID anterior y registrar una venta nueva del mismo ramo, aviso de pendiente con transiciones en cola tras confirmar la creación, fecha que se lee igual tras salir dos veces del campo, persistencia del pago y reversión. |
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
- **Cierre.** La revisión local, las comprobaciones automáticas y el ensayo de rollback quedaron completos. La revisión de código CX-P02r se corrigió en `21def00` y la revisión independiente 2 en `a6d1e44`, con cero Blockers y cero Majors abiertos. MI-3 y MI-4 quedan como Minor aceptados. El detalle está en [E-050](../../../docs/residencia/evidence/E-050-reserve-and-store-sale-p02-archive.md).
- **Secretos y dependencias.** Barrido local del diff contra `main` sin firmas de credenciales ni claves privadas. `package.json` y los lockfiles de App y Shared no cambian.
