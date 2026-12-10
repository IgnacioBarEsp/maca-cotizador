> Histórico; no se usa para diseñar; la fuente es [08](08-protocolo-de-diseno.md) (#216, 9 dic 2026).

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

## Orden de la app

La barra abre cinco destinos, en este orden: **Cotizar · Pedidos · Clientes · Catálogo · Ajustes**. Clientes abre su lista y sus fichas. El menú «⋯» de Catálogo ofrece agregar y «Cargar desde Excel». Ajustes reúne «Precios y descuentos», «Reglas de tus cotizaciones», «Preferencias», «Tu cuenta y este teléfono» y «Ayuda». La barra de marca abre la cuenta. Las reglas de cotización contienen la vigencia y el anticipo.

Ignacio aprobó el prototipo v4 el 29 de noviembre de 2026. La pantalla 1 fija el tablero 1B de Ajustes, la 7 las filas de Preferencias y la 12 el menú de Catálogo. Las referencias de aprobación están en el [issue #126](https://github.com/IgnacioBarEsp/maca-cotizador/issues/126). Las verificaciones se registran en [E-019](../evidence/E-019-reorganize-app-settings.md).

## Se entiende al verlo

Ignacio lo pidió el 29 de noviembre de 2026 para toda la app, no solo para Ajustes: quien abre una pantalla debe saber qué hace cada cosa sin que nadie se lo explique, y sin leer párrafos. Aplica a todo rediseño y a toda pantalla nueva, incluidos Precios y descuentos (#121), Clientes (#134), Fechas especiales (#135) y el pase de #127.

- **El nombre dice el efecto.** Un control se nombra por lo que hace al usarlo, con verbo y objeto en palabras de florería. Por ejemplo, «Reducir movimiento» y no «Movimiento», o «Cargar desde Excel» y no «Importar».
- **Un interruptor nombra su estado encendido.** Si al leerlo no se sabe qué pasa al encenderlo, el nombre está mal.
- **Se explica con un dato, no con un párrafo.** Una entrada muestra el número o el ejemplo que la explica, como «$200 de costo → $500», «Vigencia 10 días · anticipo 30 %» o «Al 80 % · $416». Una línea de ayuda solo se agrega cuando el dato no basta.
- **El lugar se llama como lo que guarda.** Cada cosa vive en un solo destino, y ese destino lleva el nombre de lo que la florista busca ahí.
- **Nada que necesite un tutorial.** Sin palabras de sistema («factor», «sincronizar», «registro», «dispositivo») y sin siglas.
- **Misma familia visual que Ajustes:**
  - el tablero 1B, con el nombre en serif a la izquierda y el dato a la derecha;
  - el listón como detalle de identidad;
  - un momento dorado;
  - filas de dos líneas como máximo.

## Indicadores de diseño genérico

Estas reglas se aplican a Ajustes, Precios y descuentos, Preferencias, Reglas de tus cotizaciones, Ayuda, el menú de Catálogo y el asistente de carga. La jerarquía tiene hasta tres niveles, con un protagonista y una acción principal. En las filas caben un nombre y un dato secundario, con texto completo. Los colores de la marca se toman de tokens sólidos, incluida la tinta suave.

En E1, la foto del ramo acompaña el costo. Cada fila muestra nombre, venta, ganancia o pérdida y «costo ×» con dos decimales. Solo la selección tiene fondo dorado. La regla aparece debajo de la lista al seleccionar. Para un costo de $200, «Al 80 %» muestra × 1.80 y $360. [#121](https://github.com/IgnacioBarEsp/maca-cotizador/issues/121) · [E-020](../evidence/E-020-prices-and-discounts.md).

| # | Indicador | Regla en MACA |
|---|---|---|
| 1 | Píldoras, chips y distintivos | Pon el estado en el texto de la fila, en la sección o en su posición. |
| 2 | Cursivas decorativas | Usa tipografía en redonda. |
| 3 | Serif condensada de moda | Usa Libre Caslon en redonda y a tamaño de lectura para títulos, nombres e importes. La sans queda para la interfaz y los detalles. |
| 4 | Interletrado negativo | Mantén el interletrado en cero o más. |
| 5 | Exceso de detalles | Procura de cuatro a seis elementos por vista a 360 × 800. Quita microetiquetas y contadores decorativos. |
| 6 | Demasiados divisores | Separa con aire y tipografía. Reserva los divisores para listas de al menos cuatro filas equivalentes. |
| 7 | Tonos de marca con opacidad | Usa tokens sólidos. El dorado aparece en un único acento por pantalla. |
| 8 | Contenedores con borde | Usa superficie plana por defecto. Reserva la tarjeta para un grupo interactivo que necesita contenedor. |
| 9 | Diagramas cargados | El anillo de pagos usa el trazo y la cifra. |
| 10 | Texto redundante | Borra el texto prescindible. Deja visibles el título y el dato que ayudan a decidir. Abre la ayuda al tocar. |
| 11 | Migas tipo código | Omite prefijos como `// datos`. |
| 12 | Numeración decorativa | Muestra números con significado, como folios, importes, turnos o pasos reales. |
| 13 | Etiqueta sobre el título | Usa un título principal sin etiqueta superior. |
| 14 | Tramados | Usa superficies planas. |
| 15 | Imágenes ASCII | Usa las fotos y las ilustraciones de la marca. |
| 16 | Iconos en círculos o cuadrados redondeados | Usa pocos iconos de trazo fino y deja visible su función. |
| 17 | Tipografía monoespaciada | Usa las fuentes de marca. El folio va en serif. |
| 18 | Mayúsculas espaciadas | Usa altas y bajas en etiquetas y subtítulos. Un sello real del comprobante puede revisarse por separado. |
| 19 | Degradados | Usa fondos planos, incluido el panel crema del total. |
| 20 | Punto al final del título | Escribe títulos sin punto final ni frases de eslogan. |

El detalle de identidad puede ser la foto del ramo, el listón o un trazo de MACA. Evita franjas decorativas de color y emojis como iconos. Para las pantallas clave, compara tres alternativas antes de elegir.

## La prueba que lo vigila

`product/app/src/ui/designContract.test.ts` falla si:

- una receta deja de usar `RecipeRow`;
- un `Stepper` queda fuera de una fila;
- vuelven los botones sueltos de «Cambiar por…»;
- el precio final regresa a un campo de formulario o pierde la serif y el panel crema-dorado;
- una lista de ramos deja de usar `BouquetGrid`;
- la tarjeta de ramo fija un ancho;
- una pantalla reorganizada usa mayúsculas de estilo, `type.eyebrow`, `type.label`, `rgba`, interletrado negativo, títulos con punto final o texto recortado.

Contra el diseño anterior, las 7 comprobaciones fallaron; con el corregido, pasan.

## Antes de cerrar un cambio de pantallas

Antes de diseñar, sigue el [protocolo de diseño](08-protocolo-de-diseno.md): modelo mental, presupuesto de elementos, prototipo con elección de Ignacio y autoauditoría.


1. Capturar la pantalla en el S21 y ponerla junto a la tarjeta del cliente o a la pantalla de la dirección B que le corresponde.
2. Si se ve como un formulario genérico, corregirla antes de justificar la diferencia.
3. Si aparece una pieza nueva que otras pantallas van a repetir, llevarla al kit y agregar su comprobación a la prueba de contrato.
4. **Prueba del recién llegado.** Con la captura en la mano, nombrar en 5 segundos qué hace cada entrada y cada control, sin leer ayudas. Si alguno no se puede nombrar, se corrige su nombre o su dato antes de cerrar. La revisión adversarial incluye esta prueba.
