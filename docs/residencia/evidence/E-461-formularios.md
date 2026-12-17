# Formularios de Bienvenida v1.17 · #461

## Revisión visual

| Revisión visual | Resultado |
|---|---|
| Elegido por Ignacio | HTML v1.17, formularios de entrada, [P-86](../ux/11-galeria.md). |
| Huecos | Los campos ocupan el lugar de las acciones de Bienvenida. En móvil se retira el ramo para dar espacio al formulario. |
| Alcance | [F-13 y F-13b](../ux/10-flujos.md). Un formulario por pantalla. Recuperar parte del acceso. Volver lleva a Bienvenida. |
| Símbolo | Flecha junto a Volver. El control que despliega la ayuda tiene texto y estado. Las claves se identifican por etiqueta. |
| Familia | Caslon y Jakarta de [P-85](E-459-bienvenida.md), campos de 50 px, enlaces y envío de 48 px como mínimo. |

17 de diciembre de 2026 · [#461](https://github.com/IgnacioBarEsp/maca-cotizador/issues/461) · base c2181044. Se obtuvieron 24 capturas completas del HTML en Edge, con medidas de cada vista en 320, 360, 1024 y 1160 px en luz y noche. La lectura geométrica abre cada estado directamente con el navegador aislado. La navegación se debe verificar por separado.

A 360 × 800 el título de acceso comienza en y 164,78, el correo en y 340,81 y Entrar en y 628,42. El alta empieza a 26 px del borde y se desplaza hasta Volver. Recuperar acceso solo pide el correo, en y 418,09. En escritorio a 1024 × 900 el formulario de entrada mide 443 px de ancho y comienza en x 544, y 215,09. La separación vertical entre controles pasa de 16 a 18 px.

Las pruebas emplean identidades ficticias. Las indicaciones de simulación, datos de ejemplo y requisitos de clave de la referencia pertenecen al ensayo. La integración con identidad y la elección de textos conectados se revisan aparte.

La frase «Las cuentas solo funcionan en este navegador» se conserva en la prueba de [Bienvenida](E-459-bienvenida.md). Ignacio autorizó el 17 de diciembre de 2026 sustituir únicamente esa frase por «Con tu cuenta puedes entrar desde otros dispositivos» en la versión conectada. Conservar el resto de la nota de invitada o de acceso restringido.

## Comprobación técnica

Implementación y pruebas de DeepSeek V4.1 Flash 1214 mediante OpenCode Go. Codex revisa en aislamiento, comprueba el resultado y recoge evidencia. El [recorrido](../../../product/app/scripts/test-entry-forms-117.mjs) se ejecuta desde la raíz con `node --test product/app/scripts/test-entry-forms-117.mjs`. Se usan `MACA_PLAYWRIGHT_MODULE` para Playwright, `MACA_WELCOME_MEDIA_DIR` para los dos medios del laboratorio y `MACA_ENTRY_CAPTURE_DIR` para las capturas locales. Sin medios se omite la comparación visual. No se incluyen fotos ni identidades del HTML en Git.

La primera validación de flujos con los formularios presentes detectó que «Olvidé mi clave» coincide con una acción protegida. El registro ahora explica las dos rutas. La prueba exige que solo la acción de recuperación de este archivo se clasifique como navegación y que se mantenga la confirmación del borrado desde el bloqueo del dispositivo. El texto de prueba de cuatro caracteres y el autocompletado desactivado pertenecen al laboratorio. La identidad real, su política de claves y la recuperación que envía un enlace se validan antes de conectar.

Se detectó en revisión el uso de una operación nativa de foco que falla en web. Se separó el foco de web sobre Iniciar sesión tras guardar la solicitud. Se corrigieron las pruebas que miraban el tipo de letra del contenedor, el desplegable antes de entrar, la foto en una vista equivocada y la respuesta al correo inválido. El recorrido falla con avisos de consola, errores del navegador o peticiones a otros orígenes.

## Accesibilidad y referencia

La entrada comparte las medidas y pares de color de [P-85](E-459-bienvenida.md), incluido el radio 5 de la acción principal de entrada. La acción del formulario mide al menos 48 px de alto. Los controles de entrada miden 50 px con texto al tamaño de referencia. Se conservan 20 px de margen mínimo a 320. En luz, el contraste mínimo calculado del borde, ejemplo de campo y error contra #f9f5ed y #fffcf6 es 3,62, 5,83 y 7,02 respectivamente. En noche, contra #1c2c38, #243e4e y #372e2a se obtiene 4,23, 6,38 y 6,73.

En la revisión independiente se detectaron dos problemas mayores. La validación marcaba varios campos con el texto del primer error y llevaba el foco a la clave. Al volver de Crear cuenta se perdía el botón de origen. Se corrigió el orden de comprobación y se agregó foco de retorno por ruta. En el HTML la recuperación devuelve el foco al inicio de la página. Para usuarios de teclado se conserva el origen según la regla 9 de [08](../ux/08-protocolo-de-diseno.md).

## Recorridos

Al volver a abrir el acceso, correo y clave quedan vacíos y la clave se oculta. Con claves distintas no se envía la solicitud. Tras corregirlas, el alta queda pendiente sin abrir el taller. Recuperar acceso pide solo el correo y explica que no se envió ningún mensaje. Un segundo envío durante la espera no duplica el intento y su respuesta tardía no altera la nueva vista.

Se probó la entrada desde teclado, el cambio de visibilidad de la clave, la apertura de la ayuda de catálogo, el rechazo de una clave, la corrección del campo, la recuperación, una excepción del anfitrión y la solicitud sin concesión de permisos. En lugar de abrir una identidad de ejemplo, el entorno sintético registra la elección de vista previa. Se conserva la respuesta real del servicio para otra fase. El ensayo no acredita acceso con credenciales reales ni una sesión compartida.

La primera ronda de 7/7 en Edge no detectaba el recorte del ejemplo en el campo de correo a texto doble. El contraste visual lo descubrió en la captura de 320 px. La revisión exige verificar también que se lee el contenido de cada ayuda, además de medir la caja del control.

## Resultado

Las ayudas del correo y la clave pasan a varias líneas a partir de una escala de 1,5. Permanecen asociadas a su campo. En el tamaño original se muestran dentro. El título usa la regla de 1,68 rem del HTML cuando el ancho disponible baja de 18,6 rem. La captura a 320 con texto doble muestra «Recuperar» completo. Se comprobó el ejemplo de correo y la indicación de longitud en los tres formularios según corresponda. El revisor independiente confirmó el cierre de los hallazgos mayores. Sin Blocker ni Major pendiente. Se consignó el radio 5 en P-86. La espera se indica en el estado accesible y se impide el reenvío. Añadir un cambio visual durante la espera sigue aplazado por fidelidad al HTML.

Se compararon las posiciones y dimensiones de formulario, título, correo y envío en los tres modos, dos temas y cuatro tamaños. Las 384 medidas de las 24 vistas difieren menos de 0,06 px de la referencia. Los ensayos usan nombres ficticios. La comparación geométrica no certifica igualdad de píxeles, lector de pantalla ni dispositivo físico.

Ignacio autorizó el 17 de diciembre de 2026 conservar el diseño v1.17 en la versión conectada, usar «Correo», «Contraseña», «Repite la contraseña» y «Enviar enlace», quitar los avisos y accesos de muestra y respetar las reglas reales de las cuentas. Este encargo verifica solo la presentación en el entorno aislado.

## Controles y reversión

- PASS · TypeScript, 1911 pruebas de aplicación, 43 de scripts. Edge 7/7 formularios y 5/5 Bienvenida. La descarga compartida conserva 9/9. Se repitieron los controles de aplicación y formularios tras quedar interrumpido el registro de una ejecución.
- PASS · 62 pruebas de constructor con interrupción y recuperación, dos comprobaciones estables de Project OS. Doctor 14 PASS, 2 WARN por cambios en Git y deuda en GitHub, 13 SKIP y 0 FAIL. Las omisiones se conservan como tales.
- PASS · Exportación web con 13 recursos precargados y 5610 KB. Cabeceras coincidentes. Se comprobaron las huellas de los medios privados y se buscaron identificadores de ensayo y textos simulados en JavaScript sin coincidencias.
- Reversión por PR al estado de P-85. Retirar el montaje y sus referencias, recuperar los controles de Bienvenida y repetir flujos, descarga, Bienvenida y exportación. El arranque distribuido se mantiene. Sin usuarios ni datos persistidos que revertir.
