# E-029. Proteger la fuente vigente y recuperación en Carga desde Excel

Cambio asociado a [#179](https://github.com/IgnacioBarEsp/maca-cotizador/issues/179) (`protect-excel-import-source`). Línea base anterior: `3a30373` (`origin/main`), tras cerrar `#164` (`E-022`); DoR 13/13 PASS.

## Resumen del problema y solución verificada

| Escenario | Comportamiento previo (`3a30373`) | Comportamiento verificado (`protect-excel-import-source`) |
| --- | --- | --- |
| Cancelar el selector de archivo | Podía dejar lecturas previas activas o confundir el estado de la fuente | Al abrir el selector se captura `pickerToken` sin limpiar `source` ni `review`; si se cancela en web o nativo, la fuente y su revisión anteriores permanecen intactas |
| Reemplazar con archivo `> 2 MB` (CSV) / `> 40 MB` (`PACKAGE_MAX_BYTES` JSON), `size === null` o lectura fallida | Podía quedar activo texto/archivo previo debajo o habilitar «Revisar el plan» | Tanto CSV como paquete JSON limpian `source` y `review` de inmediato al aceptar el archivo y bloquean «Revisar el plan» con `reading`; en CSV muestran el error en `fileError` (y en JSON `> 40 MB` abre plan rechazado / error de lectura en `fileError`) dejando vacía la entrada |
| Lectura o selector demorado tras otro selector, pegado o regreso | La promesa tardía podía sobreescribir el campo o reactivar una fuente obsoleta | Tokens monotónicos (`pickerToken`, `fileRequest`, `sourceVersion`) y ciclo completo de `mounted` en `useEffect` descartan cualquier lectura o selección fuera de vigencia |
| Identidad de archivo en nativo | `import-files.native.ts` devolvía siempre el nombre fijo `'Lista de Excel'` | `nativeSheetFileName` prioriza `file.name`, extrae nombre legible de `file.uri` quitando consulta/fragmento y esquema antes de decodificar, y usa `'Lista de Excel'` cuando solo hay ID opaco o falta el nombre |
| Lista con `0` filas válidas (`rows > 0`) o error fatal | Mostraba paso genérico con botón primario deshabilitado | Presenta **Corrige el archivo en Excel**, muestra la fuente vigente (`precios-borrador.csv` o `Lista pegada`), conteo destacado en rojo oscuro (`0 de N filas listas para cargar`), errores agrupados de solo lectura y botón fijo **Elegir archivo o pegar celdas** en `footer` |

*Nota sobre paquete JSON y sincronización:* el plan JSON compara contra `materials` y `models` vigentes al abrirse; si el catálogo cambia por sincronización mientras se elige o revisa, volver a elegir el paquete recalcula el plan actualizado.

## Decisión aprobada y auditoría visual (Protocolo 08)

El 3 de diciembre de 2026 Ignacio aprobó la vista **Corrige el archivo en Excel** en una sola pantalla enfocada con fuente vigente, conteo, errores de solo lectura y el botón **Elegir archivo o pegar celdas** sin recargar la lista de errores con botones por fila.

### Capturas e integridades (Edge con datos ficticios)

- `docs/residencia/evidence/E-029/excel-corrige-archivo.png` (`360×800`, `sha256: 35C10368D6441B24779887CD69729A72959010CC88F509A2DFF8634B0FE0D254`)
- `docs/residencia/evidence/E-029/excel-corrige-archivo-320.png` (`320×560`, `sha256: FBC57739E9CFDB7CE0D0CE42B76FE380B60D5B215CACAEC17223EE8BD44D4686`)

### Resultados de prueba en frío y primer vistazo (Gemma 4 `google/gemma-4-12b-qat`)

- `excel-corrige-archivo.png`: prueba en frío **PASA** · primer vistazo **PASA** (`[1, 0, 2]` — el usuario ve primero el título y el bloque rojo de diagnóstico con los errores por fila y después el botón blanco calmo inferior). Comprende que la pantalla sirve para ver los errores del Excel antes de subirlo al catálogo y volver a elegir archivo corregido o pegar datos. Se ejecutó `lms unload --all` inmediatamente después y se verificó `lms ps` vacío.

### Tabla de autoauditoría (Paso 5 · Protocolo 08)

| Regla | Estado en `E-029` | Detalle |
| --- | --- | --- |
| ¿Se arregla con el dato? | PASS (no se resuelve sin corregir el archivo) | Si 0 filas son válidas, la app no puede inventar los precios ni cantidades que faltan en el Excel; debe detenerse con el diagnóstico y devolver a corregir el archivo |
| Un propósito por pantalla | PASS | Solo comunica por qué no se cargó ninguna fila (`Corrige el archivo en Excel`) y regresa a elegir o pegar otra lista |
| Máximo 12 elementos visibles | PASS | Barra de regreso, listón, título, nombre de archivo, conteo, 3 filas de error en solo lectura y 1 botón inferior (10 elementos) |
| Sin texto instructivo redundante | PASS | Cero párrafos instructivos o columnas explicativas; cada error muestra `Fila N · Nombre` y la causa directa |
| Objetivos táctiles `>= 48 px` y contraste | PASS | El botón fijo **Elegir archivo o pegar celdas** mide `>= 48 px`; el contorno azul (`#4A6D8C` sobre crema `#F5F1EA`) supera `4.7:1` (`>= 3:1`) y el texto (`#4A6D8C` / tinta sobre papel `#FFFDF9`) supera `5.36:1`; cumple `reorganizedScreens` (`designContract.test.ts` 88/88) |
| Prueba en frío (Gemma 4) | PASA | Verificada sobre `excel-corrige-archivo.png`; reconoce que la pantalla sirve para ver errores del Excel y volver a elegir archivo o pegar celdas |
| Primer vistazo (Gemma 4) | PASA (`[1, 0, 2]`) | Título y bloque rojo de diagnóstico destacan antes que el botón inferior |
| Patrón de casa y un único acento dorado | PASS | Solo `GoldRibbon` conserva el trazo dorado de progreso (`2/3`); el bloque de diagnóstico usa la línea lateral de peligro y tipografía semibold del sistema |
| Responsividad `320×560` | PASS | Sin desborde horizontal (`scrollWidth <= 320`); el uso de `Screen footer` garantiza que el botón permanezca 100 % visible y pulsable por encima de la barra de pestañas a `320×560` |

## Revisión adversarial independiente (Codex CLI)

Se ejecutaron tres rondas de revisión adversarial independiente (`gpt-6.2-sol`, sandbox `read-only`) cubriendo ambas mitades (**código** y **diseño UX**):

- **Ronda 1 (`review-codex-179.md`):** reportó 0 Blockers, 2 Majors de código (token de apertura faltante para `onchange`/resolución nativa demorada y conservación previa de `source` CSV al fallar lectura JSON) y 3 Majors de UX (botón cortado por la barra inferior a `320×560`, nombre fijo `'Lista de Excel'` en `import-files.native.ts` y jerarquía visual del diagnóstico frente al botón en el primer vistazo). Todos se atendieron en `ImportScreen.tsx`, `import-files.native.ts` y `test-excel-import-recovery.mjs`.
- **Ronda 2 (`review-codex-179-r2.md`):** verificó **0 Blockers y 0 Majors en Código**, y 1 Major abierto en UX (`nativeSheetFileName` decodificaba consulta/fragmento antes de recortar y exponía IDs numéricos opacos de Android como `'99'`), más 3 Minors (`mounted` en `StrictMode`, contraste del borde en `recoverButton`, aclaración en `design.md` y pregunta «¿Se arregla con el dato?» en Paso 5). Todos se corrigieron y revalidaron con `catalogImportFlow.test.ts`, Edge y Gemma 4.
- **Ronda 3 (`review-codex-179-r3.md`):** cerró ambas mitades con **Código: 0 Blockers, 0 Majors** y **Diseño UX: 0 Blockers, 0 Majors**. Solo señaló dos ajustes menores de redacción en este documento (`> 40 MB` en JSON, contraste azul `5,36:1` sobre papel y filas explícitas en Paso 5), corregidos antes del commit final.

## Verificación automática y local

| Validación | Resultado |
| --- | --- |
| Shared (`product/shared`) | `typecheck` PASS · `vitest run`: 11 archivos, 107 pruebas PASS |
| App (`product/app`) | `typecheck` PASS · `vitest run`: 46 archivos, 479 pruebas PASS + 9 Node PASS · `export:web:local` PASS |
| OpenSpec / Estado / Project OS | `npx --no-install openspec validate --all --strict` PASS (17/17 después de archivar) · `npm run residency:state:check` PASS antes de archivar · `npm run project-os:check` PASS |
| Edge (`scripts/test-excel-import-recovery.mjs`) | PASS · 360×800 y 320×560 con 0 errores de consola (cancelación simple y tras volver del Paso 2, `> 2 MB`, `size === null`, segundo selector tardío, regreso y pegado durante lectura lenta, JSON ilegible limpiando CSV previo, `Corrige el archivo en Excel` pulsable a `320×560`, lista mixta y paquete JSON) |
| Android 15 en emulador de 16 KB | PASS · selector, cancelación, tamaño, recuperación del diagnóstico y confirmación controlada. Se resolvió `debt-91c5b4dbc572`. |

OpenCode propuso distinguir el estado visible de las escrituras. La repetición en Edge confirmó cero llamadas al escritor tras los fallos, cancelaciones y lecturas tardías. Hubo una sola llamada al confirmar la lista mixta y la vista previa JSON conservó ese conteo.

## Recuperación desde el selector de Android

A 360 × 800 se abrió un CSV ficticio desde Descargas. «Base QA.csv» conservó su nombre y selección al volver con Atrás desde un segundo selector. Un CSV de 2 097 252 bytes se rechazó y quitó la selección anterior. El [diagnóstico de la lista inválida](E-029/android-lista-invalida.png) mostró el nombre con tilde y 0 de 1 fila lista. Se pudo volver a elegir otro archivo.

Con una lista mixta, el contador instrumentado registró cero llamadas al escritor durante la revisión y una al pulsar «Cargar ahora». Solo apareció [la fila válida en Catálogo](E-029/android-fila-cargada.png). A [320 × 640](E-029/android-recuperacion-320.png), cuando no se obtuvo un nombre usable se mostró «Lista de Excel». El botón de recuperación midió 48 dp, quedó por encima de las pestañas y devolvió al paso de selección. Antigravity revisó los casos de código y diseño con un ejemplo ficticio.

SHA-256 del APK instrumentado `E23B861C57D181D908D9B7BED46DB204B3CBF26BC8159A8A38626C2FE74280F6`. Se usaron exclusivamente CSV de prueba en el emulador.
