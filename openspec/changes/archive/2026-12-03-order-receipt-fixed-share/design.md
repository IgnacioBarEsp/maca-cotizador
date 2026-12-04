## Context

`OrderReceiptScreen.tsx` ya comparte el comprobante público (`projectReceipt`, `receiptText`) y captura la tarjeta con `prepareQuoteImage`. Al adoptar el diseño B aprobado por Ignacio, debe separar el pie fijo fuera de `<ScrollView>`, cambiar el total a papel con tinta (`plain`), sustituir el interruptor por una casilla accesible oculta sin permiso, y evitar que una imagen ausente o una respuesta tardía de captura bloquee la acción de compartir.

## Goals / Non-Goals

- **Goals:**
  - Implementar la variante B del comprobante (`OrderReceiptScreen.tsx` + `AmountPanel plain` en `kit.tsx`) con pie fijo (`>= 48 px`) fuera del scroll y lectura completa sin tapar el saldo a `360×800` y `320×560` (escalado dinámico nativo diferido al lote Android de `maca_qa`; las tipografías web usan `px`).
  - Dejar el regalo dorado como único acento dorado y retirar el rótulo «Folio del pedido».
  - Montar la casilla «Incluir la foto de referencia» desmarcada por defecto únicamente cuando existe permiso (`quote.shareImage === true`) y clave válida.
  - Recuperar a comprobante sin foto utilizable cuando `useImageSource` resuelve vacío/rechaza o `<Image onError>` falla, descartar preparaciones obsoletas al alternar rápido la casilla y habilitar «Compartir texto» si falla la captura.
- **Non-Goals:**
  - Modificar `projectReceipt`, el consentimiento `shareImage` ni `OrderDetail`.

## Decisions

1. **Pie fijo con `Screen footer` y `AmountPanel plain`:** aprovechar la prop `footer` de `Screen` (`kit.tsx`) para anclar el pie con borde superior de pelo y un control derecho `>= 48 px`, añadiendo `paddingBottom` suficiente en `Screen` para que el último saldo nunca quede cubierto a `320×560`. Añadir `plain?: boolean` a `AmountPanel` preservando intacto `amountPanel` con `color.softGold` para todas las demás pantallas y pruebas de `designContract.test.ts`.
2. **Casilla accesible y recuperación determinística de foto:** cuando `selected` está activo y `photoPending === false && !uri` o `<Image onError>` ocurre para el token de selección vigente (`selection.token`, `<Image key={selectionToken}>`), limpiar selección/foto y mostrar aviso de una línea (`No pude abrir esa foto.`) para que la captura se regenere automáticamente sin foto y desbloquee el pie, ignorando repetición automática de tecla Espacio (`event.repeat`).
3. **Tokens atómicos de selección, doble toque y recaptura nativa:** unificar `selection = { checked, token }` junto a `loaded = { token, uri }` y `prepared = { token, ... }` en React state para evitar bloqueos cuando ocurren dos alternancias en el mismo commit o callbacks tardíos para la misma URI; mantener `sending` ref ante toques rápidos; distinguir fallos de recaptura en `share.native.ts` para habilitar `'Compartir texto'` también tras un primer envío consumido. Nota de SSR: `renderToStaticMarkup` no ejecuta `useEffect`, por lo que en render inicial sin `layout` el botón conserva la etiqueta `'Compartir'`.

## Risks / Trade-offs

- **Riesgo en altura reducida (`320×560`):** compensado con `paddingBottom` generoso en `contentStyle` y verificación explícita en Edge de visibilidad total del saldo sobre el pie fijo tras scroll completo. El escalado dinámico de fuente del sistema operativo corresponde al lote nativo Android (`maca_qa`).
- **Retroceso:** local en UI sin cambios de esquema ni de proyección pública.
