# Cotización · Borrador de v1.17 · #486

17 de diciembre de 2026 · [#486](https://github.com/IgnacioBarEsp/maca-cotizador/issues/486) · [F-02](../ux/10-flujos.md) · [P-93](../ux/11-galeria.md).

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-93. Editor de cotización del HTML v1.17. Un cambio de título en P-50 no resuelve el orden de campos o las dos opciones. |
| Huecos | Cabecera y herramientas, ramo y precio, receta, foto y cliente. Comprobar que las acciones inferiores no tapen el final. |
| Alcance | Referencia y cantidad se cambian junto al dato. El precio escrito mantiene la elección. Apartar y revisar son acciones diferentes. No se autoriza una foto por adjuntarla. |
| Símbolo | Los controles de cantidad tienen nombre accesible y las acciones frecuentes muestran texto. Mantener la miniatura y las etiquetas de estado. |
| Familia | Conservar papel, tipografías, filetes, colores y trazos observados. Acceso por teclado, blancos de 48 px y lectura al doble en ambos temas. |

La referencia de 360 × 800 sitúa la cabecera a 141 px, el ramo a 248,28 px, las referencias a 489,81 px y el pie a 647 px. El control de cantidad mide 148 × 54 px. Se capturaron 60 estados de referencia con datos ficticios. La segunda opción y el paso de cantidad se midieron por separado.

## Recorrido comprobado

- Desde Cotizar se abrió el ramo sin presupuesto y desde el panel se conservaron el tamaño, el costo y el monto elegido.
- Al editar cantidades, la receta cambió en su opción y el presupuesto se respetó hasta elegir otra referencia.
- Al cambiar de opción se separaron receta, descripción y adjunto, y al cambiar de taller desapareció la recuperación pendiente.
- Apartar pedido y Revisar mensaje se alcanzaron en ambos temas y emitieron solicitudes distintas.

La entrada habitual por tarjeta necesita un toque y el ajuste con «+» otro. Por presupuesto se abre el panel, se escribe el monto y se elige la oferta. Los toques medidos aquí solo cubren el tramo de P-93. La cifra histórica de F-02 corresponde al recorrido anterior.

## Revisión de código y diseño

DeepSeek V4.1 Flash 1214 implementó los componentes, el anfitrión sintético y las pruebas mediante OpenCode Go. Codex contrastó por separado contrato, capturas y resultados. Un segundo revisor sin el contexto de implementación examinó ambas mitades.

- FAIL previo. La pantalla aceptaba un tamaño nulo sin ofrecerlo. Se rechazó el evento y se verificaron las acciones de F-02. Se conservaron las reglas del glosario y se acotó el nombre accesible de «Más opciones de cotización» a una aparición en el editor. Se probó que variantes y otras rutas siguen rechazadas.
- FAIL previo. Una cantidad fraccionaria podía retirar una línea al teclear el primer cero. El ensayo ahora distingue la edición parcial y el cero confirmado. Con 1,15 unidades se comprobó el importe hasta el centavo. Tocar el tamaño ya elegido conserva la edición.
- FAIL reproducido en Edge. El anfitrión empleaba un monto de ejemplo y perdía la sugerencia al ajustar la receta. Se comprobó la ausencia de presupuesto desde la tarjeta, dos montos distintos en el panel y el caso donde solo una elección explícita debe superar el importe objetivo.
- La primera revisión independiente encontró también contraste insuficiente en campos, pérdida de foco en Canal y un plazo compartido para dos retiradas. Se reforzaron bordes, anuncio del estado y retorno del foco. Deshacer recibe un plazo propio de siete segundos y lo suspende con foco.
- Frente a las primeras capturas se corrigieron la alineación de Guardar y salir, la marca de tamaño, las referencias apiladas, la miniatura, el pie y la cabecera de escritorio. En la segunda revisión no quedaron hallazgos graves. Se registraron dos observaciones menores sobre el título a escala doble y la prueba del plazo de Deshacer.

## Comparación

En 360 × 800 el ensayo sitúa el título a 141 px, el ramo a 248,28 px, las referencias a 489,83 px y el pie a 647 px. En 1024 × 900 la columna de precio arranca a 231 px y la receta en x = 582,88 px. Las referencias arrancan a 476,55 px frente a los 476,53 px del HTML. Los campos nativos, el contraste del contorno, los subrayados y los espacios verticales de la receta conservan diferencias menores. El total de la receta a 360 px queda unos 6 px más arriba. Ver [diferencias](../descartadas.md).

## Límites y reversión

El anfitrión sintético usa datos ficticios y queda fuera del producto instalado. El editor entrega acciones, sin confirmar escrituras. Guardado real, cámara, reserva, envío, selectores y activación requieren su integración correspondiente. La prueba física sigue aplazada por Ignacio.

Para revertir, retirar por PR el editor, el anfitrión y sus referencias de flujo y glosario. No hay migración, datos ni opciones de despliegue que deshacer. Las rutas distribuidas conservan su punto de entrada anterior.

## Validación reproducible

- PASS en tipos y 2033 pruebas de aplicación, incluidas las de flujos y vocabulario, y 63 de scripts. En una ejecución concurrente con dos exportaciones y Edge fallaron 32 casos de sesión con plazos agotados y llamadas superpuestas. Se repitió el archivo de sesión en aislamiento, 33 de 33, y después la suite completa sin esos avisos. Sin cambiar plazos ni aserciones.
- PASS en exportación web y Android del taller de laboratorio. En dos archivos JavaScript web y uno de Android no aparecen las marcas del editor ni del anfitrión sintético. Los avisos de color de consola de Metro no afectan al contenido. La comprobación confirma la exclusión de la ruta. No sustituye la instalación en un teléfono.
- PASS en constructor, 62 de 62, y dos verificaciones de Project OS. Doctor con 14 PASS, 2 WARN por árbol en edición y consulta de deuda remota y 13 SKIP. Git avisa de normalización local a LF. Sin nuevos paquetes ni trabajo privado en el índice.
- PASS en Edge con `node --test product/app/scripts/test-quote-editor-117.mjs` y las ubicaciones locales de Playwright, medios y capturas configuradas. Se midieron 72 combinaciones, 144 capturas entre vistas iniciales y finales. Se recorrieron 320, 360, 390, 768, 850, 851, 911, 912, 1024 y 1160 px, dos temas, una y dos opciones, cambio de cantidad y escala doble a 320 y 1024 px. El título cabe a 320 px al doble. Tras dos retiradas se comprobó que el segundo aviso sustituye al anterior y se recuperó la línea con Enter después de más de siete segundos con foco. Sin errores de página ni peticiones externas.
