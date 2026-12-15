## Why

La tarjeta es lo que recibe la clienta y lo último que ve la florista antes de compartir. Hoy el precio no se ve sin desplazar, el total va en una caja dorada, el envío es un contorno y las acciones secundarias abren paneles dentro de la pantalla. El equipo de diseño (Fable de líder) eligió por delegación la variante A de la tarjeta (`VEREDICTO-LOTES-3-4.md`): foto 4:5, pie estándar «$1,040.00 · anticipo $520.00» con «Compartir», «Marcar como enviada» en «⋮» y sin hueco ni instrucciones cuando falta la foto.

Issue: [#405](https://github.com/IgnacioBarEsp/maca-cotizador/issues/405). Galería: P-51 en `docs/residencia/ux/11-galeria.md`.

## What Changes

- `QuoteShareScreen.tsx`: la tarjeta se arma con `quoteCardParts.tsx` dentro de `SystemProvider` y `ToastProvider`: `CardTopBar` («‹», el estado y «⋮» con «Acciones de la cotización»), avisos en banda (`Notice`) para el estado, los precios por revisar, la clienta que falta y los errores, `QuoteDocument` y `ActionFooter` con el precio, «Anticipo $X» y un solo botón. Las acciones de la florista pasan a una hoja (`SystemSheet` con `ListRow`); la lista de flores, el nombre del ramo nuevo y «¿Sí la mandaste?» se escriben o se responden en hojas, y «Cancelar cotización» pide confirmación en `ConfirmSheet`. «Quedó por responder», las respuestas y lo guardado se dicen en el aviso flotante con «Deshacer» cuando lo hay. La lógica de envío, respuestas, vigencia y versiones de P-06 no cambia.
- `quoteCardParts.tsx`: `QuoteDocument` siempre en papel de Día (un `SystemProvider` propio), foto 4:5 de borde a borde o nada, precio héroe que crece hasta 1.3×.
- `quoteScheme.ts`: el tema de las pantallas de cotizar, compartido por el editor y la tarjeta (Día hasta el lote 7).
- Sistema base, como props: `SystemField` con `multiline`, `maxLength`, `autoFocus` y `selectTextOnFocus`.
- `QuoteFlow.tsx`: la vuelta del borrador dice «Cotización».
- `flows/contract.ts`, `flows/registry.ts` y `10-flujos.md`: `CardTopBar` marca una pantalla; «Compartir», «⋮» y las hojas de la tarjeta.
- `scripts/capturar-tarjeta-cotizacion.mjs` y `?sinfoto` en la fixture `quote-editor`: capturas en Edge a 360 × 800 en Día, Noche y 200 %.

## Non-goals

- Apartar el pedido (PR C, P-52).
- Encender Noche en la app (lote 7).
- Cambiar el dominio de cotizaciones, el texto compartido o la lógica de envío de P-06.
- Agregar una foto desde la tarjeta: la foto viene del ramo del catálogo.

## Rollback

Revertir el PR: la tarjeta vuelve a P-37. La prop multilínea de `SystemField` es opcional. Sin migración de datos.

## Risks

- El rediseño de Fable del aspecto llega después; la tarjeta solo usa componentes y tokens del sistema y un contrato de diseño falla si escribe colores, radios o fuentes a mano.
- La imagen se prepara del documento dibujado: ahora incluye «Para: …», así que el nombre de la clienta entra a la clave de la imagen preparada.
