## Context

**Paso 0 del protocolo 08:** no se arregla con un dato ni con un nombre. Los textos son correctos; lo que rompe la regla de hegemonía es la forma, es decir, el recuadro, el papel y la píldora.

**Modelo mental de la florista**, de las rondas de #201 y de la tarjeta de Catálogo B de #120:
- una pregunta del momento se contesta junto a lo que se tocó;
- un aviso es una nota escrita pegada a lo que afecta;
- una sección se ordena con su título y sus filas;
- un estado es una palabra más del renglón.

Ignacio eligió «2 A · 3 A · 4 B» el 8 de diciembre de 2026 ([comentario de la ronda 1 en #204](https://github.com/IgnacioBarEsp/maca-cotizador/issues/204#issuecomment-7536068523)). Con «continua con todas» pidió llevar la ventana de la casa a la ficha del insumo y a la conversión a pedido.

## Goals / Non-Goals

**Goals:**
- Fuera de Catálogo B no queda ningún aviso con fondo, ninguna `Card` ni ninguna `Tag`.
- Toda salida sin guardar y todo borrado de una ficha confirman con la ventana de la casa.

**Non-Goals:**
- Catálogo B (#120), cuya tarjeta de ramo solo pasa a exportarse.
- Borrar `QuoteList`, `ListItem` y `OrderStatus`, que ninguna pantalla monta: se convierten y quedan anotados en E-037.
- La guarda de cambio de pestaña en la ficha del insumo.
- La prueba en el Galaxy S21, que va en el siguiente lote de APK.

## Decisions

- **D1. Ventana en el insumo y en la conversión.** Usan `ConfirmWindow` de #201 sin cambios.
  - **Ficha del insumo, salir con cambios:** la ventana nace de «‹ Catálogo» con «Descartar cambios» en rojo y «Seguir editando».
  - **Ficha del insumo, «Borrar»:** la ventana abre hacia arriba con «Sí, borrar «nombre»» en rojo y, si el insumo se ofrece, «Dejar de ofrecer». Con cambios sin guardar, «Dejar de ofrecer» solo apaga el interruptor, como en la ficha del ramo. Si un ramo usa el insumo, la nota de hoy sigue en el lugar, sin ventana.
  - **Conversión, salir sin guardar:** la ventana nace de «‹ Pedidos» o «‹ Cotización», con «Descartar el pedido» en rojo y «Seguir aquí».
  - **`BackCopy`:** el kit suma esta pieza, la copia de «‹ volver» que la ventana deja sobre el velo.
- **D2. Avisos (A).**
  - `NOTICE_TONES` guarda solo el color del texto: tinta para info, verde salvia `#4F5E45` para ok, dorado oscuro para warn y rojo para error.
  - `Notice` siempre es la línea `noticeLine` de #201 (sans semibold de 13 px, 19 de interlínea), sin fondo, relleno ni esquinas.
  - Se conservan la región viva y `role="alert"` del error. El estilo `notice` sale del kit.
- **D3. Secciones sobre el crema (A).**
  - Cada `Card` pasa a una `View` con 12 px entre piezas, el mismo espacio que tenía dentro. Son las de «Cambios que no se pudieron guardar», «Cambios al mismo tiempo», «Pagos por revisar», con su dibujo dorado, y «Olvidé mi clave».
  - La receta del pedido usa `RecipeRow` con la nueva opción `plain`, sin relleno lateral. Cada renglón lleva una línea arriba y el grupo cierra con una línea abajo (`kit.recipeRows`).
  - `Card` y `recipeCard` salen del kit.
- **D4. Estados en el renglón (B).**
  - El kit cambia `Tag` por `StateText`: una palabra en sans semibold de 13 px, en gris, dorado oscuro, verde salvia o rojo, que entra en la línea con « · ».
  - En el detalle del pedido, «Práctica» se suma a la línea de clienta y folio, y `PendingOrder` ya no la pinta.
  - El selector «Desde un ramo» usa `CatalogRamoCard`, la tarjeta de foto de Catálogo B, que `CatalogScreen` pasa a exportar. Su ancho sale de `useGridWidth()`. `RamoCard.tsx` y su reexportación se retiran.
  - `ListItem` cambia `badge` por `state`, que abre su segunda línea, y siempre muestra el chevrón. `QuoteList` pinta «Vencida» en dorado y lo demás en gris, como el prototipo. `OrderStatus` escribe el estado con `StateText`.
- **D5. Contrato.** `designContract.test.ts` falla si:
  - el kit vuelve a exportar `Card` o `Tag`;
  - un tono de `Notice` recupera el fondo;
  - una pantalla monta `<Card` o `<Tag`;
  - el aviso o el estado se envuelven en una caja, se llame como se llame su estilo (revisión, m1);
  - la receta del pedido pierde `plain`;
  - el pie del pedido deja las filas de la casa o «Cancelar pedido» pierde el rojo (D6);
  - el selector deja la tarjeta de Catálogo B o las columnas de Catálogo B con texto grande;
  - «Práctica» sale de la línea del pedido;
  - la ficha del insumo o la conversión dejan la ventana.

  Cada regla tiene su mutación negativa. La regla de `kit.recipeCard` cambia por la nueva forma.
- **D6. Pie del pedido (C, ronda del pie).** La prueba del primer vistazo de la receta veía primero «Cancelar pedido» en rojo. Ignacio pidió una ronda corta solo del pie, y el 9 de diciembre de 2026 eligió C entre Hoy, A (azul), B (rojo a la izquierda) y C (filas de la casa).
  - «Comprobante del pedido», «Volver a un estado anterior» y «Cancelar pedido» son `ActionRow` de #201 dentro de `ActionRows`, en tinta y con «Cancelar pedido» en rojo.
  - La primera fila cierra la receta: los renglones de la receta ya no llevan su propia línea de cierre (`kit.recipeRows` sale del kit), así que no hay doble línea.
  - Cada fila abre su panel en el lugar: la corrección queda entre «Comprobante» y «Cancelar pedido», y la cancelación debajo de las otras dos filas.
- **D7. El error del pago va pegado a lo que falló.** Sin su recuadro, «No pude anotar ese pago.» va justo bajo «Guardar pago» o bajo «Confirmar anulación», y no al final del panel (revisión adversarial, M1).

## Risks / Trade-offs

- **Errores más ligeros.** Un error sin fondo pesa menos. Va en rojo seminegrita (6.7:1 sobre crema) y el lector de pantalla lo sigue anunciando como alerta.
- **Avisos seguidos.** Sin fondo se pueden pegar. El espacio lo da el contenedor (`gap`). Ninguna captura muestra dos avisos juntos: queda como Minor abierto de la revisión (m5) en E-037.
- **Secciones largas sin papel.** En Tu cuenta, una lista larga de cambios fallidos se separa solo por su título y las filas. Ignacio lo aceptó al elegir A.
- **Señal de la ventana.** La prueba en frío de salir con cambios da FALLA en el insumo y en la conversión, como C1 en #201: el modelo lee la pantalla de fondo. Ignacio aceptó las dos FALLA el 9 de diciembre de 2026 y pidió la ronda del pie para la receta (D6).
- **Código sin montar.** `QuoteList`, `ListItem` y `OrderStatus` se convierten en lugar de borrarse; queda la pregunta de retirarlos en otro cambio.
