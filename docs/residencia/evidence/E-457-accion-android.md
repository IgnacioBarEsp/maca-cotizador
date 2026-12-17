# Descargar APK para Android · #457

## Revisión visual

| Revisión visual | Resultado |
|---|---|
| Elegido por Ignacio | HTML v1.17, A+C′ de la referencia, [P-84](../ux/11-galeria.md) en la aplicación. |
| Huecos | El control va tras la nota de invitada o tras Ayuda. Estado inmediato sin panel ni reserva de espacio vacío para mensajes. |
| Alcance | Acción secundaria del archivo Android en [F-13 y F-15](../ux/10-flujos.md). No abre una hoja, un listado de versiones ni una cuenta. |
| Símbolo | El nombre identifica archivo y plataforma. No añadir un icono visible si el HTML carece de él. |
| Familia | Plus Jakarta Sans, acción de texto de 14,72 px y estado de 14 px, alineación al inicio salvo en Bienvenida móvil, que centra la acción. |

Referencia medida localmente en el HTML aprobado a 320, 360, 1024 y 1160 px. En 360 × 800 el objetivo de 225,23 × 48 empieza en x 67,38 en Bienvenida y x 20 en Más. La aprobación del diseño corresponde al HTML. El ensayo del componente se limita a su propio espacio y al contexto de alineación. Las capturas completas con medios privados se conservan fuera del repositorio.

## Contexto y fuentes

17 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/457) · base 434cbb23. Implementación y pruebas exclusivas de DeepSeek V4.1 Flash 1214 vía OpenCode Go. El equipo de aplicación mantiene la [consulta](E-451-descarga-android.md) y la [política sin conexión](E-455-politica-sin-conexion.md).

Las letras provienen del [archivo variable de la landing](../../../landing/assets/fuentes/tipografia-web/LDIoaomQNQcsA88c7O9yZ4KMCoOg4Ko20yygg_vb.woff2), con SHA-256 que comienza por CD8DB90CD950, idéntico al del HTML. Se extrajeron los pesos 400 y 600 mediante fontTools, con instancias estáticas sin compresión y sin recalcular la fecha del archivo. Se comprobaron los pesos y la igualdad, salvo espacios de fin de línea, del aviso [OFL de origen](../../../landing/assets/fuentes/tipografia-web/OFL-plusjakartasans.txt) y [su copia](../../../product/app/assets/fonts/OFL-plusjakartasans.txt). Sin dependencias nuevas en la app.

## Prueba de interacción en Edge

Ejecutar `node --test product/app/scripts/test-android-download.mjs` desde la raíz, con Edge y `MACA_PLAYWRIGHT_MODULE` apuntando a Playwright. `MACA_APK_CAPTURE_DIR` permite guardar las capturas fuera del repositorio. La [prueba](../../../product/app/scripts/test-android-download.mjs) monta el [componente](../../../product/app/src/ui/AndroidDownload.tsx) en un [entorno de laboratorio](../../../product/app/scripts/fixtures/AndroidDownloadFixture.tsx). Intercepta las respuestas externas y la apertura del archivo. El botón «Salir» desmonta el control solo durante el ensayo.

- Sin petición inicial. Dos activaciones durante la misma búsqueda solicitan un solo archivo. El ensayo comprueba nombre, destino directo y relación del enlace. No prueba la firma, la transferencia real, la instalación ni la existencia de una versión pública.
- Sin versión y error muestran mensajes distintos. Un nuevo toque vuelve a consultar. Salir durante la espera impide que la respuesta abra el archivo. El fallo HTTP 503 se introduce para probar la recuperación.
- Tab y Enter activan la descarga. La región de estado cortés incluye la versión y la acción de reintento en el árbol accesible. Tras reintentar se recupera el foco del botón si se pierde. Si el usuario enfoca otra acción durante la espera, se respeta. La comprobación usa el árbol de accesibilidad de Edge. Escucha con lector y dispositivo físico sin evaluar.
- Veinte combinaciones sin desbordamiento del control. Se cruzaron las dos ubicaciones con luz y noche a 320, 360, 1024 y 1160 px, más ambas ubicaciones y temas a 320 px con texto doble. En Bienvenida móvil el botón se centra y en Más se alinea al inicio. A 360 px coincide la caja de referencia en ambas posiciones. A 320 px con texto doble el área crece hasta 280 × 76,53 px y la etiqueta ocupa dos líneas.
- En los fondos de ensayo, contraste de acción y mensaje de 9,75 y 6,35 sobre blanco, 11,62 y 9,97 sobre el fondo nocturno. Al pasar el cursor, 7,61 de día y 7,35 de noche. Verificar nuevamente sobre los fondos de las pantallas completas antes de habilitarlas.

## Límites y reversión

La referencia local del resultado correcto se midió con respuesta sintética de la API y descarga interceptada. A 360 px usa texto subrayado de 14 px. El HTML divide el enlace entre dos líneas en la columna de 443 px. El objetivo de reintento de 48 px de la aplicación mantiene las palabras juntas cuando caben y reserva espacio debajo. Verificar el salto de línea y la altura sobre el fondo de cada pantalla al integrarla. Esta diferencia se mantiene registrada para revisión. La activación por taller sigue fuera del alcance.

Al retirar la pantalla de prueba queda la navegación previa. El control solo se importa en el montaje de laboratorio. Para revertir el cambio, retirar componente, recursos asociados, prueba y nota de flujo. Verificar registro, consulta y exportación sin ese montaje. Se comprobó el arranque distribuido mediante la separación de importaciones y la generación web aislada, con las mismas cabeceras y 13 recursos precargados, 5610 KB. La prueba de la pantalla completa y del dispositivo físico sigue separada.

## Revisión independiente

El primer ensayo expuso un contenedor de prueba que se contraía al ancho de la etiqueta. Se corrigió en el entorno de laboratorio. El Major afectaba al anuncio de reintento, que quedaba fuera de la región de estado. La comprobación del árbol accesible reproduce el caso corregido. También se corrigieron la ocupación durante la consulta, el radio de 4 px, la recuperación del foco y una zona que interceptaba el texto de versión. Tocar el mensaje ya no inicia una nueva petición. El contorno exterior mide 3 px y se separa 3 px. La captura final muestra el contorno dorado sin la línea interior negra anterior. Se mantiene como Minor el salto del enlace en escritorio para cotejo previo a la activación. Ningún Blocker o Major abierto.

Validación local de Edge 9/9, incluidos siete recorridos de interacción y presentación y una matriz de tamaños dentro de la prueba principal. Aplicación 1903/1903, tipos correctos, scripts 43/43, registro de flujos 9/9 y constructor 62/62 con recuperación de transacción. Dos comprobaciones estables de Project OS. Doctor de solo lectura con 14 PASS, 2 WARN por árbol local y deuda remota, 13 SKIP y 0 FAIL. Normalización de fin de línea indicada por Git. Sin modificar la navegación activa.
