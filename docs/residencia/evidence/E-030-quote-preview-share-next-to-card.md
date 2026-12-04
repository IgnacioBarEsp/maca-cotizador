# E-030. Vista previa de cotización con Compartir junto a la tarjeta

Cambio asociado a [#172](https://github.com/IgnacioBarEsp/maca-cotizador/issues/172) (`quote-preview-share-next-to-card`). Línea base anterior: `3a30373` (`origin/main`), tras cerrar `#164` (`E-022`); DoR 13/13 PASS.

## Resumen del problema y solución verificada

| Aspecto | Comportamiento previo (`3a30373`) | Comportamiento verificado (`quote-preview-share-next-to-card`) |
| --- | --- | --- |
| Acción principal **Compartir** | Botón sólido relleno separado de la tarjeta con etiqueta «Enviar por WhatsApp» o bloque extra arriba | Botón en contorno azul tinta (`borderColor: color.ink`, `minHeight: 48`) inmediatamente debajo de la tarjeta (`Compartir`, conserva sitio vertical exacto al preparar y pasar a `Compartir texto` si falla PNG; los avisos se muestran debajo del botón) |
| Título de estado y contexto | Mezclaba subtítulos instructivos y botones de varios pesos | Títulos limpios por los 6 estados (`Lista para enviar`, `Cotización enviada`, `Cotización vencida`, `Cotización aceptada`, `Cotización rechazada`, `Cotización cancelada`) y línea `Para <cliente>` cuando aplica |
| Acciones secundarias y copia al catálogo | Botones pesados dispersos y sin devolución homogénea de foco | Lista plana separada por líneas delgadas (`Ya la envié`, `Guardar como ramo nuevo` inline con Escape en campo y botones devolviendo foco al botón, `Hacer otra versión`, cierre inline en un toque) |
| Cierre, vigencia y concurrencia | Confirmaciones separadas, reloj inactivo en borrador y `checkPreview` sin validar foto | Reloj activo en `borrador \|\| enviada`; `checkPreview` valida tarjeta y foto; confirmación única para `Ya aceptó`, `No le interesó` y `Cancelar cotización` en `enviada` y `vencida` (`No, volver` y Escape devuelven foco); si el estado cambia en segundo plano, el panel se cierra y devuelve foco al `BackBar`; aviso `conversion.blocked` en tono `info` (sin segundo fondo dorado); `share.ts` revoca URL creada si `release()` ocurrió durante `shareQuoteText` |

## Decisión aprobada y auditoría visual (Protocolo 08)

- **Modelo mental y fuente:** la florista revisa exactamente la tarjeta visual que verá su clienta (foto, título, validez, total y anticipo, sin costos internos), decide compartirla o anota su respuesta (`Ya la envié`, `Ya aceptó`, `No le interesó`, `Cancelar cotización`) desde una sola vista (`D-045`, `D-046`, [E-015](E-015-build-quoter.md), [05-plan-de-experiencia-maca.md](../ux/05-plan-de-experiencia-maca.md)).
- **Elección y aprobación:** el **2 de diciembre de 2026** Ignacio eligió y aprobó la variante **A** (**Compartir** en contorno inmediatamente debajo de la tarjeta del cliente, títulos limpios por estado y lista plana de acciones secundarias con confirmación inline única).
- **Pantalla aprobada de referencia:** [QuoteShareScreen base / E-015](E-015-build-quoter.md) y tarjeta pública de [contrato visual](../ux/07-contrato-visual.md) (misma tipografía editorial y `TARGET = 48`).

### Capturas e integridades (Edge con datos ficticios)

- `docs/residencia/evidence/E-030/vista-previa-borrador.png` (`360×800`, `sha256: 2ADFE088F6D82A8F98C7B550B108F6C1176771F8F68AA89C8038C3713252D597`)
- `docs/residencia/evidence/E-030/vista-previa-enviada.png` (`360×800`, `sha256: 5D6842543E8F5A4969FFDAA75ADDA2E2ADC8EBBCBD03701375863B09FA11FB79`)
- `docs/residencia/evidence/E-030/vista-previa-320.png` (`320×560`, `sha256: C653CA4EFB7404538CA981AF496F0A57D4D6F19CAF848130724A0DA3E60499D3`)

### Resultados de prueba en frío y primer vistazo (Gemma 4 `google/gemma-4-12b-qat`)

- `vista-previa-borrador.png`: prueba en frío **PASA** · primer vistazo **FALLA, aceptado por Ignacio** (`zonas [0, 0, 3]`: 1. foto del ramo en tonos cálidos dentro de la tarjeta, 2. franja amarilla con total `$520.00` dentro de la tarjeta, 3. botón blanco inferior `Compartir`). El modelo entendió correctamente la pantalla y su acción; en el orden percibido foto y precio precedieron de hecho al botón inferior (`[0, 0, 3]`), coincidiendo con la variante A elegida por Ignacio el 2 de diciembre de 2026. Se ejecutó `lms unload --all` y se verificó `lms ps` vacío.
- `vista-previa-enviada.png`: prueba en frío **PASA** · primer vistazo **PASA** (`zonas [0, 0, 0]`: 1. ramo de flores en el centro, 2. franja amarilla larga del total debajo, 3. texto inferior dentro del recuadro blanco). Comprende que es el resumen de una cotización enviada para revisar detalles finales y compartir. Se ejecutó `lms unload --all` y se verificó `lms ps` vacío.

### Tabla de autoauditoría (Paso 5 · Protocolo 08)

| Medida | Estado en `E-030` | Detalle |
| --- | --- | --- |
| Elementos visibles (`<= 12`) | `14` en borrador estándar · `15` con descripción opcional (**desviación aceptada por Ignacio en variante A elegida el 2 de diciembre de 2026**) | Conteo exacto elemento por elemento en borrador: encabezado (`BackBar`, título, cliente = 3), tarjeta pública (marca, subtítulo, título, foto, etiqueta/validez, `$520.00`, anticipo = 8), botón `Compartir` (1) y filas secundarias (`Ya la envié`, `Guardar como ramo nuevo` = 2) = `14` (y `15` con descripción larga opcional); patrón completo aprobado por Ignacio en variante A el 2 de diciembre de 2026 |
| Líneas de ayuda (`0`) | PASS | Cero líneas instructivas («toca aquí»); únicamente se muestra aviso de error inline si falla la captura PNG o la activación web |
| Momentos dorados (`1`) | PASS | Solo el panel `TOTAL` dentro de la tarjeta usa `color.softGold` (`#FBF2D3`); `conversion.blocked` cambió a `<Notice tone="info">` (azul suave) |
| Tarjetas o fondos blancos sin interacción (`0`) | `1` tarjeta de vista previa (**aceptada por Ignacio en variante A como imagen exportable del cliente**) | El contenedor blanco con borde delimita exactamente la vista previa viva exportada como imagen PNG para la clienta; cero tarjetas extra alrededor de la lista secundaria |
| Píldoras, chips, badges o eyebrows (`0`) | PASS | Cero píldoras o chips en la vista de gestión; solo el rótulo propio `TOTAL` dentro de la tarjeta del cliente existente |
| Datos repetidos (`0`) | PASS | Título, cliente, validez, total y anticipo aparecen una sola vez |
| Prueba del recién llegado (5 s) | PASS | En 5 segundos se identifican: regreso, estado «Lista para enviar», clienta, tarjeta compartible, botón `Compartir` y filas planas de seguimiento |
| ¿Se arregla con el dato? (paso 0) | PASS (escrito) | No se arregla solo con un dato: antes de compartir y al dar seguimiento la florista necesita ver la tarjeta exacta y elegir el siguiente paso del ciclo |
| Prueba en frío (Gemma 4) | PASA (ambas) | Verificada en `vista-previa-borrador.png` y `vista-previa-enviada.png` identificando propósito de revisión/gestión y acción principal de compartir |
| Línea de propósito (`0`) | PASS | 0 líneas de propósito extra; el título por estado comunica por sí solo el propósito |
| Primer vistazo (Gemma 4) | FALLA, aceptado por Ignacio (`borrador`) · PASA (`enviada`) | En `borrador` Gemma percibió `[foto, total amarillo, botón blanco inferior]` (`[0, 0, 3]`) pero emitió `FALLA`; se registra real como `aceptado por Ignacio` al reflejar fielmente la variante A elegida. En `enviada` dio **PASA** |
| Tamaños de texto | PASS | Reutiliza `Title`, `Body`, `type.heading`, `type.title`, `type.bigPrice` y `type.button` sin tamaños nuevos |
| Contraste de texto `>= 4.5:1` y controles `>= 3:1` | PASS | Medidas verificadas sobre fondo `#F5F1EA`: tinta/borde `Compartir` `#2E4A63` (`8.20:1`), filas azules `#4A6D8C` (`4.84:1`), `Cancelar cotización` `#9B2C2C` (`6.68:1`), total `#755B00` sobre `#FBF2D3` (`5.73:1` sobre crema) |
| Objetivos de `>= 48 px` | PASS | **Compartir** y filas planas miden `>= 48 px` de alto (verificado con `boundingBox()` en `360×800` y `320×560`) |

## Revisión adversarial independiente (Codex CLI)

Se ejecutaron revisiones adversariales independientes (`gpt-6.2-sol`, sandbox `read-only`) cubriendo ambas mitades (**código** y **diseño UX**):

- **Ronda 1 (`review-codex-172.md`):** reportó 0 Blockers, 4 Majors de código (desplazamiento vertical de `Compartir` al aparecer aviso PNG, foco perdido al cierre concurrente, reloj inactivo en `borrador` ante cambio de medianoche y omisión de foto en `checkPreview`) + 4 Minors (`Escape` solo en `TextInput`, `photoGaveUp` compartido entre claves, posible URL sin revocar si `release()` coincide con `shareQuoteText` y cobertura del recorrido), más 3 Majors y 2 Minors/Question de UX (presupuesto con descripción opcional, aviso debajo de la lista lejos de `Compartir`, doble dorado en `conversion.blocked`, detalle Paso 0/5 y fecha única del 2 de diciembre). Todos quedaron atendidos en `QuoteShareScreen.tsx`, `share.ts`, `share.test.ts`, `OrdersComponents.test.ts`, `test-quote-preview.mjs` y este documento `E-030`.
- **Ronda 2 (`review-codex-172-r2.md`):** confirmó **0 Blockers y 0 Majors en código** (todos los Majors y Minors previos resueltos), dejó 1 Minor parcial en `test-quote-preview.mjs` (`console.error` y cierre concurrente del panel de confirmación) y 1 Major en diseño UX por marcar `PASS` en `Elementos visibles (<= 12)` cuando el conteo en borrador estándar es `14` (`15` con descripción opcional). Se añadió el listener de `console.error` y la prueba de cierre concurrente sobre el panel de confirmación en `test-quote-preview.mjs`, y se registró el conteo honesto `14`/`15` más `1 tarjeta de vista previa` como desviaciones aceptadas por Ignacio en variante A (2 de diciembre de 2026).
- **Ronda 3 (`review-codex-172-r3.md`):** cerró ambas mitades con **0 Blockers y 0 Majors en Código** y **0 Blockers y 0 Majors en Diseño UX**.

## Verificación automática y local

| Validación | Resultado |
| --- | --- |
| Compartido (`product/shared`) | `typecheck` PASS · `npm test`: 11 archivos, 107 pruebas PASS |
| App (`product/app`) | `typecheck` PASS · `vitest run`: 46 archivos, 479 pruebas PASS · Node `--test`: 9 pruebas PASS · `export:web:local` PASS (`dist` + service worker con 8 archivos precargados) |
| Edge (`scripts/test-quote-preview.mjs`) | PASS · `360×800` y `320×560` con 0 `pageerror` y 0 `console.error` (borrador con foto, `longdesc`, fallo PNG conservando posición vertical exacta `<= 1 px`, `Escape` en `TextInput` y botón `Cancelar`, cierre concurrente de panel de copia y de confirmación devolviendo foco al `BackBar`, confirmación única y retorno de foco en `enviada` y `vencida`, `aceptada` / `rechazada` / `cancelada`, `Ver pedido D1-0002`, `Ya la envié`) |
| Gobierno (`openspec` / residencia / `project-os`) | `openspec validate --all --strict` PASS · `residency:state:check` PASS · `project-os:check` PASS |
| Android 15 en emulador de 16 KB | PASS · selector de PNG con leyenda, cierre y reintento, respaldo de solo texto. Se resolvió `debt-23573e6f85b4`. |

El recorrido Edge se repitió a 360 y 320 px. Se conservaron la posición del botón en el respaldo de texto, el retorno de foco y el recorrido de los seis estados de cotización.

## Compartir en Android

Con una cotización ficticia a 360 × 800, se abrió el [selector de PNG](E-030/android-png.png) con previsualización y texto. `dumpsys activity` mostró `ClipData` de tipo `image/png`. Atrás volvió a la cotización, conservó el área de Compartir (320 × 48) y permitió volver a abrir el selector. La cotización conservó el estado Enviada según el contrato vigente, que lo guarda antes de abrir la hoja. La prueba terminó dentro del selector, sin elegir destinatario.

Una compilación de QA provocó un fallo justo antes de la captura. «Compartir texto» ocupó la misma área y abrió el [selector de texto](E-030/android-texto.png) con la cotización ficticia como texto. SHA-256 de los APK `8C253A0CBE97CDF13C958020CDC5F0CD5CD5AFC37CDA8BDF2E53EFDEB72AFFBF` (PNG) y `D34AE4A4641DAF7929AC694D50231FDB582EF74C52EE654C1C878DD5F74A3794` (fallo controlado). OpenCode revisó el protocolo del selector y sus límites con un ejemplo sintético.
