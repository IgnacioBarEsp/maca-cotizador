# Elige otra opción · #504

17 de diciembre de 2026 · [#504](https://github.com/IgnacioBarEsp/maca-cotizador/issues/504) · [F-02](../ux/10-flujos.md) · [P-95](../ux/11-galeria.md) · [Editor](E-486-editor-cotizacion.md) · [Dos opciones](E-488-dos-opciones.md).

## Elección previa

Ignacio eligió la ventana Elige otra opción de v1.17. Añadir otra pestaña vacía de inmediato impediría revisar los modelos y su precio antes de elegir. Volver al inicio para abrir un segundo ramo perdería el contexto de la propuesta. Se conserva la lista sobre la receta, con Otra desde cero al final. La comparación entre dos ramos de una propuesta es parte del HTML. Las alternativas de compra aplazadas en #176 son independientes.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-95. Elige otra opción del HTML v1.17 sobre la receta. |
| Huecos | Cabecera, ramos disponibles en orden y Otra desde cero incluso sin catálogo elegible. Comprobar 320 px, 360 px y ampliación al doble. |
| Alcance | Desde la receta, abrir y elegir en dos toques. Volver a la receta con la segunda opción activa. Retirar y deshacer en otros dos toques. |
| Símbolo | Miniatura autorizada o flor. La flecha abre la opción con su primer tamaño. La suma inicia una receta vacía. Cerrar conserva la propuesta. |
| Familia | Mantener la misma ventana del selector de insumos y la tipografía y miniatura del catálogo en ambos temas. Revisar esta ventana frente a la referencia de 360 × 800. |

## Evidencia del recorrido

- Al elegir el primer ramo se activa la segunda opción con su tamaño inicial y el presupuesto de la propuesta, sin cambiar la descripción ni el importe de la primera.
- Otra desde cero agrega una opción vacía incluso sin modelos disponibles y Escape regresa a Añadir segunda opción sin crearla.
- Al retirar cualquiera de las dos opciones y pulsar Deshacer se recuperan ambas en su orden, con sus importes, cantidades, descripciones y selección.
- El reinicio de sesión cierra el diálogo, no se solicita la imagen remota y al tener dos opciones ya no aparece Añadir segunda opción.

En los datos sintéticos, la ventana muestra el precio habitual de 10,40. Con un presupuesto de 9, el editor conserva el monto de 9 al elegir. La tarifa de referencia no sustituye al presupuesto ni al precio fijado por la florista.

## Revisión y correcciones

En la revisión independiente surgieron cuatro casos reproducidos en [las pruebas de elección](../../../product/app/src/quote/secondBouquet117.test.ts). Inicialmente pasaron 12 de 16. Una segunda referencia fuera del intervalo numérico seguro permitía mostrar un ramo que no podía abrirse. Al modificar una receta y el costo a la vez, el mismo total ocultaba que la selección era anterior. También se comprobó el reemplazo del catálogo con la misma clave y el cambio de la tarifa secundaria.

El [selector](../../../product/app/src/quote/secondBouquet117.ts) comprueba cada tamaño con el motor completo y presenta el precio habitual del primero. Al elegir vuelve a validar el catálogo, la versión, la identidad de la opción, la receta, las tarifas y la miniatura permitida. Las 16 pruebas pasaron tras la corrección. Se incluyeron identidades ambiguas, miniatura local y revocación, precio inicial fijo, edición parcial recuperada y bloqueo de una tercera opción.

La ventana [comparte el bloqueo de la aplicación](../../../product/app/src/ui/SupplyPicker117.tsx). Al cerrarla sin elegir, el foco vuelve al disparador. Ese disparador desaparece al añadir una opción. Se incorporó [la recuperación del foco](../../../product/app/src/ui/useSecondFocus117.ts) en la nueva pestaña, en Deshacer tras retirar y en la pestaña de la opción restaurada. La prueba comprueba el foco antes de seguir con el teclado. El lector encuentra un solo diálogo con nombre y cada fila indica nombre e importe.

Se conservaron ambos modelos de prueba con sus nombres y cantidades correctas. Se corrigieron su identificador y el evento de comparación del ensayo. La primera ejecución en Edge buscó el identificador del panel en el contenedor exterior de React Native Web. Se corrigió para exigir un único diálogo que contenga un único panel. Se rechazó también la posibilidad de alterar el ámbito de una elección, congelando el objeto. El aviso Revisa los insumos permanece encima de la lista si el anfitrión rechaza la selección. Al elegir el último de 24 modelos adicionales se comprobó que el aviso cabe en pantalla y su centro queda visible sin superposiciones. El diálogo ofrece volver a elegir.

## Aspecto y operación

- PASS del [recorrido de la segunda opción](../../../product/app/scripts/test-second-117.mjs) en Edge local con solicitudes externas bloqueadas. Sin avisos, errores de consola ni solicitudes remotas. Se probaron apertura, selección por Enter, Escape, Tab, Mayús con Tab, sesión nueva, bloqueo, recorrido largo, lista sin ramos y rechazo. El ensayo no guarda datos del taller.
- 28 capturas de aplicación. Se comparó el marco en ambos temas a 320, 360, 390, 768, 850, 851, 911, 912, 1024 y 1160 px contra 20 capturas sintéticas del HTML. Coinciden posición, alto y ancho en esos 20 pares. A 360 × 800 el diálogo empieza en 401 y mide 399 de alto, con márgenes de 20, cierre de 48, filas de 104,5 y 105,5 y acción final de 56. Se ajustó el arco de la miniatura a la proporción efectiva de la referencia. La flor decorativa de tema oscuro se conserva como se eligió y se anota en [descartadas](../descartadas.md).
- Otras seis combinaciones con texto al doble a 320, 360 y 768 y dos en horizontal a 800 × 360. El cuerpo se desplaza para alcanzar el final. Sin desbordamiento horizontal. El fondo bajo el diálogo corresponde al punto de desplazamiento del editor usado en cada ensayo. La comparación se limita a la ventana.
- El [selector de insumos](E-502-selector-flores.md) compartido volvió a pasar en Edge, 52 capturas, diferencia de marco inferior a 0,04 px en 40 pares. Revisión independiente final sin problemas mayores ni bloqueantes. Pendiente el ensayo físico.

## Validación y reversión

PASS en preparación 13/13, OpenSpec estricto 43/43 antes de archivar, dos verificaciones de Project OS, 62 de constructor, tipos de aplicación y dominio, 2.108 pruebas de aplicación, 63 de scripts y 537 de dominio. Se repitieron 30 verificaciones de ventanas, flujos y segunda opción. Doctor con 14 PASS, 2 WARN por cambios en curso y consulta de deuda remota, 13 SKIP. Git normaliza finales de línea.

PASS en exportaciones web y Android. En los dos archivos JavaScript de web y uno de Android no se hallaron marcas de selección ni del catálogo sintético. Metro reconstruyó la caché y avisó de preferencias de color de consola. Se mantiene la ruta previa en los paquetes. Si falla la segunda opción, retirar el cambio por PR y repetir los ensayos del editor y los insumos. Esta entrega no guarda, borra ni transmite la propuesta.
