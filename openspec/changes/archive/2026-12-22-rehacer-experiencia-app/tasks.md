## F0 Motor

- [x] 0.1 Incluir atrasados al principio de Hoy hasta entrega o cancelación. Probar medianoche, mostrador, búsqueda y orden en `agenda.test.ts`.
- [x] 0.2 Derivar Por cobrar del saldo por pedido. Probar pagos, anulaciones, entrega, cancelación y crédito en `agenda.test.ts`.
- [x] 0.3 Conservar el anticipo enviado al sumar envío o cambiar la regla. Probar 0 %, 50 %, 100 % y pago total en `orderReserveView.test.ts` y `OrderWizard.save.test.ts`.
- [x] 0.4 Exigir forma explícita si hubo pago, guardar su fecha efectiva y permitir apartar sin pago. Probar rechazo, captura anterior y reapertura en `order/repository.test.ts` y reserva sin efectivo preseleccionado en `OrderWizard.save.test.ts`.
- [x] 0.5 Avisar sin bloquear por debajo de 48 horas. Probar el límite y la hora de la tienda en `agenda.test.ts`.
- [x] 0.6 Guardar la clienta escrita sin atribuirle WhatsApp. Comprobar teléfono, canal explícito y duplicados en `quote/repository.test.ts`.

### Evidencia de F0 · 15 de diciembre de 2026

- PASS en Vitest de app (1,820 pruebas), shared (337) y flujos (9), con `--configLoader runner --pool threads --no-cache` por las restricciones de escritura y procesos del worktree. PASS en `npm run typecheck` de ambos paquetes y en `npx openspec validate rehacer-experiencia-app --strict`.
- El montaje de la agenda y de la reserva comprueba el orden y la fecha de los atrasados, la elección expresa de forma y el saldo tras añadir envío. La reapertura con IndexedDB de prueba conserva fecha y forma o la ausencia de movimiento. La elección de día de pago en la nueva reserva corresponde a F3 y el enlace del botón «Listo» a F2.
- FAIL local en el gate de propuesta por falta de acceso a GitHub desde gh. FAIL en `npm run project-os:check` por la conexión de `node_modules` al directorio externo del repositorio principal (`TOOLCHAIN_PATH_UNSAFE`). La comprobación de deuda pasó. Sin evidencia de CI ni de teléfono en F0.

## F1 Base

- [x] 1.1 Montar Hoy, Pedidos, Catálogo y Clientas con Ajustes en el icono, pila, hojas, gesto de regreso y posición por pestaña.
- **Sin hacer, cancelada al cerrar (21 dic).** 1.2 Unificar tipografía, fotos, color, radios, botones, campos y transiciones con movimiento reducido según P-55. Medir mínimos de 08, teclado, lector y texto al 200 %. **Motivo:** Parcial: la letra, los colores, los radios y los controles salen de un solo sistema (`product/app/src/ui/system/tokens.ts`). No se midieron lector, teclado ni texto al 200 % en el teléfono.
- [x] 1.3 Compartir calendario mensual, carga por día, días sin envío y selector Hoy, Ayer u Otro día. Verificar fecha local y cambio de mes.

### Evidencia de F1 · 15 de diciembre de 2026

- PR #418 con CI en verde. PASS en Vitest de app, `tsc --noEmit` y exportaciones web y Android. Recorrido en Edge a 390 y 1280 con el taller ficticio, sin errores de consola. Pruebas en `today.test.ts`, `calendar.test.ts`, `settingsRoutes.test.ts` y `motion.test.ts`.
- 1.2, entrada y carga de Excel (16 dic): bienvenida, «Entra con tu cuenta», clave, candado, «Cargar desde Excel» y el aviso de volver a leer usan ya el sistema. Queda en el estilo anterior «Pagos por revisar», que espera a F4.
- 1.2 sigue abierta: tipografía, color, piezas y texto al 200 % están hechos y medidos en Edge; falta el lector de pantalla y el teclado en un teléfono.

## F2 Cotizar → enviar

- [x] 2.1 Pasos 1 y 2. En Hoy mostrar atrasados, entregas, mañana y respuestas pendientes. Abrir «Nueva cotización» también desde Pedidos. Buscar ramo, filtrar por presupuesto o empezar de cero.
- [x] 2.2 Paso 3. Ajustar receta y precio en hoja. Reservar costo y ganancia para la hoja y dar a la foto la transición disponible.
- [x] 2.3 Paso 4. Buscar o crear con nombre y teléfono. Al pulsar «Listo», guardar y vincular lo escrito antes de cerrar. Conservarlo si falla. Ofrecer Después y hasta tres fotos privadas. El envío se pide al apartar (3.2), por decisión del 15 de diciembre.
- [x] 2.4 Paso 5. Revisar la tarjeta real, compartir imagen y texto sin datos internos y volver a la respuesta pendiente.
- [x] 2.5 Permitir cerrar Precio, continuar, guardar y enviar con descuento y sin motivo. Conservar el motivo si se escribe. Comprobar app, diccionario y sincronización del Worker.

### Evidencia de F2 · 15 de diciembre de 2026

- PR #419. PASS en Vitest de app (1,799), `tsc --noEmit`, flujos y exportaciones web y Android. Pruebas nuevas en `PickBouquetScreen.test.ts`, `ClientStep.test.ts` y `quotePhotos.test.ts`.
- Recorrido en Edge con el taller ficticio a 390 y 1280, y a 360 con botones agrandados y opciones apiladas, sin errores de consola. El resto del texto no llegó al 200 %. Casos: presupuesto, desde cero, clienta nueva, «Después», fotos, motivo del precio, otra versión y «No la mandé».
- Sin probar en teléfono: la cámara, la hoja de compartir del sistema y la vibración.
- Revisión de código del PR #419: un borrador por presupuesto nunca se reabre para otra clienta, «Cambiar clienta o fotos» en la tarjeta, un presupuesto ilegible no deja elegir ramo, las fotos se unen con las del otro teléfono, la venta en tienda cierra su borrador, el pedido enseña las fotos y «Nueva clienta» conserva lo escrito. Pruebas en `budgetDrafts.test.ts`, `quotePhotos.test.ts`, `PickBouquetScreen.test.ts`, `ClientStep.test.ts` y `OrdersComponents.test.ts`.

#### Revisión visual del motivo opcional

Elegido por Ignacio en P-55. Edge con taller ficticio, antes y después a 360 × 800 al 100 % y al 200 % simulado mediante la utilidad `large-text.mjs`. Capturas locales en `RedTeam-MACA/rehacer/motivo-opcional/`.

| Pregunta | Evidencia |
| --- | --- |
| Huecos y cercanía | La fila queda debajo del precio y la pérdida. Se retira la causa de bloqueo del pie. |
| Alcance del patrón | La hoja conserva el campo, las opciones y «Listo» en su pie. |
| Significado de los símbolos | La marca de selección conserva su significado. La etiqueta visible explicita que el motivo es opcional. |
| Familia visual | Se conservan las piezas y los colores del sistema. |

La etiqueta pasó de 13 a 26 px al 200 % simulado y cupo en dos líneas dentro de los 320 px de contenido. «Listo» conserva altura táctil de al menos 48 px. En ambos tamaños, «Listo» y «Continuar» llevaron a marcar la cotización como enviada con el motivo vacío. Falta la comprobación nativa de F2.

El validador conserva el campo y el formato. Desplegar el Worker antes de distribuir el APK, y actualizar ambos teléfonos antes de usar descuentos sin motivo: un APK anterior todavía exige el motivo para registrar respuestas a esas cotizaciones. La prueba de integración del Worker confirma escritura y lectura. Complementarla con un recorrido en el entorno desplegado antes de distribuir el APK.

## F3 Apartar

- [x] 3.1 Pasos 6 y 7. Pasar de «Ya aceptó» al calendario. Mostrar carga, restricciones y aviso de 48 horas que deja seguir.
- [x] 3.2 Paso 8. Elegir recogida o domicilio. Para envío pedir turno, calle, referencias, destinatario y mensaje.
- [x] 3.3 Paso 9. Preguntar si recibió el anticipo prometido. Con «Todavía no» guardar sin pago. Si llegó, elegir forma y fecha sin escribir. Comprobar total y saldo con envío.
- [x] 3.4 Paso 10. Confirmar día y turno, ofrecer «Mandar comprobante» y comprobar que el pedido aparece en su día.
- **Sin hacer, cancelada al cerrar (21 dic).** 3.5 Recorrer los pasos 1 a 10 en teléfono con Ignacio y, si es posible, una florista. Corregir las dudas en los tres encargos de la auditoría antes de extender el estilo. **Motivo:** Ese recorrido no se hizo. Lo sustituye la prueba de las floristas con la v1.18 (D-066, #66).

### Evidencia de F3 · 15 de diciembre de 2026

- PASS en Vitest de app, `tsc --noEmit`, flujos, mapa de criterios y exportaciones web y Android. Pruebas en `ReserveSteps.test.ts` (los tres pasos montados y lo que llega a guardar) y `orderReserveView.test.ts`.
- Recorrido en Edge con el taller ficticio a 390 y 1280, y a 360 con botones agrandados y opciones apiladas, sin errores de consola. El resto del texto no llegó al 200 %. Casos: aviso de 48 horas, día sin envíos, recoge en tienda con hora, a domicilio, «Todavía no», anticipo recibido ayer, comprobante y regreso.
- Se conserva «Deshacer» al marcar «Ya aceptó», porque el motor no permite regresar una cotización aceptada. El siguiente toque, «Apartar pedido», abre el calendario.
- 3.5 sigue abierta: falta el recorrido en un teléfono con Ignacio. Tras «Ya aceptó», la cotización ya dice «Falta elegir el día de entrega.» sobre «Apartar pedido».

## F4 Entregar y cobrar

- [x] 4.1 Paso 11. Desde Hoy abrir dirección, mapa, receta y saldo. Avanzar de Apartado a Armando, Listo y Entregado con salida opcional para envío.
- [x] 4.2 Paso 12. Cobrar ahí mismo, permitir anular y registrar recepción opcional. Ofrecer avisar a la clienta y verificar Por cobrar tras entregar.

### Evidencia de F4

- [#428](https://github.com/IgnacioBarEsp/maca-cotizador/pull/428) fusionado en main con CI 12/12. La comprobación en el teléfono sigue en 6.4.

- Revisión de diseño P-55 en Edge, taller ficticio a 390 × 844 y 360 × 800: pedido, acción fija con «Deshacer» visible al desplazar, historial completo y hoja de pago. Capturas en `RedTeam-MACA/rehacer/f4-diseno/`.
- Casos de etapas, cobro con entrega, recepción opcional, saldo concurrente y «Por cobrar» en `stage.test.ts`, `advance.test.ts`, `DeliverScreen.test.ts` y `today.test.ts`. `OrdersComponents.test.ts` comprueba el mapa, la receta, las fotos privadas y el historial.
- PASS en `advance.test.ts`: al fallar la escritura de salida o de entrega después del cobro, se conserva el pago. Tras releer, se confirma la entrega sin duplicarlo. Un nombre inválido se rechaza antes de escribir. El recorrido físico con escala de texto efectiva sigue pendiente.

## F5 Resto de la app

- [x] 5.1 Reunir por entregar, cotizaciones, entregados, Por cobrar, buscador y calendario en Pedidos. Probar vencidos y búsquedas vacías. Evidencia: `product/app/src/ui/ordersMounted.test.ts` y recorrido con el taller ficticio a 390 y 360.
- [x] 5.2 Adaptar Catálogo, guardar al salir de un insumo y conservar el aviso de cambio de precio. Adaptar Clientas con llamada, mensaje e historial y trasladar Ajustes al icono.
  - [x] Catálogo: cuadrícula con buscador, fichas propias del ramo y del insumo, hojas para editar y «Guardar» al salir.
  - [x] Clientas: lista con buscador, ficha con «Llamar» y «Escribir», sus pedidos, y sus datos en una pantalla propia. El jardín del Club Florece queda en un renglón.
  - [x] Ajustes: un renglón por tema en el engrane, precios con los nombres de las floristas en su hoja, y Envíos, Avisos, Cuenta, Guardado y Ayuda con el sistema nuevo.
- [x] 5.3 Retirar resultados de temporada y modo Mostrador. Reducir fechas especiales a un interruptor y el jardín del Club Florece a una línea. Ocultar tecnicismos y motivos obligatorios a la vista.
  - [x] Resultados de temporada solo en Ajustes; fechas fuertes en un interruptor; Club Florece en un renglón; sin textos técnicos en Ajustes.
  - [x] Modo Mostrador: salió con F2 (#419). El motivo solo se pide dentro de «Cambiar precio» cuando el precio baja del más barato; esa regla es del motor y sigue igual.

- [x] 5.4 Adaptar «Pagos por revisar» a P-55 dentro de Pedidos. Conservar fecha, selección, confirmación, descarga, avisos, protecciones y fallo de registro. Probar en Edge y con los casos de conciliación.

### Revisión visual de Pagos por revisar

Elegido por delegación **P-55, A-R2**. Se compararon A, revisión en la fila, y B, pantalla y hoja. La crítica independiente encontró un fallo Mayor de legibilidad en la hoja B al 200 %. A-R2 muestra fecha y pedidos juntos, con confirmación junto al importe y al pedido elegido.

| Pregunta | Evidencia |
| --- | --- |
| Cercanía | Importe, fecha, pedido y confirmación están en la expansión. Un fallo deja el contexto a la vista con Reintentar. |
| Alcance | Acción dentro de Pedidos y avisos sin tarjeta. Las acciones de colisión se limitan a Actualizar y Entendido. |
| Símbolo | La palomita significa pedido elegido. El chevron abre o cierra la revisión. |
| Familia visual | Serifa en sección, números tabulares, separadores y colores de P-55. Tinta en la nota de similitud. |

Edge, datos ficticios, 360 × 800, 100 y 200 %. Ocho capturas de A-R2 sin desborde horizontal, mínimo de 48 px y sin excepciones de JavaScript. La prueba confirmó que cambiar de pedido desmarca la confirmación, el fallo conserva la revisión y la colisión no ofrece reasignación. Capturas locales en `RedTeam-MACA/rehacer/pagos-por-revisar/` con prefijo `A-R2-`.

Edge en la app a 360 × 800 confirmó los estados visible, canónico y en colisión, todas las acciones de al menos 48 px, y que un pago con fecha futura requiere un día explícito. Cambiar el día o el pedido desmarca la confirmación. Las acciones de la revisión quedan una debajo de la otra y sus rótulos caben al 200 %. La prueba `test-payment-recovery.mjs` pasó con el importe y pedido canónicos y con el anticipo de un pedido rechazado. La revisión adversarial de DeepSeek Flash en contexto limpio no encontró Blocker ni Major. Lector y teclado en el teléfono siguen en 6.4.

## F6 Venta en tienda y cierre

- [x] 6.1 Adaptar la venta desde «+» en Pedidos. Probar pago, entrega, recuperación y reversión. Revisar los recorridos restantes.
- **Sin hacer, cancelada al cerrar (21 dic).** 6.2 Completar sin ayuda ramo conocido, presupuesto y foto. Verificar todos los pendientes visibles, fechas sin escribir y controles comunes. Actualizar mapa, cobertura y guías. **Motivo:** No se hizo sin ayuda. Lo sustituye la misma prueba con la v1.18. El mapa de flujos está al día (`product/app/src/flows/registry.ts`).
- **Sin hacer, cancelada al cerrar (21 dic).** 6.3 Repetir `npm run sdd:ready:propose -- --issue 416` y verificar Project. Registrar evidencia de documentación, drift y superficies en readiness. Añadir los deltas de cada flujo antes de aplicarlo. **Motivo:** La puerta de propuesta no se repitió. Los deltas quedaron escritos y se sincronizan en este cierre.
- **Sin hacer, cancelada al cerrar (21 dic).** 6.4 Por PR ejecutar Vitest y typecheck de app y shared, flujos, OpenSpec estricto, project-os y CI. Revisar cada flujo completo una vez en teléfono con 6 a 8 capturas ficticias, accesibilidad, carga, vacío, error y sin conexión. **Motivo:** Parcial: cada PR pasó su CI. El recorrido de cada flujo en el teléfono con capturas no se registró.
- **Sin hacer, cancelada al cerrar (21 dic).** 6.5 Revisión adversarial de código y diseño por flujo, sin Blocker ni Major abiertos. Verificar rollback, ejecutar `npm run sdd:ready:archive -- --change rehacer-experiencia-app --run-local`, resolver fallos y archivar con OpenSpec local. Fusionar con CI verde y cerrar #416. **Motivo:** Parcial: el PR #425 registra una revisión sin Blocker ni Major y el #419 corrigió los hallazgos de la suya; no hay un cierre por cada flujo. La puerta de archivo no pasa. #416 ya está cerrado.

## Cierre administrativo (21 de diciembre de 2026)

Los 36 requisitos que agrega o cambia se compararon con el código. Entran, y cinco con el texto corregido: precios de
referencia, alta de clienta, avisos y salidas, fechas especiales (con el retiro del «Día de la Mujer», que venía de
`fold-special-dates-drop-womens-day`) y arranque de la web; en la conversión del pedido cambia el nombre de una pantalla.
Se retiran los dos requisitos que el change quitaba. Rigen la app sin las banderas del taller web; la web publicada sigue
la v1.18 (D-064).

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
