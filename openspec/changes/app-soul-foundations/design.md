## Context

Paso 0 del protocolo 08: cada hallazgo de esta ola se arregla con el dato o con un estilo que ya existe en la casa (`docs/residencia/ux/08-protocolo-de-diseno.md`). La fuente es la auditoría de #127, que pide la prueba del espejo: quien ya usa la app ve la misma app, más ajustada. El modelo mental de la florista sale de su Excel y del taller:
- dice «el tallo», «el paquete» y «armar un ramo»;
- lee fechas como «el 8 de diciembre».

Ignacio eligió el 9 de diciembre de 2026 «Armando» y «Empezar a armar», «× 2.6 sobre tu costo» y el moño rediseñado (comentario en #127; `alma-app/INFORME.md`, ronda del moño).

## Goals / Non-Goals

**Objetivo:** la misma app, con las cifras enteras, una sola forma de fecha, el margen de 20, un solo subrayado, sin mayúsculas, nombres que concuerdan y un moño que se lee como moño.

**Fuera:**
- el movimiento, la familia de contorno y la acción del pedido en su lugar (ola 2);
- las celebraciones y el sonido (ola 3, #116);
- el modo oscuro (ola 4, #136);
- las cajas, los avisos y las píldoras (#204);
- la prueba en el S21, que va en el siguiente lote de APK.

## Decisions

- **D1. `keepTogether`.** Vive en `catalog/format.ts`, junto a `formatMoney`. Pone un espacio duro (U+00A0) entre una cifra y la palabra que la sigue («10 tallos»), y entre «ganas», «vendes en» o «por» y el monto. Se aplica a los textos de `PriceEditor`, `PriceCalculator`, `ImportScreen`, la tarjeta de insumo, `OrderWizard` y la portada de Cotizar. Para no esconder un desbordamiento, no une más de tres palabras.
- **D2. Textos más cortos.** Donde el dato lo permite, se acorta en lugar de unir:
  - «¿Qué cotizamos hoy?»;
  - «Vendes en $351 · ganas $216»;
  - «$100 · 10 tallos»;
  - «Rosa roja · $200 por 10», sin «Línea 2:» (A-27);
  - «$20 el tallo» como la única forma del precio de un insumo (A-18).
- **D3. Una sola fecha.** `formatShopDate(date, now)` da «8 de diciembre», más el año si no es el actual, con la zona horaria del taller (`SHOP_TIME_ZONE`). `formatShopTime` da «11:17 p. m.». Todo `toLocaleDateString` visible pasa por ahí. El campo «Fecha de entrega» muestra la fecha larga y sigue guardando ISO.
- **D4. Margen de 20.** El texto empieza en x = 20. Si el control necesita más área de toque, se extiende con `hitSlop` o con un margen negativo, no con relleno visible.
- **D5. Un subrayado.** Un componente `EditableUnderline` en `kit.tsx`:
  - un borde inferior de 1 px `clientEditable` a 3 px del texto, que sigue al texto en cada línea;
  - el lápiz fino pegado al final;
  - el mismo trazo en lectura y en edición.

  En la web la línea es `text-decoration`. Android e iOS ignoran `textDecorationColor`, así que en nativo `EditableUnderline` dibuja su propia línea de 1 px por renglón, medida con `onTextLayout` (`ui/underline.ts`, M1 de la revisión).

  Lo usan la ficha de la clienta (nombre, canal, teléfono y nota) y la ficha del ramo.
- **D6. Sin mayúsculas.** «Total» y «Tu clave secreta» pasan a `type.small` con mayúscula inicial. `type.label` se borra del tema para que nadie lo vuelva a usar.
- **D7. Nombres.**
  - `ORDER_LABELS.en_produccion` = «Armando» y `NEXT_ACTION.confirmado` = «Empezar a armar». El valor `en_produccion` no cambia: los pedidos guardados y el protocolo siguen iguales.
  - El regreso toma el título de la pantalla anterior.
  - Las comillas de la app son «».
  - «cotización» en singular cuando la cifra es 1.
- **D8. Pantalla por pantalla.** Cada arreglo copia el tamaño de la pantalla aprobada más cercana; no se inventa ninguno.

  | Hallazgo | Arreglo |
  |---|---|
  | A-14 | La Bienvenida dice «Tu clave protege tus precios. Si la olvidas, este navegador se borra.» |
  | A-15 | `minWidth: 0` en `nameInput` y `nameColumn` |
  | A-16 | La línea del precio se reserva con «—»: el precio vive siempre en su propia línea bajo el nombre, así no salta con el primer insumo ni le quita ancho al nombre. Con un solo tamaño, la fila «Normal base» no aparece y la cifra no se repite |
  | A-17 | El relleno se elige por el id del ramo |
  | A-19 | «Anticipo para reservar: $175.50» |
  | A-21 | «Apartar el pedido», con los nombres debajo en `type.small` |
  | A-22 | La fecha y la hora, las dos en serif 22 |
  | A-24 | Subtítulo de 13 px y «sobre tu costo» |
  | A-25 | El título de Calcular porcentaje en y = 76, como Precios |
  | A-26 | «Tus datos están en este teléfono, protegidos y cifrados.», «Android» con mayúscula y sin la línea de propósito |
- **D9. El moño.** El trazo de `BOWS.nuevo` del prototipo (`alma-app/prototipos/prototipo-alma-mono.html`) reemplaza `GOLD_DRAWINGS.bow`. Tiene nudo al centro, lazos con su doblez y colas con corte en V, en el mismo `viewBox` de 64.
  - Se conservan el trazo de 1.45, el dorado `goldText` y los cuatro tamaños.
  - `RibbonStitch` mide el largo real del trazo en lugar del 170 fijo, para que el moño se dibuje completo al amarrarse. Es el largo total, el mismo que el prototipo toma de `getTotalLength()`: los siete subtrazos se dibujan a la vez, como en el prototipo elegido.

## Risks / Trade-offs

- **#204 en las mismas pantallas.** El código empieza sobre `main` cuando #204 se fusione. Si se fusiona después que esta ola, se rehace la parte que choque.
- **El nombre del estado.** «Armando» cambia lo que dice el historial de los pedidos viejos, porque el historial guarda el valor y muestra la etiqueta. Es lo que se quiere.
- **Espacios duros.** Un texto unido de más se desborda en vez de partirse. Por eso D1 limita a tres palabras y los recorridos de Edge buscan desbordamientos a 320 y 360 px.
- **Capturas aprobadas.** Cada pantalla tocada se compara antes y después. Un cambio que su hallazgo no pide es una regresión.
