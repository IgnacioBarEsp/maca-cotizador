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

- PASS · Las cinco filas usan los datos de la app. Con un catálogo ficticio, se omite un ramo sin receta calculable y el siguiente muestra «$200 de costo → $500» con «× 2.5». Sin ramo calculable aparece «Tu costo × 2.5».
- PASS · Precios y descuentos conserva el límite de diez referencias. El aviso de mantenimiento y el de borrador usan el nombre nuevo. El guardado de reglas conserva las referencias y una cotización nueva toma la vigencia de 10 días y el anticipo de 0 % de la prueba.
- PASS · El estado de guardado y los avisos permanecen en la cuenta. La revisión local del guardado está en Ayuda. La prueba de vocabulario detecta los tres nombres anteriores en títulos, etiquetas y avisos.
- PASS · Siete suites dirigidas, 136 pruebas. App pasó `tsc --noEmit`.

## Catálogo y carga desde Excel

- PASS · «⋯» ofrece agregar un ramo o una flor e insumo según la pestaña y «Cargar desde Excel». El menú se despliega bajo el encabezado para que los controles queden dentro del área táctil en Android. El destino se quitó de Ajustes.
- PASS · El asistente usa el listón de Pedidos y tres pasos. Un plan vacío o con error general impide avanzar. Catálogo recibe el resultado de la carga. Se conservaron las validaciones, los listados de filas con errores y nombres repetidos y la carga web del catálogo completo.
- PASS · El selector web conserva CSV, TSV, texto y el catálogo completo. El primer paso móvil conserva el pegado desde Excel que ya tenía la app. El selector nativo requeriría una dependencia para elegir archivos de documentos.
- PASS · Cinco suites dirigidas, 116 pruebas. App pasó `tsc --noEmit`.
