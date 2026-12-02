Issue de origen: [#134, «Clientes como pestaña propia: personas, no pedidos, con su historia y su reconocimiento»](https://github.com/IgnacioBarEsp/maca-cotizador/issues/134). **Advances:** #134 mediante 134-A; no lo cierra porque 134-B y 134-C conservan su alcance.

Dependencias: #126 ya creó la pestaña Clientes y se fusionó mediante #139. #121 se fusionó el 1 de diciembre de 2026 mediante #162, y no hay otro change activo.

Diseño aprobado: `docs/residencia/private/diseno/prototipo-134-ficha.html` y comentario de Ignacio en #134 del 30 de noviembre de 2026. La aprobación es sin cambios. Las capturas públicas usarán únicamente personas y datos ficticios.

## Why

Clientes muestra hoy teléfono, precios, saldos, folios y estados, información que pertenece a Cotizar y Pedidos y oculta la relación con la persona. La ficha no responde cuántas compras entregadas hay, cuántas cotizaciones se convirtieron ni desde cuándo existe la relación. Ignacio pidió una lista de personas y aprobó una ficha que se entiende por sus datos y sus acciones, sin instrucciones ni tarjetas adicionales.

Las cotizaciones y los pedidos ya contienen los vínculos necesarios y la ficha ya guarda `createdAt`. Por tanto, 134-A puede resolver la experiencia con proyecciones y funciones puras de la app, sin ampliar el modelo compartido ni desplegar un Worker.

## What Changes

- **Lista de personas.** Diseño aprobado: alternativa A de `docs/residencia/private/diseno/prototipo-134-lista.html` (Ignacio, 30 de noviembre de 2026). Cada fila muestra el nombre en serif y un dato: pedidos entregados si existen; si no, cotizaciones enviadas si existen; si no, «Nueva». Una clienta de casa lleva junto a su dato el mismo moño de su ficha. No muestra importes, saldos, folios ni estados.
- **Ficha aprobada.** Sigue D12: nombre editable, nivel con moño solo para Clienta de casa, canal y mes de alta, teléfono, Escribir/Llamar/Cotizar, listón «N de M cotizaciones se volvieron pedido», nota editable e historial completo.
- **Cifras explícitas.** Solo los pedidos entregados elevan «pedidos» y el nivel. Cancelados y prácticas no cuentan. El listón usa cotizaciones con `sentAt` como denominador y pedidos no cancelados ni de práctica enlazados por `order.quoteId` como numerador, una vez por cotización.
- **Niveles exhaustivos.** Nueva: 0 o 1 entregado; Frecuente: 2–5; Clienta de casa: 6 o más (decisión de Ignacio del 30 de noviembre). La justificación y las alternativas quedan en D5.
- **Datos incompletos honestos.** Una cotización o pedido ilegible asociado a la ficha marca sus cifras como incompletas. Si el vínculo no se puede leer, Clientes advierte que algunas cifras pueden estar incompletas en vez de atribuirlo arbitrariamente.
- **Historial sin ruido.** Una cronología con título, fecha y «Pedido» o «Cotización». Una conversión no imprime dos filas para el mismo ramo. No muestra precios, saldos, folios, vencimiento ni estados.
- **Acciones reutilizando lo existente.** Nombre, nota y teléfono se editan en el lugar. El canal abre una ventana pequeña. Los cuatro llevan lápiz de tinta según D12. El alta se confirma en una ficha vacía o en la fila con «+» del selector de cotización. Escribir abre WhatsApp y Llamar el marcador, sin enviar nada automáticamente. Cotizar en la ficha abre una cotización de ramo con la clienta ya asignada y vuelve a su ficha.
- **Listas largas (D11, Ignacio, 1 de diciembre).** Precios y descuentos muestra 3 filas y «Ver …» cuando hay más de 4 precios. D12 deja el historial completo y el «+» gris de la lista de Clientes en la fila del título.
- **Contrato visual.** `designContract.test.ts` comprueba serif, moño único, subrayado y edición sobre la misma ficha. Las pruebas negativas detectan la reaparición de una pantalla de formulario.

## Issues: in and out

| Entrega | En este change | Motivo |
|---|---|---|
| #134-A | Avanza | Personas, cifras, niveles, contacto y cotización preasignada |
| #121 | Dependencia cumplida | Se fusionó mediante #162; no se duplica su alcance |
| #134-B | Fuera | Cumpleaños, descubrimiento y compatibilidad de campos nuevos |
| #134-C | Fuera | Archivado reversible, unión, aliases y pruebas de dos teléfonos |
| #97 | Fuera | Retención y borrado de privacidad conservan sus decisiones |
| Mensajería automática | Fuera | Las acciones siempre entregan el control a la florista |

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `product-quoting`: «Minimal client file» pasa a definir la lista de personas, la ficha aprobada, las cifras, los niveles, los datos incompletos, el historial sin importes/estados y las acciones. Conserva búsqueda, normalización, cliente obligatorio y aviso de teléfono repetido.
- `product-experience`: «Reorganized screens avoid generic AI patterns» incorpora Clientes al contrato automatizado y al protocolo de 12 elementos, 0 líneas de ayuda, comparación con el diseño aprobado y prueba del recién llegado en E-021.

## Impact

- **Code:** solo `product/app`, con la superficie acotada en [la línea base](brownfield-baseline.md#3-superficie-prevista). No se agregan dependencias de producto.
- **Data:** ninguna migración. `createdAt` ya existe; niveles y cifras se calculan al leer. Nombre y nota usan las escrituras actuales; la nueva cotización usa el formato actual.
- **Docs/specs/evidence:** los dos deltas y E-021. El prototipo privado sigue siendo la referencia, sin publicar datos reales.
- **Rollback:** revertir el PR y publicar la versión anterior de la app. No hay Worker ni datos que revertir; las fichas y cotizaciones escritas conservan el formato que la versión anterior ya lee.
