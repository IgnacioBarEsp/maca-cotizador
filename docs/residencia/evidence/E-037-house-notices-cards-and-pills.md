# E-037 — Avisos, secciones y estados de la casa (#204)

- **Fecha:** 8 de diciembre de 2026.
- **Issue:** [#204](https://github.com/IgnacioBarEsp/maca-cotizador/issues/204).
- **Change OpenSpec:** [house-notices-cards-and-pills](../../../openspec/changes/house-notices-cards-and-pills/proposal.md).
- **Diseño aprobado:** «2 A · 3 A · 4 B», que Ignacio eligió en la ronda 1 el 8 de diciembre de 2026 ([comentario de la ronda en #204](https://github.com/IgnacioBarEsp/maca-cotizador/issues/204#issuecomment-7536068523)).
- **Ventanas:** las pidió Ignacio con «continua con todas» al fusionar #201, con el patrón C que eligió en #201.
- **Datos:** fixtures ficticios de los recorridos y fotos demo versionadas de `landing/assets/fotos/`.

## Modelo mental y alcance

**Paso 0:** no se arregla con un dato ni con un nombre. Los textos son correctos; lo que rompe la regla de hegemonía es la forma, es decir, el recuadro, el papel y la píldora.

**Modelo mental de la florista.** Fuentes: las rondas de #201, la tarjeta de Catálogo B de #120 y la regla de hegemonía.
- Una pregunta del momento se contesta junto a lo que se tocó.
- Un aviso es una nota escrita pegada a lo que afecta.
- Una sección se ordena con su título y sus filas.
- Un estado es una palabra más del renglón.

| Pieza | Antes | Ahora |
|---|---|---|
| Ficha del insumo, salir con cambios | Barra de texto bajo «‹ Catálogo» (#120) | La ventana de la casa nace de «‹ Catálogo», con «Descartar cambios» en rojo y «Seguir editando» |
| Ficha del insumo, «Borrar» | Pregunta en el lugar | La ventana abre hacia arriba, con «Sí, borrar «nombre»» en rojo y «Dejar de ofrecer». Si un ramo usa el insumo, la nota sigue en el lugar |
| Conversión a pedido, salir sin guardar | Barra con filas (B de #201) | La ventana nace de «‹ Pedidos» o «‹ Cotización», con «Descartar el pedido» en rojo y «Seguir aquí» |
| 46 `Notice` info, ok y error | Recuadro azul, salvia o rosa con esquinas | Línea en seminegrita sin fondo, en tinta, verde salvia o rojo. El error conserva `role="alert"` |
| «Cambios que no se pudieron guardar» y «Cambios al mismo tiempo» | Tarjeta de papel | Sección sobre el crema |
| «Pagos por revisar» | Tarjeta de papel con el dibujo dorado | Sección sobre el crema; el dibujo dorado sigue |
| «Olvidé mi clave» | Tarjeta de papel | Sección sobre el crema |
| Receta del pedido | Tarjeta con renglones | Renglones con una línea arriba de cada uno y otra que cierra el grupo |
| «Práctica» en el detalle del pedido | Píldora gris | Palabra al final de la línea «clienta · folio» |
| Selector «Desde un ramo» | Tarjeta de papel con píldoras «Revisa la receta» y «No se ofrece» | Tarjeta de foto de Catálogo B (`CatalogRamoCard`), con el estado en su renglón |

`Card`, `Tag` y `RamoCard.tsx` salen del kit. `ListItem`, `QuoteList` y `OrderStatus`, que ninguna pantalla monta, escriben el estado con `StateText`. No se borran porque el código muerto no se borra solo; la pregunta queda para Ignacio en el PR.

## Validaciones

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `npm run -s openspec:validate` | PASS | 19 elementos válidos en modo estricto, con el change abierto |
| DoR de #204 (`sdd:ready:propose`) | PASS | 13 de 13 |
| Vitest de la app (`--pool=threads`) y Node | PASS | 51 archivos y 538 pruebas de Vitest, y 9 pruebas de Node |
| `npx tsc --noEmit -p .` de la app | PASS | Sin errores |
| Contrato de diseño | PASS | `designContract.test.ts` exige:<br>- los cuatro tonos de `Notice` solo con color de texto, sin estilo `notice` y con la alerta del error;<br>- ninguna `Card`, `Tag` ni `recipeCard` en el kit;<br>- `StateText` sin fondo, borde ni relleno;<br>- ninguna pantalla de `ui/` ni de `shell/` que monte `<Card` o `<Tag`;<br>- las secciones de Tu cuenta, Pagos y «Olvidé mi clave» sin fondo, borde, sombra ni relleno;<br>- la receta del pedido en renglones `plain` con su línea de cierre;<br>- «Práctica» en la línea del pedido y no en `PendingOrder`;<br>- el selector con la tarjeta de Catálogo B;<br>- las tres confirmaciones del insumo y de la conversión en la ventana.<br>Lo comprueban dieciocho mutaciones negativas nuevas: tres de la ventana y quince de avisos, secciones y estados |
| Ventanas en Edge (`test-catalog-tabs`, `test-order-conversion`) | PASS | **Ficha del insumo:** la ventana de borrar abre arriba de «Borrar», con filas de 48 px o más. Escape devuelve el foco a «Borrar» y tocar fuera la cierra sin borrar. Al salir con cambios, la ventana abre bajo «‹ Catálogo» y alineada con él; Escape devuelve el foco, «Seguir editando» conserva los cambios y «Descartar cambios» vuelve a Catálogo.<br>**Conversión:** la ventana abre bajo «‹ Pedidos», con filas de 48 px o más; Escape devuelve el foco y «Seguir aquí» conserva «Guardar venta» |
| Avisos en Edge (`test-order-detail`) | PASS | «No pude anotar ese pago.» es una línea `rgb(155, 44, 44)` en seminegrita, sin fondo, relleno ni esquinas, dentro de `role="alert"`. «Pago anotado.» es una línea `rgb(79, 94, 69)` en seminegrita, sin fondo y sin alerta |
| Secciones en Edge (`test-payment-recovery`, `test-order-detail`) | PASS | «Pagos por revisar» y «Cambios que no se pudieron guardar» tienen fondo transparente, sin sombra, borde ni esquinas. La receta abre con `aria-expanded="true"` y no hay desborde a 360 px. Los pagos siguen sin desborde a 320 × 560 |
| Selector en Edge (`test-quote-editor`) | PASS | La tarjeta «Ramo de rosas de muestra» y sus hijos no tienen fondo, sombra ni borde. Mide 48 px o más y no hay desborde a 360 px |
| Los demás recorridos de Edge | PASS | `test-settings-routes`, `test-quote-preview`, `test-client-relationships`, `test-bouquet-sheet`, `test-list-filters`, `test-special-dates`, `test-excel-import-recovery`, `test-quote-entry` y `test-order-receipt`. Ninguno tiene errores de página |
| «Práctica» en la línea del pedido | PASS | Prueba de componente en `OrdersComponents.test.ts`: el folio va seguido de « · Práctica» y la palabra aparece una sola vez |
| «Olvidé mi clave» en Edge | SKIP | Ningún recorrido abre la pantalla de clave del navegador. La cubren el contrato, que no admite `<Card` en `shell/Root.tsx` y exige su sección sin fondo, y `tsc`. No se cuenta como verificado en Edge |
| `npm run -s debt:check` | PASS | Plan `product-roadmap` en 4/5. Assessment [`house-notices-cards-and-pills`](../../../.project-os/debt/assessments/house-notices-cards-and-pills.json) limpio |
| Galaxy S21 y TalkBack | SKIP | Van en el siguiente lote de APK. No se cuentan como verificados |

## Capturas

Capturas de Edge a 360 × 800 con datos ficticios:
- Ficha del insumo: [salir con cambios](E-037/insumo/insumo-salir-360.png) y [borrar](E-037/insumo/insumo-borrar-360.png).
- [Conversión, salir sin guardar](E-037/conversion/conversion-salir.png).
- [Tu cuenta con cambios fallidos](E-037/pagos/cuenta-cambios-fallidos.png).
- Pagos por revisar: [vista normal](E-037/pagos/pago-ya-anotado.png) y [a 320 × 560](E-037/pagos/pago-ya-anotado-320.png).
- Detalle del pedido: [receta](E-037/pedido/receta.png), [aviso de error](E-037/pedido/aviso-error.png) y [aviso de éxito](E-037/pedido/aviso-ok.png).
- [Desde un ramo](E-037/cotizar/desde-un-ramo.png).

Los recorridos las regeneran con estas variables: `MACA_CATALOG_CAPTURE_DIR`, `MACA_ORDER_CONVERSION_CAPTURE_DIR`, `MACA_PAYMENT_CAPTURE_DIR`, `MACA_ORDER_DETAIL_CAPTURE_DIR` y `MACA_EDITOR_CAPTURE_DIR`.

## Autoauditoría del paso 5

| Comprobación | Resultado observado |
|---|---|
| Elementos visibles (máximo 12) | **PASS.** Ninguna pantalla suma elementos. La ventana tiene dos opciones y la copia elevada del control |
| Líneas de ayuda y propósito | Cero líneas nuevas. «Salir sin guardar este pedido» pasa a «Descartar el pedido», que nombra lo que se pierde |
| Momentos dorados | Sin cambio. El dibujo dorado de «Pagos por revisar» sigue como su momento dorado |
| Tarjetas, píldoras, chips y eyebrows | Desaparecen 46 recuadros de aviso, 5 tarjetas y las píldoras. Fuera de Catálogo, la única superficie de papel es la ventana, que es el patrón de la foto (#120) |
| Datos repetidos | Ninguno. «Práctica» ya no se repite en una píldora aparte |
| ¿Se arregla con el dato? | No: los textos son correctos y lo que rompe la regla es la forma (paso 0) |
| Prueba en frío | Señal de Gemma 4 12B local. Pasan:<br>- **Tu cuenta:** «guardar … lo pendiente»;<br>- **Pagos por revisar:** «asignar ese dinero» a un pedido;<br>- **Desde un ramo:** «seleccionar un ramo para iniciar la cotización»;<br>- **aviso de error** y **aviso de éxito:** registrar el pago;<br>- **borrar en la ficha del insumo.**<br>Fallan:<br>- **salir con cambios del insumo y de la conversión:** el modelo lee la pantalla de fondo y toma «Seguir editando» o «guardar la venta» por la acción, como C1 en #201;<br>- **receta del pedido:** toma «Comprobante del pedido» por la acción.<br>Las tres FALLA quedan pendientes de la decisión de Ignacio. Hay un registro `.frio.json` junto a cada captura |
| Primer vistazo | Señal. Pasa en todas las capturas salvo la receta. En la receta se ve primero el texto rojo «Cancelar pedido», al pie, que es una fila de #201 sin cambios en este diseño; queda pendiente de la decisión de Ignacio |
| Tamaños de texto | Copiados de la casa:<br>- avisos y estados con `type.small` en seminegrita, como el aviso dorado de #201;<br>- la tarjeta del selector con los tamaños de Catálogo B;<br>- las secciones con los de cada pantalla;<br>- la ventana con los de la foto.<br>No se inventaron tamaños |
| Contraste sobre la crema `#F5F1EA` | Tinta `#2E4A63` 8.20:1, rojo `#9B2C2C` 6.68:1, verde salvia `#4F5E45` 6.18:1, dorado oscuro `#755B00` 5.73:1 y gris `#5E6873` 5.04:1. Todos superan 4.5:1 |
| Objetivos de 48 px | **PASS** en Edge: las filas de las ventanas, la tarjeta del selector, «Ver el pedido» y «Entendido» miden 48 px o más |

## Revisión adversarial

Pendiente.
