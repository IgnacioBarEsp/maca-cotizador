# E-037 — Avisos, secciones y estados de la casa (#204)

- **Fecha:** 8 de diciembre de 2026.
- **Issue:** [#204](https://github.com/IgnacioBarEsp/maca-cotizador/issues/204).
- **Change OpenSpec:** [2026-12-09-house-notices-cards-and-pills](../../../openspec/changes/archive/2026-12-09-house-notices-cards-and-pills/proposal.md).
- **Diseño aprobado:** «2 A · 3 A · 4 B», que Ignacio eligió en la ronda 1 el 8 de diciembre de 2026 ([comentario de la ronda en #204](https://github.com/IgnacioBarEsp/maca-cotizador/issues/204#issuecomment-7536068523)).
- **Ventanas:** las pidió Ignacio con «continua con todas» al fusionar #201, con el patrón C que eligió en #201.
- **Pie del pedido:** C, que Ignacio eligió el 9 de diciembre de 2026 en una ronda corta del pie de la receta (Hoy, A, B y C). La crítica externa la hizo un revisor de Claude con contexto limpio, porque Codex, kimi y big-pickle no tenían cuota ese día.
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
| Selector «Desde un ramo» | Tarjeta de papel con píldoras «Revisa la receta» y «No se ofrece» | Tarjeta de foto de Catálogo B (`CatalogRamoCard`), con el estado en su renglón y las columnas de Catálogo B con texto grande |
| Pie del detalle del pedido | Tres acciones centradas; «Cancelar pedido» rojo con línea arriba | Filas de la casa de #201 en tinta, a 20 del margen, con «Cancelar pedido» en rojo. La primera fila cierra la receta (C) |
| Error al anotar un pago | Línea al final del panel, junto a los datos de la entrega | Justo bajo «Guardar pago» o «Confirmar anulación» |

`Card`, `Tag` y `RamoCard.tsx` salen del kit. `ListItem`, `QuoteList` y `OrderStatus`, que ninguna pantalla monta, escriben el estado con `StateText`. No se borran porque el código muerto no se borra solo; la pregunta queda para Ignacio en el PR.

## Validaciones

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `npm run -s openspec:validate` | PASS | 19 elementos válidos en modo estricto, con el change abierto |
| DoR de #204 (`sdd:ready:propose`) | PASS | 13 de 13 |
| Vitest de la app (`--pool=threads`) y Node | PASS | 53 archivos y 551 pruebas de Vitest después de integrar `main` (`8651a07`, con #64, #116 y #205) y de las correcciones, y 9 pruebas de Node |
| `npx tsc --noEmit -p .` de la app | PASS | Sin errores |
| Contrato de diseño | PASS | `designContract.test.ts` exige:<br>- los cuatro tonos de `Notice` solo con color de texto, sin estilo `notice` y con la alerta del error;<br>- ninguna `Card`, `Tag` ni `recipeCard` en el kit;<br>- `StateText` sin fondo, borde ni relleno;<br>- ninguna pantalla de `ui/` ni de `shell/` que monte `<Card` o `<Tag`;<br>- las secciones de Tu cuenta, Pagos y «Olvidé mi clave» sin fondo, borde, sombra ni relleno;<br>- la receta del pedido en renglones `plain` con su línea de cierre;<br>- «Práctica» en la línea del pedido y no en `PendingOrder`;<br>- el selector con la tarjeta de Catálogo B;<br>- las tres confirmaciones del insumo y de la conversión en la ventana.<br>- el pie del pedido en filas de la casa con «Cancelar pedido» en rojo;<br>- el aviso y el estado sin caja, se llame como se llame el estilo.<br>Lo comprueban veinticuatro mutaciones negativas nuevas: tres de la ventana y veintiuna de avisos, secciones, estados y el pie |
| Ventanas en Edge (`test-catalog-tabs`, `test-order-conversion`) | PASS | **Ficha del insumo:** la ventana de borrar abre arriba de «Borrar», con filas de 48 px o más. Escape devuelve el foco a «Borrar» y tocar fuera la cierra sin borrar. Al salir con cambios, la ventana abre bajo «‹ Catálogo» y alineada con él; Escape devuelve el foco, «Seguir editando» conserva los cambios y «Descartar cambios» vuelve a Catálogo.<br>**Conversión:** la ventana abre bajo «‹ Pedidos», con filas de 48 px o más; Escape devuelve el foco y «Seguir aquí» conserva «Guardar venta» |
| Avisos en Edge (`test-order-detail`) | PASS | «No pude anotar ese pago.» es una línea `rgb(155, 44, 44)` en seminegrita, sin fondo, relleno ni esquinas, dentro de `role="alert"`. «Pago anotado.» es una línea `rgb(79, 94, 69)` en seminegrita, sin fondo y sin alerta |
| Secciones en Edge (`test-payment-recovery`, `test-order-detail`) | PASS | «Pagos por revisar» y «Cambios que no se pudieron guardar» tienen fondo transparente, sin sombra, borde ni esquinas. La receta abre con `aria-expanded="true"` y no hay desborde a 360 px. Los pagos siguen sin desborde a 320 × 560 |
| Selector en Edge (`test-quote-editor`) | PASS | La tarjeta «Ramo de rosas de muestra» y sus hijos no tienen fondo, sombra ni borde. Mide 48 px o más y no hay desborde a 360 px |
| Recorridos de Edge después del merge y de las correcciones | PASS | Los trece recorridos de abajo, el detalle del pedido y los pagos se volvieron a correr sobre `35337ad`. «Desde un ramo» conserva el sonido del pétalo de #116 con `CatalogRamoCard`. El error del pago queda a 16 px o menos bajo «Guardar pago». Con cambios sin guardar, «Dejar de ofrecer» de la ventana solo apaga «Disponible para ramos nuevos» y conserva lo editado. El pie del pedido mide 1 px de línea, tinta `rgb(46, 74, 99)` y rojo `rgb(155, 44, 44)`, a 20 px del borde |
| Los demás recorridos de Edge | PASS | `test-settings-routes`, `test-quote-preview`, `test-client-relationships`, `test-bouquet-sheet`, `test-list-filters`, `test-special-dates`, `test-excel-import-recovery`, `test-quote-entry` y `test-order-receipt`. Ninguno tiene errores de página |
| «Práctica» en la línea del pedido | PASS | Prueba de componente en `OrdersComponents.test.ts`: el folio va seguido de « · Práctica» y la palabra aparece una sola vez |
| «Olvidé mi clave» en Edge | SKIP | Ningún recorrido abre la pantalla de clave del navegador. La cubren el contrato, que no admite `<Card` en `shell/Root.tsx` y exige su sección sin fondo, y `tsc`. No se cuenta como verificado en Edge |
| 320 × 560 | SKIP salvo Pagos | Solo Pagos tiene captura a 320 × 560 y los recorridos de pagos miden ahí el desborde. Tu cuenta, Pedidos, el detalle, «Desde un ramo» y los avisos quedan sin captura a 320 × 560 |
| `npm run -s debt:check` | PASS | Plan `product-roadmap` en 4/5. Assessment [`house-notices-cards-and-pills`](../../../.project-os/debt/assessments/house-notices-cards-and-pills.json) limpio |
| Galaxy S21 y TalkBack | SKIP | Van en el siguiente lote de APK. No se cuentan como verificados |

## Capturas

Capturas de Edge a 360 × 800 con datos ficticios:
- Ficha del insumo: [salir con cambios](E-037/insumo/insumo-salir-360.png) y [borrar](E-037/insumo/insumo-borrar-360.png).
- [Conversión, salir sin guardar](E-037/conversion/conversion-salir.png).
- [Tu cuenta con cambios fallidos](E-037/pagos/cuenta-cambios-fallidos.png).
- Pagos por revisar: [vista normal](E-037/pagos/pago-ya-anotado.png) y [a 320 × 560](E-037/pagos/pago-ya-anotado-320.png).
- Detalle del pedido: [receta con el pie C](E-037/pedido/receta.png), [aviso de error bajo «Guardar pago»](E-037/pedido/aviso-error.png) y [aviso de éxito](E-037/pedido/aviso-ok.png). La receta y el error se rehicieron después de la ronda del pie y de la revisión.
- [Desde un ramo](E-037/cotizar/desde-un-ramo.png).

Los recorridos las regeneran con estas variables: `MACA_CATALOG_CAPTURE_DIR`, `MACA_ORDER_CONVERSION_CAPTURE_DIR`, `MACA_PAYMENT_CAPTURE_DIR`, `MACA_ORDER_DETAIL_CAPTURE_DIR` y `MACA_EDITOR_CAPTURE_DIR`.

## Autoauditoría del paso 5

| Comprobación | Resultado observado |
|---|---|
| Elementos visibles (máximo 12) | **PASS.** Ninguna pantalla suma elementos. La ventana tiene dos opciones y la copia elevada del control |
| Líneas de ayuda y propósito | Cero líneas nuevas. «Salir sin guardar este pedido» pasa a «Descartar el pedido», que nombra lo que se pierde |
| Momentos dorados | Sin cambio. El dibujo dorado de «Pagos por revisar» sigue como su momento dorado |
| Tarjetas, píldoras, chips y eyebrows | Desaparecen 46 recuadros de aviso, 5 tarjetas y las píldoras, y ya no queda ninguna `Card` ni `Tag` del kit. Quedan superficies con función: la ventana, los campos, los documentos (vista previa y comprobante), la fila elegida de los pagos y la píldora de guardado de la barra (pregunta Q2 de la revisión) |
| Datos repetidos | Ninguno. «Práctica» ya no se repite en una píldora aparte |
| ¿Se arregla con el dato? | No: los textos son correctos y lo que rompe la regla es la forma (paso 0) |
| Prueba en frío | Señal de Gemma 4 12B local sobre las capturas de `282b903`. **PASA** en:<br>- **Tu cuenta:** «guardar … lo pendiente»;<br>- **Pagos por revisar:** «asignar ese dinero» a un pedido;<br>- **Desde un ramo:** «seleccionar un ramo para iniciar la cotización»;<br>- **aviso de error** y **aviso de éxito:** registrar el pago;<br>- **borrar en la ficha del insumo.**<br>**FALLA, aceptado por Ignacio** el 9 de diciembre de 2026, en salir con cambios del insumo y de la conversión: el modelo lee la pantalla de fondo y toma «Seguir editando» o «guardar la venta» por la acción, como C1 en #201.<br>**FALLA** en la receta del pedido, porque tomó «Comprobante del pedido» por la acción. Ignacio pidió la ronda del pie y eligió C (D6).<br>Sobre las capturas nuevas de `35337ad`:<br>- **aviso de error bajo «Guardar pago»: PASA.** Entendió «registrar los pagos» y «guardar el pago».<br>- **receta con el pie C: FALLA, pendiente de Ignacio.** Entendió el propósito («ver el detalle, el historial de pagos y la receta»), pero tomó «Ver el historial completo de los movimientos» por la acción. La captura muestra la receta ya abierta, así que «abrir la receta» no se ve como acción. El primer intento respondió 500 y se repitió.<br>Hay un registro `.frio.json` junto a cada captura que conserva su señal |
| Primer vistazo | Señal sobre las capturas de `282b903`. **PASA** en todas salvo la receta: la acción no se ve antes que lo importante.<br>**FALLA, aceptado por Ignacio** en la receta. Se veía primero el rojo de «Cancelar pedido»; Ignacio eligió C en la ronda del pie el 9 de diciembre de 2026, sabiendo que, si el rojo sigue saliendo primero, la FALLA queda aceptada porque el rojo para cancelar es la regla de la casa. Sobre las capturas nuevas de `35337ad`, **PASA** en las dos. En la receta con el pie C se ve primero el rojo de «Cancelar pedido», luego el azul de las filas y después la receta. Según el arnés, eso no es FALLA, porque la acción no se ve antes que lo importante. En el error, la línea roja del aviso se ve primero |
| Tamaños de texto | Copiados de la casa:<br>- avisos y estados con `type.small` en seminegrita, como el aviso dorado de #201;<br>- la tarjeta del selector con los tamaños de Catálogo B;<br>- las secciones con los de cada pantalla;<br>- la ventana con los de la foto.<br>No se inventaron tamaños |
| Contraste sobre la crema `#F5F1EA` | Tinta `#2E4A63` 8.20:1, rojo `#9B2C2C` 6.68:1, verde salvia `#4F5E45` 6.18:1, dorado oscuro `#755B00` 5.73:1 y gris `#5E6873` 5.04:1. Todos superan 4.5:1 |
| Objetivos de 48 px | **PASS** en Edge: las filas de las ventanas, la tarjeta del selector, «Ver el pedido» y «Entendido» miden 48 px o más |

## Revisión adversarial

La hizo el 9 de diciembre de 2026 un revisor de Claude con contexto limpio y en solo lectura, sobre `8651a07`, con sus dos mitades, código y diseño. Codex, kimi y big-pickle no tenían cuota ese día; la revisión de OpenCode de la noche anterior se quedó colgada sin resultado. Resultado: 0 Blockers, 2 Majors, 10 Minors y 4 Questions.

| ID | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| M1 | Major | Sin su recuadro, «No pude anotar ese pago.» quedaba 150 px bajo «Guardar pago», pegado a los datos de la entrega | **Corregido** (D7): va justo bajo «Guardar pago» o «Confirmar anulación». Edge exige 16 px o menos y la captura se rehízo |
| M2 | Major | Cuatro FALLA de las señales sin decisión de Ignacio | **Cerrado.** Ignacio aceptó las dos ventanas el 9 de diciembre de 2026 y pidió una ronda del pie de la receta, donde eligió C (D6) |
| m1 | Minor | El contrato no atrapaba un aviso o un estado con caja si el estilo tenía otro nombre | **Corregido:** el aviso es un solo `View` sin estilo y el estado un solo `Text`; cuatro mutaciones nuevas |
| m2 | Minor | Mocks viejos (`RamoCard`, `Tag`, `recipeCard`) en `OrdersComponents.test.ts` | **Corregido** |
| m3 | Minor | Conteos y recorridos de antes del merge | **Corregido:** Vitest y los recorridos se volvieron a correr y las cifras están al día |
| m4 | Minor | «La única superficie de papel es la ventana» no era cierto | **Corregido** en la autoauditoría |
| m5 | Minor | Ninguna captura muestra avisos seguidos | **Abierto.** Queda anotado en los riesgos de `design.md`; no se cambió el espaciado sin ver el caso |
| m6 | Minor | «Pago anotado.» en salvia casi no se distingue del gris (1.23:1 entre sí) | **Pregunta para Ignacio** en el PR. Hoy lo acompañan la vibración y el sonido de #116 |
| m7 | Minor | «Desde un ramo» seguía en dos columnas con texto grande | **Corregido:** usa `catalogColumns`, como Catálogo B |
| m8 | Minor | «Dejar de ofrecer» de la nota en el lugar salía de la ficha sin guardar | **Corregido:** usa `stopOffering`, que con cambios solo apaga el interruptor |
| m9 | Minor | A `ListItem`, que nada monta, le queda la caja blanca | **Pregunta para Ignacio** en el PR, junto con retirar `QuoteList`, `ListItem` y `OrderStatus` |
| m10 | Minor | Faltaban la prueba de «Dejar de ofrecer» con cambios, capturas a 320 × 560 y la spec decía «No se ofrece» en el selector | **Corregido** en la prueba y en la spec. Las capturas a 320 × 560 quedan SKIP salvo Pagos |
| Q1 | Question | El protocolo 08 falla el primer vistazo también si lo importante no sale entre las tres zonas; el arnés solo cuando la acción va antes | **Contradicción reportada** a Ignacio en el PR, sin resolverla aquí |
| Q2 | Question | ¿La píldora de guardado de la barra entra en la regla de hegemonía? | Pregunta para Ignacio en el PR |
| Q3 | Question | ¿Vio Ignacio «Descartar el pedido» y la opción «Dejar de ofrecer» de la ventana? | Pregunta para Ignacio en el PR, con las capturas |
| Q4 | Question | ¿Basta «Práctica» en gris al final de la línea? | Pregunta para Ignacio en el PR |
