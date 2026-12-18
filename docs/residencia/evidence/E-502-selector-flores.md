# Flores e insumos en la receta · #502

17 de diciembre de 2026 · [#502](https://github.com/IgnacioBarEsp/maca-cotizador/issues/502) · [F-02](../ux/10-flujos.md) · [P-94](../ux/11-galeria.md) · [Selección y precio](E-500-insumos-receta.md).

## Elección previa

Ignacio eligió el HTML v1.17. Se mantiene la ventana Flores e insumos de picker, stockList e insert. Cambiar una etiqueta en el editor anterior no basta. El selector de alternativas del ramo cambia una línea concreta, mientras que aquí la florista necesita ampliar la receta, revisar el costo de cada unidad y seguir con la misma opción. El editor permanece debajo del diálogo. Sin crear un alta ficticia.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-94. Flores e insumos del HTML v1.17 sobre la receta. |
| Huecos | Conservar la cabecera, la búsqueda, la acción de alta y las filas, también con lista vacía. |
| Alcance | Elegir añade una unidad y vuelve a la receta. Cerrar mantiene la receta. La petición de alta debe llegar al anfitrión. |
| Símbolo | Respetar los iconos de flor o bolsa y el signo de suma. La fila entera responde y conserva el nombre del insumo. |
| Familia | Papel, título, precios, separadores, ambas paletas y textos de v1.17. Examinar teclado y tamaño al doble. |

## Comprobación de los escenarios

- La búsqueda por nombre acepta acentos y espacios y, cuando no hay resultados, permite solicitar un alta sin crear un registro.
- Dos selecciones consecutivas de la misma flor pasan de una unidad a dos y actualizan el precio en el editor de la misma opción.
- Cerrar no añade una línea y el reinicio de sesión descarta el diálogo y la búsqueda anterior.
- En ambas paletas y con texto al doble se llega por teclado a cerrar, buscar, solicitar un alta y elegir una fila.

El caso habitual exige dos toques, abrir y elegir. Para filtrar se enfoca el campo entre ambos. Con el catálogo sintético y la receta vacía, el precio pasa a 5,20 al elegir una flor y a 10,40 al repetirla. En una lista con 24 referencias adicionales se llega hasta la última y se comprueban el costo por tallo, la presentación y el cobro al precio del insumo sin factor. La intención de alta vuelve al anfitrión sin inventar un registro. La fecha de fin de temporada depende del anfitrión. Ver [pendientes](../descartadas.md).

## Revisión de código y diseño

El selector [abre la ventana](../../../product/app/src/ui/SupplyPicker117.tsx) y [presenta los resultados](../../../product/app/src/ui/SupplyResults117.tsx) de la receta activa. En la revisión independiente se encontraron dos problemas mayores. El diálogo anidado permitía foco en el fondo y el rechazo de una unidad al alcanzar 9,999 cerraba la búsqueda sin explicar el rechazo. La versión corregida deja un único diálogo con nombre, sitúa el foco en Cerrar y mantiene la consulta ante el rechazo. La tecla Tab permanece dentro de la ventana en ambos sentidos y al cerrar vuelve el foco al editor. Se recuperó la × nativa para limpiar el campo, que React Native Web ocultaba. El clic conserva el foco y restaura las filas. Se aplaza la sugerencia de cambiar el aviso de cantidad para conservar el texto de v1.17.

El control de ventanas de la suite completa falló en el primer intento por el uso directo de Modal. Se corrigió el selector para pasar por [el bloqueo compartido](../../../product/app/src/ui/sheet.tsx) y su manejo del teclado sin modificar el control. En Edge se comprobó que al bloquear se desmonta el buscador, Escape no cambia la receta y desbloquear restaura la consulta y el foco en Cerrar. La sugerencia de limpiar el contorno de búsqueda al volver se incorporó y se verificó esperando al foco real. Este ensayo cubre el diálogo dentro de AppLock, no una autenticación completa. Segunda lectura independiente sin problemas mayores ni bloqueantes.

## Evidencias de laboratorio

- PASS en Edge con [el recorrido de insumos](../../../product/app/scripts/test-supply-117.mjs). Se ejecutó desde product/app con Node, Playwright local, medios de ensayo y destino privado de capturas. Se bloquearon solicitudes externas y se verificó la ausencia de errores y avisos del navegador.
- Se compararon 40 pares de ventanas con lista y sin coincidencias, en claro y oscuro a 320, 360, 390, 768, 850, 851, 911, 912, 1024 y 1160 px. Se corrigió la separación en escritorio de 16 a 18 px. La diferencia máxima de posición y tamaño de la ventana quedó por debajo de 0,04 px. La receta desenfocada parte de cero en el ensayo y de un modelo en el HTML. Estas medidas son del diálogo.
- Se añadieron 12 capturas al doble de tamaño en 320, 360 y 768 px. Total de la aplicación, 52. Controles de 48 px o más, márgenes de 20 px, texto con contraste mínimo revisado de 6,2 a 1 y borde de 4,29 a 1. El icono de bolsa corresponde al cobro sin factor. Se revisaron el nombre del diálogo y los botones, el aviso de rechazo, Tab, Mayús con Tab, Enter y Escape. La prueba física está aplazada.
- PASS en tipos de la aplicación y el dominio compartido, 2.089 pruebas de aplicación, 63 de scripts y 537 de dominio, incluidas 18 de cantidades. Se repitieron las 14 de ventanas y flujos y posteriormente la suite completa. Se resolvieron las incompatibilidades de tipos de estilos y del componente de texto detectadas en iteraciones anteriores.
- PASS en preparación 13/13, constructor 62/62, OpenSpec estricto 44/44 y dos verificaciones de Project OS. Doctor con 14 PASS, 2 WARN por cambios locales y consulta de deuda remota, y 13 SKIP. Git normaliza los finales de línea.
- PASS al exportar para web y Android en taller sintético. Se reconstruyó la caché de Metro. Los avisos de NO_COLOR y FORCE_COLOR afectan a la consola. No se encontraron las marcas de la ventana ni del ensayo en los dos archivos JavaScript web y el archivo de Android.

## Reversión

Retirar por PR la ventana y el ensayo. Repetir la prueba del editor y los cálculos de selección de #500. Se verificó la exclusión del selector de las exportaciones actuales y el retorno a la receta sin añadir por cierre o rechazo. No hay cambios de almacenamiento ni de publicación.
