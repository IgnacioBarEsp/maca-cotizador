# Medios de Bienvenida · #467

17 de diciembre de 2026 · base a904bafe · [#467](https://github.com/IgnacioBarEsp/maca-cotizador/issues/467). [Galería](../ux/11-galeria.md) y [flujo F-13 y F-13b](../ux/10-flujos.md). Ajuste del recurso visual, sin cambio de destino ni de pasos.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-88, encuadre exacto de [P-85](E-459-bienvenida.md) con [P-87](E-463-entrada-conectada.md). |
| Huecos | La versión conectada sin recursos deja un vacío entre la marca y el título. Recuperar la foto, el adorno y las distancias de la referencia. |
| Alcance | Bienvenida y los formularios de escritorio muestran los recursos. Los formularios móviles conservan la marca sin el ramo según [P-86](E-461-formularios.md). Los controles conservan su orden. |
| Símbolo | Mantener MACA con nombre accesible y las dos imágenes decorativas fuera del orden de lectura. |
| Familia | Conservar el arco, la sombra, los temas y el reflujo de P-85 con la foto fuera al ampliar al doble en móvil. |

La captura previa de la entrada restringida a 360 × 800 muestra la marca y luego «Tu taller» sin la foto. El ensayo de P-85 conserva el arco de 100 × 125 y el adorno inferior. Las capturas quedan en la carpeta privada local. Se mantienen las decisiones de texto y contraste de P-87.

## Verificación local

Activar únicamente en una compilación privada de la instalación seleccionada. EXPO_PUBLIC_WELCOME_WORKSHOP debe coincidir con EXPO_PUBLIC_ENTRY_WORKSHOP, EXPO_PUBLIC_WORKSHOP_ID y WORKSHOP_ID. MACA_ENTRY_ART_DIR apunta a la carpeta local sin formar parte de las variables públicas. El [lector](../../../product/app/scripts/entry-art-117.cjs) comprueba tamaños y huellas antes de la transformación. El paquete seleccionado contiene copias extraíbles. Mantenerlo en el equipo privado, sin publicarlo ni adjuntarlo.

Con la pareja válida y el selector de otro taller la exportación terminó con error antes de producir el paquete. Las [pruebas negativas](../../../product/app/scripts/entry-art-117.test.mjs) cubren también selección incompleta, longitud, contenido incorrecto y diagnóstico sin rutas. Las dos aplicaciones se exportaron con y sin invitada y una tercera vez por plataforma sin recursos. Comprobé en las seis salidas la presencia o ausencia del WebP completo y de un fragmento específico del SVG. Ninguna incluye la ruta de la carpeta ni los marcadores sin resolver. El [servicio sin conexión](../../../product/app/scripts/build-service-worker.mjs) generó la precarga de 16 archivos, 6490 KB, sin avisos de tamaño. El control de vitrina pasó.

## Diseño y recorrido

[Verificación en Edge](../../../product/app/scripts/test-connected-layout-117.mjs) con MACA_ASSERT_ART activo para las dos selecciones privadas y desactivado para la reversión. Tres recorridos de 24 capturas. Día y noche a 320 con texto doble, 360 y 1024. Se revisaron Bienvenida, acceso, alta y recuperación. La foto y el adorno aparecen en Bienvenida y en los formularios de escritorio. Los formularios móviles conservan solo la marca. Marcos de 100 × 125 y 222 × 277,5 con tolerancia de un píxel. Las dos imágenes se decodificaron localmente. Se comprobó que al ampliar al doble ambas desaparecen, que se puede regresar al control original con teclado y que los botones mantienen los 48 px mínimos. Sin solicitudes externas de imágenes.

La prueba inicial exigió el ramo en el formulario móvil y falló. Corregida la prueba según [P-86](E-461-formularios.md). La revisión independiente también detectó que el tamaño de fuente nativo no retiraba la imagen. Se corrigió la condición con fontScale y se excluyeron los descendientes de la flor del árbol de accesibilidad. Android utiliza el renderizador SVG instalado. La exportación de Android verifica el paquete sin firma, no acredita una ejecución en teléfono ni el lector de pantalla.

## Recuperación

Al retirar el selector y la carpeta en la misma caché, las dos imágenes desaparecieron de la web y de Android. La entrada siguió funcionando en Edge. Para repetir, retirar EXPO_PUBLIC_WELCOME_WORKSHOP y MACA_ENTRY_ART_DIR, conservar instalación y credenciales y volver a exportar. Repetir la prueba de entrada restringida. La activación y la publicación de producción permanecen pendientes.

## Medición y cierre local

Comparé la franja superior de 360 × 606 de la versión con invitada con la misma zona de la referencia a 360 × 800. La franja incluye la marca, el ramo, el título y las acciones hasta «Seguir sin cuenta». Excluye la frase que cambió por autorización de Ignacio. Frente al HTML, diferencia absoluta media por canal RGBA de 1,039 en luz y 0,693 en noche, sobre 255. Respecto al componente de laboratorio de #459 cambiaron tres píxeles en luz y uno en noche, con diferencia máxima de un nivel. Persisten diferencias de muestreo, suavizado y sombras frente al HTML. [Registro](../descartadas.md). La medición no implica igualdad absoluta de pantalla.

Segunda revisión independiente de código y diseño sin Blocker ni Major. Se reforzó el caso menor de taller cruzado con una prueba que comprueba cero llamadas de lectura de metadatos de archivo al rechazar la selección. DeepSeek V4.1 Flash 1214 por OpenCode Go implementó el código y las pruebas. Dirección, contraste y revisión independientes.

TypeScript y 1960 pruebas de aplicación, 61 de scripts, incluidas nueve de recursos, 62 del constructor y 43 validaciones de OpenSpec correctas. Project OS estable dos veces. Doctor 14 PASS, dos WARN por el árbol en trabajo y deuda de GitHub, 13 SKIP y cero FAIL. Aviso NO_COLOR de los trabajadores de Expo limitado al color de consola. Una señal de secreto corresponde al marcador sintético de la prueba negativa. Sin servicios, dependencias o licencias nuevas. Sin incorporación de archivos privados al repositorio.
