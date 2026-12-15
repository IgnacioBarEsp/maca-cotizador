# E-082 · Lote 4: editor de cotización con vista de mostrador (P-50)

Issue [#403](https://github.com/IgnacioBarEsp/maca-cotizador/issues/403), change [`redesign-quote-editor-counter-view`](../../../openspec/changes/redesign-quote-editor-counter-view/proposal.md). Variante A de Fable para P4 (`VEREDICTO-LOTES-3-4.md`), sobre el sistema base del lote 2.

## Capturas

`product/app/scripts/capturar-editor-cotizacion.mjs` en Edge a 360 × 800, con la fixture `quote-editor` (datos ficticios) exportada con `EXPO_PUBLIC_VITRINA=1`. Cinco estados (tamaño mediano, con temporada, mostrador, hoja «Nombre y clienta» y aviso «Quitaste …») × Día y Noche × 100 % y 200 %: [20 tomas](../ux/propuestas/lote4/) y su [revisión](../ux/propuestas/lote4/p50-revision.json). Noche se pinta con `?tema=noche`, que solo existe en desarrollo o QA: la app queda en Día hasta el lote 7.

El script revisa cajas fuera de la pantalla, controles de menos de 48, palabras partidas y texto tapado por un control de su mismo renglón. Antes de corregir encontró tres roturas reales:

1. «Eucalipto» partido en dos renglones a 100 %: el selector de cantidad medía 208 px (campo de hasta 96 y huecos de 8). Ahora es compacto como el prototipo: 48 + 4 + 48 + 4 + 48, y el campo crece con la cifra y el texto (`quantityFieldWidth`).
2. Al 200 % el selector se montaba sobre el subtotal: react-native-web traduce `flex: 0` a «0 1 0%» y el nombre se quedaba en 48 de alto. La fila apilada ya no lleva `flex`.
3. A 100 % «Mostrador activo» bajaba de renglón y la banda de mostrador mandaba «Mostrar» a otro renglón: ahora solo bajan al 200 %.

Al final: 20 de 20 en PASS, 0 hallazgos.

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

- vitest de la app: 1690 de 1690; `tsc --noEmit` sin errores; `src/flows` 9 de 9.
- Cada prueba nueva falló antes de su arreglo: partes del editor (`quoteEditorParts.test.ts`), editor (`QuoteFlow.test.ts`), `qaScheme`, `Chip` con detalle y rol, `Notice`, selector compacto y las tres roturas de las capturas.
- `aria-checked` en la web: el doble de pruebas traduce `accessibilityState` y react-native-web 0.21 no; dos pruebas revisan la fuente.
- SKIP: teléfono físico y TalkBack (lote de APK), recorridos locales de Edge que todavía afirman P-37 (`test-quote-editor.mjs`, `test-price-flow.mjs`; solo se cambiaron sus etiquetas).

## Revisión adversarial

Pendiente: QA PR, con sus dos mitades.
