# Respuesta del cliente en la web · #527

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/527) · [Recorrido](../ux/10-flujos.md) · [Galería](../ux/11-galeria.md) · [Tarjeta](E-524-compartir-cotizacion-web.md).

## Elección antes de implementar

Ignacio eligió el HTML v1.17 completo. En el editor de una cotización que ya salió, las funciones de referencia son `editor`, `agreement`, `quoteActions`, `respond` y `changeChoice`. En #524 la ficha pendiente abre la tarjeta del cliente. En P-102 la ficha privada va primero y la tarjeta se abre con Volver a compartir. Es preciso separar el estado de la conversación del pedido y sus pagos.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-102. Cotización enviada del HTML v1.17. |
| Huecos | Precio y descripción, costo y receta, seguimiento y acciones finales. Dos paneles en escritorio y lectura vertical en móvil. |
| Alcance | Una acción para abrir, otra para cambiar de opción y una más para aceptar. Revisar otra opción mantiene el acuerdo. Cambiarlo requiere confirmar y permite deshacer. |
| Símbolo | Mantener los iconos de reloj, marca de aceptación, retorno y compartir junto al nombre de la acción. Objetivos de 48 px y foco visible. |
| Familia | Tinta, papel y tipografías de la cotización, estados Por responder, Falta apartar y No le interesó. |

La respuesta guarda el ramo y el precio acordados. Los datos de entrega y el registro del dinero corresponden al apartado posterior.

## Funcionamiento

La propuesta enviada se mantiene congelada. `answer117` es un dato privado, opcional y asociado a su versión y a un identificador de opción. No hay tabla nueva. En el modelo de v1.17 la florista puede anotar la respuesta antes de conocer el contacto y los detalles de entrega. La aceptación previa al apartado no activa la venta, no cambia el saldo y no reserva otro folio.

Se comprueban sesión, taller, propuesta, revisión local u operación pendiente. El servidor rechaza una opción ajena, una versión diferente, una fecha futura fuera del margen y cualquier variación del precio o las condiciones. Aceptar o rechazar solo parte de una cotización pendiente. Corregir la respuesta devuelve a Por responder. Después se puede deshacer el envío. Se distingue el campo ausente en las propuestas existentes del valor nulo tras corregir la respuesta.

## Evidencia

El segundo ramo conserva su precio. Consultar otro ramo deja intacto el acuerdo. Cambiar ramo exige confirmación. Deshacer repone la elección original. No le interesó admite deshacer. Volver a compartir utiliza la misma versión, sin mezclar la receta privada con la imagen pública.

## Revisión independiente

Se limitó la fecha de respuesta al margen admitido por el servidor. La lista recupera el precio de la opción realmente elegida y Volver ya muestra las cotizaciones que se habían contestado. Se corrigieron la selección de miniaturas, la explicación del precio y la identificación de líneas por color y presentación. En los nombres repetidos se distingue la opción. Se respetan foto, título, estado y pestañas de la ficha. El botón secundario pasó de 1,40 a 5,30 de contraste en el borde. Se corrigieron también el aviso vacío, el ancho de acción única, el mensaje residual de guardado y el registro del flujo. El detalle privado reutiliza los cálculos de las líneas. La tarjeta la sigue preparando la proyección pública.

## Controles

- PASS de dominio con 550 pruebas. PASS del servidor en 343 pruebas. Se comprobó de nuevo el conjunto de 10 con las mutaciones de precio y condiciones en D1. La suite general de Windows notificó la interrupción de una solicitud de Workers, como en #524, sin fallos de las pruebas. En el recorrido específico no se reprodujo.
- El doctor registró 14 PASS, 2 WARN por árbol de trabajo y deuda remota y 13 SKIP. Los avisos de color de la consola de exportación no cambian la web. WebKit ignora la directiva de ventana interactiva. Se limitó la desconexión simulada a las peticiones del laboratorio.
- Sin pruebas físicas ni envíos externos. Los números y nombres de las capturas son sintéticos. La prueba del navegador comprueba que no se abre un pedido. El control de persistencia verifica de forma independiente la mutación de la cotización en el servidor.

- [Prueba automatizada](../../../product/app/scripts/test-workshop-quote-117.mjs) en WebKit táctil 390 × 844 y Edge de escritorio 1366 × 850. En la versión `527-web-v4`, Edge volvió a bloquear después de recargar. El encargo permaneció oculto. Tras abrir con la clave sintética se comprobó de nuevo el importe de la segunda opción. Deshacer el cambio de ramo, corregir la respuesta, rechazar y revertir devuelven la cotización original. Capturas en `527-shots-finaledge` y `527-shots-finalwebkit`. Se retiró la transición de color que reducía el contraste de la acción al cambiar de estado.
- PASS de tipos en los tres paquetes. Aplicación con 2230 pruebas y 63 de scripts. WebKit también verificó la decodificación real de la miniatura antes de cambiar la elección. Las dos señales del filtro de secretos son el nombre de la variable temporal aleatoria y el selector del campo de apertura en el ensayo de Edge. Sin credenciales en el código ni en las evidencias. Prueba en dispositivo físico y sistemas de asistencia reales pendientes.

## Reversión

Desactivar la variante del taller conservando el origen, los registros y la cola local. La prueba de Edge quitó la activación y recuperó el borrador al restaurarla. Mantener el servidor compatible con la respuesta privada. En D1 se corrigieron ambas decisiones y se recuperó el borrador sin liberar el folio. El apartado y el anticipo se tramitan en el siguiente recorrido. [Diferencias](../descartadas.md).
