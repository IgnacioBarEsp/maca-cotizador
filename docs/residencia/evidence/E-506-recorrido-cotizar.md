# De Cotizar a la receta · #506

17 de diciembre de 2026 · [#506](https://github.com/IgnacioBarEsp/maca-cotizador/issues/506) · [F-01 y F-02](../ux/10-flujos.md) · [P-96](../ux/11-galeria.md).

## Elección previa

El HTML v1.17 pasa del inicio al editor sin que la florista vuelva a elegir un catálogo. La opción por presupuesto comparte ese mismo editor. Un cambio de nombre en las pantallas separadas no transportaría una selección. Se conserva una sola navegación del taller y se actualiza el contenido al cambiar de paso. Se reutilizan [Inicio](E-476-inicio-cotizar.md), [Presupuesto](E-479-panel-presupuesto.md), [Cotización](E-486-editor-cotizacion.md), [Insumos](E-502-selector-flores.md) y [Segundo ramo](E-504-segundo-ramo.md).

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-96. Recorrido de Cotizar del HTML v1.17 con las vistas P-90 a P-95. |
| Huecos | Una sola cabecera y un solo pie de navegación. El precio, la receta y los controles de salida conservan su posición. |
| Alcance | Desde cero abre una propuesta. Una oferta abre su tamaño. Elegir una flor filtra el catálogo y elegir un insumo amplía la receta. |
| Símbolo | Conservar las acciones visibles y el foco de regreso. No simular una confirmación de guardado ni envío. |
| Familia | Respetar tipografía, fondos, iconos, título de sección y estados de las vistas ya elegidas. Contrastar a 360 × 800 en ambos temas, en horizontal y al doble. |

En el contraste previo a 360 px se comprobó la misma cabecera y navegación en las tres pantallas. La referencia Por presupuesto muestra tres tamaños al elegir 400. El ramo grande de prueba abre la receta con referencia de 31,20. Se usarán datos sintéticos en todas las repeticiones.

También se conserva el aviso «Receta de tamaño …» con Deshacer del HTML (acción resize). En la especificación general de Cotizar se escala la receta manual. El HTML realiza el cambio de receta completo y permite recuperar la anterior. Para esta ruta, Ignacio eligió este último comportamiento, con recuperación exacta de las líneas y conservación del precio manual. El editor anterior mantiene su regla. Al bloquear, se oculta el marco completo y se conserva la consulta en memoria mientras sea la misma sesión.

## Recorrido verificado

- El filtro Rosa dejó un ramo y al abrirlo se verificaron dos unidades, precio 10,40 y tamaño grande con seis unidades y precio 31,20.
- El presupuesto de 400 abrió la oferta grande por 31,20 sin conexión. Tanto la entrada desde cero como el presupuesto vacío abrieron una receta sin líneas.
- Se añadieron dos rosas, se cambió la cantidad hasta cuatro y se fijó el precio en 20. Al comparar con el segundo ramo de 7,80, retirar la primera opción y deshacer, volvieron las cuatro rosas, el precio 20 y el nombre escrito.
- Guardar y salir y Volver entregaron una acción cada uno con las dos opciones. Revisar mensaje entregó una sola vez la propuesta nueva. El ensayo no confirmó escrituras.
- El cambio de taller con Lirio escrito cerró el selector y retiró la receta anterior. La nueva búsqueda empezó vacía y no se entregó la propuesta previa al nuevo taller.

[Prueba de Edge](../../../product/app/scripts/test-workspace-117.mjs) con [registros sintéticos](../../../product/app/scripts/fixtures/Workspace117Fixture.tsx). Se arranca en 127.0.0.1, sin trabajadores de servicio y con bloqueo de salidas. Se corta la red tras cargar el laboratorio para comprobar el presupuesto. Desde cero o desde una tarjeta basta un toque. Con el filtro de flor son tres, sin contar la escritura de búsqueda. Desde un importe rápido son tres. En la receta hacen falta dos para añadir una flor y dos para elegir la segunda opción. Retirar y deshacer ocupa otros dos.

## Revisión adversarial y de diseño

La primera revisión detectó cuatro riesgos mayores. Se volvieron a probar tras corregirlos en el [controlador](../../../product/app/src/quote/workspace117.ts) y el [anfitrión](../../../product/app/src/ui/QuoteWorkspace117.tsx).

- Otra referencia a la misma revisión conserva precio y nombre. Si cambia el contenido, la revisión cambia. El anfitrión recupera una vez la propuesta interrumpida de esa sesión en memoria. El cambio de taller no hace esa entrega.
- Durante el bloqueo se ocultan la cuenta, la receta, la navegación y el selector. Al desbloquear se recupera la búsqueda. En el reemplazo de taller desaparece.
- Al cambiar de tamaño y deshacer se recuperaron las tres rosas y el lirio añadido con precio fijo de 40. La revisión interna avanzó, sin reactivar eventos anteriores. El aviso también vence.
- El nombre por opción, el encargo y el canal se conservaron al retirar y recuperar una opción. Estos campos aún no están conectados al escritor de borradores.

También se corrigieron las salidas de F-01, la petición de revisar insumos cuando falta el precio de compra y la lista de canales. La ruta utiliza WhatsApp, Instagram, Mostrador y Teléfono. El anfitrión debe mantener estable la referencia del catálogo y renovar su clave cuando cambie el contenido. La sesión aporta el bloqueo de ventanas. La propuesta y las búsquedas permanecen en memoria. La entrega al anfitrión no es un guardado ni una sincronización.

La [prueba de transiciones](../../../product/app/src/quote/workspace117.test.ts) separa una unidad de la compra por paquete que no admite esa suma. Se corrigieron las llamadas iniciales del laboratorio que intercambiaban los datos y el contexto, los supuestos sobre la cantidad de pestañas y la receta vacía, la nulabilidad del resultado y la integración de la recuperación del tamaño.

En el contraste a 360 × 800 se observan la cabecera de 69 px y la navegación a partir de 728 px. Las acciones de la receta empiezan en 647 px. En horizontal la opción elegida queda enfocada con la receta desplazable entre ambas barras. Al doble, el título del presupuesto se parte en varias líneas. En los dos temas se distinguen el foco y la selección. Las [diferencias de datos, controles, ilustraciones y temporada](../descartadas.md) siguen registradas. Se conserva una sola copia de cada pestaña. El ensayo no acredita paridad completa en producción.

## Controles y reversión

Preparación 13/13. Tipos correctos. Pasaron 44 pruebas dirigidas, 2120 de la aplicación, 63 scripts, 537 de dominio y 62 del constructor. OpenSpec estricto 43/43 antes del archivo y dos comprobaciones estables de Project OS. Doctor 14 PASS, 2 WARN por el árbol de trabajo y la deuda de GitHub, 13 SKIP.

Edge pasó el recorrido completo y produjo 72 capturas de cuatro pasos en nueve combinaciones de tamaño y escala por tema. Incluye entrada por teclado y anchos de 320 a 1160 px. Sin errores de consola, peticiones fuera del laboratorio ni desbordamiento horizontal del documento en las comprobaciones. Las exportaciones web y Android excluyeron las marcas de prueba. Los avisos de caché vacía y variables de color corresponden a Metro y su consola. Git normaliza los finales de línea.

La ruta queda sin activar. Para revertir, retirar mediante PR el controlador, el anfitrión y sus pruebas, conservar los editores anteriores y volver a comprobar ambos selectores. El ejercicio no migra datos. Prueba física aplazada por Ignacio.
