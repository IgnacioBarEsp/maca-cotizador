# Apartar el pedido desde la cotización aceptada · #529

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/529) · [Flujo](../ux/10-flujos.md) · [Galería](../ux/11-galeria.md) · [Acuerdo anterior](E-527-respuesta-web.md).

## Elección anterior a la implementación

Ignacio eligió el único HTML v1.17. La referencia es la pantalla de `booking` y su comportamiento en `setupBook`, `warnings`, `payFields`, `submitBook` y `createOrder`. En #527 la respuesta aún lleva a la lista desde Falta apartar. En esta etapa se continúa desde el ramo aceptado. Revisar otra opción no cambia el importe que se lleva al apartado.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-103. Apartar el pedido de v1.17 desde el ramo aceptado. |
| Huecos | Encabezado con el ramo, importes y acciones. Entrega a la izquierda y encargo, pago y reglas a la derecha. Flujo vertical en móvil. |
| Alcance | Ya aceptó abre el apartado. Si se sale, continuar utiliza el acuerdo original. Revisar el total y confirmar crea un pedido. El cobro se corrige mediante un movimiento inverso. |
| Símbolo | Acciones identificadas con texto, confirmación con marca y total. Teclado, foco y controles de al menos 48 px. |
| Familia | Tinta y papel, Caslon y Jakarta. Campos de recogida o envío según la selección. Pie accesible incluso si se amplía la página. |

La ficha debe seguir siendo privada. El comprobante, la agenda y el control de entrega siguen el pedido, sin transmitir datos en el ensayo.

## Operación verificable

La aceptación conserva el estado de la propuesta enviada. El pedido fija la opción por identificador, su receta, imagen privada, precio en centavos, versión y fecha de respuesta. El nombre del comprador no se usa como título público. Los datos del encargo entran en el borrado de información personal. Se conserva el formato anterior para pedidos sin `booking117`.

La reserva de folio anterior sigue en `folios` si se rechaza la venta. Con una reserva vigente, la escritura condicionada traspasa ese número al pedido. Sin reserva se aplica la numeración del dispositivo. `order_quote` impide una segunda conversión. El lote verifica la revisión de la propuesta y guarda el pedido y su anticipo juntos. El servidor también impide cambiar la respuesta al quedar vinculada. Corregir un ingreso genera un movimiento inverso y conserva el original.

## Ensayo de servidor

El caso de `product/server/test/paired-quote117.test.ts` parte de una propuesta sintética con dos ramos y elige el segundo. El primer intento de prueba suponía que el folio quedaba libre tras el rechazo. El envío ya lo había reservado. Se corrigió el ensayo para verificar al titular antes y después y se repitió con D1 local. Pasaron 11 de 11. Se rechazaron otro taller, un anticipo mayor al total, otra opción y un folio distinto. La operación válida repetida devolvió duplicado. Al intentar otro pedido por la misma cotización se obtuvo conflicto, sin segundo pago. El intento de limpiar la respuesta ya vinculada tampoco cambió la revisión.

La segunda pasada cambió el caso a dos variantes. Se ve A y se acepta B. El pedido guarda la receta, precio y foto privada de B, incluso si se eligió otra foto para compartir. Se probó con folio reservado y sin él. Los 12 casos D1 pasaron. El día efectivo se calcula con la fecha del taller, también cuando ya es mañana en UTC. Un pago con fecha distinta o futura, una modificación del precio o un costo de envío al recoger se rechazan.

## Revisión y correcciones

El primer control independiente detectó cuatro riesgos mayores. Se podía devolver el pedido ganador antes de comprobar el taller en el ensayo de base compartida. No se acreditó lectura entre bases separadas. Faltaba mantener las reglas de entrega al actualizar. La fecha del movimiento podía diferir del día local del pago. La prueba usaba el día UTC. Se corrigieron los cuatro y se verificaron en una segunda lectura. También se excluyó el número cero al crear un folio nuevo.

En Windows se ejecutó el Worker con D1 y KV locales. La batería auxiliar de publicación incluye firma de APK con herramientas de Linux. En la primera ejecución local de estos scripts hubo 124 correctos, 7 errores y 1 omitido. Este resultado no cuenta como éxito. La verificación de esos scripts se hace en el trabajo Linux de CI antes de integrar. La cancelación de la solicitud interrumpida por workerd se clasifica aparte del resultado de Vitest. El aviso de color de Expo se limita al formato del registro. WebKit informa que ignora la directiva de ventana `interactive-widget`.

## Criterio de entrega

La florista conserva el porcentaje comunicado en la versión enviada. Aplicar nuevas condiciones a una propuesta que el cliente ya aceptó podría cambiar el importe sugerido sin previo aviso. No se cambia el precio ni se cobra automáticamente. Para recibir menos se registra la excepción. Los cálculos se hacen en centavos. Con $15.60 y $1.01 de envío, al 50 % se sugieren $8.31. Sin envío, $7.80. En el recorrido automatizado el taller sintético pide 20 %.

## Prueba del recorrido conectado

Se utilizó el almacén cifrado de prueba en un origen aislado. La pista sintética declara la capacidad de pedidos del servidor. Las pruebas de navegador guardan en la cola local. La aplicación no envió operaciones reales. Las pruebas D1 verifican por separado la recepción en el servidor.

- WebKit a 390 × 844. Desde la elección del segundo ramo se pasó de recogida a domicilio. Se escribió el turno con teclado y se comprobó tras perder el foco, calcular y reabrir el formulario. $15.60 y $1.01 dieron $16.61, $3.32 de anticipo y $13.29 de saldo.
- Edge a 1366 × 850. Recogida a las 12:00 por $15.60, $3.12 de anticipo y $12.48 de saldo. Recarga, bloqueo y reapertura con el mismo folio. En los dos casos una sola propuesta quedó con pedido. Deshacer el pago devolvió el saldo al total y ya no se ofreció otra anulación.
- Para repetir, ejecutar `product/app/scripts/test-workshop-quote-117.mjs` con el entorno aislado de [respuesta](E-527-respuesta-web.md). La variable `MACA_BOOKING_TEST=1` elige la rama de reserva. La rama normal mantiene la corrección de la respuesta, la negativa, deshacer envío y el control de variante desactivada. Evidencias locales de la compilación `529-web-v4` en `529-shots-edge5` y `529-shots-webkit5` (formulario y pedido guardado). La captura móvil inicial de carga no se usa como evidencia del formulario.
- En el primer ensayo el formato de la etiqueta de folio ocupó dos líneas y el importe cero se presentó como $0. Se corrigió la comparación de espacios y se exige cero exacto, saldo restaurado y desaparición de la acción. El llenado automático del turno había mantenido el valor inicial. El segundo recorrido utilizó escritura secuencial y se comprobó el valor al guardar. No se ha probado en un iPhone físico.

## Control de la interfaz y del pago

La revisión independiente señaló que un abono posterior podía confundirse con el anticipo. Se acotó la reversión al pago que comparte instante de creación y autor con el pedido, además de su fecha efectiva. Si hay ambigüedad no se ofrece. La confirmación muestra importe, método, fecha y saldo resultante. Se conserva la persona que recibe por separado cuando difiere de quien lo anota. Solo se ofrecen nombres de la sesión activa del taller, sin correos ni identificadores en pantalla.

Volver dentro de la misma propuesta conserva el formulario en memoria. No se transporta a otra respuesta o sesión. Un motivo oculto ya no bloquea el pedido. Al guardar se normalizan los saltos de línea. Se corrigieron la indicación de carga, la marca de confirmación, el contraste del anticipo con puntero, el marco de foto, los márgenes y el ajuste de turnos. El formulario conserva la composición apilada en móvil y dos columnas en escritorio. La prueba de flujos detectó la acción nueva y luego el recuento anterior. Quedaron declaradas 54 acciones protegidas, 7 con inversa. No se ejecutó lector físico, prueba masiva ni auditoría final.

## Recuperación

Desactivar la entrada de taller antes de revertir el despliegue. Conservar los pedidos, la reserva, los pagos y la cola privada. Restaurar la versión compatible para sincronizar operaciones pendientes. No se elimina ni regenera ningún número. Se mantiene la lectura de pedidos anteriores y se prueba la eliminación de los datos de apartado por anonimización. Ver [diferencias](../descartadas.md).

## Comprobaciones y responsables

DeepSeek V4.1 Flash 1214 por OpenCode Go implementó los cambios de código y pruebas. Se revisaron las propuestas en un árbol separado. El control independiente de #529 cerró los hallazgos funcionales y pidió dos ajustes finales. Se fijó el margen en 20 px y el borde del anticipo en el mismo gris de los campos, también en reposo. Se repitieron ambos recorridos tras esos cambios.

Preparación 13/13, constructor 62/62, OpenSpec estricto 43/43 y dos comprobaciones de Project OS. Doctor con 14 PASS, 2 WARN, 13 SKIP y cero FAIL. Se mantienen las limitaciones del entorno. El control de acceso a pedidos es el del servidor. Los datos de ensayo se guardan en un perfil efímero. No se cambian los secretos, las protecciones ni la configuración de producción.

El control de etiqueta volvió a señalar el botón tras colocar el icono. El rótulo tiene ahora su propio elemento de texto. Resultado local de la aplicación, 2 251 casos y 63 scripts correctos. Se comprobó por separado que un segundo ingreso permanece registrado al anular el anticipo. Dominio compartido, 550 casos correctos. Servidor, 345 casos correctos en Vitest y 12 de 12 en la repetición específica de D1 tras extender los datos del receptor. Tipos de las tres superficies correctos. La revisión de código y diseño se hizo en un contexto independiente. Los archivos de evidencia del recorrido normal se conservan bajo `529-e2e-regfinal.log`. No se afirma paridad completa con la gestión de pedidos del prototipo.
