# Contrato visual de las pantallas de MACA

Estado al 28 de noviembre de 2026. Complementa la dirección B del [plan de experiencia](05-plan-de-experiencia-maca.md) (D-046).

## Por qué existe

El 28 de noviembre de 2026 Ignacio detectó en el Galaxy S21 que la cotización se veía genérica. La receta mostraba los botones − y + apilados bajo cada flor, con «Cambiar por…» y «Quitar» sueltos. El precio final era un campo de formulario. La lista de ramos dejaba un hueco a la derecha. La pantalla se había armado con piezas sueltas del kit sin compararla contra la referencia, y la comparación de E-015 justificó las diferencias en lugar de corregirlas. Este contrato fija la referencia y la prueba que lo vigila.

## La referencia

La tarjeta que recibe el cliente en «Lista para enviar» es la norma de estilo, junto con las pantallas 1, 3 y 4 de la dirección B:

- **Papel sobre crema.** Las tarjetas son papel (`color.paper`) con un borde fino sobre el fondo crema. Una tarjeta agrupa lo que va junto; las líneas finas separan sin cajas dentro de cajas.
- **Serif para lo que importa.** Los nombres de ramos y los montos usan la serif editorial. La sans es para la interfaz y los detalles.
- **El precio en el panel crema-dorado.** Todo precio protagonista va en el panel `color.softGold` con el monto grande en serif, como el «TOTAL» de la tarjeta. Un precio nunca vive en un campo de formulario con borde.
- **Una acción principal por pantalla.** Las demás acciones son texto en azul dentro de la fila a la que pertenecen, no botones sueltos apilados.
- **Filas compactas.** Una flor en la receta ocupa una fila: nombre y precio por unidad a la izquierda, − cantidad + a la derecha y la unidad bajo el número.
- **Columnas parejas.** Los ramos se muestran en columnas medidas: dos en el teléfono, tres o cuatro en pantallas anchas. Nunca una tarjeta sola pegada a la izquierda.

## Piezas compartidas

Las pantallas usan estas piezas en lugar de rearmarlas:

| Pieza | Dónde vive | Para qué |
|---|---|---|
| `RecipeRow`, `RecipeAddRow` y `kit.recipeCard` | `product/app/src/ui/kit.tsx` | Cualquier receta: la cotización y «Ramo» |
| `Stepper` | `product/app/src/ui/kit.tsx` | − y + con 48 de área tocable y un círculo ligero de 36 |
| `BouquetGrid` y `useGridWidth` | `product/app/src/ui/kit.tsx` | Cualquier lista de ramos con foto |
| `FinalPrice` | `product/app/src/ui/QuoteFlow.tsx` | El precio final, escrito en el panel crema-dorado |

## Filosofía: nada genérico, todo único

Ignacio fijó esta dirección el 29 de noviembre de 2026 para Pedidos (#123) y los rediseños #126, #127, #116 y #121. La referencia es «Cómo pedir» de la landing, junto a la tarjeta «Lista para enviar».

1. **Un protagonista por pantalla.** Dale el espacio principal a la foto, el precio, el folio o la hora. El resto de la información acompaña.
2. **Poco texto, revelado por intención.** Una frase breve por bloque. Los detalles se abren al tocarlos.
3. **Piezas propias de MACA.** Usa papel y separadores finos, `FinalPrice` o el panel crema-dorado, `RecipeRow` y `BouquetGrid` donde correspondan. Reserva hasta tres segmentos visibles para filtros frecuentes. Los demás estados se ofrecen en un panel de opciones. Se evitan las filas de píldoras, los iconos decorativos en círculos, las pilas de campos idénticos, las tarjetas grises y los estados vacíos con icono gris.
4. **Ilustración de trazo dorado.** El globo de mensaje, el calendario, el anillo, la caja y el listón llevan el lenguaje de la landing a la app.
5. **Movimiento con propósito.** El anillo, el listón y las cifras indican avance. El movimiento es breve e interrumpible. Con movimiento reducido, la información se ve estática. Las pestañas y las pantallas cambian al instante según D-047.
6. **Paleta y tipografía de la marca.** Tinta `#2E4A63`, crema `#F5F1EA`, papel `#FFFDF9`, dorado `#C9A227` y `#FBF2D3`, salvia `#7A8B6F` y `#EDF2E9`, y azul del logo `#7998B5`. Libre Caslon Text en nombres, títulos, precios y folios. Plus Jakarta Sans en texto de interfaz. Rojo para cancelaciones y errores.

| Vista | Aplicación en Pedidos |
|---|---|
| Detalle y estados | Folio grande en serif. Un listón dorado une los estados y forma un moño en «Entregado». Si el pedido se cancela, el trazo se corta. |
| Pagos | Anillo proporcional a lo pagado. Saldo en serif sobre crema-dorado. Historial que se abre al tocar. |
| Agenda | «Hoy» y «Mañana» en serif. Horas de turno en cifras grandes. Tarjetas de papel con foto, nombre editorial y estado. |
| Asistente | La fecha y el turno, la persona que recibe y el anticipo protagonizan sus respectivos pasos. El listón muestra el avance. |
| Comprobante | Papel, folio en serif y panel crema-dorado. Comparte la misma composición que se ve en la tarjeta del cliente. |
| Tus cotizaciones | Tarjetas de papel con foto, nombre en serif, precio y estado. Control segmentado y opciones de estado adicionales bajo demanda. |
| Estados vacíos | Ilustración de trazo dorado y una frase de florista, como «Hoy no hay entregas. Buen día para preparar flores». |

El [registro E-017](../evidence/E-017-build-orders.md) compara las pantallas de Pedidos con la tarjeta y los pasos de la landing.

## La prueba que lo vigila

`product/app/src/ui/designContract.test.ts` falla si:

- una receta deja de usar `RecipeRow`;
- un `Stepper` queda fuera de una fila;
- vuelven los botones sueltos de «Cambiar por…»;
- el precio final regresa a un campo de formulario o pierde la serif y el panel crema-dorado;
- una lista de ramos deja de usar `BouquetGrid`;
- la tarjeta de ramo fija un ancho.

Contra el diseño anterior, las 7 comprobaciones fallaron; con el corregido, pasan.

## Antes de cerrar un cambio de pantallas

1. Capturar la pantalla en el S21 y ponerla junto a la tarjeta del cliente o a la pantalla de la dirección B que le corresponde.
2. Si se ve como un formulario genérico, corregirla antes de justificar la diferencia.
3. Si aparece una pieza nueva que otras pantallas van a repetir, llevarla al kit y agregar su comprobación a la prueba de contrato.
