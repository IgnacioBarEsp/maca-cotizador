# Consulta de Android · [#451](https://github.com/IgnacioBarEsp/maca-cotizador/issues/451)

Contrato interno del cliente para «Descargar APK para Android». La referencia elegida por Ignacio es v1.17, en Bienvenida y al final de Más. El [acceso anterior](../../../product/app/src/shell/FirstRunWelcome.tsx) se conserva. Los botones y su integración con el interruptor del taller se comprueban aparte.

## Origen y límites

La versión instalada procede del [cliente compilado](../../../product/app/app.json). La entrega de producción procede del [flujo de firma](../../../.github/workflows/apk-produccion.yml). El flujo verifica certificado, versión y alineación antes de generar el APK, la suma y las notas. D-060 conserva las entregas del repositorio público en borrador hasta autorizar su publicación. Ni la versión preliminar ni un borrador cuentan como publicación de producción.

El contrato usa metadatos de GitHub. Confiamos en el control del repositorio y del flujo que incorpora los archivos. Verificar origen, notas y digest del archivo no permite certificar de nuevo la firma de los bytes descargados. Antes de una publicación real, comprobar la salida del flujo, el certificado de producción y la correspondencia entre versión, etiqueta, commit y huella. Si la versión superior está incompleta, detener la entrega hasta corregirla.

## Recuperación

Ante un fallo, conservar la app instalada y permitir otro intento. Al abandonar el acceso, cancelar la búsqueda. Si el adaptador deja pasar un destino incorrecto, retirar el acceso y revertir su PR. Comprobar el arranque y los datos ya guardados. No modificar el historial de entregas ni publicar un APK como parte del ensayo.

## Punto de partida

El 17 de diciembre de 2026 la consulta pública inicial no encontró un lanzamiento estable de producción. Se usa la [CI Linux anterior](https://github.com/IgnacioBarEsp/maca-cotizador/actions/runs/50119041290/job/154535957736) como referencia de los guiones de entrega, 132/132. En Windows la selección local de producción dio 117 PASS, 7 FAIL y 1 SKIP. No se encontró keytool y el ejecutable de Bash remite a WSL. La validación del canal se contrasta con la nueva CI Linux. Sin firma, descarga, instalación física, modificación del flujo ni publicación de producción.

## Comprobación del contrato

El [adaptador](../../../product/app/src/platform/productionApk.ts) se crea por acceso con la versión instalada. Sin petición hasta pulsar. Agrupa consultas en curso. La búsqueda dura hasta doce segundos, incluida la lectura de la respuesta. Cada una de las diez páginas como máximo contiene hasta cien entregas. La app construye la URL del APK y valida origen, metadatos publicados, versión, archivos y huella. Exige tamaño del archivo de suma acorde con la línea de sha256sum. Si el destino de GitHub es un SHA completo, lo compara con el commit de las notas. Una referencia simbólica no prueba el commit.

Las [pruebas](../../../product/app/src/platform/productionApk.test.ts) usan respuestas sintéticas. La ausencia de una versión admisible devuelve `none`, un fallo devuelve `error`, salir devuelve `cancelled` y solo `available` aporta un destino. No hay persistencia, consumidores activos ni acceso a la sesión. La política web anterior bloquea la consulta. [#452](https://github.com/IgnacioBarEsp/maca-cotizador/issues/452) verifica ese límite antes de integrar los controles.

## Revisión y evidencia

- PASS en los 46 casos del adaptador y los 1902 de la app, incluidos esos 46. TypeScript sin errores. Se corrigieron la firma del simulador y la referencia a un archivo opcional de la muestra. Una página parcial ahora exige un error explícito.
- Revisión adversarial de código en contexto separado. Se corrigieron cuatro hallazgos mayores de publicación dañada con posible retroceso, paginación incompleta, caché de Expo nativo y commit contradictorio. También se corrigió el menor de tamaño del archivo de suma. La segunda lectura confirmó las correcciones. Las pruebas simulan las tres plataformas y no acreditan instalación.
- Revisión independiente de diseño sin cambios observables en ubicación, patrones, símbolos ni familia visual. SKIP de medición de la app. Se midió la referencia local en Edge en 320, 360, 1024 y 1160 px. El botón de descarga mide 48 px de alto y aparece debajo del aviso de Bienvenida y al final de Más. Verificar en la futura interfaz también el segundo intento, foco, lectura al 200 % y el mensaje cuando solo hay entregas antiguas. No se certifica paridad de pantallas.
- Implementación y pruebas de DeepSeek V4.1 Flash 1214 mediante OpenCode Go. Validación local por separado.
