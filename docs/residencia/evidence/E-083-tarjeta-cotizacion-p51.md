# E-083 · Lote 4: tarjeta de cotización (P-51)

Issue [#405](https://github.com/IgnacioBarEsp/maca-cotizador/issues/405), change [`redesign-quote-card`](../../../openspec/changes/redesign-quote-card/proposal.md). Variante A de Fable para P5 Tarjeta (`VEREDICTO-LOTES-3-4.md`), sobre el sistema base del lote 2 y las piezas de P-50.

## Capturas

`product/app/scripts/capturar-tarjeta-cotizacion.mjs` en Edge a 360 × 800, con la fixture `quote-editor` (datos ficticios) exportada con `EXPO_PUBLIC_VITRINA=1`; `?sinfoto` da el ramo sin foto. Cuatro estados (lista para enviar, «⋮» abierto, enviada con su aviso y sin foto) × Día y Noche × 100 % y 200 %: [16 tomas](../ux/propuestas/lote4/) y su [revisión](../ux/propuestas/lote4/p51-revision.json). Noche se pinta con `?tema=noche`, que solo existe en desarrollo o QA.

El script revisa cajas fuera de la pantalla, controles de menos de 48, palabras partidas, texto tapado por un control en la barra, el documento y el pie, y que «⋮» quede a 8 px o más del título (nota 4 del visto bueno de Fable). Resultado: 16 de 16 en PASS, 0 hallazgos.

Lo que se ve: con foto, el precio y el anticipo están en el pie desde la primera pantalla y la vigencia del documento también a 100 %; sin foto, el documento empieza por el nombre del ramo, sin hueco ni instrucciones; en Noche la pantalla es oscura y el documento sigue en papel claro, con la banda que lo explica; al 200 % el título baja de renglón bajo «‹ Cotización» y «⋮» queda a la derecha.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-51, variante A de Fable (líder de diseño) en `VEREDICTO-LOTES-3-4.md`, con sus correcciones: sin franjas vacías, pie estándar con «Compartir», «Marcar como enviada» fuera de la vista y sin foto no hay hueco. Registrada en la [galería](../ux/11-galeria.md). |
| Huecos y distancia | El documento va de borde a borde, como la imagen que recibe la clienta. El precio, el anticipo y la vigencia van juntos entre dos líneas finas; el pie repite el precio y el anticipo junto al único botón. Las bandas de estado y avisos van arriba del documento, fuera de la imagen. |
| Alcance de los patrones | Solo componentes del sistema base: `IconButton` («⋮»), `SystemButton`, `Notice`, `ActionFooter`, `SystemSheet` con `ListRow`, `ConfirmSheet`, `SystemField` multilínea, el aviso con «Deshacer» y el moño. La tarjeta no escribe colores, radios ni fuentes (contrato de diseño). |
| Símbolos | Lucide del sistema: ‹, ⋮ (con nombre hablado «Acciones de la cotización») y compartir; el moño de la marca en el documento. |
| Familia | Serif en el nombre del ramo, el precio y la marca; Plus Jakarta Sans de la escala del sistema en lo demás. Pizarra tenue en las bandas de estado, ocre en lo que hay que revisar, terracota en los errores. |

## Pruebas

Sobre la rama `claude/lote4-tarjeta` (15 de diciembre de 2026):

- vitest de la app: 1704 de 1704; `tsc --noEmit` sin errores; `src/flows` en verde.
- `QuoteShareScreen.test.ts` (nueva, 12 pruebas) y `QuoteShareScreen.send.test.ts` fallaban con la pantalla vieja: el pie con un solo botón por estado, las acciones de «⋮», el documento sin datos de la florista, sin hueco sin foto y en papel de Día, privacidad y el aviso con «Deshacer» que llama a la versión de hoy.
- Contrato de diseño: las formas de P-37 de la tarjeta se reemplazan por las de P-51, con mutaciones que fallan; «la tarjeta no dibuja estilos propios».
- SKIP: teléfono físico, TalkBack y la hoja de compartir de Android (lote de APK); la imagen exportada no se comparó píxel a píxel con el documento en pantalla.

## Revisión adversarial

### Ronda 1 (QA PR, `9908d355`): fusionable después del #404, 0 Blocker, 0 Major, 5 Minor y 2 Nit

Fable aceptó el diseño y pidió alinear la barra. Correcciones, sobre la rama con la punta nueva del #404 (`7afc0f9e`):

- **m1 · pruebas de lo que exige el requisito.** `QuoteShareScreen.test.ts` gana seis: «Cancelar cotización» abre su confirmación y no escribe; el aviso conserva «Deshacer» en el flotante y en la banda (`routeNotice`); la banda lo dibuja como acción y lo quita a los 5 s; la banda de papel claro sale en Noche y no en Día; el foco vuelve a «⋮» (la referencia llega al botón); la imagen preparada vale solo para su clienta. Las de la banda de Noche y de «Deshacer» se comprobaron con su mutación (fallan). Los pies de rechazada y cancelada ya tenían su prueba (`it.each`). Quedan sin prueba montada el seguro del doble toque y la pregunta de «Ya la mandé» después de «No la mandé»: los cubren las capturas y el recorrido de QA.
- **m2 · foco a «⋮».** `IconButton` gana `controlRef` y la barra se lo pasa; ya no hay un `View` envolviendo el botón.
- **m3 · «Deshacer» sin hoja de compartir.** El aviso que no cabe en el flotante va a la banda con su «Deshacer», el mismo tiempo (`TOAST_LIFE_MS`). En Edge sin interfaz la hoja web de compartir no responde al clic, así que este camino lo cubre la prueba y la captura d-01 de QA.
- **m4 · barra alineada.** `TopBar` nueva en `src/ui/system`, con prueba: «‹» va al centro de la barra, como el título y la acción. La usan la tarjeta y el editor (y apartar, en el #408). En las capturas, «‹ Cotizar», «Por responder» y «⋮» comparten centro.
- **m5 · desviaciones.** «Ya aceptó» antes de «Apartar pedido» y la banda «Lía Ficticia · desde hoy», anotadas en `design.md` y en P-51.
- **«Quedó por responder.» sin «Deshacer» en la captura `enviada`** (pregunta de Fable): la captura sale de «⋮ › Ya la mandé», que es decisión de la florista y se corrige con «No la mandé»; solo lo que marcó compartir trae «Deshacer» (P-06). Anotado en `design.md`.
- **n1.** El contrato de P-51 caza anchos de borde; la única excepción son las dos líneas del bloque de precio del documento, con mutación. **n2.** Espacio en `TextField.tsx`.
- **Capturas nuevas:** `aceptada` y `cancelada`, en Día y Noche, a 100 % y 200 %: 24 de 24 sin hallazgos.

Pruebas: vitest de la app 1728 de 1728; `tsc --noEmit` sin errores.

### Ronda 2 (QA PR, `d332bcaf`): fusionable; el #406 se fusionó como `9503c2a3`

Los Minor de R2 se corrigen en el #408 (`claude/lote4-apartar`), que también archiva este change:

- **m2 · el foco no volvía a «⋮».** La corrección de la ronda 1 no bastaba en la web: la hoja retiene el foco mientras sale y lo suelta en la página al desmontarse (la misma causa que R-07 del editor). Las cuatro hojas y `ConfirmSheet` piden el foco otra vez desde `onClosed`; `ConfirmSheet` acepta `onClosed`. Cancelar la cotización devuelve el foco a «‹», porque «⋮» ya no existe. La afirmación de la ronda 1 era incompleta.
- **m6 · «Deshacer» vivo en una cotización cancelada.** Cancelar quita el aviso flotante y el «Deshacer» de la banda (`dropUndo`).
- **m1 · pruebas.** `QuoteShareScreen.mounted.test.ts` monta la tarjeta: compartir sin hoja deja «Deshacer» en la banda y lo deshace, caduca a los 5 s, y cancelar lo quita.
- **m7 · recorrido del editor.** El paso «clienta nueva…» de `test-quote-editor.mjs` afirma la tarjeta P-51 («Para: …», «Compartir», «⋮ › Guardar como ramo nuevo»). Al correrlo apareció un defecto solo de la web: al pasar de «⋮» a «Guardar como ramo nuevo», la hoja del menú, al irse, le quitaba el foco al campo y lo dejaba en «Cancelar». `SystemField` acepta `inputRef` y el campo pide el foco otra vez cuando la hoja anterior termina de irse. El recorrido queda en 14 de 14; ya no busca el lápiz del campo de la casa.
- **n3.** `TopBar`, `Notice` y `Surface` entran a la vitrina. **n4.** El comentario de `splitQuestion` vuelve a su función. **n5.** `TopBar`: la acción que baja de renglón al 200 % se queda a la derecha (`marginLeft: 'auto'`).
