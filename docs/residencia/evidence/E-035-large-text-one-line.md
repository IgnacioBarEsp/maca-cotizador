# E-035 — Texto al 200 % sin palabras partidas (#190)

- Fecha: 8 de diciembre de 2026.
- Issue: [#190](https://github.com/IgnacioBarEsp/maca-cotizador/issues/190).
- Change OpenSpec: [large-text-one-line](../../../openspec/changes/archive/2026-12-08-large-text-one-line/proposal.md).
- Diseño aprobado: alternativa A, «casa simple, una línea», que Ignacio eligió el 8 de diciembre de 2026 ([comentario en #190](https://github.com/IgnacioBarEsp/maca-cotizador/issues/190)).
- Datos: los fixtures ficticios de los recorridos y las fotos demo versionadas de `landing/assets/fotos/`.

## Modelo mental y alcance

La florista primero elige cómo cotizar, después reconoce el total y hasta cuándo vale, y cambia de zona con las pestañas nombradas. La fuente es la ronda 1 de #190 y D-046 (iconos siempre con texto). Paso 0: no se arregla con un dato ni con un nombre, porque los textos son correctos y lo que falla es la distribución con `fontScale` 2 en 320 px.

| Pieza | Antes, al 200 % en 320 px | Con la A |
|---|---|---|
| Barra inferior | Las etiquetas se parten en dos líneas | Icono y nombre en una línea; el nombre crece hasta 1.2× (13.2 px) |
| Modos de Cotizar | «Por presupuesto» se parte en sílabas | Desde 150 %: foto arriba (64 o 48 px, como antes) y título a todo el ancho; el chevron va junto a la foto |
| Total de la vista previa | «TOTAL» y la vigencia se parten | Desde 150 %: «Total», precio y vigencia uno debajo de otro; el precio crece hasta 1.2× (38.4 px) |
| Título «Catálogo» | Se parte junto al «+»; la cuadrícula queda en el 36 % | Crece hasta 1.5× (42 px) y queda en una línea; la cuadrícula ocupa el 51 % |

Con el texto normal, las cuatro piezas se ven como antes. Los recorridos lo comprueban en Inicio (fotos de 64 y 48 px en fila) y en la vista previa (vigencia antes del precio, precio de 32 px).

## Decisiones para Ignacio

- **Precio a 1.2× y título a 1.5×.** La A fija 1.2× para las pestañas y el apilado desde 1.5×, pero no cubre el precio ni el título. Medido en Edge, «$520.00» a 64 px mide 244 px y la caja dorada en 320 px deja 222 px, así que apilar no basta. «Catálogo» a 56 px mide 235 px y le quedan 224 px junto al «+».
  - El precio usa el mismo 1.2× que las pestañas. La primera versión usaba 1.5×, pero la revisión adversarial mostró que con un total de cinco cifras el precio se salía del dorado: a 48 px, «$2,480.00» mide 226 px. A 1.2× (38.4 px), «$12,500.00» mide 197 px e incluso «$125,000.00» cabe, con 221 px.
  - El título usa `LARGE_TEXT` (42 px), porque es una sola palabra fija y cabe con margen.
  - Ignacio aceptó el precio a 1.2× el 8 de diciembre de 2026 («acepto 1.2×»). El título a 1.5× y el chevron junto a la foto siguen abiertos en el PR.
- **Fotos de los modos.** Al apilar, cada foto conserva su tamaño aprobado (64 o 48 px), en lugar de la tira de 88 px del prototipo, para no inventar un tamaño.
- **Pregunta abierta.** Al 130 % en 320 px, «presupuesto» todavía se parte en la fila «Muy pronto», porque la A apila desde 150 %. Ver el WARN en Validaciones.

## Validaciones

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `npm run -s openspec:validate` | PASS | 19 elementos válidos en modo estricto |
| App Vitest (`--pool=threads`) y Node | PASS | 51 archivos y 536 pruebas de Vitest, con `textScale.test.ts`; 9 de Node |
| App `npx tsc --noEmit -p .` | PASS | Sin errores |
| Contrato de diseño | PASS | `designContract.test.ts` exige:<br>- el tope de 1.2× de las pestañas y del precio;<br>- el apilado de modos y total desde `LARGE_TEXT`;<br>- el tope de 1.5× del título, con el tamaño y el interlineado;<br>- cero `numberOfLines`, `ellipsizeMode` o `adjustsFontSizeToFit` en esas piezas.<br>Trece mutaciones negativas lo comprueban |
| Recorrido de Inicio de Cotizar en Edge (`test-quote-entry.mjs`) | PASS, 1 WARN | Al 200 % en 320 × 560 y 360 × 800, con los modos «Muy pronto» y con los tres disponibles: foto arriba, título a todo el ancho y a 44 o 36 px, fotos de 64 y 48 px, cinco pestañas de 48 px o más con la etiqueta en una línea a 13.2 px, ninguna palabra partida y sin desborde horizontal. El WARN es la señal del 130 % |
| Recorrido de la vista previa en Edge (`test-quote-preview.mjs`) | PASS | Con el texto normal, la vigencia sigue antes del precio de 32 px.<br>Al 200 % en 320 × 560 y 360 × 800:<br>- «Total», precio y vigencia van apilados;<br>- el precio mide 38.4 px en una línea dentro del dorado, también con «$99,999.99»;<br>- ninguna palabra se parte.<br>Señal: «$125,000.00» mide 221 px y cabe |
| Recorrido de Catálogo en Edge (`test-catalog-tabs.mjs`) | PASS | El título mide 42 px en una línea junto al «+». La cuadrícula ocupa el 51 % en 320 × 560 y el 65 % en 360 × 800, en Ramos y en Insumos. El WARN de E-034 pasó a compuerta |
| Señal del 130 % en 320 px | WARN | `presupuesto (partida en 2 líneas)` en la fila «Muy pronto». La A apila desde 150 %; queda como pregunta para Ignacio |
| Galaxy S21 y TalkBack | SKIP | Van en el siguiente lote de APK. No se cuentan como verificados |

## Capturas

Las seis capturas son de Edge con el texto al 200 %:
- Inicio: [320 × 560](E-035/inicio-200-320.png) y [360 × 800](E-035/inicio-200-360.png).
- Vista previa: [320 × 560](E-035/vista-previa-200-320.png) y [360 × 800](E-035/vista-previa-200-360.png).
- Catálogo: [320 × 560](E-035/catalogo-200-320.png) y [360 × 800](E-035/catalogo-200-360.png).

Los recorridos las regeneran con `MACA_QUOTE_ENTRY_CAPTURE_DIR`, `MACA_PREVIEW_CAPTURE_DIR` y `MACA_CATALOG_CAPTURE_DIR`. Los tres usan el ayudante común [`large-text.mjs`](../../../product/app/scripts/large-text.mjs), que fija el tamaño de texto del navegador y busca palabras dibujadas en dos líneas o fuera de la pantalla.

## Autoauditoría del paso 5

| Comprobación | Resultado observado |
|---|---|
| Elementos visibles (máximo 12) | **PASS**. Al 200 % hay menos a la vista que con texto normal. Inicio a 360 × 800: título, tres modos, «Pendientes» con su número, una fila y la barra. Vista previa: la tarjeta, «Compartir» y dos filas. Catálogo: sin cambio respecto de E-034 |
| Líneas de ayuda y propósito | Cero líneas de ayuda nuevas. Los títulos no cambian |
| Momentos dorados | Sin cambio. El total sigue siendo el único dorado de la vista previa, y Inicio y Catálogo no tienen dorado |
| Tarjetas blancas, píldoras, chips y eyebrows | Cero nuevas. Los modos siguen como filas con línea fina sobre crema, sin las tarjetas blancas del prototipo (regla de hegemonía) |
| Datos repetidos | Ninguno. Apilar solo cambia el orden: la vigencia pasa debajo del precio |
| ¿Se arregla con el dato? | No: los textos son correctos y lo que falla es la distribución (paso 0) |
| Prueba en frío | Señal, Gemma 4 12B local. Inicio: **PASA** («elegir cómo quieres empezar a hacer una cotización»). Vista previa, repetida con el precio a 1.2×: **PASA** («revisar el resumen final de una cotización antes de enviársela al cliente»). Catálogo: **FALLA**, porque el modelo entiende la lista de ramos e insumos, pero no nombra el «+» como la acción. Es el mismo «+» del Catálogo B que eligió Ignacio y que ya falló así en Insumos en E-034; este cambio solo limita el título. FALLA aceptada por Ignacio según el protocolo 08, por ser su diseño elegido. Registros: [Inicio](E-035/inicio-200-360.png.frio.json), [vista previa](E-035/vista-previa-200-360.png.frio.json) y [Catálogo](E-035/catalogo-200-360.png.frio.json) |
| Primer vistazo | Señal.<br>- Inicio y Catálogo: **PASA**. Primero se ven el título o los modos, y la foto.<br>- Vista previa con el precio a 1.2×: **FALLA**, registrada tal como salió. El modelo describe foto → bloque dorado → «Compartir», pero asignó el bloque dorado, que es el total, a «Ya la envié». Por el orden que describe, el total se ve antes que la acción. Con el precio a 1.5× había salido PASA. FALLA aceptada por Ignacio el 8 de diciembre de 2026, al aceptar el precio a 1.2× («acepto 1.2×») |
| Tamaños de texto | Pestañas 11 px, hasta 13.2 px. Títulos de modo 22/28 y 18/24, que crecen completos. Precio 32/38, hasta 38.4 px. Título de Catálogo 28/33, hasta 42 px. «Total» y la vigencia crecen completos. No se inventaron tamaños |
| Contraste | Sin cambios de color |
| Objetivos de 48 px | **PASS** en Edge: las cinco pestañas miden 48 px o más al 200 % en 320 y 360 px. Los modos que abren miden 84 px o más y el «+» de Catálogo mide 48 px |

## Revisión adversarial

Revisión independiente con OpenCode `big-pickle` de las dos mitades, código y diseño, sin abrir imágenes ni carpetas privadas. Resultado: 0 Blockers, 1 Major, 5 Minors y 6 preguntas. El Major se corrigió; tres Minors se corrigieron y dos se descartaron con su razón. Las preguntas se responden aquí o se dejan para Ignacio en el PR.

| Id | Clase | Hallazgo | Resolución |
|---|---|---|---|
| C1 / D1 | Major | El precio a 1.5× (48 px) se sale del dorado con un total de cinco cifras en 320 px; solo se probó con «$520.00» | **Corregido.** El precio usa 1.2× (`ONE_LINE_MAX_SCALE`), el mismo tope de las pestañas. El recorrido exige que «$99,999.99» quepa en una línea dentro del dorado en 320 y 360 px, y registra «$125,000.00» (221 px, cabe) |
| C2 | Minor | Sin `ResizeObserver`, la escala web queda fija; si la sonda sale de la página, deja de avisar | **Corregido.** Sin `ResizeObserver` se vuelve a medir al cambiar el tamaño de la ventana, la sonda vuelve a la página si salió y cada suscripción mide al empezar |
| C3 | Minor | `OrderWizard` lee `fontScale`, que en la web vale 1 | **No aplica.** En la web las etiquetas de `OrderWizard` usan 13 px fijos, no `rem`, así que no crecen con el texto del navegador ni se parten. En Android, `fontScale` ya es la escala real. Cambiarlo apilaría en la web sin necesidad |
| C4 | Minor | El contrato fija el tamaño topado, pero no el interlineado | **Corregido.** El contrato exige el interlineado topado del precio y del título, con tres mutaciones nuevas (trece en total). El recorrido exige que el alto del precio sea al menos el tamaño de su letra |
| C5 | Minor | `setTextSize` espera dos cuadros; el recorrido podría medir antes de que la pantalla se apile | **Descartado.** Antes de medir, los recorridos comprueban la geometría apilada: la vista previa la espera con `waitForFunction` e Inicio exige la foto arriba del título. Una medición temprana da FAIL, no PASS. El precio también se comprueba ahora dentro del dorado con cinco cifras |
| C6 | Pregunta | Re-render por `useWindowDimensions` en la web; sin prueba unitaria de la escala | Catálogo ya se re-renderizaba así antes del cambio, y en Android la suscripción web no hace nada. Se agregó `textScale.test.ts` para `cappedSize` y `readRootScale` |
| C7 | Pregunta | `catalogColumns` divide por la escala también en tablet | Es el comportamiento de #120 sin cambios: este change solo cambia de dónde sale la escala |
| D2 | Minor | El `minHeight: TARGET` del título de Catálogo lo sube unos 7 px en la web | **Descartado.** Viene de #120 y ya está en `main`; con el texto normal la pantalla queda igual que antes de este change |
| D3 | Pregunta | Topes del precio (1.2×) y del título (1.5×), y chevron junto a la foto | Ignacio aceptó el precio a 1.2× el 8 de diciembre de 2026. El título y el chevron siguen para él en el PR |
| D4 | Pregunta | Al 130 % en 320 px, «presupuesto» se parte | Para Ignacio en el PR (WARN de Validaciones) |
| D5 | Pregunta | La imagen compartida depende del tamaño de texto de la florista | Ya dependía antes, y con el texto grande se compartía con las palabras partidas. Ahora se comparte apilada. Está en los riesgos de [design.md](../../../openspec/changes/archive/2026-12-08-large-text-one-line/design.md) |
| D6 | Pregunta | Las pestañas Ramos/Insumos crecen completas y la barra inferior se topa | Es deliberado: #190 cubre la barra inferior. Ramos e Insumos ocupan medias celdas y el recorrido de Catálogo comprueba que su etiqueta, a 28 px, no pisa el subrayado |
