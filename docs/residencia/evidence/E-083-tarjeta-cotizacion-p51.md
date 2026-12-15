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

Pendiente: QA PR, con sus dos mitades.
