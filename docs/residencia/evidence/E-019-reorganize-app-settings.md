# E-019 — Ajustes (#126)

## Alcance comprobado

- PASS · `npm run sdd:ready:propose -- --issue 126` obtuvo 13 PASS, 0 FAIL y 0 EXCEPTION. El gate confirmó la Historia Original, la Enriquecida y el bloque `project-os-readiness:pre-propose` del [issue #126](https://github.com/IgnacioBarEsp/maca-cotizador/issues/126) en Residencia MACA 2026.
- PASS · El prototipo v4 se revisó en el navegador, con las pantallas 1 (Ajustes), 7 (Preferencias), 12 (menú de Catálogo) y la barra de cinco pestañas.

## Línea base

`npm test` ejecutado el 29 de noviembre de 2026 en `4fe21a5`, antes de editar la app.

| Paquete | Archivos de Vitest | Pruebas de Vitest | Pruebas de Node | Resultado |
|---|---:|---:|---:|---|
| App | 32 | 267 | 9 | PASS |
| Shared | 9 | 93 | — | PASS |

- WARN · Faltaban las instalaciones locales de App y Shared. `npm ci --no-audit --no-fund` restauró las versiones fijadas y npm avisó que `glob@11.1.0` está obsoleto. Los archivos de dependencias conservaron su contenido.

## Barra de cinco pestañas y rutas

- PASS · Las cinco etiquetas están en el orden aprobado y cada pestaña tiene una pantalla de entrada. La ficha conserva su lista, búsqueda, alta y edición. La cotización vuelve a la ficha en Clientes.
- PASS · La barra de marca abre la cuenta dentro de Ajustes. Las pruebas cubren el despacho de avisos al iniciar y con la app abierta, el pedido único y la agenda cuando el aviso agrupa varios pedidos. La implementación de partida programaba avisos y carecía de un manejador de pulsaciones. El destino ahora se resuelve con los datos locales, usando el identificador existente del aviso.
- PASS · Se comprobaron las rutas de Atrás, incluida la prioridad de la vista visible sobre la raíz de la pestaña. Las cinco suites dirigidas ejecutaron 63 pruebas y App pasó `tsc --noEmit`.
- SKIP · La comprobación física de Atrás de 1.2 queda pendiente. El SDK local respondió a `adb devices -l` sin dispositivos conectados.

## Ajustes

- PASS · Las cuatro filas con dato usan los datos de la app; «Ayuda» lleva solo su nombre, como en el prototipo v4 y en la excepción de la spec (revisión adversarial, Q-03). Con un catálogo ficticio, se omite un ramo sin receta calculable y el siguiente muestra «$200 de costo → $500» con «× 2.5». Sin ramo calculable aparece «Tu costo × 2.5».
- PASS · Precios y descuentos conserva el límite de diez referencias. El aviso de mantenimiento y el de borrador usan el nombre nuevo. El guardado de reglas conserva las referencias y una cotización nueva toma la vigencia de 10 días y el anticipo de 0 % de la prueba.
- PASS · El estado de guardado y los avisos permanecen en la cuenta. La revisión local del guardado está en Ayuda. La prueba de vocabulario detecta los tres nombres anteriores en títulos, etiquetas y avisos.
- PASS · Siete suites dirigidas, 136 pruebas. App pasó `tsc --noEmit`.

## Catálogo y carga desde Excel

- PASS · «⋯» ofrece agregar un ramo o una flor e insumo según la pestaña y «Cargar desde Excel». El menú se despliega bajo el encabezado para que los controles queden dentro del área táctil en Android. El destino se quitó de Ajustes.
- PASS · El asistente usa el listón de Pedidos y tres pasos. Un plan vacío o con error general impide avanzar. Catálogo recibe el resultado de la carga. Se conservaron las validaciones, los listados de filas con errores y nombres repetidos y la carga web del catálogo completo.
- PASS · El selector web conserva CSV, TSV, texto y el catálogo completo. En la sección 4 se conectó el selector de documentos incluido en Expo SDK 57 para abrir CSV, TSV o texto en el teléfono. El pegado desde Excel sigue disponible en ambos.
- PASS · Cinco suites dirigidas, 116 pruebas. App pasó `tsc --noEmit`.

## Preferencias en este teléfono

- PASS · Por defecto vibra, los avisos están apagados y el movimiento sigue al teléfono. Al abrir una instalación anterior se conserva el aviso habilitado leyendo la marca local anterior y escribiéndola en SecureStore. Las pruebas recrean los adaptadores para comprobar la persistencia en SecureStore y `localStorage`.
- PASS · La preferencia local o la del sistema pueden reducir el movimiento. Con vibración apagada se omiten las llamadas nativas. Apagar los avisos retira los programados y presentados, y evita programar otros. Al activarlos se solicita permiso solo si el sistema todavía no tiene una decisión.
- PASS · Los tres interruptores usan el guardado local. Las pruebas verifican los tres valores persistidos y que no se generan registros ni operaciones pendientes.
- PASS · Once suites dirigidas, 115 pruebas. App pasó `tsc --noEmit`. Se probó el adaptador nativo de Excel con datos ficticios y se conservaron los manifiestos y lockfiles.

## Contrato visual

- PASS · Se resolvieron los dos enlaces desde el [README principal](../../../README.md) al [índice de residencia](../README.md) y de ahí al [contrato visual](../ux/07-contrato-visual.md). También se resolvió el enlace del contrato a E-019.
- PASS · Seis pantallas y nueve casos negativos. Las mutaciones introducen mayúsculas de estilo, etiquetas sobre el título, colores con opacidad, interletrado negativo, punto final, píldoras o recortes. Cada mutación incumple la regla esperada.
- PASS · Tres suites dirigidas, 121 pruebas. App pasó `tsc --noEmit`.

## Galaxy S21 y web a 360 px

Comprobado el 29 de noviembre de 2026 en el Galaxy S21 con un APK de la rama instalado como paquete aparte (`com.residencia.maca.settingsqa`, compilado en `a2ab9ad` sin variables públicas). La app de MACA (`com.residencia.maca` v0.3.1) no se tocó: conservó su versión, su fecha de instalación y la alarma del aviso del 30 de noviembre a las 12:00 (pendiente 4.3b de E-017). El paquete aparte no entró con ninguna cuenta: usa solo los valores de ejemplo de `seed.ts` («× 2.6», vigencia 3 días y anticipo 50 %).

- PASS · La barra muestra Cotizar, Pedidos, Clientes, Catálogo y Ajustes, y no aparece «Más». Clientes abre su lista con buscador y «Nueva ficha». Catálogo abre su menú «⋯» con «Agregar un ramo» y «Cargar desde Excel», y Atrás cierra el menú sin salir de Catálogo.
- PASS · Atrás regresa de Preferencias a Ajustes. En la raíz de Ajustes, Atrás lleva a Cotizar. En la raíz de Cotizar, Atrás sale de la app.
- PASS · Al apagar la vibración y encender «Reducir movimiento», la portada de Ajustes resume el cambio. Las dos preferencias siguen igual después de cerrar la app a la fuerza y abrirla otra vez. Después se regresaron a sus valores por defecto.
- PASS · Ajustes y Preferencias siguen el orden, la jerarquía y el listón del prototipo v4 (pantallas 1 y 7): [Ajustes](E-019/01-ajustes-v4-vs-s21.png), [Preferencias](E-019/02-preferencias-v4-vs-s21.png) y [menú, Clientes, reinicio y Atrás](E-019/03-s21-menu-clientes-reinicio-atras.png).
  - Fechas especiales (#135) y Sonidos (#116) no se muestran porque llegan con esos issues.
  - Sin un ramo con precio calculable, la fila de precios muestra «Tu costo × 2.6», como pide el diseño.
- PASS · La web a 360 px coincide con el teléfono: [Ajustes, Preferencias y el menú de Catálogo](E-019/04-web-360-ajustes-preferencias-catalogo.png). Se capturó en el navegador integrado (Chromium) con la exportación web de la rama, servida en local y con una clave local de prueba.
- PASS · Correcciones de esta revisión:
  - «Movimiento» pasa a «Reducir movimiento», con la ayuda «Menos animaciones en toda la app» o «Igual que el teléfono»;
  - el resumen de la portada pasa a «Con vibración · sin avisos · movimiento normal»;
  - el interruptor encendido en la web usa el papel de la marca y no el verde azulado de React Native Web.
- WARN · El selector de archivos del teléfono usa el módulo nativo `FileSystem` que Expo SDK 57 incluye a través de `expo`, sin una dependencia directa. Si una versión futura lo quita, la app avisa «No pude leer el archivo» y se puede pegar las celdas. Lo debe juzgar la revisión adversarial.
- SKIP · No se probó tocar un aviso de pedido en el teléfono, porque el paquete aparte no tiene cuenta y la app de MACA no debía tocarse antes de las 12:00 del 30 de noviembre. Lo cubren las pruebas de despacho de avisos de la sección de rutas.

## Pruebas completas

Ejecutadas el 29 de noviembre de 2026 sobre la rama, con las correcciones de esta revisión.

| Paquete | Archivos de Vitest | Pruebas de Vitest | Pruebas de Node | Resultado |
|---|---:|---:|---:|---|
| App | 38 | 320 | 9 | PASS |
| Shared | 9 | 93 | — | PASS |

- PASS · App pasó `tsc --noEmit`. `npm run openspec:validate` validó 18 de 18. Frente a la línea base no se perdió ninguna prueba: App pasó de 267 a 320 en Vitest y Shared quedó en 93.
