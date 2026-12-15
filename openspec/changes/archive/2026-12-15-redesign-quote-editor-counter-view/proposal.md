## Why

El editor de cotización es la pantalla donde la florista pasa más tiempo, y hoy le enseña a la clienta su costo y su ganancia cuando gira el teléfono. El equipo de diseño (Fable de líder) eligió por delegación la variante A del editor (`VEREDICTO-LOTES-3-4.md`) sobre el sistema base del lote 2, con correcciones «al programar», y el estándar del equipo fija su pie: «$1,040.00 · ganas $640 · Ver para enviar» (E1 a E14).

Issue: [#403](https://github.com/IgnacioBarEsp/maca-cotizador/issues/403). Galería: P-50 en `docs/residencia/ux/11-galeria.md`.

## What Changes

- `QuoteFlow.tsx`: el editor se arma con `quoteEditorParts.tsx` dentro de `SystemProvider` y `ToastProvider`: barra «‹ Cotizar» con la cápsula «Mostrador», banda de mostrador con «Mostrar», identidad que abre la hoja «Nombre y clienta», `AmountField` como precio héroe, «Te cuesta $X · ganas $Y» (pérdida en terracota, «pierdes»), tarifas en chips («Al 100 %», «Al 69 %», «Al 67 %») con su precio, motivo en chips, tamaño en segmentos, «Precios de temporada» solo si hay precio de temporada, receta entera en su tarjeta con subtotal, − y + con la cantidad escrita, el − desde un paso quita la flor con «Deshacer» de 5 s, y pie de acción con la cifra, «Ganas» o «Pierdes» y «Ver para enviar». Se quitan la receta plegada, «Quitar» aparte y el selector de clienta en línea. La lógica de guardado, borrador, salida y precio no cambia.
- `quoteEditorView.ts`: cálculos puros del editor (nombre real de la tarifa con `roundedPercentOfFactor`, ganancia, anticipo, pie, subtotal, paso de medio paquete).
- Sistema base, como props y sin dibujar aparte (pedido del orquestador del 15 dic, para que el rediseño de Fable del aspecto llegue solo): `Chip` con `detail`, `role` radio o switch, `icon`, `disabled` y `style` de acomodo; `SystemButton.controlRef`; `Notice` nuevo (banda de `toneColors` con acción terciaria); `Stepper` con `step`, `input` y cifra de 48 que crece con lo escrito; `AmountField` con `onBlur` e `inputRef`; `ActionFooter` con `detail`; `SystemSwitch` nuevo. `Chip`, `Segmented` y `SystemSwitch` pasan también `aria-checked`/`aria-selected` para la web.
- `vitrinaGate.ts`: `qaScheme` deja el editor en Día; `?tema=noche` lo pinta en Noche solo en desarrollo o QA, para capturar.
- `flows/contract.ts`, `flows/registry.ts` y `10-flujos.md`: «Ver para enviar», la identidad «Para: …» y el − con «Deshacer» (59 acciones declaradas).
- `scripts/capturar-editor-cotizacion.mjs`: capturas en Edge a 360 × 800 en Día, Noche y 200 %, con revisión de cajas, zonas táctiles, palabras partidas y texto tapado.

## Non-goals

- La tarjeta de cotización (PR B, P-51) y apartar el pedido (PR C, P-52).
- Encender Noche en la app (lote 7) o montar `SystemProvider` arriba.
- Cambiar precios, dominio, guardado o el formato de importes.
- Reescribir los recorridos locales de Edge que afirman el diseño P-37 (`test-quote-editor.mjs`, `test-price-flow.mjs`): solo se cambiaron sus etiquetas; no corren en la CI.

## Rollback

Revertir el PR: el editor vuelve a P-37 A. Las props nuevas del sistema son opcionales y ninguna otra pantalla las usa. Sin migración de datos.

## Risks

- El rediseño de Fable del aspecto de píldoras, fondos de color y botones llega después; el editor solo usa componentes y tokens del sistema y un contrato de diseño falla si escribe colores, radios o fuentes a mano. Las capturas se repiten entonces.
- El doble de pruebas traduce `accessibilityState` y react-native-web no: dos pruebas revisan la fuente (`aria-checked` y el `flex` de la fila apilada).
