# E-036 — Confirmaciones de la casa y filas en lugar de cajas blancas (#201)

- Fecha: 8 de diciembre de 2026.
- Issue: [#201](https://github.com/IgnacioBarEsp/maca-cotizador/issues/201).
- Change OpenSpec: [2026-12-08-house-confirmations-and-rows](../../../openspec/changes/archive/2026-12-08-house-confirmations-and-rows/proposal.md).
- Diseño aprobado: «1. C · 2. C · 3. B», que Ignacio eligió en la ronda 1 el 8 de diciembre de 2026 ([comentario en #201](https://github.com/IgnacioBarEsp/maca-cotizador/issues/201#issuecomment-7526213340)). En esa ronda, la FALLA de la prueba en frío de C1 quedó aceptada por Ignacio, igual que los divisores en grupos de 2 o 3 filas. En la ronda 2, para «Tu cuenta y este teléfono», eligió la alternativa A: sin tarjeta y con contorno de tinta (chat del 8 de diciembre de 2026).
- Datos: los fixtures ficticios de los recorridos y las fotos demo versionadas de `landing/assets/fotos/`.

## Modelo mental y alcance

Paso 0: no se arregla con un dato ni con un nombre. Los textos son correctos; lo que rompe la regla de hegemonía es la forma de caja.

Modelo mental de la florista (fuente: ronda 1 de #201 y D-10 de #120, la ventana de la foto):
- una pregunta del momento («¿salgo sin guardar?», «¿borro este ramo?») se contesta junto a lo que se tocó;
- las acciones de Ajustes y de Pedidos se leen como renglones;
- un aviso se lee como una nota, no como un botón.

| Pieza | Antes | Ahora |
|---|---|---|
| Ficha del ramo, salir con cambios | Barra con recuadro dorado, «Seguir editando» y la caja roja «Salir sin guardar» | La ventana de la casa nace de «‹ Catálogo» con «Descartar cambios» en rojo y «Seguir editando» |
| Ficha del ramo, borrar | Caja roja «Borrar este ramo» y tres cajas: «Sí, borrar», «Dejar de ofrecerlo» y «No» | «Borrar este ramo» en texto rojo; la ventana nace de él hacia arriba con «Sí, borrar «nombre»» y «Dejar de ofrecerlo» |
| «Quitar» en la línea de receta | Caja roja | Texto rojo, como «Borrar este ramo» |
| 17 `Button` secondary y 4 danger fuera de la ficha | Papel con borde gris o rojo | Filas de 48 px con línea arriba, en tinta, rojo o azul; cada grupo cierra con línea abajo |
| 20 `Notice` warn | Recuadro dorado claro con esquinas | Línea de texto en dorado oscuro, sin fondo |
| Tu cuenta y este teléfono, sección «Tu cuenta» (ronda 2) | Tarjeta blanca y «Entrar con mi cuenta» relleno de tinta | Sobre el crema, sin tarjeta, y «Entrar con mi cuenta» como contorno de tinta sin relleno, la variante `outline` del kit (P3: es la única acción de la pantalla) |

La variante `danger` de `Button` desaparece del kit. Quedan fuera los `Notice` info y error, las demás `Card`, las `Tag`, el contorno de la vista previa y la salida de la ficha del insumo (#120).

## Decisiones para Ignacio

Se le preguntan en el PR; ninguna cambia lo que eligió:
1. ¿Llevamos la ventana de la casa a la ficha del insumo y a la salida de la conversión a pedido? Así, salir con cambios y borrar serían iguales en toda la app. Hoy la ficha del insumo usa el texto de #120, y la conversión a pedido usa filas (B), porque queda fuera de Catálogo.
2. ¿Hacemos otra ronda para los `Notice` info y error y las `Card` que quedan? Son las de cambios fallidos y diferencias en Tu cuenta, la de los pagos por revisar y la de «Olvidé mi clave». Siguen como recuadros.

## Validaciones

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `npm run -s openspec:validate` | PASS | 19 elementos válidos en modo estricto, con el change abierto |
| App Vitest (`--pool=threads`) y Node | PASS | 51 archivos y 537 pruebas de Vitest; 9 pruebas de Node de la app y 17 del arnés de diseño |
| App `npx tsc --noEmit -p .` | PASS | Sin errores |
| Contrato de diseño | PASS | `designContract.test.ts` recorre con el AST todas las pantallas de `ui/` y `shell/` y exige:<br>- cero `Button` secondary o danger, y ninguna variante calculada, salvo el contorno transparente de la vista previa;<br>- ninguna variante `danger` en el kit;<br>- el aviso warn sin fondo, borde ni relleno;<br>- filas de 48 px con línea arriba, sin fondo ni esquinas, y grupos que cierran con línea abajo;<br>- la ventana anclada con `measureInWindow`, que se cierra con atrás, Escape o el velo, crece desde el control y no usa `Button`, `Card` ni `Notice`;<br>- las dos confirmaciones de la ficha en la ventana, y «Borrar este ramo» y «Quitar» en texto rojo;<br>- la sección «Tu cuenta» sin tarjeta y «Entrar con mi cuenta» como contorno de tinta transparente.<br>Dieciocho mutaciones negativas lo comprueban |
| Recorrido de la ficha del ramo en Edge (`test-bouquet-sheet.mjs`) | PASS | En 360 × 800:<br>- «Borrar este ramo» se dibuja en rojo (`rgb(155, 44, 44)`);<br>- la ventana de borrar abre arriba del control, con dos filas de 48 px o más;<br>- Escape la cierra y devuelve el foco a «Borrar este ramo»;<br>- tocar fuera la cierra sin borrar.<br>Al salir con cambios, la ventana abre bajo «‹ Catálogo» y alineada con él. Escape, tocar fuera y «Seguir editando» no descartan, y el foco vuelve a «Regresar a Catálogo». «Descartar cambios», tras cambiar de pestaña, lleva a Pedidos. En 320 × 560 la ventana cabe completa y no hay desborde horizontal |
| Recorridos de Catálogo, fechas especiales, detalle del pedido, pagos, Ajustes, conversión a pedido y carga desde Excel | PASS | `test-catalog-tabs`, `test-special-dates`, `test-order-detail`, `test-payment-recovery`, `test-settings-routes`, `test-order-conversion` y `test-excel-import-recovery`. «Confirmar cancelación» y «Anotar en el pedido elegido» miden 48 px o más y conservan su estado deshabilitado. En Tu cuenta, «Entrar con mi cuenta» no tiene relleno, su borde es de tinta, mide 56 px y ningún contenedor suyo es de papel |
| `npm run -s debt:check` | PASS | Plan `product-roadmap` en 4/5. Ver la nota de deuda |
| Galaxy S21 y TalkBack | SKIP | Van en el siguiente lote de APK. No se cuentan como verificados |

## Nota de deuda

#201 cumple la recuperación de la excepción `debt-a16598c0c5c8` (D-10 de #120), pero el registro la deja como excepción aceptada hasta el 2027-03-08. Al resolverla con `debt capture`, `debt check` pasa a FAIL. El motivo es que vuelve a aplicar el assessment `catalog-tabs-grid-saneamiento`, que la declaró como excepción, y el constructor lanza «no admite excepción» sobre un item resuelto. El assessment histórico no se edita y el constructor no es de este repositorio, así que se reporta como defecto del constructor y se deja anotado en [`house-confirmations-and-rows.json`](../../../.project-os/debt/assessments/house-confirmations-and-rows.json).

## Capturas

Las capturas son de Edge con datos ficticios:
- Ficha del ramo: [salir con cambios](E-036/ficha-salir.png), [borrar](E-036/ficha-borrar.png) y [borrar en 320 × 560](E-036/ficha-borrar-320.png).
- [Cancelación del pedido](E-036/pedido/cancelacion.png).
- Pagos por revisar: [ya anotado](E-036/pagos/pago-ya-anotado.png), [pendiente](E-036/pagos/pago-pendiente.png) y [ya anotado en 320 px](E-036/pagos/pago-ya-anotado-320.png).
- [Tu cuenta y este teléfono](E-036/ajustes/edge-201-cuenta.png).

Los recorridos las regeneran con `MACA_BOUQUET_CAPTURE_DIR`, `MACA_ORDER_DETAIL_CAPTURE_DIR`, `MACA_PAYMENT_CAPTURE_DIR` y `MACA_PRICE_CAPTURE_DIR`.

## Autoauditoría del paso 5

| Comprobación | Resultado observado |
|---|---|
| Elementos visibles (máximo 12) | **PASS**. La ventana tiene dos opciones y la copia elevada del control que la abrió. La cancelación muestra título, pregunta, tres acuerdos, la nota y dos filas. No cambia el número de elementos de ninguna pantalla |
| Líneas de ayuda y propósito | Cero líneas nuevas. «Salir sin guardar» pasa a «Descartar cambios», que nombra lo que se pierde. Ninguna ventana tiene título: la pregunta va como nombre accesible |
| Momentos dorados | Sin cambio. La ventana no tiene dorado. El aviso warn ya era dorado y sigue igual, pero como línea en lugar de recuadro |
| Tarjetas blancas, píldoras, chips y eyebrows | Desaparecen 21 cajas de `Button`, el recuadro del aviso warn y la tarjeta de «Tu cuenta». La única superficie de papel es la ventana, porque es el patrón de la foto (#120). Las demás `Card`, las `Tag` y los `Notice` info y error quedan fuera de este cambio y son pregunta para Ignacio |
| Datos repetidos | Ninguno. La copia elevada repite el control que la florista tocó, como la cámara de la foto |
| ¿Se arregla con el dato? | No: los textos son correctos y lo que rompe la regla es la forma de caja (paso 0) |
| Prueba en frío | Señal, Gemma 4 12B local.<br>- Borrar: **PASA** («editar o eliminar un ramo del catálogo»; acción: confirmar la eliminación).<br>- Cancelación: **PASA** («cancelar un pedido … y elegir qué tipo de acuerdo se hizo»).<br>- Tu cuenta con A, en Edge: **PASA** («iniciar sesión … y sincronizar mis datos con mi cuenta personal»).<br>- Salir con cambios: **FALLA**. El modelo lee la ficha de fondo como configuración de tamaños y toma «Seguir editando» por la acción. Es la misma FALLA que C1 tuvo en la ronda 1, aceptada por Ignacio al elegir C según el protocolo 08.<br>Registros: [salir](E-036/ficha-salir.png.frio.json), [borrar](E-036/ficha-borrar.png.frio.json), [cancelación](E-036/pedido/cancelacion.png.frio.json) y [Tu cuenta](E-036/ajustes/edge-201-cuenta.png.frio.json) |
| Primer vistazo | Señal.<br>- Salir, borrar y cancelación: **PASA**. En las dos ventanas se ve primero la ventana; en la cancelación, la fila roja y luego el acuerdo.<br>- Tu cuenta antes de la ronda 2: **FALLA**. Se veía primero el botón relleno «Entrar con mi cuenta». Ignacio no la aceptó y pidió corregirla, y de ahí salió la ronda 2.<br>- Tu cuenta con A, en Edge: **FALLA**, aceptada por Ignacio el 8 de diciembre de 2026 («Sí, la acepto»). El modelo ve título → los dos campos → el contorno. La acción ya no se ve antes que lo importante, pero el aviso dorado no queda entre las tres primeras zonas. Con el mismo diseño, la captura del prototipo dio **PASA**: el modelo cambia de respuesta entre corridas |
| Tamaños de texto | Se copian de la ventana de la foto (#120): filas de 48 px en serif 16.5 y papel de 264 px. Las filas usan `type.strong` y el texto rojo usa `type.button` a 15 px, como «Quitar» en la ficha del insumo. El aviso warn usa `type.small` en seminegrita. No se inventaron tamaños |
| Contraste | Sobre crema y papel: dorado oscuro `#755B00` 5.7:1 y 6.4:1, rojo `#9B2C2C` 6.7:1 y 7.4:1, azul `#4A6D8C` 4.8:1 y 5.4:1, tinta `#2E4A63` 8.2:1 y 9.1:1. Todos superan 4.5:1 |
| Objetivos de 48 px | **PASS** en Edge: las filas de la ventana, «Borrar este ramo», «Confirmar cancelación» y «Anotar en el pedido elegido» miden 48 px o más. Las filas y `TextAction` tienen un mínimo de 48 px en el kit, y el contrato lo exige |

## Revisión adversarial

Revisión independiente con OpenCode `big-pickle` de las dos mitades, código y diseño, sin abrir imágenes ni carpetas privadas. El revisor volvió a correr `tsc` y cinco archivos de Vitest (132 pruebas, PASS). Resultado: 0 Blockers, 0 Majors, 3 Minors y 1 pregunta. Según la revisión, lo implementado coincide con D1–D7 y no agrega decisiones visuales fuera de lo que eligió Ignacio.

| Id | Clase | Hallazgo | Resolución |
|---|---|---|---|
| H1 | Minor | `ConfirmWindow` se cierra con el velo o con Escape aunque esté `disabled`; una acción en curso podría quedar con la ventana cerrada | **Descartado.** Cada opción cierra la ventana antes de ejecutar su acción (`onClose(); choice.onPress()`), así que la ventana nunca queda abierta mientras se guarda o se borra. Cerrarla no cancela ni dispara nada, y las filas de borrar están deshabilitadas mientras `saving` |
| H2 | Minor | El `onClose` de la ficha devuelve el foco antes de navegar con «Descartar cambios», y al cerrar con atrás `leaveTo` queda con un valor viejo | **Descartado.** `onClose` corre antes que la opción, así que limpiar `leaveTo` ahí rompería «Descartar cambios». Cada opción lo limpia (`RamoScreen.tsx:520-526`) y cada apertura lo vuelve a fijar. El foco devuelto antes de salir de la ficha no tiene efecto, porque la pantalla se desmonta; el recorrido de Edge pasa por las dos salidas |
| H3 | Pregunta | La ventana pone el foco dentro, pero ¿atrapa el Tab? | **Respondida.** El `Modal` de react-native-web envuelve su contenido en `ModalFocusTrap`, que mantiene el Tab dentro de la ventana. `PhotoPicker` usa el mismo `Modal` |
| H4 | Minor | El contrato depende de cadenas exactas en la ficha y el kit | **Descartado.** La regla general ya es estructural: `boxedButtons` recorre con el AST de TypeScript cada `Button` de todas las pantallas y rechaza secondary, danger y las variantes calculadas. Las cadenas exactas solo fijan las dos confirmaciones elegidas en la ficha, y las quince mutaciones prueban que cada regla falla cuando debe |

## Ronda 2: Tu cuenta y este teléfono

Ignacio no aceptó que Tu cuenta no pasara el primer vistazo («No, corrígela»), así que se hizo una ronda solo para esa sección, según el protocolo 08.
- **Paso 0:** no se arregla con un dato. Los textos están bien; fallan el peso del botón relleno y la tarjeta blanca, que además rompen P3 y la regla de hegemonía.
- **Modelo mental:** la florista abre la pantalla para saber si lo que guarda queda solo en su teléfono o también en la cuenta que comparte con su socia, y entra una sola vez con el correo y la contraseña que le da Ignacio. Fuentes: el texto con sesión («Lo que guardes aquí también lo ve tu socia»), E-032 y la regla de hegemonía.
- **Alternativas** (prototipo privado en `docs/residencia/private/auditoria-pantallas/cajas-blancas-201/`, con datos ficticios):
  - **A · Contorno**, lo más simple de la casa: sin tarjeta, y el botón pasa a contorno de tinta.
  - **B · Texto:** etiquetas de Ajustes y la acción en texto azul a la derecha.
  - **C · Fila que abre en el lugar.**
- **Señales sobre las capturas del prototipo a 360 × 800:**
  - prueba en frío: **PASA** en hoy, A, B y C;
  - primer vistazo: **PASA** en A, B y C. El diseño de hoy no pasa (título → botón relleno → tarjeta), igual que en Edge.
- **Elección:** Ignacio eligió **A** al ver el prototipo, el 8 de diciembre de 2026.
- **Señal en Edge:** con A programada, la prueba en frío **PASA** y la FALLA del primer vistazo quedó aceptada por Ignacio («Sí, la acepto», 8 de diciembre de 2026).
- **Crítica externa:** SKIP. Ignacio eligió antes de pedirla y el cambio es de una sola sección. No se cuenta como hecha.
