## Context

`ImportScreen.tsx` administra dos canales de entrada para la lista de insumos: selección de archivo CSV/TSV (`chooseSheet` / `pickFile`) y pegado directo de celdas (`Field`). Hasta ahora mantenía cadenas independientes `text`, `fileName` y `fileError`, sin bloquear una lectura en curso ni limpiar los datos anteriores cuando un archivo de reemplazo falla por tamaño o error de lectura. Asimismo, cuando `importCatalog` devuelve `rows > 0` con `drafts.length === 0`, mostraba un encabezado genérico y dejaba desactivado el botón «Continuar a la carga» en lugar de ofrecer la vista aprobada «Corrige el archivo en Excel» con regreso directo.

## Goals / Non-Goals

- **Goals:**
  - Asociar cada borrador de entrada y cada revisión a una fuente explícita (`SheetSource`) y a un token monotónico de solicitud y versión de fuente (`fileRequest`, `sourceVersion`).
  - Preservar la fuente anterior cuando se cancela el selector, e invalidarla de inmediato en cuanto comienza el reemplazo o falla su lectura/tamaño.
  - Descartar lecturas demoradas si la florista elige otro archivo, pega celdas o sale de la pantalla, y bloquear «Revisar el plan» durante `reading`.
  - Presentar «Corrige el archivo en Excel» (aprobada el 3 de diciembre de 2026) con fuente vigente (`<archivo>` o `Lista pegada`), conteo (`0 de N filas listas para cargar`), errores de solo lectura por fila y «Elegir archivo o pegar celdas».
  - Conservar listas mixtas, el paquete JSON completo y las reglas visuales de `designContract.test.ts` para pantallas reorganizadas.
- **Non-Goals:**
  - Cambiar `catalog-import.ts`, el paquete JSON completo ni la persistencia.

## Decisions

1. **Modelo de fuente única e invalidación inmediata:** unificar texto e identidad en `SheetSource` (`none`, `file`, `paste`) más `reading: boolean`. En `import-files.native.ts` conservar el nombre real del archivo elegido (`file.name` o segmento de nombre legible decodificado de `file.uri` sin incluir fragmentos ni IDs opacos mediante `nativeSheetFileName`), reservando `'Lista de Excel'` como respaldo cuando no exista nombre legible. Al abrir cada selector web o nativo se genera un `pickerToken`; cancelar conserva `source` y `review`, mientras aceptar un reemplazo (CSV o paquete JSON) incrementa `fileRequest` y `sourceVersion`, limpia de inmediato `source` y `review`, y activa `reading` antes de leer el contenido. En CSV, si `size === null`, `size > SHEET_MAX_BYTES` o falla la lectura, `source` permanece `none` y se muestra `fileError`; en paquete JSON, `> PACKAGE_MAX_BYTES` muestra un plan rechazado y el fallo de lectura muestra `fileError`, siempre con el borrador previo limpio.
2. **Cancelación segura vs error:** la cancelación en web (`!input.files?.[0]`) y en nativo (`pickNativeSheet()` devuelve `null`) no modifica `source` ni `review`, y descarta cualquier resultado tardío cuyo `pickerToken` ya no esté vigente. Si el selector nativo arroja un error distinto de cancelación para el mismo `pickerToken`, se limpia la fuente previa y se informa la causa.
3. **Pantalla aprobada para 0 filas válidas:** cuando `review.kind === 'lista'` tiene `!result.fatal && result.drafts.length === 0 && result.rows > 0`, el paso 2 presenta el título `Corrige el archivo en Excel`, la identidad de fuente (`precios-borrador.csv` o `Lista pegada`), el conteo destacado `0 de N filas listas para cargar`, la lista de errores agrupada de solo lectura (sin botones por fila ni píldoras, cumpliendo `reorganizedScreens`) y el botón calmo `Elegir archivo o pegar celdas` (`>= 48 px`) en el `footer` fijo de `Screen` para no competir en el primer vistazo ni quedar cortado por la barra inferior a `320×560`. En caso de `result.fatal`, también muestra la fuente y el botón de regreso al paso 1.

## Risks / Trade-offs

- En web un `<input type="file">` cancelado no siempre dispara un evento; por ello no mutar estado al abrir el selector garantiza conservar la fuente anterior si la florista cierra el diálogo sin elegir archivo, mientras cualquier archivo sí elegido dispara `onchange` y reemplaza de inmediato.
- Sin cambios en `product/shared` ni `product/server`; retroceso limpio y local en `product/app`.
