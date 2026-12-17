# Bienvenida v1.17 · #459

## Revisión visual

| Revisión visual | Resultado |
|---|---|
| Elegido por Ignacio | HTML v1.17, Bienvenida «Tu taller», [P-85](../ux/11-galeria.md). |
| Huecos | Marca, ramo y grupo de entrada centrados. La ampliación retira el adorno para mantener los controles al alcance. |
| Alcance | [F-13](../ux/10-flujos.md), elegir acceso sin iniciar sesión, dar de alta ni escribir por cuenta propia. |
| Símbolo | Marca con nombre accesible. Ramo ornamental, acciones con texto y sin símbolos inventados. |
| Familia | Caslon en título y acción principal, Jakarta en los demás textos, degradados, área táctil mínima de 48 y foco de teclado. |

Referencia privada medida en 320, 360, 1024 y 1160 px. A 360 × 800 el grupo empieza en x 20, y 64,88. La foto mide 100 × 125, el título empieza en y 317,08 y el acceso principal ocupa 320 × 56. A 1024 × 900 las dos columnas miden 443 px con 64 de separación. El grupo centrado mide 950 px. La [descarga](E-457-accion-android.md) sigue a la nota de acceso.

## Insumos de laboratorio

17 de diciembre de 2026 · [#459](https://github.com/IgnacioBarEsp/maca-cotizador/issues/459) · base 25029cf7. Implementación y pruebas de DeepSeek V4.1 Flash 1214 vía OpenCode Go. Codex verifica por separado.

La [marca](../../../landing/assets/maca-wordmark-440.webp) autorizada se conserva byte a byte. El archivo de [Caslon](../../../landing/assets/fuentes/tipografia-web/DdT878IGsGw1aF1JU10PUbTvNNaDMfq41-JJHRO0.woff2) de la landing se convierte en TTF regular con fontTools sin recalcular fechas. El [aviso OFL](../../../product/app/assets/fonts/OFL-librecaslontext.txt) conserva el contenido original, con ajuste de espacios finales. Jakarta se reutiliza desde #457.

Los medios de referencia permanecen en el equipo privado. Se comparó la lectura local con el recurso de fondo y el gráfico vectorial que carga el navegador. Los dos archivos coinciden por SHA-256 y solo se entregan al navegador de laboratorio. El nombre accesible de la marca es MACA. Las flores son decorativas.

La referencia usa radio 5 en el acceso principal. El patrón de pie de una pantalla de trabajo de [08](../ux/08-protocolo-de-diseno.md) usa 4. El radio de la entrada se conserva por elección de Ignacio y se registra en [P-85](../ux/11-galeria.md). La nota de cuentas locales corresponde al ensayo, sin efecto sobre las cuentas ni permisos del taller.

## Contraste funcional

La pantalla entrega una intención al anfitrión. Un toque en cada destino deja una única llamada a la acción escogida. Con invitada restringida, la opción desaparece y queda el requisito de iniciar sesión. La repetición permite volver al taller. De momento la captura de acciones verifica los destinos del componente sin efectuar un alta ni conceder acceso. El botón de Android solo consulta al activarlo.

Se probó en Edge con el [recorrido de Bienvenida](../../../product/app/scripts/test-welcome-117.mjs). Desde la raíz ejecutar `node --test product/app/scripts/test-welcome-117.mjs`. `MACA_PLAYWRIGHT_MODULE` apunta a Playwright. `MACA_WELCOME_MEDIA_DIR` apunta al directorio privado con los recursos aprobados para el ensayo local y `MACA_WELCOME_CAPTURE_DIR` permite guardar la evidencia fuera de Git. El ensayo interrumpe peticiones ajenas al servidor local y simula la consulta de versiones. Sin medios se omiten las dos pruebas visuales.

La primera ejecución buscó familias sin los sufijos de peso y falló. Se corrigieron los nombres de las fuentes y se comprobó el foco renderizado. En móvil se detectó un recorte del logotipo. En escritorio, el grupo aparecía 6 px por encima de la referencia y el fondo conservaba el degradado móvil. Se corrigieron recorte, espacio superior y degradados de escritorio. Al interrumpir en Edge la solicitud de la marca, se conserva el nombre visible y accesible y se mantiene disponible Iniciar sesión.

## Composición y acceso

Se comparan las cajas de la referencia con una tolerancia de dos píxeles. A 360 px el título empieza en y 317,06 y el acceso en y 430,25. A 1024 px el grupo empieza en y 226,77. La composición mantiene las acciones al alcance en luz y noche. Se prueban 320, 360, 1024 y 1160 px. El ensayo a 320 con ampliación de texto al 200 % permite recorrer los controles sin desbordamiento horizontal. Se verifican Tab, Enter, orden de foco, objetivo mínimo de 48 px, nombre de cada acción, indicación del estado y separación de entrada restringida e invitada.

## Medición y límites

Contraste calculado con luminancia relativa sRGB. Se toma el menor de los pares indicados, sin promediar el degradado.

| Elemento | Luz sobre #f9f5ed o #fffcf6 | Noche sobre #16232d, #243e4e o #372e2a |
|---|---|---|
| Título y cuerpo | #183551 · 11,59 | #f2e6d2 · 9,08 |
| Enlace | #204766 · 8,96 | #c9dfec · 8,14 |
| Nota | #516173 · 5,84 | #c1cfce · 6,98 |
| Contorno | #b47713 · 3,46 | #efc17b · 6,71 |
| Acción principal sobre su propio degradado | #fffef9 sobre #2c5475 o #173654 · 7,90 | #16232d sobre #f3e6d2 o #e6d3b3 · 10,92 |

Al entrar en la pantalla web sin otro elemento activo se enfoca la región principal. En noche se ven las líneas doradas laterales del HTML. Se comprobó el paso desde la región a las cuatro acciones en orden y el contorno dorado de 3 px de la descarga. La ejecución no incluye escucha de lector de pantalla ni prueba física.

La revisión de código y diseño señaló un posible estrechamiento del ramo y la sombra ausente. El original usa un fondo al 300 % en ambos ejes con origen superior izquierdo. Se midieron las cajas y se verificaron los archivos por separado. Se corrigieron la sombra del adorno, el marco interior nocturno, la tinta de la marca y el foco. Se contrastaron ocho capturas de Edge con la referencia privada en las mismas dimensiones. La diferencia absoluta media por canal de 0 a 255 fue de 0,572 a 2,068 en luz y de 0,448 a 1,743 en noche. A 360 px dio 1,402 y 1,107. Quedan diferencias de suavizado, muestreo y sombras. La cifra no certifica igualdad ni expresa el avance global. Se volverá a comparar al conectar.

La adquisición de referencia nocturna guardó las cuatro vistas de Bienvenida. Falló en los cuatro intentos auxiliares de continuar a Más. Esa navegación queda pendiente de una prueba propia. El salto del reintento de #457, los medios distribuibles y el texto de cuentas en varios dispositivos siguen pendientes antes de la activación.

## Verificación y reversión

- PASS · TypeScript, 1907 pruebas de la aplicación, 43 de scripts, 5 de Bienvenida en Edge y 9 de la descarga compartida en Edge. Se repitió la interrupción de la marca y se comprobó que permite seguir.
- PASS · Exportación web y generación de 13 recursos precargados, 5610 KB. Cabeceras iguales al original. Ningún archivo coincide por huella con los dos medios privados. Ninguna coincidencia en JavaScript con identificadores ni nota de prueba de la pantalla.
- PASS · 62 pruebas del constructor, incluidas interrupción y recuperación. Project OS estable en dos ejecuciones. Doctor con 14 PASS, dos WARN por cambios en Git y deuda en GitHub, 13 SKIP y cero FAIL. Las omisiones no acreditan pruebas.
- Para revertir, retirar el cambio mediante PR conservando la descarga de #457 y restaurar su contorno anterior. Comprobar primer uso, registro de flujos, descarga y exportación. La pantalla queda fuera del arranque distribuido. No hay migraciones ni escrituras de cuenta que revertir.

Revisión adversarial independiente de código y diseño en contexto separado. Cero Blocker y cero Major. El revisor retiró la objeción de recorte tras contrastar tamaño, origen y sombra. Queda registrado como Minor el renderizado residual. Los controles se agrupan por tarea, la salida elegida está al alcance, los símbolos no sustituyen a los rótulos y la familia visual coincide con P-85.
