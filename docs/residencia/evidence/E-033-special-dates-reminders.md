# E-033. Fechas especiales y precio de promoción

Cambio [#135](https://github.com/IgnacioBarEsp/maca-cotizador/issues/135) en revisión desde `3a30373`. Ignacio eligió el 1 de diciembre Ajustes A, Aviso A y Tarjeta B. El aviso prepara un borrador en Precios y descuentos. La florista conserva la decisión de guardar el precio y de aplicarlo a cada cotización.

## Verificación local

| Comprobación | Resultado |
| --- | --- |
| DoR y OpenSpec | PASS 13/13. OpenSpec estricto valida las tres adiciones conservando las reglas y escenarios vigentes. |
| Shared | PASS 108 pruebas y tipos. Se distingue una referencia seleccionada, un importe manual que coincide y un empate en el formato anterior. |
| Worker | PASS 124 pruebas y tipos. Incluye ida y vuelta en D1 y rechazo de cambios de referencia tras enviar la cotización. |
| App | PASS 486 pruebas de Vitest, 9 de Node, tipos y exportación web local. El aviso entregado se conserva hasta la fecha del evento y el siguiente aviso anual se programa por separado. |
| Edge | PASS a 360 × 800 y 320 × 560. Se opera el interruptor por teclado, se valida y quita una fecha ficticia, se prepara la promoción desde un aviso y se observa el precio anterior tachado. La prueba comprueba que abrir el aviso no encola escritura de precios. Rutas y edición de Ajustes, 14/14. |
| Android físico | SKIP. La separación de canales y el arranque en frío tienen pruebas con la plataforma simulada. Queda pendiente el recorrido en un dispositivo. |

## Diseño y capturas

La florista organiza fechas del taller y decide cuándo armar una promoción en sus precios. El interruptor y la lista están en Ajustes. El aviso abre la fila preparada con el nombre de la fecha. La tarjeta conserva el total como cifra protagonista con la referencia anterior tachada. Fuente y elección en [#135](https://github.com/IgnacioBarEsp/maca-cotizador/issues/135).

Capturas con datos ficticios en Edge. [Ajustes](E-033/ajustes-fechas-360.png) · [promoción preparada](E-033/promo-preparada-360.png) · [tarjeta del cliente](E-033/tarjeta-promocion-360.png)

- Primera prueba en frío de Ajustes **FALLA** para descubrir el interruptor. Gemma local reconoció la configuración del taller y señaló el factor de precios como acción principal. El primer vistazo dio **PASA** según el script, con el control fuera de las tres zonas. Esta iteración colocaba Fechas especiales debajo de las demás filas.
- Primera revisión del aviso y de la tarjeta. La prueba en frío dio **PASA** en las dos. En el primer vistazo ambos botones rellenos aparecieron antes que sus precios. La tarjeta dio **FALLA** y la revisión del aviso corrigió el **PASA** automático conforme al orden observado.
- Se devolvió el bloque de Fechas especiales al principio de Ajustes, como en el prototipo A. Los botones Guardar y Compartir en los casos de promoción quedaron en contorno. La edición del nombre de la promoción admite dos líneas y conserva el estilo de los precios.

## Revisión independiente

OpenCode recibió casos ficticios de los dos flujos. Señaló el importe manual que coincide con una promoción, el ciclo anual al volver a primer plano y la posibilidad de confundir una promoción preparada con una guardada.

- Importe manual y retiro de promoción. Las pruebas comprueban el marcador explícito `selected: false`, el empate de referencias y el retiro con otra promoción del mismo importe. Los registros anteriores al cambio carecen de `isPromo`. La lectura de registros sin estado de selección exige coincidencia única.
- Avisos. Las pruebas comprueban reprogramación con el mismo identificador, separación de Pedidos y conservación del aviso entregado. La anualidad siguiente se reconcilia cuando se vuelve a abrir la app. Queda pendiente verificar el comportamiento de una entrega y arranque en un teléfono.
- Promoción preparada. En Edge se abre la fila y se descartan los cambios sin aumentar las operaciones pendientes. La tarjeta se comprueba de extremo a extremo con una promoción seleccionada. La tarjeta habitual se cubre con la suite de compartir.

## Cierre pendiente

Revisión adversarial de código y diseño, cierre de metadatos, gate de archivo y PR. El retroceso consiste en apagar Fechas especiales antes de volver a la versión anterior. Las preferencias están en el teléfono y el Worker conserva el formato de D1.
