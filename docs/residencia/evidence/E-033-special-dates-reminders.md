# E-033. Fechas especiales y precio de promoción

Cambio [#135](https://github.com/IgnacioBarEsp/maca-cotizador/issues/135) en revisión desde `3a30373`. Ignacio eligió el 1 de diciembre Ajustes A, Aviso A y Tarjeta B. El aviso prepara un borrador en Precios y descuentos. La florista conserva la decisión de guardar el precio y de aplicarlo a cada cotización.

## Verificación local

| Comprobación | Resultado |
| --- | --- |
| DoR y OpenSpec | PASS 13/13. OpenSpec estricto valida las tres adiciones conservando las reglas y escenarios vigentes. |
| Shared | PASS 108 pruebas y tipos. Se distingue una referencia seleccionada, un importe manual que coincide y un empate en el formato anterior. |
| Worker | PASS 124 pruebas y tipos. Incluye ida y vuelta en D1 y rechazo de cambios de referencia tras enviar la cotización. |
| App | PASS 487 pruebas de Vitest, 9 de Node, tipos y exportación web local. El aviso entregado se conserva hasta la fecha del evento y el siguiente aviso anual se programa por separado. Se conserva la agenda de fechas ante una lectura o escritura interrumpida. |
| Edge | PASS a 360 × 800 y 320 × 560 sin solicitudes externas. Se restaura la lista vacía, se opera el interruptor por teclado, se valida y quita una fecha ficticia, se prepara la promoción desde un aviso y se observa el precio anterior tachado. Abrir y descartar el aviso mantiene el conteo de operaciones de precios. Rutas y edición de Ajustes, 14/14. |
| Android 15 en emulador de 16 KB | PASS · permiso denegado, entrega con la pantalla dormida, arranque en frío y aislamiento del canal Pedidos. Se resolvió `debt-b82458fb57a8`. |

## Diseño y capturas

La florista organiza fechas del taller y decide cuándo armar una promoción en sus precios. El interruptor y la lista están en Ajustes. El aviso abre la fila preparada con el nombre de la fecha. La tarjeta conserva el total como cifra protagonista con la referencia anterior tachada. Fuente y elección en [#135](https://github.com/IgnacioBarEsp/maca-cotizador/issues/135).

Capturas con datos ficticios en Edge. [Ajustes](E-033/ajustes-fechas-360.png) · [promoción preparada](E-033/promo-preparada-360.png) · [tarjeta del cliente](E-033/tarjeta-promocion-360.png)

Se devolvió el bloque de Fechas especiales al principio de Ajustes, como en el prototipo A. Los botones Guardar y Compartir en los casos de promoción quedaron en contorno. La edición del nombre de la promoción admite dos líneas. Los veredictos de la versión anterior quedan en la [revisión inicial](E-033/iteracion-inicial.md).

- **Ajustes A.** Prueba en frío **PASA**. Gemma identificó ajustes del taller y fechas importantes. Describió la acción de configurar el taller en general. Primer vistazo **PASA** según el criterio del verificador. El título apareció primero y el modelo no mencionó la lista ni la acción de agregar entre las tres primeras zonas.
- **Aviso A.** Prueba en frío **PASA**. Identificó que el precio se está ajustando y que Guardar aplica el cambio. Primer vistazo **PASA**. La fila de la promoción fue la primera zona descrita.
- **Tarjeta B.** Prueba en frío **PASA**. Identificó la vista previa y la acción de compartir. Primer vistazo **PASA**. El importe se vio antes que Compartir.

| Auditoría de diseño | Resultado |
| --- | --- |
| Elementos visibles | Hasta 12 a 360 × 800. Se cuenta la lista de fechas como un elemento y la tarjeta del cliente como la vista previa. |
| Jerarquía y acentos | La lista sigue el orden de Ajustes A. La fila de Aviso A y el precio en Tarjeta B son los acentos de cada estado. Los botones del flujo promocional usan contorno. |
| Controles y texto | Espacio activa el interruptor en Edge. La fila mantiene 48 px o más. El nombre de la promoción cabe en dos líneas en el ejemplo estrecho. Las tres vistas emplean la tipografía y los colores del taller. |
| Datos y lenguaje | Cero líneas instructivas en reposo. El control expresa el estado de los avisos. Los importes de la tarjeta corresponden a referencias de la misma cotización. |

## Revisión independiente

OpenCode recibió casos ficticios de los dos flujos. Señaló el importe manual que coincide con una promoción, el ciclo anual al volver a primer plano y la posibilidad de confundir una promoción preparada con una guardada.

- Importe manual y retiro de promoción. Las pruebas comprueban el marcador explícito `selected: false`, el empate de referencias y el retiro con otra promoción del mismo importe. Los registros anteriores al cambio carecen de `isPromo`. La lectura de registros sin estado de selección exige coincidencia única.
- Avisos. Las pruebas comprueban reprogramación con el mismo identificador, separación de Pedidos y conservación del aviso entregado. La anualidad siguiente se reconcilia cuando se vuelve a abrir la app. El recorrido nativo se registra abajo.
- Promoción preparada. En Edge se abre la fila y se descartan los cambios sin aumentar las operaciones pendientes. La tarjeta se comprueba de extremo a extremo con una promoción seleccionada. La tarjeta habitual se cubre con la suite de compartir.

La revisión de cierre deja cero Blockers y cero Majors.

## Entrega y apertura en Android

Con el permiso denegado, Ajustes mostró [cómo habilitar los avisos en el teléfono](E-033/android-permiso-denegado.png). En el emulador aislado se autorizó el APK de QA y se usaron el controlador, los canales y el listener nativos del producto. La muestra ajustó solo la hora de las alarmas a los siguientes segundos y usó almacenamiento ficticio. No se modificó el reloj.

Android registró tres alarmas tras reconciliar dos veces la misma fecha. Durante `mWakefulness=Asleep`, Android publicó en canales separados «Se acerca Feria ficticia» y «Pedido ficticio para recoger». La [bandeja expandida](E-033/android-avisos.png) permitió tocar el aviso individual. Antes del toque, el proceso de MACA estaba cerrado. Al arrancar se abrió [la promoción preparada](E-033/android-promocion-frio.png). El contador de escrituras de precios permaneció en cero al abrirla y descartarla.

Al apagar Fechas especiales, el aviso de Pedidos ya entregado siguió en la bandeja. En otra reconciliación se comprobó que el interruptor retiró solo una alarma agendada y conservó las dos de Pedidos. SHA-256 del APK de prueba `A6293F846C740475EFC3D719DAECECCBA2BBCF0ACC7A71C187FA352DA4902CA6`. Se usaron nombres y pedidos ficticios.

## Operación y retroceso

- Una lectura interrumpida conserva la programación vigente. Una escritura interrumpida conserva el último estado guardado. El reintento se comprobó con el almacén de pruebas.
- Para volver a la versión anterior se apaga Fechas especiales. La prueba del controlador comprueba que se retiren solo los avisos de fechas. El formato de D1 se conserva. Un ensayo con ambos diccionarios verificó que el de `3a30373` acepta referencias con las marcas nuevas y el actual acepta referencias históricas. La prueba del Worker comprueba que ambas marcas se conservan.
- El alcance aprobado en #135 guarda calendario y avisos por teléfono. Los valores de notificación son la fecha y el nombre del evento. Los cumpleaños quedan para 134-B. Las pruebas y capturas usan datos ficticios.
- La exportación web usa las dependencias y el lockfile vigentes. Metro mostró un aviso de precedencia sobre colores de consola durante la compilación, con salida exitosa.

## Integración con `main` después de #168 y #180 (4 de diciembre)

La ficha del ramo de #168 protege los cambios sin guardar al cambiar de pestaña. Abrir el aviso de una fecha saltaba directo a Ajustes y descartaba ese borrador sin preguntar. Ahora el aviso pasa por la misma guarda que las pestañas:

- con un ramo modificado aparece «Tienes cambios sin guardar en este ramo.»;
- «Seguir editando» conserva el borrador;
- «Salir sin guardar» abre la promoción preparada.

`test-special-dates.mjs` cubre el caso a 360 × 800 y 320 × 560. Como control negativo, la prueba falla si se quita la guarda.
