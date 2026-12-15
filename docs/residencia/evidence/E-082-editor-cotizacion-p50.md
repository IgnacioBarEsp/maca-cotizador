# E-082 · Lote 4: editor de cotización con vista de mostrador (P-50)

Issue [#403](https://github.com/IgnacioBarEsp/maca-cotizador/issues/403), change [`redesign-quote-editor-counter-view`](../../../openspec/changes/redesign-quote-editor-counter-view/proposal.md). Variante A de Fable para P4 (`VEREDICTO-LOTES-3-4.md`), sobre el sistema base del lote 2.

## Capturas

`product/app/scripts/capturar-editor-cotizacion.mjs` en Edge a 360 × 800, con la fixture `quote-editor` (datos ficticios) exportada con `EXPO_PUBLIC_VITRINA=1`. Siete estados (tamaño mediano, con temporada, mostrador, mostrador con la hoja «Agregar», mostrador con precio rebajado, hoja «Nombre y clienta» y aviso «Quitaste …») × Día y Noche × 100 % y 200 %: [28 tomas](../ux/propuestas/lote4/) y su [revisión](../ux/propuestas/lote4/p50-revision.json). Noche se pinta con `?tema=noche`, que solo existe en desarrollo o QA: la app queda en Día hasta el lote 7.

El script revisa cajas fuera de la pantalla, controles de menos de 48, palabras partidas y texto tapado por un control de su mismo renglón. Antes de corregir encontró tres roturas reales:

1. «Eucalipto» partido en dos renglones a 100 %: el selector de cantidad medía 208 px (campo de hasta 96 y huecos de 8). Ahora es compacto como el prototipo: 48 + 4 + 48 + 4 + 48, y el campo crece con la cifra y el texto (`quantityFieldWidth`).
2. Al 200 % el selector se montaba sobre el subtotal: react-native-web traduce `flex: 0` a «0 1 0%» y el nombre se quedaba en 48 de alto. La fila apilada ya no lleva `flex`.
3. A 100 % «Mostrador activo» bajaba de renglón y la banda de mostrador mandaba «Mostrar» a otro renglón: ahora solo bajan al 200 %.

Al final: 20 de 20 en PASS, 0 hallazgos; tras la ronda 1 de QA, 28 de 28.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-50, variante A de Fable (líder de diseño) en `VEREDICTO-LOTES-3-4.md`, con sus correcciones «al programar»; registrada en la [galería](../ux/11-galeria.md). |
| Huecos y distancia | El precio y su línea «Te cuesta · ganas» van juntos y sin recuadro; las tarifas debajo, a un toque. Cada renglón de la receta lleva su precio por unidad y su subtotal pegados al nombre, y el selector al lado (debajo al 200 %). El pie repite la cifra y la ganancia junto a «Ver para enviar». |
| Alcance de los patrones | Solo componentes del sistema base: `Chip` (tarifas como radios, «Mostrador» como interruptor), `Notice` (banda de mostrador y avisos), `SystemButton`, `Segmented`, `Stepper`, `AmountField`, `ActionFooter`, `SystemSheet`, `ListRow` y el aviso con «Deshacer». El editor no escribe colores, radios ni fuentes (contrato de diseño). |
| Símbolos | Lucide del sistema: ‹, ojo y ojo tachado en «Mostrador» (siempre con nombre escrito), palomita en la tarifa elegida, − y +, ›. La pérdida se dice «pierdes» en terracota, sin signo menos. |
| Familia | Serif solo en el título, el precio héroe y la cifra del pie; el resto en Plus Jakarta Sans de la escala del sistema. Pizarra tenue para lo elegido y la banda, salvia para ganar, terracota para perder. |

## Pruebas

Sobre la rama `claude/lote4-editor` (15 de diciembre de 2026):

- vitest de la app: 1690 de 1690 (1703 tras la ronda 1 de QA); `tsc --noEmit` sin errores; `src/flows` 9 de 9.
- Cada prueba nueva falló antes de su arreglo: partes del editor (`quoteEditorParts.test.ts`), editor (`QuoteFlow.test.ts`), `qaScheme`, `Chip` con detalle y rol, `Notice`, selector compacto y las tres roturas de las capturas.
- `aria-checked` en la web: el doble de pruebas traduce `accessibilityState` y react-native-web 0.21 no; dos pruebas revisan la fuente.
- SKIP: teléfono físico y TalkBack (lote de APK), recorridos locales de Edge que todavía afirman P-37 (`test-quote-editor.mjs`, `test-price-flow.mjs`; solo se cambiaron sus etiquetas).

## Revisión adversarial

### Ronda 1 (QA PR, `865ea712`): 0 Blocker, 3 Major, 5 Minor

[Revisión de QA](https://github.com/IgnacioBarEsp/maca-cotizador/pull/404) en `RedTeam-MACA/REVISION-L4A-R1.md` (fuera del repositorio). Corregido en la punta siguiente:

- **M1 · mostrador enseñaba costos en las hojas.** `MaterialList` recibe `counter` y en mostrador sus filas solo dicen el nombre. Prueba de la pieza con caso negativo, y `QuoteFlow.test.ts` exige `counter={counter}`. Toma `p50-mostrador-agregar`.
- **M2 · «Ver para enviar» callado en mostrador con precio rebajado.** El selector de motivo aparece también en mostrador cuando el precio queda bajo la tarifa más baja (sus opciones no enseñan costos) y dice «Elige un motivo para continuar.». Prueba del editor montado en mostrador, con caso negativo. Toma `p50-mostrador-rebajado`.
- **M3 · piezas dibujadas a mano.** La identidad es un `ListRow` con miniatura; cada renglón de la receta y cada ajuste son `ListRow` (el selector va en `trailing`, fuera de la parte que se toca); «Agregar flor o insumo» es un `SystemButton` terciario con ícono; la receta y la temporada van en la pieza nueva `Surface`. Las medidas salen de la escala (sin 68, 10, 6, 14 ni 28, sin radio calculado). `ListRow` gana `leading`, `trailing`, meta de varias líneas, `disabled` y nombre hablado, y `Surface` entra al sistema, ambas con prueba. El contrato de diseño prohíbe en las partes `Pressable`, fondos y bordes, y en el editor las medidas fuera de la escala, con cinco mutaciones que fallan.
- **m1 · subtotales que no sumaban «Te cuesta».** `recipeSubtotalCents` reparte los centavos del redondeo entre los renglones de mayor residuo: los subtotales a la vista suman el costo (prueba con tres tercios de centavo).
- **m2 · botones apagados sin causa.** «Agregar flor o insumo» en el tope dice «La receta llegó a su tope de N renglones.» y «Venta en tienda» dice qué falta (`counterSaleReason`, con prueba).
- **m3 · editor montado sin pruebas de mostrador.** `useCounterView` en su módulo permite montar el editor ya en mostrador; dos pruebas nuevas, y otra de la fuente para «Deshacer».
- **m4 · recorridos de Edge que afirman P-37.** Rehechos sobre P-50 (`test-quote-editor.mjs` y `test-price-flow.mjs`): el dinero de cada estado, la receta con − y +, «Cambiar», «Agregar», «Deshacer», el precio a mano, el motivo, mostrador sin costos, el guardado y 320 px al 200 %. Encontraron un error real (R-07): al cerrar una hoja el foco caía en el cuerpo de la página, porque la ventana de la web devuelve el foco a quien la abrió al desmontarse y el renglón cambiado ya es otro. `SystemSheet` gana `onClosed` y el editor pide el foco otra vez cuando la hoja ya se fue; el velo sale del orden de Tab (`tabIndex={-1}`). F-02 mide 8 · 16 toques: quitar Eucalipto, de 3 varitas, cuesta tres «−».
- **m5 · «Desde un ramo» en dos renglones con «Mostrador activo».** Anotado sin cambio: baja entero, sin palabra partida, y caber en uno pide quitar el ojo o el nombre escrito que pidió Fable; lo decide el rediseño de la barra.
- Anotado, sin cambio: «$9.00 el tallo» × 12 da «$108.01» porque el tallo cuesta $9.001; la cifra por unidad se redondea a centavos.

### Ronda 2 (QA PR, `30c12321`): fusionable, 0 Blocker, 0 Major, 2 Nit

M1 a M3 y m1 a m3 verificados en Edge y con alteraciones (de 10 nuevas, 8 rompen pruebas). m5 aceptado como Minor anotado. Nit sin cambio en este PR: n1, la miniatura de identidad conserva 44 × 55 con `radii.thumb` (el contrato no mide anchos ni altos); n2, quitar la causa de «Venta en tienda» o el `disabled` del `Pressable` de `ListRow` no rompe pruebas. Quedan para el rediseño de la barra y de la fila del sistema.

Nit de Fable corregido: en «+ 1» de la hoja de insumos el «1» salía en otra letra porque `ListRow` ponía cifras tabulares a todo valor, y el «1» tabular de Plus Jakarta Sans lleva pie. Ahora solo el dinero lleva cifras tabulares (`isMoney`, con prueba).
