# E-031. Comprobante del pedido con Compartir fijo al pie

Cambio asociado a [#173](https://github.com/IgnacioBarEsp/maca-cotizador/issues/173) (`order-receipt-fixed-share`). Línea base anterior: `3a30373` (`origin/main`), tras cerrar `#164` (`E-022`); DoR 13/13 PASS.

## Resumen del problema y solución verificada

| Aspecto | Comportamiento previo (`3a30373`) | Comportamiento verificado (`order-receipt-fixed-share`) |
| --- | --- | --- |
| Acción **Compartir** y desplazamiento | Botón dentro del scroll que competía con la lectura del comprobante | Botón derecho `>= 48 px` anclado en `Screen footer` fuera del `<ScrollView>` con `paddingBottom: space.xxl`, sin tapar `Total`, `Pagado` ni `Saldo` a `360×800` ni `320×560` (fuente raíz web a `20px` conserva ancho y pie sobre tamaños en `px`; el escalado dinámico nativo corresponde al lote Android) |
| Tarjeta y jerarquía visual | Rótulo «Folio del pedido» en mayúsculas sobre el folio y total con recuadro dorado llamativo | Folio `D1-0002` limpio sin `Eyebrow`, regalo dorado de `36 px` como único acento dorado y `AmountPanel plain` en papel y tinta |
| Casilla **Incluir la foto de referencia** | Interruptor visible o estado ambiguo | Casilla accesible (`role="checkbox"`, `>= 48 px`, tecla Espacio ignorando `event.repeat` en web) oculta si falta permiso `shareImage` o llave válida y **desmarcada por defecto** cuando ambos existen |
| Fallos de foto, toques rápidos y recaptura | Riesgo de foto obsoleta o bloqueo tras alternancias en el mismo commit / segunda captura nativa | Estado atómico `selection = { checked, token }` (`<Image key={selectionToken}>`, `loaded = { token, uri }`, `prepared = { token, ... }`) que impide bloqueos ante alternancias agrupadas o callbacks tardíos con misma URI; si `useImageSource` resuelve vacío/rechazado o falla `<img>`, vuelve a comprobante sin foto con aviso `No pude abrir esa foto.`; ante fallo PNG inicial o de recaptura en `share.native.ts` habilita `Compartir texto`; guardia `sending` contra doble toque; PNG y texto verificados libres de datos privados |

## Decisión aprobada y auditoría visual (Protocolo 08)

- **Modelo mental y fuente:** la florista entrega al cliente un comprobante público del pedido con folio, producto, entrega, total, pagado y saldo, eligiendo explícitamente si acompaña o no la foto de referencia cuando el cliente dio permiso (`D-022`, [E-017](E-017-build-orders.md), [05-plan-de-experiencia-maca.md](../ux/05-plan-de-experiencia-maca.md)).
- **Elección y aprobación:** el **2 de diciembre de 2026** Ignacio eligió y aprobó la variante **B** (**Compartir** compacto fijo en el pie derecho, folio directo sin rótulo en mayúsculas, total en `AmountPanel plain` sobre papel y casilla opcional limpia para la foto de referencia).
- **Pantalla aprobada de referencia:** [OrderDetail / E-017](E-017-build-orders.md) y [E-015](E-015-build-quoter.md) (mismos tamaños editoriales de folio `EditorialFolio`, importe `type.bigPrice`, texto `type.body` / `type.strong` y objetivo mínimo `TARGET = 48`).

### Capturas e integridades (Edge con datos ficticios)

- `docs/residencia/evidence/E-031/comprobante-reposo.png` (`360×800`, `sha256: A95747E68A67665016A3FB534749A4D59A1F7AF48CAE8340273DE4843B186CBA`)
- `docs/residencia/evidence/E-031/comprobante-foto.png` (`360×800`, `sha256: C8E3CF843D82432AF5C7FFA6A4A764C8BFABD3047C964239D276629D7E3F5906`)
- `docs/residencia/evidence/E-031/comprobante-320.png` (`320×560`, `sha256: 70F47A529BE679371E0F009C9A63C048A1FA2347C037A663CE30E94412E36BBD`)

### Resultados de prueba en frío y primer vistazo (Gemma 4 `google/gemma-4-12b-qat`)

- `comprobante-reposo.png`: prueba en frío **PASA** · primer vistazo **PASA** (`zonas [0, 0, 0]`: 1. código `D1-0002` grande oscuro en centro, 2. monto `$520.00` en esquina inferior derecha de tarjeta, 3. encabezado superior «Comprobante del pedido»). Respuestas reales observadas: *"Es el comprobante o recibo final de un pedido para entregárselo al cliente"* / *"Compartir el comprobante por WhatsApp o mensaje con el cliente"*. Se ejecutó `lms unload --all` y se verificó `lms ps` vacío.
- `comprobante-foto.png`: prueba en frío **PASA** · primer vistazo **PASA** (`zonas [0, 0, 0]`: 1. código azul grande en superior central, 2. foto rectangular del ramo en el centro, 3. número azul grande `$520.00` en inferior derecha). Respuestas reales observadas: *"Es el comprobante o recibo final de un pedido ya confirmado para que el cliente lo vea"* / *"Se envía el comprobante del pedido al cliente por WhatsApp o por otra aplicación de mensajería"*. Se ejecutó `lms unload --all` y se verificó `lms ps` vacío.

### Tabla de autoauditoría (Paso 5 · Protocolo 08)

| Medida | Estado en `E-031` | Detalle |
| --- | --- | --- |
| Elementos visibles (`<= 12`) | `12` en reposo (`PASS`) · `13` con foto (**desviación menor aceptada por Ignacio en variante B**) | Conteo exacto elemento por elemento: `BackBar`, título, marca, regalo, folio, ramo, estado, entrega, total, fila `Pagado` + `Saldo`, casilla y pie `Compartir` = `12` en reposo; al activar la foto opcional sube a `13` (estructura aprobada el 2 de diciembre) |
| Líneas de ayuda (`0`) | PASS | Cero párrafos instructivos o columnas explicativas |
| Momentos dorados (`1`) | PASS | Solo `GoldDrawing kind="gift"` (`36 px`) usa dorado; `AmountPanel plain` retira el fondo dorado del total |
| Tarjetas o fondos blancos sin interacción (`0`) | `1` tarjeta de vista previa (**aceptada por Ignacio en variante B**) | El contenedor en papel con borde delimita exactamente el área pública exportada como imagen PNG al compartir (patrón aprobado de variante B el 2 de diciembre) |
| Píldoras, chips, badges o eyebrows (`0`) | PASS | Cero píldoras; se retiró el `Eyebrow` «Folio del pedido» |
| Datos repetidos (`0`) | PASS | Cada dato público (`D1-0002`, fecha/entrega, `Total`, `Pagado`, `Saldo`) aparece una sola vez |
| Prueba del recién llegado (5 s) | PASS | En 5 segundos se nombran: regresar al pedido, folio `D1-0002`, total/pagado/saldo, incluir o no la foto y botón fijo `Compartir` |
| ¿Se arregla con el dato? (paso 0) | PASS (escrito) | No se arregla solo con un dato: antes de compartir por WhatsApp la florista necesita confirmar el comprobante público actualizado (con saldo reciente) y elegir si incluye la foto |
| Prueba en frío (Gemma 4) | PASA (ambas) | Verificada en `comprobante-reposo.png` y `comprobante-foto.png`; respuestas reales citadas arriba |
| Línea de propósito (`0`) | PASS | 0 líneas extra; el título «Comprobante del pedido» comunica por sí solo el propósito |
| Primer vistazo (Gemma 4) | PASA (`[0, 0, 0]`) | Folio `D1-0002`, foto (cuando se incluye) y total `$520.00` dominan antes que la acción tranquila `Compartir` del pie fijo |
| Tamaños de texto | PASS | Heredados de `EditorialFolio`, `Title`, `type.heading`, `type.bigPrice`, `type.body` y `type.strong` sin inventar nuevos tamaños |
| Contraste de texto `>= 4.5:1` y controles `>= 3:1` | PASS | Tinta `#2E4A63` sobre crema `#F5F1EA` (`8.20:1`) y papel `#FFFDF9`, azul `#4A6D8C` (`4.84:1`), borde de casilla `#2E4A63` (`8.20:1`) |
| Objetivos de `>= 48 px` | PASS | Casilla «Incluir la foto de referencia» (`minHeight: 48`) y botón `Compartir` fijo en el pie (`minHeight: 48`), verificados en Edge a `360×800` y `320×560` |

## Revisión adversarial independiente (Codex CLI)

Se ejecutaron revisiones adversariales independientes (`gpt-6.2-sol`, sandbox `read-only`) cubriendo ambas mitades (**código** y **diseño UX**):

- **Ronda 1 (`review-codex-173.md`):** reportó 0 Blockers, 3 Majors de código (dos alternancias agrupadas en un mismo commit o callback `onError` tardío para la misma URI, recaptura fallida en `share.native.ts` conservando etiqueta `'Compartir'` en lugar de `'Compartir texto'`, e inspección real del archivo PNG compartido + ausencia de datos privados centinela) + 2 Majors y 3 Minors/Question de UX (conteo exacto `13` con foto y borde de tarjeta sin interacción respecto del Paso 5, prueba con fuente raíz `20px` frente a tamaños en px, `event.repeat` al sostener Espacio y cita de respuestas originales de Gemma 4). Todos fueron corregidos en `OrderReceiptScreen.tsx`, `share.native.ts`, `share.native.test.ts`, `test-order-receipt.mjs` y este documento `E-031`.
- **Ronda 2 (`review-codex-173-r2.md`):** cerró **UX con 0 Blockers y 0 Majors** (1 Minor descriptivo sobre la prueba web a `20 px`) y dejó 3 Majors de Código (`onError` en el mismo lote React, recaptura obsoleta al cambiar el pedido/foto y verificación del contenido del PNG). Todos quedaron corregidos en `OrderReceiptScreen.tsx`, `OrdersComponents.test.ts` (prueba en memoria con React 19) y `test-order-receipt.mjs` (parsing de chunks PNG + comparación RGBA píxel a píxel contra `?photo&clean`).
- **Rondas 3 a 5 (`review-codex-173-r3.md` / `r4` / `r5`):** cerraron progresivamente los casos de prueba (`zTXt` e `iTXt` comprimido con `inflateSync` + autocomprobación negativa y Race A / B1 / B2 sobre rerender con foto nueva), concluyendo en ronda 5 con **0 Blockers y 0 Majors en Código** y **0 Blockers y 0 Majors en UX**.

## Verificación automática y local

| Validación | Resultado |
| --- | --- |
| Compartido (`product/shared`) | `typecheck` PASS · `npm test`: 11 archivos, 107 pruebas PASS |
| App (`product/app`) | `typecheck` PASS · `vitest run`: 46 archivos, 480 pruebas PASS · Node `--test`: 9 pruebas PASS · `export:web:local` PASS (`dist` + service worker con 8 archivos precargados, `2601 KB`) |
| Edge (`scripts/test-order-receipt.mjs`) | PASS · `360×800`, `320×560` y fuente raíz web a `20 px` (`scrollWidth <= 360` y saldo visible sobre el pie; escalado dinámico nativo diferido a Android) con 0 `pageerror` y 0 `console.error` (casilla oculta sin permiso, desmarcada por defecto, Espacio/clic ignorando repetición, alternancias agrupadas en un mismo tick, verificación binaria PNG `IHDR`/`tEXt`/`zTXt`/`iTXt` descomprimido/`IDAT` con autocomprobación negativa más comparación RGBA píxel a píxel contra comprobante limpio sin datos privados ni foto no consentida, abono `$200.00` reflejado al reabrir, fallo `<img>` y URI faltante recuperables, fallback a `Compartir texto`) |
| Gobierno (`openspec` / residencia / `project-os`) | `openspec validate --all --strict` PASS · `residency:state:check` PASS · `project-os:check` PASS |
| Android 15 en emulador de 16 KB | PASS · PNG con y sin foto, respaldo de texto y pie fijo con letra al 200 %. Se resolvió `debt-46d05bbdcb16`. |

El recorrido Edge se repitió a 360 y 320 px. Verificó el pie fijo, la selección de foto, las carreras de carga y el respaldo de texto.

## Compartir el comprobante en Android

Con el pedido ficticio D1-0002, el selector mostró PNG [sin foto](E-031/android-sin-foto.png) y [con foto](E-031/android-con-foto.png). La casilla empezó desmarcada. Atrás conservó su selección y el sitio de Compartir. Con un fallo controlado de captura, abrió el [selector de texto](E-031/android-texto.png) con el folio correcto y permitió reintentar. La prueba se detuvo en el selector en ambos formatos.

A 320 × 640 con [fuente del sistema al 200 %](E-031/android-texto-200.png), al desplazar el contenido se podían leer el total y el saldo y activar la casilla. Esta midió 84 px de alto. El botón fijo midió 48 px, quedó sobre el área de navegación de Android y abrió el selector de PNG. La compilación de escalado conservó los márgenes `SafeAreaView` de la app. SHA-256 de los APK `8C253A0CBE97CDF13C958020CDC5F0CD5CD5AFC37CDA8BDF2E53EFDEB72AFFBF` (PNG con y sin foto), `D34AE4A4641DAF7929AC694D50231FDB582EF74C52EE654C1C878DD5F74A3794` (fallo controlado) y `5C9A917B46AC08E5162DF13A1E75EFDD7548445C45BF3684D52DA84D0EBBE726` (escalado).
