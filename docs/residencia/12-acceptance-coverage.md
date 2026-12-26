# Cobertura de los criterios de aceptación

**766 de 1798 escenarios con cobertura** y 125 con cobertura parcial en las 24 specs activas (25 de diciembre de 2026). El inventario inicial de `d5608366` se actualiza con las altas de escenarios de las specs activas. Cada fila de los [escenarios activos](#escenarios-de-las-specs-activas) identifica el requisito y el escenario WHEN/THEN, más una prueba de Vitest, un resultado registrado en Edge o una comprobación manual. «sin cobertura» indica que este corte carece de evidencia vinculada para el escenario. Las referencias registran evidencia previa o código de prueba existente y su inclusión no implica una ejecución nueva.

Para actualizar el mapa, cambia la fila del escenario y su evidencia al mismo tiempo que la spec o la prueba. Cita Vitest con la ruta y el título (antepón `Parcial: ` cuando la prueba cubre solo una parte del escenario; no cuenta como cobertura), o Edge y Manual con la ruta del expediente y un fragmento que permita ubicar el resultado. Ejecuta `npm run acceptance:map:check` desde la raíz. El [CI](../../.github/workflows/product.yml) comprueba el inventario, las referencias y los conteos.

## Criterios por módulo de #36

Las tablas que siguen conservan el cruce del WIP con los [62 criterios por módulo](11-acceptance-criteria.md). Sus estados y totales se leen por separado del inventario de OpenSpec. Los hallazgos de ese corte se conservan como antecedente y se actualizan cuando hay evidencia comprobable en `main`.

## Estados

| Estado | Significado |
|---|---|
| Automatizada | Las pruebas citadas cubren el criterio completo. |
| Parcial | Las pruebas citadas cubren una parte; «Falta» dice cuál no. |
| Manual | El criterio pide una prueba con un dispositivo o con material privado; las pruebas citadas cubren la lógica y «Falta» dice dónde va o está el registro. |
| Pendiente | La función todavía no existe en `main`; «Falta» nombra su issue o dice que no tiene. |
| Fuera de la suite | Se verifica con una sesión, un formulario, un despliegue o un documento, no con pruebas. |

Un criterio Parcial, Manual o Pendiente no cuenta como cumplido (11-acceptance-criteria.md, «Cómo se usan»).

## Resumen por módulo

| Módulo | Criterios | Automatizada | Parcial | Manual | Pendiente | Fuera de la suite |
|---|---|---|---|---|---|---|
| Catálogo y recetas | 7 | 7 | 0 | 0 | 0 | 0 |
| Cotizador | 12 | 7 | 3 | 1 | 1 | 0 |
| Nota al cliente | 5 | 3 | 0 | 1 | 1 | 0 |
| Pedidos | 10 | 8 | 1 | 0 | 1 | 0 |
| Seguimiento y reglas | 5 | 1 | 2 | 0 | 2 | 0 |
| Sesión con Mayra y Stephanie | 2 | 0 | 0 | 0 | 0 | 2 |
| Calidad, seguridad y despliegue | 14 | 1 | 8 | 1 | 2 | 2 |
| Capacitación y medición posterior | 2 | 0 | 0 | 0 | 0 | 2 |
| Documentación y entrega | 5 | 0 | 0 | 0 | 0 | 5 |
| Total | 62 | 27 | 14 | 3 | 7 | 11 |

## Hallazgos del corte

1. **CA-CAL-09, exportar el negocio desde la app:** D-036 la promete, pero no hay función ni issue abierto; #64 la dejó entre sus no objetivos.
2. **CA-NOT-02, varias opciones en un mensaje:** el diccionario incluye `optionGroupId`. El laboratorio de #486 y #488 permite editar y preparar dos opciones. Sigue pendiente compartirlas desde la aplicación distribuida.
3. **CA-COT-10, propuesta de fusión de fichas:** el protocolo y el Worker fusionan fichas, pero la app no propone la fusión ni permite fusionar a mano. #91 está cerrado.
4. **CA-CAL-03, aviso permanente en la web:** `saveStatus` distingue los cambios pendientes, pero desde #171 ([E-032](evidence/E-032-quote-entry-without-brand-banner.md)) el estado solo se ve en la fila de Ajustes; `BrandBar`, que lo mostraba siempre, ya no se usa.
5. **CA-COT-11 nombra «Al 80 %»:** desde #121 ([E-020](evidence/E-020-prices-and-discounts.md)) la fila de × 1.80 se llama «Al 69 %» y da $360 con el costo de $200; los $416 salen de la calculadora con el 80 % de la base. El criterio conserva su texto; este mapa registra la diferencia.

## Catálogo y recetas

| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-CAT-01 | Automatizada | `product/shared/test/catalog.test.ts` “CA-CAT-01: busca por nombre o sinónimo sin distinguir mayúsculas ni acentos” · “CA-CAT-01: advierte un nombre repetido entre los activos, sin contar el mismo registro”<br>`product/app/src/catalog/repository.test.ts` “guarda el autor y el instante de creación y valida antes de escribir” · “avisa de un nombre repetido sin bloquearlo (CA-CAT-01)” · “encuentra un material por sinónimo sin distinguir acentos” · “edita y desactiva un modelo enviando solo lo que cambió” | — |
| CA-CAT-02 | Automatizada | `product/shared/test/pricing.test.ts` “CA-CAT-02: fracción de paquete y unidades sueltas” · “CA-CAT-02: una división que no es decimal finito no pierde precisión” | — |
| CA-CAT-03 | Automatizada | `product/shared/test/catalog.test.ts` “CA-CAT-03: una variante ×2 duplica todas las cantidades”<br>`product/shared/test/dictionary.test.ts` “valida recetas: entre 1 y 60 líneas, cantidades positivas y medidas conocidas”<br>`product/app/src/catalog/repository.test.ts` “una variante jumbo ×2 duplica las cantidades y un adicional suma su precio (CA-CAT-03, CA-CAT-05)” | — |
| CA-CAT-04 | Automatizada | `product/shared/test/catalog.test.ts` “CA-CAT-04: el costo del modelo sale siempre de los precios del catálogo”<br>`product/app/src/catalog/repository.test.ts` “el costo de los modelos sigue al precio del material sin editarlos (CA-CAT-04)” · “cuenta los tres ramos cuyo precio cambia y distingue el precio de temporada” | — |
| CA-CAT-05 | Automatizada | `product/shared/test/pricing.test.ts` “CA-CAT-05: un adicional sin factor suma su propio precio a cada referencia”<br>`product/shared/test/catalog.test.ts` “CA-CAT-05: un adicional sin factor dentro de la receta suma su precio a las referencias” | — |
| CA-CAT-06 | Automatizada | `product/shared/test/catalog.test.ts` “CA-CAT-06: un material usado en una receta o como alternativa no se puede borrar”<br>`product/app/src/catalog/repository.test.ts` “un material en una receta solo se desactiva (CA-CAT-06)” | — |
| CA-CAT-07 | Automatizada | `product/shared/test/catalog-import.test.ts` “produce un material por fila válida y reporta la inválida y el duplicado con su línea” · “reporta como duplicado un nombre que ya está en el catálogo” · “reporta las filas que pasan de ${IMPORT_MAX_ROWS} en lugar de perderlas”<br>`product/app/src/catalog/repository.test.ts` “importa una lista pegada: crea los materiales válidos con su autor y reporta lo demás (CA-CAT-07)” | — |

## Cotizador

| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-COT-01 | Automatizada | `product/shared/test/pricing.test.ts` “CA-COT-01: referencias y factor efectivo del ejemplo de HU-02”<br>`product/shared/test/quote.test.ts` “CA-COT-01: referencias 260.00, 180.00 y 175.00, y ×2.1000 con 210.00” | — |
| CA-COT-02 | Automatizada | `product/shared/test/pricing.test.ts` “CA-COT-02: sin costo con factor, el factor efectivo queda vacío”<br>`product/shared/test/quote.test.ts` “CA-COT-02: un descuento debajo de la referencia más baja sugiere anotar el motivo” · “CA-COT-02: solo líneas a su propio precio no tienen factor y debajo del costo sugieren anotar el motivo”<br>`product/app/src/quote/repository.test.ts` “guarda y envía una cotización con descuento y sin motivo” | — |
| CA-COT-03 | Manual | — | Usa material privado de MACA. El resultado, sin montos, está en [E-013](evidence/E-013-calculation-validation-cases.md); se repite desde la carpeta privada si cambia el cálculo. |
| CA-COT-04 | Automatizada | `product/shared/test/quote.test.ts` “copia nombre, tipo, unidad y nota de cada línea y nunca cambia el ramo”<br>`product/app/src/quote/repository.test.ts` “CA-COT-04: ajustar, cambiar de tamaño o guardar como ramo nuevo conserva la receta original” | — |
| CA-COT-05 | Pendiente | — | La búsqueda por presupuesto (#48). Inicio ya muestra la entrada «Por presupuesto». |
| CA-COT-06 | Automatizada | `product/shared/test/quote.test.ts` “CA-COT-06: un borrador detecta precios viejos y «Usar los precios de hoy» no toca el precio final” · “CA-COT-06: detecta el cambio de un precio que no se usó y conserva los snapshots previos”<br>`product/app/src/quote/repository.test.ts` “CA-COT-06: avisa en borrador y conserva el precio final. Después de enviar congela la cotización” · “avisa aunque los dos modos den el mismo importe y preserva la procedencia hasta actualizar”<br>`product/server/test/quote.test.ts` “congela el precio y la vigencia de una cotización incluso después de su aceptación” | — |
| CA-COT-07 | Parcial | `product/shared/test/pricing.test.ts` “CA-COT-07: un ajuste especial de monto libre con o sin factor”<br>`product/app/src/quote/repository.test.ts` “CA-COT-04: ajustar, cambiar de tamaño o guardar como ramo nuevo conserva la receta original” | El cálculo del ajuste especial y guardar como ramo nuevo están probados; faltan la cotización desde cero (#49) y el ajuste especial en el editor (#48). |
| CA-COT-08 | Automatizada | `product/shared/test/quote.test.ts` “CA-COT-08: con precios de temporada, solo las flores que lo tienen cambian”<br>`product/app/src/quote/repository.test.ts` “CA-COT-08: la temporada solo cambia las flores que la tienen y no borra el aviso de precios” | — |
| CA-COT-09 | Parcial | `product/server/test/quote.test.ts` “solo fija la foto pública al enviar y excluye las imágenes de referencia del cliente”<br>`product/server/test/images.test.ts` “rechaza una foto de más de 400 KB, vacía o de otro tipo”<br>`product/app/src/quote/share.test.ts` “nunca toma la imagen de referencia del cliente ni cambia el permiso de compartirla”<br>`product/app/src/order/receipt.test.ts` “offers the frozen catalog photo only with consent and keeps its key out of messages” | Está probado que la imagen de referencia no sale en lo compartido. Faltan agregarla en la cotización, pasarla al pedido y su revisión manual (#92). |
| CA-COT-10 | Parcial | `product/app/src/quote/repository.test.ts` “normaliza, busca por nombre o teléfono y advierte un teléfono repetido en el mismo equipo”<br>`product/app/src/quote/clientRelationship.test.ts` “cuenta cinco de ocho por quoteId aunque el pedido sea pendiente o de otra ficha”<br>`product/server/test/sync.test.ts` “fusiona clientes en sentidos opuestos hacia el más antiguo y registra el borrado sin datos”<br>`product/server/test/guard.test.ts` “una fusión de clientes que pierde la carrera no deja el alias sin el tombstone”<br>`product/server/test/simulator.test.ts` “las semillas ejercitan conflictos, borrados, fusiones, fallas de red y folios repetidos” | La app no propone la fusión de dos fichas con el mismo teléfono ni fusiona a mano dos fichas sin teléfono; el protocolo sí fusiona. Sin issue abierto (#91 está cerrado). |
| CA-COT-11 | Automatizada | `product/app/src/ui/pricingPreview.test.ts` “muestra $200 de costo, $360 para Al 69 % y $520 para la base” · “la calculadora usa la valoración de la lista y cuantiza antes de mostrar”<br>`product/shared/test/workshop-pricing.test.ts` “renombra 80/75 como 69/67 y conserva los factores y el orden del Excel”<br>`product/server/test/pricing.test.ts` “hace converger dos cuentas y guarda una cadena propia y reglas sin perder el par después de perder el ACK” | El criterio dice «Al 80 %»: desde #121 la fila de × 1.80 se llama «Al 69 %» ($360) y los $416 son el 80 % de la base en la calculadora. |
| CA-COT-12 | Automatizada | `product/app/src/ui/pricingPreview.test.ts` “cotiza el ramo ficticio de E-020 con los factores %j” | La tabla de la comparación va en la tesis, con [E-020](evidence/E-020-prices-and-discounts.md). |

## Nota al cliente

| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-NOT-01 | Automatizada | `product/app/src/quote/share.test.ts` “comparte solo los campos públicos (CA-NOT-01)” | — |
| CA-NOT-02 | Pendiente | — | El [editor](evidence/E-486-editor-cotizacion.md) y [las dos opciones](evidence/E-488-dos-opciones.md) siguen en laboratorio. Falta agrupar y compartir en la aplicación distribuida. |
| CA-NOT-03 | Manual | `product/app/src/platform/share.test.ts` “copia el texto cuando no existe la hoja de compartir” · “si se cierra la hoja, no copia el texto en el portapapeles”<br>`product/app/src/platform/share.native.test.ts` “adjunta PNG y texto en la misma intención de WhatsApp y libera el archivo después del plazo” | El registro en Android y en la web, con fecha y dispositivo, va en el lote del S21. |
| CA-NOT-04 | Automatizada | `product/app/src/order/receipt.test.ts` “shares only allowlisted fields and recomputes the new state on re-share” · “offers the frozen catalog photo only with consent and keeps its key out of messages”<br>`product/app/src/ui/OrdersComponents.test.ts` “renderiza tarjeta y comprobante con una acción de compartir y omite datos privados de origen” | — |
| CA-NOT-05 | Automatizada | `product/app/src/order/receipt.test.ts` “shares only allowlisted fields and recomputes the new state on re-share”<br>`product/app/src/platform/share.native.test.ts` “distingue fallo de recaptura al volver a compartir para habilitar Compartir texto (#173)” | — |

## Pedidos

| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-PED-01 | Automatizada | `product/server/test/sync.test.ts` “respeta UNIQUE(order.quote_id): la segunda conversión recibe el pedido existente como conflicto”<br>`product/server/test/orders.test.ts` “allows only one of two conversions whose batches are prepared before either commits”<br>`product/app/src/order/repository.test.ts` “rejects two local order IDs for the same accepted quote before enqueueing a second write”<br>`product/server/test/simulator.test.ts` “semilla ${seed}: converge sin violar invariantes con fallas de red” | — |
| CA-PED-02 | Automatizada | `product/server/test/sync.test.ts` “acepta un folio repetido con sufijo y lo marca para revisión” · “rechaza un folio fuera del formato sin romper el push (N4)”<br>`product/server/test/simulator.test.ts` “las semillas ejercitan conflictos, borrados, fusiones, fallas de red y folios repetidos” | — |
| CA-PED-03 | Automatizada | `product/app/src/ui/ReserveSteps.test.ts` “a domicilio pide turno y calle; el envío se suma a lo que falta y no al anticipo”<br>`product/app/src/ui/StoreSaleScreen.test.ts` “muestra la venta en tienda en una sola pantalla sin pasos ni segmentos”<br>`product/app/src/order/repository.test.ts` “keeps counter acceptance, folio and one intent together through interruption and reopen”<br>`product/server/test/quote.test.ts` “exige comenzar como borrador y rechaza saltar a aceptada salvo en mostrador”<br>`product/server/test/orders.test.ts` “rolls back a failed counter batch and repeats the same canonical order on retry” | — |
| CA-PED-04 | Pendiente | `product/shared/test/order-dictionary.test.ts` “checks snapshot limits, totals, origin and real local calendar dates” | El diccionario ya admite el origen «plataforma» sin cotización, pero la app no crea esos pedidos (#94). |
| CA-PED-05 | Automatizada | `product/app/src/order/state.test.ts` “uses the authenticated author, retains history and requires a reason for corrections” · “keeps a cancellation terminal and records the selected agreement” · “appends a second shipping delivery and preserves the recipient and author of the first”<br>`product/shared/test/order-dictionary.test.ts` “requires delivery audit and recipient information, and a reason for corrections”<br>`product/shared/test/order.test.ts` “separates shipping from pickup and keeps cancellation terminal”<br>`product/app/src/order/stage.test.ts` “los siete estados se ven como cuatro etapas y «Cancelado»”<br>`product/app/src/order/advance.test.ts` “sin decir quién recibió ni cobrar, se entrega y el saldo se queda”<br>`product/app/src/order/advance.test.ts` “con anticipo no anota ningún motivo, y «Deshacer» regresa a donde estaba” | — |
| CA-PED-06 | Automatizada | `product/app/src/order/payments.test.ts` “tracks overpayment, effective date, author and one reversal despite parallel taps”<br>`product/shared/test/order.test.ts` “derives the remaining balance and keeps positive, zero and excess payments”<br>`product/shared/test/order-dictionary.test.ts` “protects ownership fields and requires only exact negative reversals”<br>`product/server/test/orders.test.ts` “allows only one of two reversals whose batches are prepared before either commits”<br>`product/app/src/ui/DeliverScreen.test.ts` “pregunta por lo que falta, pide cómo pagó y guarda el cobro con la entrega”<br>`product/app/src/order/advance.test.ts` “si el saldo cambió por otro pago, no cobra dos veces ni entrega” · “si falla escribir %s, conserva un pago y deja terminar la entrega al releer”<br>`product/app/src/ui/today.test.ts` “por cobrar: entregado con saldo, también si se anuló su pago; nunca lo pagado ni lo cancelado” | — |
| CA-PED-07 | Automatizada | `product/server/test/sync.test.ts` “conserva dos anticipos registrados sin conexión en cuentas distintas y bloquea una doble reversa”<br>`product/server/test/simulator.test.ts` “detecta un cliente defectuoso que duplica pagos con ids nuevos (caso negativo)” | — |
| CA-PED-08 | Automatizada | `product/server/test/sync.test.ts` “el borrado gana: una edición o un pago posterior sobre lo borrado se rechaza”<br>`product/server/test/orders.test.ts` “commits a payment only if the order is active in the batch (reversal %s)”<br>`product/app/src/ui/deviceNotices.test.ts` “dirige los rechazos de pago a Pedidos sin pedir volver a guardar” | — |
| CA-PED-09 | Automatizada | `product/app/src/ui/ordersMounted.test.ts` “filtra los pedidos por %s y muestra zona y saldo en tinta sin domicilio completo”<br>`product/app/src/order/agenda.test.ts` “matches folio, suffix, customer and bouquet globally across days and cancelled orders” | — |
| CA-PED-10 | Parcial | `product/shared/test/order.test.ts` “orders dates, configured shifts and local times”<br>`product/app/src/ui/orderReserveView.test.ts` “cambiar a tienda no guarda el domicilio que quedó escrito” | Ninguna prueba comprueba que la zona solo propone el costo de envío y que se conserva el que se escribe a mano (`ReserveSteps.tsx`). |

## Seguimiento y reglas

| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-SEG-01 | Automatizada | `product/app/src/order/agenda.test.ts` “uses Monday–Sunday and separates today, tomorrow and upcoming days strictly while keeping dates on cancelled orders”<br>`product/app/src/ui/ordersMounted.test.ts` “filtra los pedidos por %s y muestra zona y saldo en tinta sin domicilio completo” · “muestra la modalidad de recolección en su fila” · “trunca calle o número si una colonia no tiene coma separadora y evita confundir turno con hora acordada” | — |
| CA-SEG-02 | Pendiente | — | El resumen de materiales por comprar (#60). |
| CA-SEG-03 | Parcial | `product/app/src/order/notifications.test.ts` “computes only today and tomorrow with bounded generic payloads, including identifiers” · “reuses schedules after restart, recomputes counts, and clears them on revocation or sign-out”<br>`product/app/src/platform/notifications.native.test.ts` “programa sólo conteo y ordinal en el canal privado y limpia sólo los avisos propios”<br>`product/app/src/shell/syncRefresh.test.ts` “el segundo sondeo sin novedades no redibuja, pero la hora avanza” | Queda por vincular la evidencia de alertas dentro de la web (#96) y la comprobación física de Android. |
| CA-SEG-04 | Pendiente | — | El resumen diario de la jornada (#96). |
| CA-SEG-05 | Parcial | `product/app/src/order/state.test.ts` “uses the authenticated author, retains history and requires a reason for corrections”<br>`product/app/src/order/offeredShifts.test.ts` “una fecha sin envío no ofrece turnos, igual que un día sin turnos” | [E-072](evidence/E-072-delivery-rules-p11-part1.md) documenta la edición de turnos, zonas y fechas sin envío de #95. Falta vincular la prueba de advertencia con motivo para cada regla del criterio. |

## Sesión con Mayra y Stephanie

| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-SES-01 | Fuera de la suite | — | Respuestas del formulario de la línea base (#23). |
| CA-SES-02 | Fuera de la suite | — | Minuta de la revisión de lo precargado y de los plazos de retención (#37). |

## Calidad, seguridad y despliegue

| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-CAL-01 | Parcial | `product/server/test/simulator.test.ts` “semilla ${seed}: converge sin violar invariantes con fallas de red”<br>`product/server/test/sync.test.ts` “acepta varias ediciones sin conexión de la misma cotización sin conflicto consigo misma”<br>`product/server/test/session.test.ts` “un dispositivo caducado conserva su outbox, pide la contraseña y sincroniza al volver a vincularse”<br>`product/app/src/storage/indexeddb-store.test.ts` “los datos sobreviven a cerrar y volver a abrir la base (recarga de la página)” | La sincronización sin conexión está probada en el simulador. [E-009](evidence/E-009-production-architecture-spikes.md) lo comprobó en el S21 con el spike; falta el registro con la app de producto en Android y en la web, en el lote del S21. |
| CA-CAL-02 | Manual | — | Medir con dos dispositivos contra el despliegue (#65). El sondeo de 12 s se midió en el spike ([E-009](evidence/E-009-production-architecture-spikes.md)). |
| CA-CAL-03 | Parcial | `product/app/src/ui/saveStatus.test.ts` “distingue «sin internet» de «guardando» cuando hay pendientes” · “sin cuenta dice que está solo en este teléfono, también en una computadora” | El estado distingue los pendientes, pero solo se ve en Ajustes desde #171; falta un aviso permanente en la web mientras haya cambios sin sincronizar. |
| CA-CAL-04 | Parcial | `product/app/src/storage/web-crypto.test.ts` “no deja texto legible de campos, operaciones ni metadatos en IndexedDB” · “la misma frase vuelve a abrir los datos y una equivocada no” · “un almacén abierto con otra llave no puede leer los datos” | La web está probada. SQLCipher se revisa por configuración (`useSQLCipher` en `product/app/app.json`), porque el adaptador SQLite se prueba en Node sin cifrado; el HTTPS se confirma en el despliegue (#65). |
| CA-CAL-05 | Parcial | `product/server/test/session.test.ts` “un dispositivo revocado recibe device_revoked y borra sus datos locales” · “revocar exige una contraseña reciente” · “un dispositivo caducado conserva su outbox, pide la contraseña y sincroniza al volver a vincularse”<br>`product/shared/test/engine.test.ts` “rechaza escrituras en cola al revocar y deja vacío el almacén” | El bloqueo con PIN o biometría (`lock.native.ts`) no tiene prueba automatizada; E-009 lo comprobó en el spike y falta su registro con la app de producto en el lote del S21. |
| CA-CAL-06 | Parcial | `product/server/test/link.test.ts` “rechaza una cuenta autorregistrada que no está en el allowlist, sin crear dispositivo” · “rechaza un token ${name}” · “rechaza un token mal formado” · “una cuenta que sale del allowlist deja de sincronizar” | Las pruebas corren en workerd; falta repetirlas contra el despliegue en las cuentas de MACA (#65). |
| CA-CAL-07 | Parcial | `product/app/src/catalog/repository.test.ts` “guarda el autor y el instante de creación y valida antes de escribir”<br>`product/server/test/quote.test.ts` “una ficha o cotización nueva pertenece a su creadora autenticada”<br>`product/server/test/orders.test.ts` “binds transitions and payments to the signed-in author and preserves earlier audit” · “allows six hours of skew in capture and effective instants and validates delivery authorship”<br>`product/app/src/ui/OrdersComponents.test.ts` “el historial es un renglón que dice cuántos movimientos hay; su hoja los muestra todos, del último al primero” | Autor y fechas se guardan y se validan, y los movimientos del pedido se muestran. Ninguna prueba revisa que el catálogo y las cotizaciones muestren quién capturó y cuándo. |
| CA-CAL-08 | Parcial | `product/server/test/backup.test.ts` “restaura una base perdida con dos dispositivos sin revivir borrados ni perder ediciones en silencio” · “tras un Time Travel de D1 vuelve a borrar a la clienta y cambia la época” | El ensayo está registrado en [E-038](evidence/E-038-encrypted-backup-and-restore-drill.md) con workerd; falta repetirlo en las cuentas de MACA antes de cargar datos reales (#65). |
| CA-CAL-09 | Pendiente | — | Exportar el negocio desde la app (D-036). Sin función ni issue: #64 la dejó entre sus no objetivos. |
| CA-CAL-10 | Parcial | `product/server/test/retention.test.ts` “anonimiza el pedido entregado vencido, purga sus imágenes y el dispositivo no puede devolver el dato” | [E-041](evidence/E-041-retention-anonymization.md) y [E-063](evidence/E-063-retention-server-receipt-time.md) registran la anonimización y el reloj del servidor. La validación sobre dispositivos y datos reales queda pendiente. |
| CA-CAL-11 | Pendiente | — | Los reportes de temporada (#66). |
| CA-CAL-13 | Automatizada | `.github/workflows/product.yml` | — |
| CA-CAL-16 | Fuera de la suite | `product/shared/test/catalog-package.test.ts` “una segunda carga no duplica: lo que ya existe se deja como está” | La herramienta de carga está probada; el registro de la carga en las cuentas de MACA, sin montos, va con #65. |
| CA-CAL-15 | Fuera de la suite | — | Evidencia del despliegue en las cuentas de MACA, con costo y rollback, y los gates de D-041 (#65). |

## Capacitación y medición posterior

| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-CAP-01 | Fuera de la suite | — | Respuestas del formulario de la segunda tanda (#23, #66, #70). |
| CA-CAP-02 | Fuera de la suite | — | Registro de la prueba de usabilidad en la capacitación (#63, #70). |

## Documentación y entrega

| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-ENT-01 | Fuera de la suite | — | Sesión de capacitación registrada (#70). |
| CA-ENT-02 | Fuera de la suite | — | Revisión del manual de usuario (#68). |
| CA-ENT-03 | Fuera de la suite | — | Revisión del manual técnico (#69). |
| CA-ENT-04 | Fuera de la suite | — | Revisión del reporte final (#71). |
| CA-ENT-05 | Fuera de la suite | — | Documentos firmados en la carpeta privada (#72). |

## Escenarios de las specs activas

### [isolated-universal-sync-spike](../../openspec/specs/isolated-universal-sync-spike/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| The Expo spike remains isolated and fictional | The proof of concept starts | sin cobertura |
| Local mutations are durable before synchronization | A recipe is created while offline | sin cobertura |
| Local mutations are durable before synchronization | Pull cannot be completed | sin cobertura |
| Reconnection follows an idempotent local-first protocol | Pending operations reconnect | sin cobertura |
| Concurrent fictional changes preserve the agreed safeguards | Two accounts change a recipe while disconnected | sin cobertura |
| Concurrent fictional changes preserve the agreed safeguards | A stale quote or order is submitted | sin cobertura |
| Concurrent fictional changes preserve the agreed safeguards | Two payments are synchronized or one is retried | sin cobertura |
| Platform evidence is precise and reproducible | The web smoke passes | sin cobertura |
| Platform evidence is precise and reproducible | A physical device is unavailable | sin cobertura |

### [landing-3d-interaction](../../openspec/specs/landing-3d-interaction/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Jalar para ver en 3D | Jalar hacia abajo | sin cobertura |
| Jalar para ver en 3D | Arrepentirse a medio camino | sin cobertura |
| Jalar para ver en 3D | Sin jalar | sin cobertura |
| Jalar para ver en 3D | Letra muy grande | sin cobertura |
| Escenario amplio para girar un ramo | Girar con un dedo en el celular | sin cobertura |
| Escenario amplio para girar un ramo | Acercar con dos dedos | sin cobertura |
| Escenario amplio para girar un ramo | Ningún ramo se corta al girar | sin cobertura |
| Salir del 3D sin perder el ramo | Atrás en el celular | sin cobertura |
| Salir del 3D sin perder el ramo | Menos movimiento | sin cobertura |
| El frente del 3D es la foto | Girar un ramo | Manual `docs/residencia/evidence/E-679-una-sola-pintura.md` “Cada modelo lleva una sola pintura, sin mezcla por ángulo” |
| El frente del 3D es la foto | Sello de MACA | Manual `docs/residencia/evidence/E-679-una-sola-pintura.md` “El sello se lee «MACA» en dorado” |
| La foto se vuelve 3D en un solo gesto | Relevo que no se nota | Manual `docs/residencia/evidence/E-679-una-sola-pintura.md` “Al alinear las dos imágenes, el corrimiento es menor de 1 px.” |
| La foto se vuelve 3D en un solo gesto | Volumen que nace de la foto | Manual `docs/residencia/evidence/E-679-una-sola-pintura.md` “Las tres fases pasan en la vitrina y en el ramo abierto” |
| La foto se vuelve 3D en un solo gesto | Cerrar a media entrada | Manual `docs/residencia/evidence/E-679-una-sola-pintura.md` “El ramo aparece completo y girando” |
| La foto se vuelve 3D en un solo gesto | Tocar el ramo mientras la cámara llega | Manual `docs/residencia/evidence/E-679-una-sola-pintura.md` “El ramo obedece y conserva su tamaño” |
| La foto se vuelve 3D en un solo gesto | Modelo sin la pintura fija | Manual `docs/residencia/evidence/E-679-una-sola-pintura.md` “Corre el barrido dorado anterior” |
| La foto se vuelve 3D en un solo gesto | Entrada con menos movimiento | Manual `docs/residencia/evidence/E-679-una-sola-pintura.md` “Cambio directo, de frente y sin girar” |
| La luz sale al soltar | Ramo que ya se armó | Manual `docs/residencia/evidence/E-682-luz-al-soltar.md` “el 3D acompaña a la foto hasta el centro sin doble imagen ni salto” |
| La luz sale al soltar | Jalar antes de tiempo | Manual `docs/residencia/evidence/E-682-luz-al-soltar.md` “la luz sale al llegar el modelo” |
| La luz sale al soltar | Ahorro de datos | Manual `docs/residencia/evidence/E-682-luz-al-soltar.md` “No arma ningún visor hasta que se pide el 3D” |
| La luz sale al soltar | Salir sin pedir el 3D | Manual `docs/residencia/evidence/E-682-luz-al-soltar.md` “Nunca quedó más de un visor” |
| Botón del 3D como los de la casa | Ramo en reposo | Manual `docs/residencia/evidence/E-682-luz-al-soltar.md` “el botón deja ver el fondo de la tarjeta” |
| Botón del 3D como los de la casa | Ramo acercado | Manual `docs/residencia/evidence/E-682-luz-al-soltar.md` “toma un fondo de papel al pasar de 1.2 veces su tamaño y lo pierde al alejarlo” |
| La luz sale al dar clic | Ramo armado antes del clic | Manual `docs/residencia/evidence/E-685-luz-al-clic.md` “Sin doble imagen ni salto en los ramos revisados cuadro por cuadro” |
| La luz sale al dar clic | Llegar pronto al botón | Manual `docs/residencia/evidence/E-685-luz-al-clic.md` “El ramo se arma en ese momento” |
| La luz sale al dar clic | Clic antes de tiempo | Manual `docs/residencia/evidence/E-685-luz-al-clic.md` “la luz sale al llegar el modelo” |
| La luz sale al dar clic | Ahorro de datos en computadora | Manual `docs/residencia/evidence/E-685-luz-al-clic.md` “No arma ningún visor hasta que se pide el 3D” |
| La luz sale al dar clic | Salir sin dar clic | Manual `docs/residencia/evidence/E-685-luz-al-clic.md` “Nunca quedó más de un visor en la ficha” |
| La luz sale al dar clic | Doble clic | Manual `docs/residencia/evidence/E-685-luz-al-clic.md` “Cuenta como uno, para entrar y para salir” |
| La luz sale al dar clic | Celular acostado | Manual `docs/residencia/evidence/E-685-luz-al-clic.md` “La foto y el 3D bajan juntos” |

### [landing-loading-states](../../openspec/specs/landing-loading-states/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Publicaciones con esqueleto mientras Meta responde | Meta tarda unos segundos | sin cobertura |
| Publicaciones con esqueleto mientras Meta responde | Meta falla o no responde | Edge `docs/residencia/evidence/E-068-skeleton-loading-l03-p14.md` “Primero la silueta y, pasado el plazo,” |
| Publicaciones con esqueleto mientras Meta responde | Una sola salida por tarjeta | Manual `docs/residencia/evidence/E-068-skeleton-loading-l03-p14.md` “una sola salida por tarjeta fuera del espacio de la vista previa” |
| Publicaciones con esqueleto mientras Meta responde | Tarjetas que la visitante no ha alcanzado | Manual `docs/residencia/evidence/E-068-skeleton-loading-l03-p14.md` “la tarjeta no alcanzada no retrasa el anuncio” |
| Publicaciones con esqueleto mientras Meta responde | Teclado mientras espera | Manual `docs/residencia/evidence/E-068-skeleton-loading-l03-p14.md` “iframe fuera del teclado hasta estar lista” |
| Catálogo con esqueleto hasta pintar los ramos | Los ramos tardan | sin cobertura |
| Catálogo con esqueleto hasta pintar los ramos | Los modelos 3D tardan o no responden | Manual `docs/residencia/evidence/E-068-skeleton-loading-l03-p14.md` “Los ramos llegan sin esperar `modelos3d.json`, cada archivo tiene tope” |
| Esqueletos sin destello y con menos movimiento | Menos movimiento | sin cobertura |
| Primera pintura sin esperar hojas de estilo | Red lenta | sin cobertura |
| Primera pintura sin esperar hojas de estilo | Regla crítica ausente | Manual `docs/residencia/evidence/E-688-revision-del-paquete.md` “el paquete completo termina con error y no escribe `index.html`” |
| Primera pintura sin esperar hojas de estilo | Tarjetas que esperan fuera de la pantalla | Manual `docs/residencia/evidence/E-688-revision-del-paquete.md` “pasaron las 46 cargas, sin importar en qué momento leía las tarjetas” |
| Una segunda visita reutiliza lo descargado | Volver a la página | sin cobertura |
| Una segunda visita reutiliza lo descargado | Versión nueva | sin cobertura |
| Lo que la portada no usa llega después | Llega la hoja completa | sin cobertura |
| Lo que la portada no usa llega después | Toque antes de tiempo | sin cobertura |
| Lo que la portada no usa llega después | Apartado sin conexión | sin cobertura |

### [landing-public-discovery](../../openspec/specs/landing-public-discovery/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Vista previa legible al compartir | Compartir el enlace en un chat | sin cobertura |
| Vista previa legible al compartir | Paquete sin la imagen | sin cobertura |
| Página no encontrada en cualquier ruta | Ruta anidada inexistente | Edge `docs/residencia/evidence/E-060-landing-share-seo-l02-archive.md` “320, 360, 768 y 1280 px, Día y Atardecer, texto normal y al 200 %, cinco vistas y la 404 anidada” |
| Información esencial sin JavaScript | Lectura sin JavaScript | Manual `docs/residencia/evidence/E-060-landing-share-seo-l02-archive.md` “los conteos iguales a `ramos.json`, los 17 textos `[data-copia]` iguales a `landings.js`” |
| Información esencial sin JavaScript | Un texto cambia en un solo lugar | sin cobertura |
| Datos del negocio comprobables | Horario contradictorio | sin cobertura |
| Movimiento que se puede pausar | Pausar la franja | sin cobertura |
| Movimiento que se puede pausar | Movimiento reducido | Parcial: Edge `docs/residencia/evidence/E-648-pedidos-v118.md` “Comparación en 360, 390 y 1280 px” |
| Publicaciones con origen claro | Recorrer las tarjetas con lector de pantalla | sin cobertura |
| Precio en los datos del negocio | MACA no ha confirmado un rango | sin cobertura |

### [landing-sound-cues](../../openspec/specs/landing-sound-cues/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Alternancia de sonidos del taller | Aperturas de ramo y reseña | sin cobertura |
| Alternancia de sonidos del taller | Cortina y firma | sin cobertura |
| Señales propias de Cómo pedir | Recorrido | sin cobertura |
| Señales propias de Cómo pedir | Movimiento reducido | sin cobertura |
| Consentimiento del visitante | Primera visita y silencio | sin cobertura |
| Luz de tarde | Primera visita según el sol | Manual `docs/residencia/evidence/E-693-la-luz-de-la-hora.md` “Primera visita a las 12:00, 17:20 y 21:00: Día, Atardecer y Noche” |
| Luz de tarde | Primera música según la hora | sin cobertura |
| Luz de tarde | Hora solar en diciembre | sin cobertura |
| Luz de tarde | El enlace manda | Manual `docs/residencia/evidence/E-693-la-luz-de-la-hora.md` “Con Madrugada guardada, `?ambiente=dia`, `atardecer` y `noche`: abre en Día, Atardecer y Noche, sin borrar lo guardado” |
| Luz de tarde | Cambio manual | Parcial: Manual `docs/residencia/evidence/E-693-la-luz-de-la-hora.md` “Elegir Noche: suena su transición, y sigue Noche en Cómo pedir y al recargar ahí” |
| Luz de tarde | Noche | sin cobertura |
| Luz de tarde | Cómo pedir sigue la luz | sin cobertura |
| Luz de tarde | Luz en el engrane del celular | sin cobertura |
| Luz de tarde | Movimiento reducido en Luz de tarde | sin cobertura |
| Luz de tarde | Volver en otra parte del día | Manual `docs/residencia/evidence/E-693-la-luz-de-la-hora.md` “Volver a las 17:30 con Noche elegida a las 12:00: Atardecer” |
| Luz de tarde | Pestaña que quedó abierta | Manual `docs/residencia/evidence/E-693-la-luz-de-la-hora.md` “Dejar la pestaña a las 12:00 y volver a verla a las 21:00: viaja a Noche” |
| Música ambiental de MACA | Activación voluntaria | sin cobertura |
| Música ambiental de MACA | Primera reproducción y navegación | sin cobertura |
| Música ambiental de MACA | Publicación de Redes | sin cobertura |
| Música ambiental de MACA | Ajuste independiente | sin cobertura |
| Primer vistazo en celular | Portada a menos de 960 px | sin cobertura |
| Cada luz en toda la página | Pétalos de Día | sin cobertura |
| Cada luz en toda la página | Regreso a Día después de navegar | sin cobertura |
| Cada luz en toda la página | Sin pétalos fuera de Día | sin cobertura |
| Cada luz en toda la página | Nosotras sin pétalos | sin cobertura |
| Cada luz en toda la página | Ramas de Atardecer en Cómo pedir | sin cobertura |
| Cada luz en toda la página | Paleta propia de Atardecer | sin cobertura |
| Viaje de la luz | Contraste durante el viaje | sin cobertura |
| Viaje de la luz | Contraste en reposo | sin cobertura |
| Viaje de la luz | Regreso de la luna | sin cobertura |
| Viaje de la luz | Interrupción a medio viaje | sin cobertura |
| Viaje de la luz | Pestaña oculta | sin cobertura |
| Madrugada en Noche | Llegar a Madrugada | sin cobertura |
| Madrugada en Noche | Un solo radio marcado | sin cobertura |
| Madrugada en Noche | Guiño de Madrugada | sin cobertura |
| Madrugada en Noche | Descubrimiento lunar sin espera excesiva | sin cobertura |
| Toques en el cielo | Toque en espacio vacío | sin cobertura |
| Toques en el cielo | Aire junto a texto o dentro de una superficie transparente | sin cobertura |
| Toques en el cielo | Toque sobre un control o medio físico | sin cobertura |
| Primera pintura y modo ligero | Abrir de noche | sin cobertura |
| Primera pintura y modo ligero | Modo ligero | sin cobertura |
| Primera pintura y modo ligero | Rendimiento del viaje | sin cobertura |
| Interacciones móviles sin ocultar el pedido | Controles 3D móviles | sin cobertura |
| Interacciones móviles sin ocultar el pedido | Visor de reseñas móvil | sin cobertura |
| Letras de Madrugada acotadas | Silencio instrumental largo | sin cobertura |
| Letras de Madrugada acotadas | Salida y regreso rápidos | sin cobertura |
| Letras de Madrugada acotadas | Madrugada en el celular | sin cobertura |
| Letras de Madrugada acotadas | Huecos útiles | sin cobertura |
| Pulido de craft en las cuatro luces | Cómo pedir con movimiento reducido | sin cobertura |
| Pulido de craft en las cuatro luces | Noche en el teléfono de referencia | sin cobertura |
| Pulido de craft en las cuatro luces | Un solo WhatsApp por cuadro | sin cobertura |
| Pulido de craft en las cuatro luces | Superficies flotantes | sin cobertura |
| Detalle fino de la tanda 2 | Filtros en una fila en el teléfono | sin cobertura |
| Detalle fino de la tanda 2 | Control de luz en línea | sin cobertura |
| Detalle fino de la tanda 2 | Ramas sin microsalto | sin cobertura |
| Detalle fino de la tanda 2 | Catálogo y resumen sin cajas | sin cobertura |
| Pasada de producción para el celular | Cambio de luz en el celular | sin cobertura |
| Pasada de producción para el celular | Copias ligeras | sin cobertura |
| Pasada de producción para el celular | Ramas apagadas | sin cobertura |
| Distribución recuperable de medios | Solicitud parcial válida | sin cobertura |
| Distribución recuperable de medios | Recuperación de audio | sin cobertura |
| Distribución recuperable de medios | Solicitud fuera del archivo | sin cobertura |
| Scripts propios y paquete sin archivos internos | Ramo en 3D con la CSP cerrada | sin cobertura |
| Scripts propios y paquete sin archivos internos | Paquete con un archivo interno | sin cobertura |
| Scripts propios y paquete sin archivos internos | Script en línea sin hash | sin cobertura |
| Animaciones que no detienen la página | Página en reposo | sin cobertura |
| Animaciones que no detienen la página | Cambio de apartado | sin cobertura |
| Ramos 3D solo cuando se piden | Deslizar el catálogo con el dedo | sin cobertura |
| Ramos 3D solo cuando se piden | Pasar de largo la vitrina | sin cobertura |

### [maca-process-reconciliation](../../openspec/specs/maca-process-reconciliation/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Sanitised evidence of the observed MACA process | A reviewer audits the evidence for private data | sin cobertura |
| Sanitised evidence of the observed MACA process | A finding cannot be explained without a private value | sin cobertura |
| Sanitised evidence of the observed MACA process | Private sources contradict each other | sin cobertura |
| Traceable reconciliation of scope decisions | The minimal client record supersedes D-004 | sin cobertura |
| Traceable reconciliation of scope decisions | A requested need is conditional rather than promised | sin cobertura |
| Traceable reconciliation of scope decisions | Scope appears without a recorded decision | sin cobertura |
| MACA-dependent values have an explicit resolution | A question is resolved without asking MACA | sin cobertura |
| MACA-dependent values have an explicit resolution | Only MACA can decide | sin cobertura |
| MACA-dependent values have an explicit resolution | A resolved or pending value is confirmed later | sin cobertura |
| Evidence-based UX deliverables including the florist's clients | A reviewer traces a persona statement | sin cobertura |
| Evidence-based UX deliverables including the florist's clients | A deliverable represents real people | sin cobertura |
| Evidence-based UX deliverables including the florist's clients | An archetype is derived from an identifiable client | sin cobertura |
| Evidence-based UX deliverables including the florist's clients | A UX statement has no supporting evidence | sin cobertura |
| Backlog restructuring preserves traceability | A live issue is rewritten | sin cobertura |
| Backlog restructuring preserves traceability | An obsolete issue is closed | sin cobertura |
| Backlog restructuring preserves traceability | Official hours are redistributed | sin cobertura |
| Backlog restructuring preserves traceability | A restructuring action lacks approval | sin cobertura |

### [physical-universal-platform-validation](../../openspec/specs/physical-universal-platform-validation/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Execution is traceable by physical surface | Native Android execution is recorded | Manual `docs/residencia/evidence/E-006-physical-expo-platform-validation.md` “Expo Go Android &#124; Samsung Galaxy S21; Android 15” |
| Execution is traceable by physical surface | Native iPhone execution is recorded | Manual `docs/residencia/evidence/E-006-physical-expo-platform-validation.md` “Expo Go iPhone &#124; iPhone 16 Pro; iOS 26.6.1” |
| Execution is traceable by physical surface | Mobile browser execution is recorded | Manual `docs/residencia/evidence/E-006-physical-expo-platform-validation.md` “Safari iPhone &#124; iPhone 16 Pro; iOS 26.6.1” |
| Each attempted surface exercises the same minimum local-first flow | An execution completes the full flow | Manual `docs/residencia/evidence/E-006-physical-expo-platform-validation.md` “Anotar dos pagos ficticios, sincronizarlos y limpiar datos ficticios” |
| Each attempted surface exercises the same minimum local-first flow | A surface cannot reach the full flow | sin cobertura |
| Evidence preserves privacy and decision limits | Results are documented after manual execution | sin cobertura |
| Evidence preserves privacy and decision limits | No physical execution occurs for a surface | sin cobertura |

### [product-acceptance-criteria](../../openspec/specs/product-acceptance-criteria/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Measurable acceptance criteria per module | A user story without a criterion | sin cobertura |
| Product changes prove their criteria | A criterion that depends on a device | sin cobertura |
| Product changes prove their criteria | Validation cases that use private material | sin cobertura |
| Acceptance scenarios have traceable coverage | An active scenario has linked evidence | sin cobertura |
| Acceptance scenarios have traceable coverage | An active scenario lacks linked evidence | sin cobertura |
| Acceptance scenarios have traceable coverage | Scenarios or citations drift | sin cobertura |

### [product-catalog](../../openspec/specs/product-catalog/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Catalog of materials, add-ons and models | Searching a material by a synonym | Vitest `product/shared/test/catalog.test.ts` “CA-CAT-01: busca por nombre o sinónimo sin distinguir mayúsculas ni acentos” |
| Catalog of materials, add-ons and models | A repeated name | Vitest `product/shared/test/catalog.test.ts` “CA-CAT-01: advierte un nombre repetido entre los activos, sin contar el mismo registro” |
| Exact unit prices and recipe costs | Units and fractions of a package | sin cobertura |
| Exact unit prices and recipe costs | A package that does not divide evenly | sin cobertura |
| Recipes with alternatives and variants | A jumbo variant | Vitest `product/shared/test/catalog.test.ts` “CA-CAT-03: una variante ×2 duplica todas las cantidades” |
| Recipes with alternatives and variants | A material price changes | Vitest `product/shared/test/catalog.test.ts` “CA-CAT-04: el costo del modelo sale siempre de los precios del catálogo” |
| Recipes with alternatives and variants | In-place recipe search and editing | sin cobertura |
| Recipes with alternatives and variants | Editable size multipliers with calculated price | Vitest `product/app/src/ui/ramoDraft.test.ts` “calcula al centavo el precio de la receta y de cada tamaño”<br>Vitest `product/app/src/ui/catalogMounted.test.ts` “los tamaños dicen su precio al elegirlos y uno sin nombre no se guarda” |
| Add-ons at their own price | An add-on without factor | Vitest `product/shared/test/catalog.test.ts` “CA-CAT-05: un adicional sin factor dentro de la receta suma su precio a las referencias” |
| Materials in use are only deactivated | Deleting a material in use | Vitest `product/shared/test/catalog.test.ts` “CA-CAT-06: un material usado en una receta o como alternativa no se puede borrar” |
| Catalog import | A file with an invalid row and a duplicate | Vitest `product/shared/test/catalog-import.test.ts` “produce un material por fila válida y reporta la inválida y el duplicado con su línea” |
| Catalog import | An ambiguous price | Vitest `product/shared/test/catalog-import.test.ts` “acepta la coma solo como separador de miles o como decimal final, nunca adivina” |
| Catalog import | A row without a price | Vitest `product/shared/test/catalog-import.test.ts` “una fila sin precio dice «falta el precio» (P-04, #245)” |
| Catalog import | Loading a sheet in one screen | sin cobertura |
| Catalog import | Cancelling or failing to read a replacement source protects the active import | Edge `docs/residencia/evidence/E-029-protect-excel-import-source.md` “segundo selector tardío, regreso y pegado durante lectura lenta” |
| Catalog import | Readable file or pasted list with zero valid rows shows Corrige el archivo en Excel | Edge `docs/residencia/evidence/E-029-protect-excel-import-source.md` “Corrige el archivo en Excel” |
| Bouquet photos | The other device shows the photo | sin cobertura |
| Bouquet photos | No connection when the photo is taken | sin cobertura |
| Bouquet photos | A key already holds another photo | sin cobertura |
| Bouquet photos | A photo is taken while others upload | sin cobertura |
| Bouquet photos | The florist removes the photo | sin cobertura |
| Bouquet photos | The florist sets a supply photo | sin cobertura |
| Bouquet photos | The florist removes a supply photo | sin cobertura |
| Bouquet photos | Using a stored supply photo | sin cobertura |
| Bouquet photos | A browser that cannot encode WebP | sin cobertura |
| Bouquet photos | A bouquet without photo | sin cobertura |
| Bouquet photos | A flower or supply without photo | sin cobertura |
| Price change notice | A flower used by three bouquets | sin cobertura |
| Price change notice | A flower that no bouquet uses | sin cobertura |
| Load a whole catalog | Loading a catalog file | Vitest `product/shared/test/catalog-package.test.ts` “planea flores, insumos y ramos con receta, tamaños y foto” |
| Load a whole catalog | Loading the same file again | Vitest `product/shared/test/catalog-package.test.ts` “una segunda carga no duplica: lo que ya existe se deja como está” |
| Load a whole catalog | A bouquet with an unknown flower | Vitest `product/shared/test/catalog-package.test.ts` “un ramo con una flor que no existe no se planea a medias y se reporta” |
| Load a whole catalog | A photo that is not valid | Vitest `product/shared/test/catalog-package.test.ts` “una foto que no es imagen o pesa más de 400 KB deja el ramo sin foto, con aviso” |
| Unified photo grid for bouquets and supplies | Searching a supply by synonym in the grid | sin cobertura |
| Unified photo grid for bouquets and supplies | Reaching the end of a long catalog view | sin cobertura |
| A sheet load stays in sight | What entered is first and marked | sin cobertura |
| A sheet load stays in sight | Adding by hand the row that stayed out | sin cobertura |
| A sheet load stays in sight | Undoing a load | sin cobertura |
| A sheet load stays in sight | A load that stops half way | sin cobertura |
| A sheet load stays in sight | Leaving the catalog ends the marks | sin cobertura |
| Quote from the bouquet file | Quoting a bouquet without changes | sin cobertura |
| Quote from the bouquet file | Changing the recipe before quoting | sin cobertura |
| Import supplies from an Excel workbook | Import a workbook with flexible headers | Vitest `product/app/src/catalog/xlsx.test.ts` “lee la primera hoja con títulos, columnas en otro orden, fila vacía, fecha y decimal flotante” |
| Import supplies from an Excel workbook | Reject an unsupported workbook format | Vitest `product/app/src/catalog/xlsx.test.ts` “identifica un libro binario .xlsb como formato no compatible” |
| Import supplies from an Excel workbook | Reject a damaged or protected workbook | Vitest `product/app/src/catalog/xlsx.test.ts` “un archivo de Excel antiguo o con contraseña da un solo mensaje claro”<br>Vitest `product/app/src/catalog/xlsx.test.ts` “un archivo cortado a la mitad dice que puede estar dañado” |
| Import supplies from an Excel workbook | Reject a workbook above the size or row limits | Vitest `product/app/src/catalog/xlsx.test.ts` “rechaza sin leer un archivo pequeño con XML inflado (el que congelaba la biblioteca)”<br>Vitest `product/app/src/catalog/xlsx.test.ts` “aplica el límite a una primera hoja con %i filas”<br>Vitest `product/app/src/catalog/xlsx.test.ts` “limita las entradas del ZIP aunque su tamaño declarado sea mínimo” |
| Import supplies from an Excel workbook | Review and confirm an Excel import | Edge `docs/residencia/evidence/E-077-excel-xlsx-p23.md` “Vista previa XLSX en Edge” |
| Optional purchase presentations | Syncing a reference | Vitest `product/shared/test/dictionary.test.ts` “valida la forma de la referencia a una presentación sin consultar el catálogo” |
| Optional purchase presentations | Duplicate presentations | Vitest `product/shared/test/dictionary.test.ts` “rechaza presentaciones mal formadas o con identificadores repetidos” |
| Optional purchase presentations | Material without presentations | Vitest `product/shared/test/material-presentations.test.ts` “un insumo sin presentaciones cuesta exactamente lo mismo que hoy” |
| Optional purchase presentations | Presentation without valid units | Vitest `product/shared/test/material-presentations.test.ts` “una presentación sin unidades válidas no se ofrece ni calcula” |
| Optional purchase presentations | Missing presentation | Vitest `product/shared/test/material-presentations.test.ts` “una referencia colgante no lanza: usa la compra base y marca la línea” |
| Optional purchase presentations | Deactivated or renamed presentation | Vitest `product/shared/test/material-presentations.test.ts` “desactivar o renombrar conserva el costo de las recetas que la usan” |
| Cost per consumed unit | Quoting a recipe line | Vitest `product/shared/test/quote.test.ts` “actualiza la compra elegida y conserva su instantánea si desaparece” |
| Cost per consumed unit | Two of a package of ten | Vitest `product/shared/test/material-presentations.test.ts` “consumir 2 de un paquete de 10 a $100 cuesta $20” |
| Cost per consumed unit | Rounding to cents | Vitest `product/shared/test/material-presentations.test.ts` “redondea a centavos la mitad hacia arriba, una sola vez al final” |
| Recoverable presentation references and exact totals | Presentation arrives after the recipe | Vitest `product/shared/test/quote.test.ts` “marca la presentación ausente y la resuelve al refrescar con la llegada” |
| Recoverable presentation references and exact totals | Unsafe consumption cost | Vitest `product/shared/test/material-presentations.test.ts` “lanza RangeError cuando 3 unidades por el máximo seguro desbordan” |
| Recoverable presentation references and exact totals | Old provisional line without an identifier | Vitest `product/shared/test/quote.test.ts` “mantiene pendiente la línea antigua sin presentationId al refrescar” |
| Recoverable presentation references and exact totals | Negative fraction of a unit | Vitest `product/shared/test/material-presentations.test.ts` “consumedCostCents cobra un centavo por unidad, rechaza negativo e inseguro y permite cero” |
| Preserve purchase and color references | Preserve saved selections | Vitest `product/app/src/catalog/repository.test.ts` “precio por color, receta estable e inactivo” |
| Preserve purchase and color references | Apply the selected purchase price | Vitest `product/app/src/quote/repository.test.ts` “CA-COT-09: la presentación usa su propia temporada y no hereda la del material” |
| Preserve purchase and color references | Resume synchronization of a saved recipe | Vitest `product/server/test/sync.test.ts` “conserva referencias exactas con presentación, color y reintento” |
| Review private seed inputs by source | Review pending and zero prices | Vitest `product/server/test/seed-plan.test.ts` “marks a null base cost pending while accepting an explicit zero base cost with proof” |
| Review private seed inputs by source | Resolve recipe sources conservatively | Vitest `product/server/test/seed-plan.test.ts` “reports a reference issue when an alias matches multiple materials” |
| Review private seed inputs by source | Refuse unapproved photos | Vitest `product/server/test/seed-plan.test.ts` “rejects an unapproved photo with a photo issue” |
| Resume an isolated catalog seed | Reject an unapproved target | Vitest `product/server/test/catalog-seed.test.ts` “denies bad approval, epoch, workshop, marker, scope and role before catalog writes” |
| Resume an isolated catalog seed | Resume after interruption and rename | Vitest `product/server/test/catalog-seed.test.ts` “preserves edits after a lost response and keeps recipe references” |
| Resume an isolated catalog seed | Race and repeat identical sources | Vitest `product/server/test/catalog-seed.test.ts` “races identical full batches with photo content addressing” |
| Resume an isolated catalog seed | Conflicting content | Vitest `product/server/test/catalog-seed.test.ts` “treats a changed cost for the same identity as conflict and blocks the model” |
| Resume an isolated catalog seed | Reconcile a restored seed | Vitest `product/server/test/backup.test.ts` “semilla material y modelo sobrevive respaldo y restauración (#177)” |
| Select a bouquet size by flower in v1.17 | Count flower families | Manual `docs/residencia/evidence/E-474-flor-tamano.md` “Cada ramo cuenta una vez por familia y Mixtos exige dos familias en un mismo tamaño.” |
| Select a bouquet size by flower in v1.17 | Filter and choose | Manual `docs/residencia/evidence/E-474-flor-tamano.md` “La búsqueda se combina con la flor y la tarjeta abre el primer tamaño coincidente aunque otro cueste menos.” |
| Select a bouquet size by flower in v1.17 | Project a size into a quote | Manual `docs/residencia/evidence/E-474-flor-tamano.md` “La receta propia de cada tamaño conserva insumos, notas, color y presentación sin duplicar el multiplicador.” |
| Select a bouquet size by flower in v1.17 | Review unavailable materials | Manual `docs/residencia/evidence/E-474-flor-tamano.md` “Al faltar un insumo se retira el importe de todo el ramo y al corregirlo se recupera el precio.” |
| Unidad de la presentación y decoración del insumo | Usar una presentación con unidad específica | Vitest `product/shared/test/quote.test.ts` “usa la unidad propia de la presentación en ramo y cotización; base y presentación antigua heredan la del material (#607)” |
| Unidad de la presentación y decoración del insumo | Leer una receta y una ficha anteriores | Vitest `product/shared/test/quote.test.ts` “usa la unidad propia de la presentación en ramo y cotización; base y presentación antigua heredan la del material (#607)”<br>Vitest `product/app/src/catalog/repository.test.ts` “lee icon y color como null por ausencia y conserva decoración, presentaciones y unidad al editar (#607)” |
| Unidad de la presentación y decoración del insumo | Conservar decoración al editar otro campo | Vitest `product/app/src/catalog/repository.test.ts` “lee icon y color como null por ausencia y conserva decoración, presentaciones y unidad al editar (#607)” |
| Unidad de la presentación y decoración del insumo | Rechazar una unidad inválida | Vitest `product/shared/test/dictionary.test.ts` “acepta unidad propia válida en presentaciones y rechaza una fuera del catálogo (#607)” |
| Gestionar presentaciones en ficha web y Excel | Revisar una ficha con varias presentaciones | Vitest `product/app/src/catalog/materialForm117.test.ts` “deja pendiente la presentación base sin temporada y bloquea su selección”<br>Vitest `product/app/src/catalog/sheet117.test.ts` “aplica una edición por insumo, conserva IDs, datos decorativos y otras presentaciones” |
| Gestionar presentaciones en ficha web y Excel | Pegar varias filas para el mismo insumo | Manual `docs/residencia/evidence/E-608-selector-presentaciones-web.md` “Excel conserva la compra Actual” |
| Planificar una unión de insumos sin mutar el catálogo | Unir compras de dos fichas con identificadores repetidos | Vitest `product/shared/test/merge-presentations117.test.ts` “resuelve colisiones de IDs con destino inequívoco y mapeo por material, presentación y color” |
| Planificar una unión de insumos sin mutar el catálogo | Detectar una referencia que no puede preservarse | Vitest `product/shared/test/merge-presentations117.test.ts` “diagnostica temporada base:true fuera de entero seguro sin lanzar ni devolver plan” |
| Igualdad de identidades entre las vistas de catálogo | Elegir presentación o tamaño | Edge `docs/residencia/evidence/E-614-vista-presentaciones.md` “Desde Más se elige Por separado, se recarga, se selecciona la misma presentación desde la receta y se abre el tamaño Grande real desde Inicio.” |
| Igualdad de identidades entre las vistas de catálogo | Búsqueda compuesta | Edge `docs/residencia/evidence/E-614-vista-presentaciones.md` “Las opciones sin precio se indican como pendientes y las búsquedas compuestas conservan sus coincidencias.” |
| Unión reversible de insumos | Confirmar unión | Edge `docs/residencia/evidence/E-609-union-presentaciones-v117.md` “Se confirmó el destino” |
| Unión reversible de insumos | Deshacer sin pisar cambios | Edge `docs/residencia/evidence/E-609-union-presentaciones-v117.md` “un conflicto posterior conservó el recibo” |
| Catálogo v1.18 de flores, follaje e insumos con costo por revisar y ficha | Filtrar y revisar flores e insumos | Vitest `product/app/src/ui/catalogoV118.mounted.test.ts` “Flores e insumos filtra por tipo, muestra cubeta y abre la ficha con dibujo y temporada” |
| Catálogo v1.18 de flores, follaje e insumos con costo por revisar y ficha | Editar dibujo y temporada en la ficha | sin cobertura |
| Catálogo v1.18 de flores, follaje e insumos con costo por revisar y ficha | El guardado falla o es rechazado | sin cobertura |
| Cubetas de existencias en Flores e insumos | Una flor sin existencias o con faltante | sin cobertura |
| Cubetas de existencias en Flores e insumos | El conteo cambia la cubeta | sin cobertura |
| Cubetas de existencias en Flores e insumos | Los insumos no llevan cubeta | sin cobertura |
| Conteo «En el taller» con un solo guardado y Deshacer | Se guardan solo las filas cambiadas | Vitest `product/app/src/ui/catalogoV118.mounted.test.ts` “agrupa pedidos y lo demás, habilita solo con cambios y envía un solo Change541” |
| Conteo «En el taller» con un solo guardado y Deshacer | Un renglón inválido detiene el guardado | Vitest `product/app/src/ui/catalogoV118.mounted.test.ts` “valida con mensaje, enfoca el dato inválido y conserva lo demás” |
| Conteo «En el taller» con un solo guardado y Deshacer | Rechazo, espacio o desconexión al guardar | sin cobertura |
| Conteo «En el taller» con un solo guardado y Deshacer | Reintento o doble toque del mismo guardado | sin cobertura |
| Conteo «En el taller» con un solo guardado y Deshacer | Deshacer devuelve el conteo anterior | sin cobertura |
| Conteo «En el taller» con un solo guardado y Deshacer | Fila con presentación en pausa | Vitest `product/app/src/ui/catalogoV118.mounted.test.ts` “en modo fila única oculta el buscador y respeta la pausa #615 de presentaciones” |
| Compras por periodo con compras y modo de descuento reversibles | Marcar un faltante como comprado | Vitest `product/app/src/ui/catalogoV118.mounted.test.ts` “Compras marca y desmarca con Deshacer y restaura el modo de descuento anterior” |
| Compras por periodo con compras y modo de descuento reversibles | Ver faltantes por día y pedido | sin cobertura |
| Compras por periodo con compras y modo de descuento reversibles | Cambiar y deshacer el modo de descuento | Vitest `product/app/src/ui/catalogoV118.mounted.test.ts` “Compras marca y desmarca con Deshacer y restaura el modo de descuento anterior” |
| Compras por periodo con compras y modo de descuento reversibles | Sin permiso o revisión obsoleta | sin cobertura |
| Administrar ramos v1.18 con receta, tamaños ocultables y panel de flores | Ocultar el tamaño base y volver a mostrarlo | sin cobertura |
| Administrar ramos v1.18 con receta, tamaños ocultables y panel de flores | Ocultar una variante y guardar desde v1.17 | Vitest `product/server/test/sizes118.test.ts` “guarda el contrato aditivo y recupera los ocultos si un escritor v1.17 omite la clave” |
| Administrar ramos v1.18 con receta, tamaños ocultables y panel de flores | No se puede ocultar el último tamaño visible | Vitest `product/app/src/ui/catalogoV118.mounted.test.ts` “renombra y añade tamaño en la misma tarjeta; ocultar se deshace y nunca deja cero visibles” |
| Administrar ramos v1.18 con receta, tamaños ocultables y panel de flores | Renombrar o quitar un tamaño oculto | sin cobertura |
| Administrar ramos v1.18 con receta, tamaños ocultables y panel de flores | Añadir varias flores desde el panel | Parcial: Vitest `product/app/src/ui/catalogoV118.mounted.test.ts` “el panel de flores sigue abierto al sumar, resalta al cerrar y devuelve el foco” |
| Administrar ramos v1.18 con receta, tamaños ocultables y panel de flores | Guardado o descarte fallido del ramo | sin cobertura |
| Foto del ramo con la forma final compartida y carga privada reutilizada | La foto del ramo usa la forma compartida | sin cobertura |
| Foto del ramo con la forma final compartida y carga privada reutilizada | Error al preparar o subir la foto | sin cobertura |
| Foto del ramo con la forma final compartida y carga privada reutilizada | La foto guardada sigue privada | sin cobertura |
| Name the recipe's own size | Naming the recipe's size | sin cobertura |
| Name the recipe's own size | An older bouquet without a name | sin cobertura |
| Name the recipe's own size | An invalid name from a device | sin cobertura |

### [product-data-model](../../openspec/specs/product-data-model/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Versioned product data dictionary | A product change needs a field that is not in the dictionary | sin cobertura |
| Versioned product data dictionary | An operation carries a field outside the dictionary | sin cobertura |
| Declared deltas over the spike protocol | A platform order without a quote | sin cobertura |
| Exact money and quantity representation | A fractional package | sin cobertura |
| Exact money and quantity representation | A division that is not a finite decimal | sin cobertura |
| Exact money and quantity representation | Reference prices from the configured factors | sin cobertura |
| Exact money and quantity representation | A quote with no factor-bearing cost | Manual `docs/residencia/evidence/E-494-motivo-opcional.md` “Una línea sin recargo de cuatro tercios de centavo mostró aviso al cobrar un centavo, sin bloquear la revisión ni calcular un multiplicador efectivo.” |
| Quote snapshot and freeze | The catalog changes while a quote is a draft | sin cobertura |
| Quote snapshot and freeze | A sent quote | sin cobertura |
| Quote snapshot and freeze | A snapshot predates the two modes | sin cobertura |
| Unique order identity and own lines | Two devices convert the same quote offline | Vitest `product/server/test/orders.test.ts` “allows only one of two conversions whose batches are prepared before either commits” |
| Unique order identity and own lines | The materials summary includes platform orders | sin cobertura |
| Capture audit | A payment received by another person | sin cobertura |
| Append-only payments and derived balance | A payment is corrected | sin cobertura |
| Retention of personal fields | A delivered order passes its retention period | Vitest `product/server/test/retention.test.ts` “anonimiza el pedido entregado vencido, purga sus imágenes y el dispositivo no puede devolver el dato” |
| Retention of personal fields | A cancelled order passes its retention period | sin cobertura |
| Retention of personal fields | A client with recent activity | Vitest `product/server/test/retention.test.ts` “cuenta la actividad de las fichas fusionadas y respeta un pedido abierto” |
| Retention of personal fields | Devices receive the change and cannot undo it | Vitest `product/server/test/retention.test.ts` “el teléfono se queda sin el dato: ni en el registro, ni en la edición rechazada, ni en la imagen descargada (#222)” |
| Retention of personal fields | Running twice | sin cobertura |
| Retention of personal fields | A phone with a slow clock | Vitest `product/server/test/retention-clock.test.ts` “reloj atrasado: una clienta registrada hoy con fecha de hace 800 días no se borra y conserva su fecha”<br>Vitest `product/server/test/retention-clock.test.ts` “reloj atrasado: un pedido entregado hoy con fecha de hace 40 días conserva a la destinataria”<br>Vitest `product/server/test/retention-clock.test.ts` “reloj atrasado: una cotización de hoy con fecha vieja mantiene ocupada a su clienta y la clienta no se borra” |
| Retention of personal fields | A record that arrives weeks late | Vitest `product/server/test/retention-clock.test.ts` “sin internet semanas: el borrador conserva su fecha real y su plazo cuenta desde que llegó” |
| Retention of personal fields | A period that really ran out | Vitest `product/server/test/retention-clock.test.ts` “plazo vencido de verdad: se borra igual que hoy, aunque se haya editado algo que no es personal” |
| Retention of personal fields | A phone with a fast clock | Vitest `product/server/test/retention-clock.test.ts` “reloj adelantado: el plazo cuenta desde la fecha del teléfono cuando es la más reciente” |
| Retention of personal fields | Data written before the change | Vitest `product/server/test/retention-clock.test.ts` “datos de antes del cambio: sin hora de llegada se vencen por su fecha, como hoy, y editar no les agrega una” |
| Retention of personal fields | A second delivery with the same date | Vitest `product/server/test/retention-clock.test.ts` “segunda entrega el mismo día: corregir a «En camino» y volver a entregar con la misma fecha renueva la hora” |
| Retention of personal fields | Activity that arrives during the cleanup | Vitest `product/server/test/retention-clock.test.ts` “una cotización que llega mientras corre la limpieza conserva a su clienta: se revisa en la misma escritura” |
| Retention of personal fields | The photo of a quote that changed during the cleanup | Vitest `product/server/test/retention-clock.test.ts` “la foto de una cotización que cambió durante la limpieza no se borra; una falla de KV se reintenta en la siguiente” |
| Retention of personal fields | Data written while the change was reverted | Vitest `product/server/test/retention-clock.test.ts` “reversa y vuelta a publicar: lo que entró con el código viejo cuenta desde su escritura en change_log” |
| Retention of personal fields | A date that cannot be read | Vitest `product/server/test/retention-clock.test.ts` “una fecha ilegible guardada antes de la validación cuenta desde la hora del servidor y se vence una vez”<br>Vitest `product/server/test/retention-clock.test.ts` “una fecha ilegible de antes no traba la sincronización: editar otro campo se aplica y fija la hora una sola vez” |
| Retention of personal fields | Anonymizing is not activity | Vitest `product/server/test/retention-clock.test.ts` “anonimizar no es actividad: un pedido de antes de 0004 no deja ocupada a su clienta vencida, y otra corrida no mueve nada” |
| Retention of personal fields | A date that does not exist | Vitest `product/server/test/retention-clock.test.ts` “una fecha que no existe ya no entra: el alta, la edición y el pago la rechazan” |
| Retention of personal fields | A stored date that SQLite moves to another day | Vitest `product/server/test/retention-clock.test.ts` “una fecha legada que SQLite mueve de día cuenta desde la hora del servidor: ni se borra antes ni se queda para siempre” |
| Retention of personal fields | A photo that a live record still holds | Vitest `product/server/test/retention-clock.test.ts` “una foto que un borrador nuevo reutiliza no se borra aunque se anonimice la cotización vencida que la tenía” |
| Retention of personal fields | Migration 0004 without its mark | Vitest `product/server/test/retention-clock.test.ts` “sin el marcador de 0004 la retención se pausa y lo dice, en vez de borrar por la fecha del teléfono” |
| Retention of personal fields | A record skipped during the run | Vitest `product/server/test/retention-clock.test.ts` “si una corrida salta un registro vencido porque cambió a medio camino, el estado dice incompleto y la siguiente lo borra” |
| Retention of personal fields | The phone keeps copies outside the record | sin cobertura |
| Retention of personal fields | An unsent change meets the retention | sin cobertura |
| Retention of personal fields | An unresolved rejection has another change behind it | sin cobertura |
| Retention of personal fields | The cleanup is interrupted | sin cobertura |
| Workshop pricing stores both calculation inputs | Starting from the historical seed | sin cobertura |
| Workshop pricing stores both calculation inputs | Starting from a named reference | sin cobertura |
| Workshop pricing stores both calculation inputs | Reading an existing v3 price pair | sin cobertura |
| Workshop pricing stores both calculation inputs | An existing v3 pair still has seed names | sin cobertura |
| Workshop pricing stores both calculation inputs | A derived value cannot be stored | sin cobertura |
| Versioned and atomic pricing synchronization | An old app has a saved price edit | sin cobertura |
| Versioned and atomic pricing synchronization | An old app tries to save after a new app | sin cobertura |
| Versioned and atomic pricing synchronization | Two phones edit at the same revision | sin cobertura |
| Versioned and atomic pricing synchronization | A malformed pricing patch comes in a v3 envelope | sin cobertura |
| Delivery rules synchronize by row operations | Write without baseRevision | Vitest `product/server/test/delivery.test.ts` “el Worker exige baseRevision para turnos, zonas y fechas sin envío, como para los precios” |
| Delivery rules synchronize by row operations | Two phones change different rows | Vitest `product/server/test/delivery.test.ts` “dos teléfonos cambian filas distintas: el segundo reaplica su operación sobre la lista nueva y entran las dos, sin preguntar” |
| Delivery rules synchronize by row operations | Two phones change the same hours | Vitest `product/server/test/delivery.test.ts` “los dos cambian las horas del mismo turno: queda la del otro teléfono y se pregunta; «Usar la mía» la escribe encima”<br>Vitest `product/server/test/delivery.test.ts` “«Conservar la otra» no escribe nada” |
| Delivery rules synchronize by row operations | Shift with future orders gets new hours | sin cobertura |
| Delivery rules synchronize by row operations | Back to hours an earlier row has | sin cobertura |
| Delivery rules synchronize by row operations | Same patch written twice while offline | Vitest `product/server/test/delivery.test.ts` “M1: apagar, encender y volver a apagar el lunes sin red deja el lunes apagado en los dos teléfonos y ningún conflicto suelto” |
| Delivery rules synchronize by row operations | The phone's storage lists conflicts in another order | Vitest `product/server/test/delivery.test.ts` “N1: apagar, encender y volver a apagar el sábado deja el sábado apagado aunque la tienda liste los conflictos por opId, como IndexedDB”<br>Vitest `product/server/test/delivery.test.ts` “N1: renombrar A a B y luego B a C con la tienda listando al revés deja C, sin pregunta falsa” |
| Delivery rules synchronize by row operations | Earlier rows do not fill the shown shifts | Vitest `product/server/test/delivery.test.ts` “acepta 10 a la vista con filas anteriores escondidas, y rechaza 11 a la vista o más filas que el tope técnico” |
| Delivery rules synchronize by row operations | Stored rows reach their limit | Vitest `product/server/test/delivery.test.ts` “acepta 10 a la vista con filas anteriores escondidas, y rechaza 11 a la vista o más filas que el tope técnico” |
| Protect the private v1.17 options on one quote record | Check the draft envelope | Manual `docs/residencia/evidence/E-498-borrador-protegido.md` “Taller, autor o propuesta incorrectos, una proyección alterada, un adjunto, la opción inactiva dañada y el exceso de tamaño fueron rechazados.” |
| Protect the private v1.17 options on one quote record | Preserve protected edits | Manual `docs/residencia/evidence/E-498-borrador-protegido.md` “Repetir la operación no duplicó la cotización y la versión atrasada de otro dispositivo no sustituyó las dos opciones actualizadas.” |
| Protect the private v1.17 options on one quote record | Respect retention and recovery | Manual `docs/residencia/evidence/E-498-borrador-protegido.md` “La restauración privada recuperó las dos opciones, la mensual excluyó el contenido privado y el servidor rechazó reintroducirlo tras la anonimización.” |
| Revisar actualizaciones de presentaciones de un insumo existente | Dos dispositivos editan la misma lista | Vitest `product/server/test/sync.test.ts` “rechaza el segundo cambio con la misma base sin borrar la lista anterior” |
| Revisar actualizaciones de presentaciones de un insumo existente | Dos operaciones encadenadas desde el mismo dispositivo | Manual `docs/residencia/evidence/E-611-revision-presentaciones.md` “39 pruebas correctas” |
| Revisar actualizaciones de presentaciones de un insumo existente | Rechazar una actualización sin revisión | Vitest `product/server/test/sync.test.ts` “rechaza una actualización de presentaciones sin revisión base, incluso null” |
| Identidad de existencia por presentación | Leer un saldo guardado con formato anterior | Vitest `product/app/src/order/shelfStore117.test.ts` “lee y codifica saldos separados por presentación sin mover el saldo legado” |
| Conciliar existencias por identidad de presentación | Compra legada comprobable | Vitest `product/shared/test/migrate-presentation-stock117.test.ts` “migra una clave legada null a la presentación actual y conserva modes, bought, cantidad e instante” |
| Conciliar existencias por identidad de presentación | Cambio simultáneo o interrupción | Vitest `product/shared/test/migrate-presentation-stock117.test.ts` “undo exacto, idempotente tras restaurar completo y diagnostica cambios posteriores o estados parciales” |
| Versión de sincronización para catálogo con presentaciones | Pestaña abierta con versión anterior | Manual `docs/residencia/evidence/E-615-activacion-presentaciones.md` “El envío con sobre versión 4 recibe 426 y mantiene la base.” |
| Versión de sincronización para catálogo con presentaciones | Cola anterior desde lector actualizado | Manual `docs/residencia/evidence/E-615-activacion-presentaciones.md` “Una operación de precios guardada con versión 4 se acepta en el nuevo sobre, conserva la revisión y al repetir devuelve el mismo registro.” |
| Conditional client phone is validated on the real write path | Create WhatsApp or Teléfono without a phone | Vitest `product/server/test/client-phone117.test.ts` “rechaza crear WhatsApp o Teléfono sin número y guarda los otros cinco canales vacíos” |
| Conditional client phone is validated on the real write path | Other channels may omit the phone | Vitest `product/server/test/client-phone117.test.ts` “rechaza crear WhatsApp o Teléfono sin número y guarda los otros cinco canales vacíos” |
| Conditional client phone is validated on the real write path | Legacy rows remain readable and unchanged writes stay valid | Vitest `product/server/test/client-phone117.test.ts` “una fila legacy WhatsApp sin teléfono se edita en nombre/notas y rechaza canal obligatorio sin número” |
| Existing channels and records survive without destructive migration | Legacy channel survives edit and deploy | Vitest `product/server/test/client-phone117.test.ts` “conserva plataforma/legacy sin coerción y permite cambiarlo a un canal opcional sin número” |
| Existing channels and records survive without destructive migration | Data survives rollback | Manual `docs/residencia/evidence/E-645-clientes-club-v118.md` “El Worker c8eb86f9 lee con el enlace previo la ficha escrita por el candidato” |
| Duplicate phone offers the existing profile without automatic merge | Save with an existing phone | Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Alta ofrece la ficha existente y no persiste otra” |
| Duplicate phone offers the existing profile without automatic merge | Existing duplicates are not merged automatically | Vitest `product/server/test/client-phone117.test.ts` “dos altas con el mismo teléfono siguen separadas: el Worker no fusiona automáticamente” |
| Persistencia lateral compatible de marcas de cotización | Crear, leer y quitar marcas sin tocar quote | Parcial: Vitest `product/server/test/quote-marks118.test.ts` “creates marks without touching quote and accepts v1.17 edits on active and archived quotes” |
| Persistencia lateral compatible de marcas de cotización | Concurrencia, reintento y permisos | Vitest `product/server/test/quote-marks118.test.ts` “handles stale revision, idempotent replay, archive + bin, admin recovery and 15-minute own undo” |
| Persistencia lateral compatible de marcas de cotización | Cotización muerta o descartada | Vitest `product/server/test/quote-marks118.test.ts` “rejects future stamps on create and update, malformed patches and dead/discarded quotes” |
| Persistencia lateral compatible de marcas de cotización | Respaldos y retención | Parcial: Vitest `product/server/test/workshop-backup.test.ts` “preserves a quote and its quoteMarks118 sidecar exactly through backup and restore” |
| Proyección compatible y convivencia de versiones | Lector v1.17 con filas laterales presentes | Manual `docs/residencia/evidence/E-647-cotizar-v118.md` “Pull de c8eb86f9 lee la cotización creada por candidato con la marca en D1” |
| Proyección compatible y convivencia de versiones | Proyección v1.18 y recuperación | Parcial: Vitest `product/app/src/quote/marks118.test.ts` “reads the single Más → Papelera entry kind quote and ignores orphan/private rows” |
| Proyección compatible y convivencia de versiones | Rollout y rollback ejecutables | Parcial: Manual `docs/residencia/evidence/E-647-cotizar-v118.md` “El Worker anterior usa el enlace existente y conserva la marca en el mismo D1” |
| Proyección de visibilidad v1.18 de tamaños | Tamaño base y variantes ocultas en la proyección | sin cobertura |
| Contrato único v1.18 de tamaños ocultos compatibles con base y variantes | Ocultar el tamaño base y una variante | Vitest `product/server/test/sizes118.test.ts` “guarda el contrato aditivo y recupera los ocultos si un escritor v1.17 omite la clave” |
| Contrato único v1.18 de tamaños ocultos compatibles con base y variantes | Escritor v1.17 reconstruye variants | Vitest `product/server/test/sizes118.test.ts` “guarda el contrato aditivo y recupera los ocultos si un escritor v1.17 omite la clave” |
| Contrato único v1.18 de tamaños ocultos compatibles con base y variantes | Desocultar es explícito | Vitest `product/server/test/sizes118.test.ts` “desocultar con lista vacía es explícito y manda sobre la recuperación” |
| Contrato único v1.18 de tamaños ocultos compatibles con base y variantes | Referencias inválidas, duplicadas o alias | sin cobertura |
| Contrato único v1.18 de tamaños ocultos compatibles con base y variantes | Receta y tamaño anteriores permanecen | Vitest `product/app/src/catalog/sizes118.test.ts` “marca ocultos en fromModel117 pero conserva la talla para historial y precios” |
| Conservación de existencias, alias e historial en datos v1.18 | Conteo atómico y reversa | sin cobertura |
| Conservación de existencias, alias e historial en datos v1.18 | Presentación en pausa | Vitest `product/app/src/ui/catalogoV118.mounted.test.ts` “en modo fila única oculta el buscador y respeta la pausa #615 de presentaciones” |
| Conservación de existencias, alias e historial en datos v1.18 | Rollback y lectura de datos previos y nuevos | Manual `docs/residencia/evidence/E-649-catalogo-v118.md` “El Worker c8eb86f9 lee del mismo D1 el ramo de la versión candidata y retiene sus metadatos” |
| Política lateral de limpieza del taller compatible con lectores previos | Cliente v1.17 lee datos con política nueva | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “retention118-sync.test.ts” |
| Política lateral de limpieza del taller compatible con lectores previos | Restaurar respaldo con política activa | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “la restauración rota la época y desactiva la purga” |
| Política lateral de limpieza del taller compatible con lectores previos | Política inválida o versión desconocida | sin cobertura |
| Archivo automático reversible de pedidos entregados a 7 días sin rearchivar la misma entrega | Pedido entregado cumple 7 días | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “retention118.test.ts” |
| Archivo automático reversible de pedidos entregados a 7 días sin rearchivar la misma entrega | Sacar del archivo no rearchiva la misma entrega | sin cobertura |
| Archivo automático reversible de pedidos entregados a 7 días sin rearchivar la misma entrega | Contrato de #648 en borrador local sin congelar | sin cobertura |
| Archivo automático reversible de pedidos entregados a 7 días sin rearchivar la misma entrega | Contrato de pedidos pendiente | sin cobertura |
| Purga a 30 días solo opt-in, confirmada, no retroactiva y exclusiva de elegibles | Elemento antiguo en Papelera al activar | sin cobertura |
| Purga a 30 días solo opt-in, confirmada, no retroactiva y exclusiva de elegibles | Elemento elegible posterior a la activación | sin cobertura |
| Purga a 30 días solo opt-in, confirmada, no retroactiva y exclusiva de elegibles | Restaurar y volver a la Papelera | sin cobertura |
| Purga a 30 días solo opt-in, confirmada, no retroactiva y exclusiva de elegibles | Purga apagada o sin confirmación | sin cobertura |
| Purga a 30 días solo opt-in, confirmada, no retroactiva y exclusiva de elegibles | Marca de cliente con fecha antigua no adelanta la elegibilidad | sin cobertura |
| Purga a 30 días solo opt-in, confirmada, no retroactiva y exclusiva de elegibles | Entrada sin instante de servidor fiable | sin cobertura |
| Acciones manuales Vaciar y Borrar definitivo en el mismo contrato de limpieza | Vaciar o borrar un elemento con confirmación y deshacer real | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “Papelera con pendiente/Deshacer/VACIAR” |
| Acciones manuales Vaciar y Borrar definitivo en el mismo contrato de limpieza | Vence la ventana de deshacer | sin cobertura |
| Acciones manuales Vaciar y Borrar definitivo en el mismo contrato de limpieza | La acción manual no es la purga automática | sin cobertura |
| Acciones manuales Vaciar y Borrar definitivo en el mismo contrato de limpieza | Colaboradora, offline o selección ajena | sin cobertura |
| Acciones manuales Vaciar y Borrar definitivo en el mismo contrato de limpieza | Dependencias, dinero o medios | sin cobertura |
| Compatibilidad de bajas y retención sin datos nuevos en registros canónicos | Baja purgada llega a cliente previo | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “lector/escritor v1.17 congelado recibe la página de pull” |
| Compatibilidad de bajas y retención sin datos nuevos en registros canónicos | Retención de privacidad vigente | sin cobertura |
| Calendar retirement metadata lives in a versioned lateral record | Legacy calendar remains unchanged and readable | Parcial: Vitest `product/shared/test/sidecars118.test.ts` “calendarMeta118 solo guarda ids fijos únicos con versión 1 y nunca cambia dates117” |
| Calendar retirement metadata lives in a versioned lateral record | Remove and restore a fixed annual date | Parcial: Edge `docs/residencia/evidence/E-653-fechas-ventas-mi-pagina-v118.md` “Navidad” |
| Calendar retirement metadata lives in a versioned lateral record | Concurrent or invalid lateral write is safe | Parcial: Vitest `product/server/test/sidecars118.test.ts` “dos sesiones concurrentes sobre el lateral: el CAS deja una sola ganadora y el canónico no cambia” |
| Review metadata and featured selection live in a lateral record tied to canonical ids and keys | Legacy page117 remains valid | sin cobertura |
| Review metadata and featured selection live in a lateral record tied to canonical ids and keys | Save review metadata and featured choice laterally | sin cobertura |
| Review metadata and featured selection live in a lateral record tied to canonical ids and keys | Hidden or removed review never leaks its metadata or featured id | Parcial: Vitest `product/shared/test/sidecars118.test.ts` “los metadatos solo aplican a la reseña canónica con mismo id y key; destacada oculta no sale” |
| Frozen v1.17 reader and writer remain compatible with new records and records survive code rollback | Frozen v1.17 reader receives new records | Parcial: Vitest `product/shared/test/v117-frozen-compat.test.ts` “el lector v1.17 recibe pull con canónicos nuevos y laterales sin fallar y lee lo mismo” |
| Frozen v1.17 reader and writer remain compatible with new records and records survive code rollback | Old writer changes canonical records after laterals exist | Parcial: Vitest `product/shared/test/v117-frozen-compat.test.ts` “el escritor v1.17 actualiza canónicos y conserva id, versión y contenido de los laterales” |
| Frozen v1.17 reader and writer remain compatible with new records and records survive code rollback | Code rollback and redeploy without snapshot | Parcial: Vitest `product/shared/test/v117-frozen-compat.test.ts` “rollback solo de código y re-despliegue: IDs/versiones estables, sin instantánea ni pérdida” |
| Cost freshness and selective price publication use existing records | Fresh review publishes an authorized price | sin cobertura |
| Cost freshness and selective price publication use existing records | Expired review pauses publication | sin cobertura |
| Cost freshness and selective price publication use existing records | Review action is scoped and permission-checked | sin cobertura |
| Public page exposes only visible authorized metadata and never exposes private recortes | Public response includes only visible authorized review data | sin cobertura |
| Public page exposes only visible authorized metadata and never exposes private recortes | Legacy empty storefront does not hide the packaged catalog | Parcial: Vitest `product/shared/test/landing-pagina-datos.test.ts` “respuesta pública real: un legado vacío sin señal deja el paquete nuevo; el vacío explícito v1.18 queda en cero” |
| Public page exposes only visible authorized metadata and never exposes private recortes | Old and new landing readers stay compatible | sin cobertura |
| Public page exposes only visible authorized metadata and never exposes private recortes | Public route contract and privacy remain unchanged | sin cobertura |
| Photos, permissions and retention survive without destructive migration | Existing data survives deploy and rollback | sin cobertura |
| Photos, permissions and retention survive without destructive migration | Privacy and permissions fail closed | sin cobertura |

### [product-experience](../../openspec/specs/product-experience/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Visual ground truth | A change adds a screen | sin cobertura |
| Visual ground truth | A variant is chosen by delegation | sin cobertura |
| Florist language | A screen uses a system word | sin cobertura |
| Florist language | A code token looks like a banned word | sin cobertura |
| The app opens on Hoy | The app opens | sin cobertura |
| The app opens on Hoy | More quotes than fit in Hoy | sin cobertura |
| Brand identity | The phone has no internet | sin cobertura |
| Accessible and calm interaction | Reduced motion is on | sin cobertura |
| Accessible and calm interaction | Pressing while the app is busy | sin cobertura |
| Accessible and calm interaction | Haptics are off or silent | sin cobertura |
| Accessible and calm interaction | Saving state in plain words | sin cobertura |
| Accessible and calm interaction | Something needs the florist | sin cobertura |
| Accessible and calm interaction | A feature that does not exist yet | sin cobertura |
| Screens follow the client card | Opening a bouquet to quote it | sin cobertura |
| Screens follow the client card | A screen drifts back to generic pieces | sin cobertura |
| Web that feels installed | Searching on an iPhone | sin cobertura |
| Web that feels installed | Tapping a button on Android | sin cobertura |
| Web that feels installed | The status bar | sin cobertura |
| Order screens follow the visual contract and the pilot boundary | Order screens match the visual contract | sin cobertura |
| Order screens follow the visual contract and the pilot boundary | Pilot scope gate | sin cobertura |
| One place per destination | Looking for the Excel import | sin cobertura |
| One place per destination | Opening clients | sin cobertura |
| Ajustes explains itself with real data | Reading what prices do | sin cobertura |
| Ajustes explains itself with real data | Catalog without a priced bouquet | sin cobertura |
| Ajustes explains itself with real data | Changing the deposit | sin cobertura |
| Preferences stay on this phone | Turning vibration off | sin cobertura |
| Preferences stay on this phone | Turning order reminders off | sin cobertura |
| Preferences stay on this phone | Preferences never leave the phone | sin cobertura |
| Reorganized screens avoid generic AI patterns | A reorganized screen drifts back to generic patterns | sin cobertura |
| Reorganized screens avoid generic AI patterns | Catálogo drifts back to chips, eyebrows or white cards | sin cobertura |
| Reorganized screens avoid generic AI patterns | Clientes drifts back to quoting or order data | sin cobertura |
| Reorganized screens avoid generic AI patterns | Comparing with the approved prototype | sin cobertura |
| Reorganized screens avoid generic AI patterns | Comparing Clientes with its approved design | sin cobertura |
| Reorganized screens avoid generic AI patterns | A newcomer reads the client file | sin cobertura |
| Precios y descuentos muestra los precios del taller | Pricing the demonstration bouquet | sin cobertura |
| Precios y descuentos muestra los precios del taller | A bouquet includes an add-on charged at its own price | sin cobertura |
| Precios y descuentos muestra los precios del taller | No calculable example is available | sin cobertura |
| The price editor keeps one principal price and previews edits | Live adjustment | sin cobertura |
| The price editor keeps one principal price and previews edits | Adding an incomplete price or reaching the limit | sin cobertura |
| The price editor keeps one principal price and previews edits | Discarding a change | sin cobertura |
| The price editor keeps one principal price and previews edits | Closing a review without an overwrite | sin cobertura |
| The price editor keeps one principal price and previews edits | An old label is a percentage | sin cobertura |
| The quote editor follows alternative B | A long recipe | sin cobertura |
| The quote editor follows alternative B | Selecting size or reason | sin cobertura |
| Special date reminders | Ajustes displays Fechas especiales switch and upcoming dates inline | sin cobertura |
| Special date reminders | Turning one date off | sin cobertura |
| Special date reminders | «Día de la Mujer» is not a Mexican date | sin cobertura |
| Special date reminders | Turning every reminder off | sin cobertura |
| Special date reminders | Removing her own date | sin cobertura |
| Special date reminders | Opening dates saved by an earlier version | sin cobertura |
| Special date reminders | Damaged saved dates | sin cobertura |
| Special date reminders | Tapping a special date reminder opens Precios y descuentos without saving automatically | sin cobertura |
| Catalog B navigation, independent scroll and direct add | Switching views by tap, keyboard or horizontal gesture | sin cobertura |
| Catalog B navigation, independent scroll and direct add | Independent vertical scroll position | sin cobertura |
| Catalog B navigation, independent scroll and direct add | Using Catálogo with enlarged text | sin cobertura |
| Catalog B navigation, independent scroll and direct add | Tabbing through Catálogo on the web | sin cobertura |
| Catalog B navigation, independent scroll and direct add | Direct add for the active side | sin cobertura |
| Catalog B navigation, independent scroll and direct add | Returning from a supply file keeps the side | sin cobertura |
| Supply file edited in place with a tappable photo | Adding a flower | sin cobertura |
| Supply file edited in place with a tappable photo | Buying by package | sin cobertura |
| Supply file edited in place with a tappable photo | Leaving with changes | sin cobertura |
| Supply file edited in place with a tappable photo | Changing the photo | sin cobertura |
| Supply file edited in place with a tappable photo | The supply file drifts back to a form | sin cobertura |
| Enlarged text keeps every word whole | 200 % text on a small phone | sin cobertura |
| Enlarged text keeps every word whole | Standard text | sin cobertura |
| Enlarged text keeps every word whole | A screen drifts back to breaking words | sin cobertura |
| Confirmations and secondary actions keep the house look | Leaving the bouquet file with changes | sin cobertura |
| Confirmations and secondary actions keep the house look | Deleting a bouquet | sin cobertura |
| Confirmations and secondary actions keep the house look | Cancelling an order | sin cobertura |
| Confirmations and secondary actions keep the house look | A white box comes back | sin cobertura |
| Florist sounds mark the shop's achievements | Registering the payment that settles an order | Vitest `product/app/src/platform/sounds.native.test.ts` “suenan las monedas solo cuando el pago cubre el saldo que quedaba”<br>Vitest `product/app/src/ui/soundMoments.test.ts` “el pago elige moneda o monedas y la anulación no suena” |
| Florist sounds mark the shop's achievements | Turning sounds off | Vitest `product/app/src/platform/sounds.native.test.ts` “con «Sonidos» apagado no carga el audio ni toca nada, y al encender vuelve a sonar” |
| Florist sounds mark the shop's achievements | Phone in silent mode | Vitest `product/app/src/platform/sounds.native.test.ts` “fija una vez el modo que calla en silencio y no pausa otras apps, y toca la toma de cada momento” |
| Florist sounds mark the shop's achievements | Cancelling a payment | sin cobertura |
| Florist sounds mark the shop's achievements | Web app | Vitest `product/app/src/platform/sounds.native.test.ts` “no hay sonidos y el ajuste no se ofrece” |
| Florist sounds mark the shop's achievements | Returning from the share sheet | sin cobertura |
| Notices, sections, states and unsaved exits keep the house look | Leaving the supply file with changes | sin cobertura |
| Notices, sections, states and unsaved exits keep the house look | Leaving the supply file with the system's Back | sin cobertura |
| Notices, sections, states and unsaved exits keep the house look | Leaving the load from Excel with a list ready | sin cobertura |
| Notices, sections, states and unsaved exits keep the house look | Leaving the load from Excel with nothing to lose | sin cobertura |
| Notices, sections, states and unsaved exits keep the house look | Leaving a counter sale without saving | sin cobertura |
| Notices, sections, states and unsaved exits keep the house look | A payment cannot be saved | sin cobertura |
| Notices, sections, states and unsaved exits keep the house look | The order footer | sin cobertura |
| Notices, sections, states and unsaved exits keep the house look | Picking a bouquet to quote | sin cobertura |
| Notices, sections, states and unsaved exits keep the house look | A practice order | sin cobertura |
| Notices, sections, states and unsaved exits keep the house look | A card or pill comes back | sin cobertura |
| Notices, sections, states and unsaved exits keep the house look | Signing in on a phone with work done without an account | sin cobertura |
| Notices, sections, states and unsaved exits keep the house look | Forgetting the key | sin cobertura |
| The app keeps the house details on every screen | Twin rows in Precios | sin cobertura |
| The app keeps the house details on every screen | Dates in an order | sin cobertura |
| The app keeps the house details on every screen | A screen drifts back | sin cobertura |
| The gold bow reads as a bow | The bow beside a new order | sin cobertura |
| Every screen belongs to a declared flow | A screen is added without a flow | Vitest `product/app/src/flows/flowContract.test.ts` “fails when a screen is added without a flow, also as an arrow function” |
| Every screen belongs to a declared flow | A step points to a removed screen | Vitest `product/app/src/flows/flowContract.test.ts` “fails when a step points to a screen that no longer exists” |
| Every screen belongs to a declared flow | An action deletes something or moves money | Vitest `product/app/src/flows/flowContract.test.ts` “fails when an action that deletes or moves money declares no way back” |
| Every screen belongs to a declared flow | A designer starts a screen | sin cobertura |
| Ajustes takes nothing away without a way back | Discarding price changes by mistake | sin cobertura |
| Ajustes takes nothing away without a way back | Taking away the notice of a bouquet that never reached the account | sin cobertura |
| Ajustes takes nothing away without a way back | Two rejected changes of the same bouquet | sin cobertura |
| Ajustes takes nothing away without a way back | A client that a quote still names | sin cobertura |
| Ajustes takes nothing away without a way back | Taking away the notice of a bouquet the account has | sin cobertura |
| Ajustes takes nothing away without a way back | The phone locks or another account enters | sin cobertura |
| The phone's status bar is readable | Opening a cream screen | sin cobertura |
| Light web start with its fonts offline | Opening without a connection | sin cobertura |
| Light web start with its fonts offline | A path the host would redirect | sin cobertura |
| Light web start with its fonts offline | A font left out of the offline copy | sin cobertura |
| Light web start with its fonts offline | A quiet poll | Vitest `product/app/src/shell/syncRefresh.test.ts` “el segundo sondeo sin novedades no redibuja, pero la hora avanza” |
| Light web start with its fonts offline | A poll with news | Parcial: Vitest `product/app/src/shell/syncRefresh.test.ts` “redibuja con una descarga, un envío o un cambio de permiso de pedidos” |
| Light web start with its fonts offline | The read for the screens fails | sin cobertura |
| Light web start with its fonts offline | An older read ends last | sin cobertura |
| Light web start with its fonts offline | Phones keep their fonts | sin cobertura |
| Foto en espera con esqueleto | Foto que baja del servidor | Edge `docs/residencia/evidence/E-068-skeleton-loading-l03-p14.md` “una foto ficticia retrasada 3.5 s: marco en su color, silueta y foto” |
| Foto en espera con esqueleto | Ramo sin foto | Vitest `product/app/src/ui/skeletonState.test.ts` “la foto gana en cuanto llega y el dibujo solo sale cuando de verdad no hay foto” |
| Foto en espera con esqueleto | Espera larga | Vitest `product/app/src/ui/skeletonState.test.ts` “entra quieto y solo pulsa si la espera pasa de 1 s” |
| Foto en espera con esqueleto | Descarga que se queda a medias | sin cobertura |
| Foto en espera con esqueleto | Menos movimiento | Vitest `product/app/src/ui/skeletonState.test.ts` “sin pulso cuando la persona pidió menos movimiento; con pulso de opacidad, sin brillo, si no” |
| Foto en espera con esqueleto | Lector de pantalla | Vitest `product/app/src/ui/skeletonState.test.ts` “el bloque es decorativo: queda fuera del lector, que no repite «Cargando» por cada foto” |
| The saving indicator never claims what is not true | No network and nothing waiting | Vitest `product/app/src/ui/saveStatus.test.ts` “sin red y sin nada por enviar dice «Sin conexión», a secas, sin palomita (decisión de Fable, Major 6)” |
| The saving indicator never claims what is not true | Copies to capture again | Vitest `product/app/src/ui/saveStatus.test.ts` “las copias por recapturar cuentan como por resolver, igual que las filas de «Guardado»” |
| A cancelled order owes nothing and takes no new payment | Paying a cancelled order | Vitest `product/app/src/order/payments.test.ts` “no anota un pago nuevo en un pedido cancelado y sí deja anular el anterior (lote 1, V2)” |
| A cancelled order owes nothing and takes no new payment | Reversing after cancelling | Vitest `product/app/src/order/payments.test.ts` “no anota un pago nuevo en un pedido cancelado y sí deja anular el anterior (lote 1, V2)” |
| A saved payment says how much and what is left | Settling the balance | Vitest `product/app/src/ui/OrdersComponents.test.ts` “el aviso del pago no afirma un saldo que no se volvió a leer”<br>Vitest `product/app/src/ui/OrdersComponents.test.ts` “muestra el saldo de un pedido con %s centavos pagados y solo cobra lo que falta” |
| A saved payment says how much and what is left | Paying more than what is left | Vitest `product/app/src/ui/OrdersComponents.test.ts` “un importe mayor que lo que falta se confirma como saldo a favor antes de guardar (lote 1, R2 de Fable, punto 4)” |
| A saved payment says how much and what is left | A view not read again | Vitest `product/app/src/ui/OrdersComponents.test.ts` “Major 2 (R3): un cancelado no muestra lo pagado viejo y ofrece volver a leer”<br>Vitest `product/app/src/ui/ordersMounted.test.ts` “Y: la agenda con «Saldo por leer» lleva el mismo aviso fijo con «Volver a leer»”<br>Vitest `product/app/src/shell/useSession.test.ts` “«Volver a leer el pedido» (R3, T): si la lectura falla sigue pendiente con su aviso; si funciona, lo quita” |
| Base design system with Day and Night tokens | Night scheme | Vitest `product/app/src/ui/system/Button.test.ts` “en Noche el primario se invierte: lleno marfil con texto oscuro”<br>Vitest `product/app/src/ui/system/Pills.test.ts` “cada tono lee a 4.5:1 en Día y en Noche” |
| Base design system with Day and Night tokens | Reduced motion | Vitest `product/app/src/ui/system/BottomSheet.test.ts` “con «Reducir movimiento» no se desplaza: solo funde”<br>Edge `docs/residencia/evidence/E-080-sistema-base-p45.md` “movimiento reducido medidos” |
| Base design system with Day and Night tokens | Busy button | Vitest `product/app/src/ui/system/Button.test.ts` “ocupado: dice «Registrando…», muestra indicador y queda bloqueado”<br>Vitest `product/app/src/ui/system/Button.test.ts` “dos toques antes del repintado escriben una sola vez” |
| Component showcase only in development and QA | Production build | Vitest `product/app/src/ui/system/vitrinaGate.test.ts` “abre en desarrollo o con EXPO_PUBLIC_VITRINA=1, nunca en producción”<br>Edge `docs/residencia/evidence/E-080-sistema-base-p45.md` “no llega a la exportación de producción” |
| Component showcase only in development and QA | Large text | Edge `docs/residencia/evidence/E-080-sistema-base-p45.md` “95 tomas, 0 problemas; texto ×2 medido” |
| Quote editor on the base system with a counter view | Cost stays out of the screen | sin cobertura |
| Quote editor on the base system with a counter view | Tariff names | sin cobertura |
| Quote editor on the base system with a counter view | Remove a flower with undo | Vitest `product/app/src/ui/QuoteFlow.test.ts` “el − de cada flor la puede quitar con «Deshacer»; con una sola línea se detiene en uno”<br>Vitest `product/app/src/ui/QuoteFlow.test.ts` “«Deshacer» del aviso devuelve la línea a su lugar (m3)” |
| Quote editor on the base system with a counter view | Day until lote 7 | Vitest `product/app/src/ui/system/vitrinaGate.test.ts` “pinta Día en producción aunque el enlace pida Noche” |
| Quote editor on the base system with a counter view | Large text | Edge `docs/residencia/evidence/E-082-editor-cotizacion-p50.md` “tras la ronda 1 de QA, 28 de 28” |
| Quote card on the base system | Ready to send | Parcial: Vitest `product/app/src/ui/QuoteShareScreen.test.ts` “lista para enviar: el documento lleva foto opcional, nombre, «Para», precio, anticipo, vigencia y la marca; el pie dice el precio y «Enviar»” |
| Quote card on the base system | Shared | Vitest `product/app/src/ui/QuoteShareScreen.test.ts` “por responder: «Ya aceptó» en el pie; la otra respuesta, compartir otra vez, otra versión, «No la mandé» y cancelar en «⋮»” |
| Quote card on the base system | Without a photo | Vitest `product/app/src/ui/QuoteShareScreen.test.ts` “sin foto, el documento no guarda hueco ni pide «Agrega una foto»” |
| Quote card on the base system | Day paper in Night | Vitest `product/app/src/ui/QuoteShareScreen.test.ts` “en Noche la banda dice que la imagen sale en papel claro; en Día no hace falta” |
| Quote card on the base system | Large text | Edge `docs/residencia/evidence/E-083-tarjeta-cotizacion-p51.md` “24 de 24 sin hallazgos” |
| Reserve an order on the base system | With the promised deposit | Vitest `product/app/src/ui/ReserveSteps.test.ts` “a domicilio pide turno y calle; el envío se suma a lo que falta y no al anticipo” |
| Reserve an order on the base system | Without a date | Vitest `product/app/src/ui/ReserveSteps.test.ts` “el calendario dice cuántos pedidos hay y apaga los días sin envío; sin día no deja seguir” |
| Reserve an order on the base system | Without a deposit | Vitest `product/app/src/ui/ReserveSteps.test.ts` “«Todavía no» aparta sin pago ni motivo” |
| Reserve an order on the base system | Less than 48 hours | Vitest `product/app/src/ui/ReserveSteps.test.ts` “con menos de 48 horas avisa y deja seguir; un día sin envío también” |
| Reserve an order on the base system | A day without delivery | Vitest `product/app/src/ui/ReserveSteps.test.ts` “un día sin envíos lo dice y ofrece cambiarlo; cambiar el día quita el turno” |
| Reserve an order on the base system | Large text | Edge `docs/residencia/evidence/E-084-apartar-pedido-p52.md` “Apartar: 20 de 20 sin hallazgos” |
| Request a stable Android download in the v1.17 interface | Request a verified file | Edge `docs/residencia/evidence/E-457-accion-android.md` “Dos activaciones durante la misma búsqueda solicitan un solo archivo.” |
| Request a stable Android download in the v1.17 interface | Recover in place or leave | Edge `docs/residencia/evidence/E-457-accion-android.md` “Salir durante la espera impide que la respuesta abra el archivo.” |
| Request a stable Android download in the v1.17 interface | Use either placement | Edge `docs/residencia/evidence/E-457-accion-android.md` “A 360 px coincide la caja de referencia en ambas posiciones.” |
| Render the approved v1.17 welcome screen | Choose a permitted entry | Edge `docs/residencia/evidence/E-459-bienvenida.md` “Un toque en cada destino deja una única llamada a la acción escogida.” |
| Render the approved v1.17 welcome screen | Restrict guest use | Edge `docs/residencia/evidence/E-459-bienvenida.md` “Con invitada restringida, la opción desaparece y queda el requisito de iniciar sesión.” |
| Render the approved v1.17 welcome screen | Open at different widths | Edge `docs/residencia/evidence/E-459-bienvenida.md` “El ensayo a 320 con ampliación de texto al 200 % permite recorrer los controles sin desbordamiento horizontal.” |
| Navigate v1.17 account entry forms | Open and leave sign-in | Edge `docs/residencia/evidence/E-461-formularios.md` “Al volver a abrir el acceso, correo y clave quedan vacíos y la clave se oculta.” |
| Navigate v1.17 account entry forms | Request access | Edge `docs/residencia/evidence/E-461-formularios.md` “Con claves distintas no se envía la solicitud. Tras corregirlas, el alta queda pendiente sin abrir el taller.” |
| Navigate v1.17 account entry forms | Open recovery | Edge `docs/residencia/evidence/E-461-formularios.md` “Recuperar acceso pide solo el correo y explica que no se envió ningún mensaje.” |
| Navigate v1.17 account entry forms | Leave an outstanding request | Edge `docs/residencia/evidence/E-461-formularios.md` “Un segundo envío durante la espera no duplica el intento y su respuesta tardía no altera la nueva vista.” |
| Connect the v1.17 welcome to the installed workshop session | Select the entry by installation | Edge `docs/residencia/evidence/E-463-entrada-conectada.md` “Al faltar el destino o pertenecer a otro taller, se conserva el arranque anterior sin solicitudes de identidad.” |
| Connect the v1.17 welcome to the installed workshop session | Require a session | Edge `docs/residencia/evidence/E-463-entrada-conectada.md` “Después de entrar como invitada, la misma instalación exige la cuenta al pasar a acceso restringido.” |
| Connect the v1.17 welcome to the installed workshop session | Register an awaiting account | Edge `docs/residencia/evidence/E-463-entrada-conectada.md` “Una solicitud aceptada queda pendiente y no abre pestañas del taller ni siquiera tras recargar.” |
| Connect the v1.17 welcome to the installed workshop session | Sign in and recover | Edge `docs/residencia/evidence/E-463-entrada-conectada.md` “Un doble envío produce una sola vinculación. Recuperar la contraseña no abre el taller.” |
| Connect the v1.17 welcome to the installed workshop session | Preserve local work | Edge `docs/residencia/evidence/E-463-entrada-conectada.md` “Durante la espera de aprobación el taller no recibe los datos de la invitada.” |
| Connect the v1.17 welcome to the installed workshop session | Keep guest data apart across sessions | Edge `docs/residencia/evidence/E-463-entrada-conectada.md` “La clienta guardada sin cuenta no aparece en el taller y vuelve al habilitar de nuevo la invitada.” |
| Connect the v1.17 welcome to the installed workshop session | Interrupt or revoke an installation | Manual `docs/residencia/evidence/E-463-entrada-conectada.md` “Los cortes anteriores y posteriores al cambio recuperan la foto una sola vez. La baja de cuenta conserva la copia y la del equipo la elimina.” |
| Bind the approved artwork to private v1.17 entry builds | Open the connected welcome with approved assets | Edge `docs/residencia/evidence/E-467-medios-bienvenida.md` “La foto y el adorno aparecen en Bienvenida y en los formularios de escritorio. Los formularios móviles conservan solo la marca.” |
| Bind the approved artwork to private v1.17 entry builds | Reject invalid activation | Manual `docs/residencia/evidence/E-467-medios-bienvenida.md` “Con la pareja válida y el selector de otro taller la exportación terminó con error antes de producir el paquete.” |
| Bind the approved artwork to private v1.17 entry builds | Restore the build without artwork | Edge `docs/residencia/evidence/E-467-medios-bienvenida.md` “Al retirar el selector y la carpeta en la misma caché, las dos imágenes desaparecieron de la web y de Android. La entrada siguió funcionando en Edge.” |
| Present the v1.17 More menu | Open the menu without management rights | Edge `docs/residencia/evidence/E-471-menu-mas.md` “Sin autorización para administrar ni Papelera disponible, Edge no encontró Personas del taller, su contador ni Papelera.” |
| Present the v1.17 More menu | Manage the workshop | Edge `docs/residencia/evidence/E-471-menu-mas.md` “Con administración, Edge comprobó una solicitud y tres solicitudes con sus formas correctas y Papelera en el orden elegido.” |
| Present the v1.17 More menu | Reach a destination | Edge `docs/residencia/evidence/E-471-menu-mas.md` “Cada fila entregó su petición una sola vez, con la primera por teclado y las siguientes por puntero, y Mi cuenta cambió entre acceso y nombre.” |
| Present the v1.17 More menu | Find the Android download | Edge `docs/residencia/evidence/E-471-menu-mas.md` “Descargar APK para Android quedó después de Ayuda y recorrido, sin consulta previa, con un fallo temporal y un reintento sin versión estable.” |
| Navigate the v1.17 workshop | Select a tab | Edge `docs/residencia/evidence/E-472-navegacion.md` “Cada pestaña solicita un cambio y solo queda seleccionada si lo confirma el anfitrión.” |
| Navigate the v1.17 workshop | Drag the selection | Edge `docs/residencia/evidence/E-472-navegacion.md` “Un arrastre completado solicita un solo destino y la cancelación conserva la selección.” |
| Navigate the v1.17 workshop | Open workshop shortcuts | Edge `docs/residencia/evidence/E-472-navegacion.md` “La marca abre Cotizar y los botones de avisos y cuenta comunican el estado de la sesión actual.” |
| Navigate the v1.17 workshop | Read More in the navigation frame | Edge `docs/residencia/evidence/E-472-navegacion.md` “La navegación y la descarga al final de Más quedan accesibles en móvil, escritorio y con texto al doble.” |
| Start a quote from the v1.17 home | Request a quote or a summary | Edge `docs/residencia/evidence/E-476-inicio-cotizar.md` “Desde cero, Por presupuesto, el guardado y los tres accesos del resumen enviaron una petición cada uno.” |
| Start a quote from the v1.17 home | Find a bouquet by flower | Edge `docs/residencia/evidence/E-476-inicio-cotizar.md` “Al combinar Lirio y la búsqueda de Aurora se anunció el precio del tamaño coincidente y la apertura pidió Grande.” |
| Start a quote from the v1.17 home | Recover from an empty list | Edge `docs/residencia/evidence/E-476-inicio-cotizar.md` “El catálogo vacío ofreció añadir insumos o armar un ramo y una búsqueda sin coincidencias permitió recuperar todos los ramos.” |
| Start a quote from the v1.17 home | Switch sessions and screen sizes | Edge `docs/residencia/evidence/E-476-inicio-cotizar.md` “El cambio de sesión limpió la búsqueda, los filtros y las acciones, y dejó visible únicamente el ramo del nuevo taller.” |
| Choose a bouquet within a budget in v1.17 | Enter a valid amount | Edge `docs/residencia/evidence/E-479-panel-presupuesto.md` “El campo y los cuatro atajos muestran tamaño, referencia, mínimo, última venta elegible o ausencia y sugerencia o faltante.” |
| Choose a bouquet within a budget in v1.17 | Recover an unavailable result | Edge `docs/residencia/evidence/E-479-panel-presupuesto.md` “Un monto inválido elimina las filas anteriores y el catálogo sin costos ofrece acceso a los insumos.” |
| Choose a bouquet within a budget in v1.17 | Request an editor | Edge `docs/residencia/evidence/E-479-panel-presupuesto.md` “La selección de tamaño y el inicio libre emiten una única petición con el taller y el presupuesto correspondientes.” |
| Choose a bouquet within a budget in v1.17 | Change the session or display | Edge `docs/residencia/evidence/E-479-panel-presupuesto.md` “Al cambiar la sesión se vacían monto y resultados, y al ampliar se separan el importe y el nombre en ambos temas.” |
| Present a controlled draft editor in v1.17 | Read a selected draft | Edge `docs/residencia/evidence/E-486-editor-cotizacion.md` “Desde Cotizar se abrió el ramo sin presupuesto y desde el panel se conservaron el tamaño, el costo y el monto elegido.” |
| Present a controlled draft editor in v1.17 | Request a recipe or price change | Edge `docs/residencia/evidence/E-486-editor-cotizacion.md` “Al editar cantidades, la receta cambió en su opción y el presupuesto se respetó hasta elegir otra referencia.” |
| Present a controlled draft editor in v1.17 | Distinguish the two options | Edge `docs/residencia/evidence/E-486-editor-cotizacion.md` “Al cambiar de opción se separaron receta, descripción y adjunto, y al cambiar de taller desapareció la recuperación pendiente.” |
| Present a controlled draft editor in v1.17 | Reach the draft actions | Edge `docs/residencia/evidence/E-486-editor-cotizacion.md` “Apartar pedido y Revisar mensaje se alcanzaron en ambos temas y emitieron solicitudes distintas.” |
| Open the v1.17 supply picker from the quote recipe | Search the active catalog | Edge `docs/residencia/evidence/E-502-selector-flores.md` “La búsqueda por nombre acepta acentos y espacios y, cuando no hay resultados, permite solicitar un alta sin crear un registro.” |
| Open the v1.17 supply picker from the quote recipe | Select and return to the recipe | Edge `docs/residencia/evidence/E-502-selector-flores.md` “Dos selecciones consecutivas de la misma flor pasan de una unidad a dos y actualizan el precio en el editor de la misma opción.” |
| Open the v1.17 supply picker from the quote recipe | Close or leave the current session | Edge `docs/residencia/evidence/E-502-selector-flores.md` “Cerrar no añade una línea y el reinicio de sesión descarta el diálogo y la búsqueda anterior.” |
| Open the v1.17 supply picker from the quote recipe | Reach every action at narrow widths | Edge `docs/residencia/evidence/E-502-selector-flores.md` “En ambas paletas y con texto al doble se llega por teclado a cerrar, buscar, solicitar un alta y elegir una fila.” |
| Choose another bouquet for the v1.17 proposal | Open a second option from a model | Edge `docs/residencia/evidence/E-504-segundo-ramo.md` “Al elegir el primer ramo se activa la segunda opción con su tamaño inicial y el presupuesto de la propuesta, sin cambiar la descripción ni el importe de la primera.” |
| Choose another bouquet for the v1.17 proposal | Start blank or dismiss | Edge `docs/residencia/evidence/E-504-segundo-ramo.md` “Otra desde cero agrega una opción vacía incluso sin modelos disponibles y Escape regresa a Añadir segunda opción sin crearla.” |
| Choose another bouquet for the v1.17 proposal | Undo a local option removal | Edge `docs/residencia/evidence/E-504-segundo-ramo.md` “Al retirar cualquiera de las dos opciones y pulsar Deshacer se recuperan ambas en su orden, con sus importes, cantidades, descripciones y selección.” |
| Choose another bouquet for the v1.17 proposal | Avoid stale or duplicate choices | Edge `docs/residencia/evidence/E-504-segundo-ramo.md` “El reinicio de sesión cierra el diálogo, no se solicita la imagen remota y al tener dos opciones ya no aparece Añadir segunda opción.” |
| Run the v1.17 quoting workspace with one current proposal | Start from the catalog | Edge `docs/residencia/evidence/E-506-recorrido-cotizar.md` “El filtro Rosa dejó un ramo y al abrirlo se verificaron dos unidades, precio 10,40 y tamaño grande con seis unidades y precio 31,20.” |
| Run the v1.17 quoting workspace with one current proposal | Carry a budget or start from zero | Edge `docs/residencia/evidence/E-506-recorrido-cotizar.md` “El presupuesto de 400 abrió la oferta grande por 31,20 sin conexión. Tanto la entrada desde cero como el presupuesto vacío abrieron una receta sin líneas.” |
| Run the v1.17 quoting workspace with one current proposal | Edit one option and compare another | Edge `docs/residencia/evidence/E-506-recorrido-cotizar.md` “Se añadieron dos rosas, se cambió la cantidad hasta cuatro y se fijó el precio en 20. Al comparar con el segundo ramo de 7,80, retirar la primera opción y deshacer, volvieron las cuatro rosas, el precio 20 y el nombre escrito.” |
| Run the v1.17 quoting workspace with one current proposal | Hand off the current proposal | Edge `docs/residencia/evidence/E-506-recorrido-cotizar.md` “Guardar y salir y Volver entregaron una acción cada uno con las dos opciones. Revisar mensaje entregó una sola vez la propuesta nueva. El ensayo no confirmó escrituras.” |
| Run the v1.17 quoting workspace with one current proposal | Switch workshop | Edge `docs/residencia/evidence/E-506-recorrido-cotizar.md` “El cambio de taller con Lirio escrito cerró el selector y retiró la receta anterior. La nueva búsqueda empezó vacía y no se entregó la propuesta previa al nuevo taller.” |
| Resume a private v1.17 proposal from Mis cotizaciones | Save and resume | Edge `docs/residencia/evidence/E-512-retomar-cotizaciones.md` “Sin red, Guardar y salir abre la lista tras escribir y muestra un único Retomar borrador.” |
| Resume a private v1.17 proposal from Mis cotizaciones | Search from home | Edge `docs/residencia/evidence/E-512-retomar-cotizaciones.md` “Desde Inicio se puede volver, recorrer la lista con teclado, buscar, filtrar y cotizar desde el vacío.” |
| Resume a private v1.17 proposal from Mis cotizaciones | Continue editing a draft | Edge `docs/residencia/evidence/E-512-retomar-cotizaciones.md` “Al reabrir dos opciones se recuperan la selección, las recetas, los importes, los nombres, el encargo y el canal. El siguiente guardado actualiza la misma fila.” |
| Resume a private v1.17 proposal from Mis cotizaciones | Refuse a failed save | Edge `docs/residencia/evidence/E-512-retomar-cotizaciones.md` “Un fallo de escritura mantiene la edición y muestra Sin guardar. El adaptador también rechaza una base obsoleta.” |
| Resume a private v1.17 proposal from Mis cotizaciones | Invalidate a late response | Edge `docs/residencia/evidence/E-512-retomar-cotizaciones.md` “El bloqueo, el cambio de sesión o de almacén y el cambio de filtro descartan la apertura pendiente.” |
| Adjust the current v1.17 option using the approved discount sheet | Open or cancel | Edge `docs/residencia/evidence/E-516-ventana-descuento.md` “El teclado abre Descuento, el aspa recibe el foco y Escape vuelve a Aplicar descuento sin modificar el precio.” |
| Adjust the current v1.17 option using the approved discount sheet | Invalid input | Edge `docs/residencia/evidence/E-516-ventana-descuento.md` “El envío vacío conserva la ventana y anuncia «Indica un descuento menor al precio y escribe el motivo.»” |
| Adjust the current v1.17 option using the approved discount sheet | Apply and resume | Edge `docs/residencia/evidence/E-516-ventana-descuento.md` “La primera opción cambia de 520 a 479 centavos. Tras aplicar la promoción y reabrir, conserva 455 y el motivo, mientras la segunda sigue en 780.” |
| Adjust the current v1.17 option using the approved discount sheet | Current promotion | Edge `docs/residencia/evidence/E-516-ventana-descuento.md` “La promoción vigente del 12,5 % parte del precio normal y descuenta 65 centavos. La promoción vencida no aparece.” |
| Adjust the current v1.17 option using the approved discount sheet | Stale or locked view | Edge `docs/residencia/evidence/E-516-ventana-descuento.md` “El bloqueo oculta la hoja y conserva los dos campos al volver. Una oferta alterada antes del toque no se aplica y el cambio de día actualiza la lista.” |
| Workshop quote flow in the native application | Local round trip | Edge `docs/residencia/evidence/E-520-cotizar-web.md` “WebKit móvil y Edge recuperaron ambas opciones tras cerrar y volver a abrir la página.” |
| Workshop quote flow in the native application | Guarded access | Edge `docs/residencia/evidence/E-520-cotizar-web.md` “El bloqueo ocultó la propuesta hasta desbloquear el almacén.” |
| Workshop quote flow in the native application | Save failure | Edge `docs/residencia/evidence/E-520-cotizar-web.md` “Abortar la escritura de la cola conservó la edición para el reintento.” |
| Private references in the web quote editor | Persist two independent references | Edge `docs/residencia/evidence/E-522-foto-privada-web.md` “Tras reabrir, cada opción recuperó su foto y su precio.” |
| Private references in the web quote editor | Replace or undo removal | Edge `docs/residencia/evidence/E-522-foto-privada-web.md` “Cancelar mantuvo la foto anterior y Deshacer recuperó la retirada.” |
| Private references in the web quote editor | Ignore an obsolete selection | Edge `docs/residencia/evidence/E-522-foto-privada-web.md` “La selección tardía no cambió ninguna de las dos opciones.” |
| Review and confirm a web quote | Choose customer content | Manual `docs/residencia/evidence/E-524-compartir-cotizacion-web.md` “La tarjeta respeta las dos opciones” |
| Review and confirm a web quote | Cancel or retry | Manual `docs/residencia/evidence/E-524-compartir-cotizacion-web.md` “Cancelar conserva el borrador” |
| Review and confirm a web quote | Confirm and reverse | Manual `docs/residencia/evidence/E-524-compartir-cotizacion-web.md` “La versión se recupera desde Por responder” |
| Review and confirm a web quote | Prevent a stale or foreign write | Manual `docs/residencia/evidence/E-524-compartir-cotizacion-web.md` “El servidor rechaza alterar la versión” |
| Record the customer response to a web quote | Agree on the second bouquet | Manual `docs/residencia/evidence/E-527-respuesta-web.md` “El segundo ramo conserva su precio” |
| Record the customer response to a web quote | Explore and change an agreement | Manual `docs/residencia/evidence/E-527-respuesta-web.md` “Consultar otro ramo deja intacto el acuerdo” |
| Record the customer response to a web quote | Correct an answer | Manual `docs/residencia/evidence/E-527-respuesta-web.md` “Corregir la respuesta devuelve a Por responder” |
| Record the customer response to a web quote | Reject a conflicting answer | Manual `docs/residencia/evidence/E-527-respuesta-web.md` “El servidor rechaza una opción ajena” |
| Book an agreed bouquet from the workshop web application | Recover the chosen bouquet | Manual `docs/residencia/evidence/E-529-apartar-web.md` “El pedido guarda la receta, precio y foto privada de B” |
| Book an agreed bouquet from the workshop web application | Arrange collection or delivery | Manual `docs/residencia/evidence/E-529-apartar-web.md` “Se probó con folio reservado y sin él” |
| Book an agreed bouquet from the workshop web application | Record an advance | Manual `docs/residencia/evidence/E-529-apartar-web.md` “Corregir un ingreso genera un movimiento inverso y conserva el original” |
| Book an agreed bouquet from the workshop web application | Protect the agreement and folio | Manual `docs/residencia/evidence/E-529-apartar-web.md` “La operación válida repetida devolvió duplicado” |
| Manage web workshop orders from the agenda | Find a booking | Manual `docs/residencia/evidence/E-531-agenda-pedidos-web.md` “La búsqueda por folio devuelve un solo pedido.” |
| Manage web workshop orders from the agenda | Collect and reverse money | Manual `docs/residencia/evidence/E-531-agenda-pedidos-web.md` “Anular el anticipo devuelve el saldo al total y no permite anularlo dos veces.” |
| Manage web workshop orders from the agenda | Prepare and hand over | Manual `docs/residencia/evidence/E-531-agenda-pedidos-web.md` “La recolección y el envío se completan con saldo cero.” |
| Manage web workshop orders from the agenda | Cancel and reopen | sin cobertura |
| Manage web workshop orders from the agenda | Check the customer receipt | Manual `docs/residencia/evidence/E-531-agenda-pedidos-web.md` “El comprobante muestra el folio y el pago completo sin nombre de cliente ni dirección.” |
| Use workshop clients from the web quotation | Look up a client | Manual `docs/residencia/evidence/E-533-clientes-web.md` “La búsqueda por nombre y por teléfono recupera la ficha editada.” |
| Use workshop clients from the web quotation | Save a profile | Manual `docs/residencia/evidence/E-533-clientes-web.md` “Un segundo registro con el mismo teléfono queda bloqueado.” |
| Use workshop clients from the web quotation | Keep the relationship | Manual `docs/residencia/evidence/E-533-clientes-web.md` “Al reabrir el ramo se mantiene la persona elegida.” |
| Use workshop clients from the web quotation | Protect the client | Manual `docs/residencia/evidence/E-533-clientes-web.md` “El comprobante excluye el nombre de la ficha y sus notas internas.” |
| Maintain workshop material prices in the web catalogue | Maintain a supply | Manual `docs/residencia/evidence/E-535-insumos-web.md` “Dalia de ensayo aparece al buscar y al recargar la web.” |
| Maintain workshop material prices in the web catalogue | Convert a package price | Manual `docs/residencia/evidence/E-535-insumos-web.md` “Un paquete de tres por $10 muestra $3.33 y conserva los 1000 centavos originales.” |
| Maintain workshop material prices in the web catalogue | Apply the effective price | Manual `docs/residencia/evidence/E-535-insumos-web.md` “Al cambiar el día del taller, una línea nueva toma 300 centavos y la anterior mantiene 700.” |
| Maintain workshop material prices in the web catalogue | Preserve existing prices | Manual `docs/residencia/evidence/E-535-insumos-web.md` “Cancelar el precio de $8 deja $4 y una edición desactualizada se rechaza.” |
| Review pasted workshop costs before applying them | Resume the review | Manual `docs/residencia/evidence/E-537-excel-web.md` “Al volver tras recargar, la hoja conserva el tipo y la fila omitida sin aplicar precios.” |
| Review pasted workshop costs before applying them | Reject an invalid review | Manual `docs/residencia/evidence/E-537-excel-web.md` “La repetición en la fila 3 impide confirmar y la unidad incompatible se rechaza.” |
| Review pasted workshop costs before applying them | Confirm reviewed costs | Manual `docs/residencia/evidence/E-537-excel-web.md` “La carga local guarda las fichas y la cola juntas y respeta el precio de temporada.” |
| Review pasted workshop costs before applying them | Reverse a confirmed review | Manual `docs/residencia/evidence/E-537-excel-web.md` “Deshacer devuelve el paquete a $10 y recupera las tres filas.” |
| Keep and reuse workshop bouquet recipes in the web catalogue | Save a new bouquet | Manual `docs/residencia/evidence/E-539-ramos-web.md` “Guardar en Ramos conserva Jardín de ensayo con su foto privada después de recargar.” |
| Keep and reuse workshop bouquet recipes in the web catalogue | Select a size | Manual `docs/residencia/evidence/E-539-ramos-web.md` “Al elegir Doble y cotizar, el importe pasa de $13 a $26.” |
| Keep and reuse workshop bouquet recipes in the web catalogue | Maintain the catalogue | Manual `docs/residencia/evidence/E-539-ramos-web.md` “Tras cambiar el tamaño a Temporal y deshacer, se recupera Doble. La cotización previa conserva sus líneas y costos.” |
| Keep and reuse workshop bouquet recipes in the web catalogue | Reject an unsafe edit | Manual `docs/residencia/evidence/E-539-ramos-web.md` “Una sesión sin permiso, una receta desactualizada y un nombre duplicado no sustituyen el ramo.” |
| Plan purchases against confirmed workshop orders | Plan purchases | Manual `docs/residencia/evidence/E-541-compras-web.md` “El filtro Todos incluye la rosa del pedido confirmado y su desglose de tres piezas.” |
| Plan purchases against confirmed workshop orders | Record a count | Manual `docs/residencia/evidence/E-541-compras-web.md` “Marcar la rosa conserva el faltante. Tras anotar 99 y deshacer, al volver a entrar se mantiene la marca.” |
| Plan purchases against confirmed workshop orders | Account for preparation | Manual `docs/residencia/evidence/E-541-compras-web.md` “Tras entregar cuatro de cinco tallos y devolver el segundo ramo a preparación, queda uno y faltan tres.” |
| Plan purchases against confirmed workshop orders | Prevent lost updates | Manual `docs/residencia/evidence/E-541-compras-web.md` “Se rechaza una escritura con la revisión anterior sin cambiar el recuento vigente.” |
| Show workshop sales by delivery period | Select a period | Manual `docs/residencia/evidence/E-543-ventas-web.md` “El cobro completo de $16.61 deja saldo cero en el pedido con envío del día seleccionado.” |
| Show workshop sales by delivery period | Rank bouquets | Manual `docs/residencia/evidence/E-543-ventas-web.md` “El ramo sigue figurando por $15.60 en la clasificación aunque el pedido tenga envío.” |
| Show workshop sales by delivery period | Handle dates without results | Manual `docs/residencia/evidence/E-543-ventas-web.md` “El atajo de siete días deja fuera el pedido de mañana y una fecha inicial posterior al final muestra el aviso.” |
| Show workshop sales by delivery period | End the session | Manual `docs/residencia/evidence/E-543-ventas-web.md` “Al revocar la sesión durante la lectura se descarta el resultado y se rechaza la consulta.” |
| Group additional bouquets and details in a single workshop order | Add and undo | Manual `docs/residencia/evidence/E-545-ramos-detalles-web.md` “Quitar y deshacer la copia del ramo restableció el importe antes de apartar.” |
| Group additional bouquets and details in a single workshop order | Confirm one order | Manual `docs/residencia/evidence/E-545-ramos-detalles-web.md` “Un solo pedido con envío sumó $34.71 en WebKit y el pedido con otro modelo sin envío sumó $44.10 en Edge.” |
| Group additional bouquets and details in a single workshop order | Reject invalid additions | Manual `docs/residencia/evidence/E-545-ramos-detalles-web.md` “Se rechazaron cantidades inválidas y desgloses inconsistentes con el ramo acordado.” |
| Group additional bouquets and details in a single workshop order | Derive quantities and ranking | Manual `docs/residencia/evidence/E-545-ramos-detalles-web.md` “Compras contó seis rosas en móvil y ocho en escritorio, más tres zinnias, y Ventas contó una sola venta con los ramos por separado.” |
| Group additional bouquets and details in a single workshop order | Preserve prior orders | Manual `docs/residencia/evidence/E-545-ramos-detalles-web.md` “Los pedidos sin adicionales conservaron sus importes y cantidades.” |
| Manage workshop dates and optional promotions | Configure annual reminders | Manual `docs/residencia/evidence/E-547-fechas-promociones-web.md` “Fechas especiales se activa, programa y recupera; los avisos anuales usan el calendario local.” |
| Manage workshop dates and optional promotions | Recover a removal | Manual `docs/residencia/evidence/E-547-fechas-promociones-web.md` “Quitar un día, una fecha fuerte o una promoción se deshace en la misma sesión.” |
| Manage workshop dates and optional promotions | Warn on delivery | Manual `docs/residencia/evidence/E-547-fechas-promociones-web.md` “Un día sin envío avisa al apartar a domicilio y deja disponible la recolección.” |
| Manage workshop dates and optional promotions | Choose an active offer | Manual `docs/residencia/evidence/E-547-fechas-promociones-web.md` “Solo las promociones vigentes se ofrecen al cotizar, y aplicarlas requiere un toque de la florista.” |
| Manage workshop dates and optional promotions | Reject unsafe changes | Manual `docs/residencia/evidence/E-547-fechas-promociones-web.md` “Se rechazan periodos inválidos y porcentajes fuera de intervalo.” |
| Manage device preferences in the connected web app | Choose appearance | Manual `docs/residencia/evidence/E-548-preferencias-web.md` “La apariencia Día, Noche y Como en este dispositivo se aplica a toda la web v1.17 al momento mediante las clases `night`, `still` y `amplio` en `html`, escucha el cambio del sistema cuando se elige Como en este dispositivo, inyecta `themeStyle117` una sola vez y se recupera al recargar.” |
| Manage device preferences in the connected web app | Toggle sound, vibration, reduced motion and large text | Manual `docs/residencia/evidence/E-548-preferencias-web.md` “Sonidos, vibración, movimiento reducido y texto grande se guardan en este dispositivo. En la web los sonidos usan los archivos de `assets/sounds` con `HTMLAudioElement` (carga perezosa, volumen bajo, sin bloquear) y la vibración usa `navigator.vibrate` si existe. «Probar entrega» reproduce el sonido y la vibración de entrega si están activados y no tiene animación propia; se oculta si el navegador no tiene audio.” |
| Manage device preferences in the connected web app | Lock with PIN | Manual `docs/residencia/evidence/E-548-preferencias-web.md` “El PIN se pide al abrir y tras 15 minutos sin actividad (cuenta pointerdown, keydown, wheel, touchstart y scroll en captura), avisa que los datos locales no están cifrados y no bloquea sin PIN. Es un `<dialog>` modal con `showModal()`: queda en la capa superior sobre otros diálogos, enfoca el teclado del PIN, no se cierra con Escape y captura las teclas. Tras 5 intentos incorrectos espera 30 s, duplicando la espera en cada tanda hasta 15 min, guardada en `localStorage` (`maca-device-pin-lockout-v1`).” |
| Manage device preferences in the connected web app | Keep preferences on the device | Manual `docs/residencia/evidence/E-548-preferencias-web.md` “Las preferencias se guardan solo en este dispositivo, no se sincronizan ni cambian datos del taller.” |
| Gate web writes by permission family | Orders and payments without `pedidos` | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “Sin permiso de pedidos no aparecen cobrar, liquidar, siguiente paso, entregar, corregir, cancelar, revertir ni confirmar Apartar” |
| Gate web writes by permission family | Catalog without `catalogo` | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “catálogo con el permiso de catálogo” |
| Gate web writes by permission family | Read without write permission | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “las lecturas no piden permiso de escritura” |
| Keep web writes live across catalog refresh | Sync finishes mid-save | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “Un refresh o una sync a mitad de un guardado ya no lo pierde ni lo reporta como fallido.” |
| Keep web writes live across catalog refresh | Dates load crosses a refresh | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “La carga de Fechas que cruza un refresh termina en la pantalla abierta y no se descarta.” |
| Keep web writes live across catalog refresh | New catalog context keeps screen state | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “Un catálogo nuevo a mitad de la pantalla no remonta Pedidos ni Clientas y conserva su estado.” |
| Keep web writes live across catalog refresh | Favorite and recipe during a refresh | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “Favorito y receta se guardan aunque un refresh llegue a mitad.” |
| Reject writes before queueing when authority changes | Closed or changed session | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “Con la sesión cerrada o cambiada, la fase bloqueada o frase, o el PIN puesto, la escritura se rechaza antes de encolar.” |
| Reject writes before queueing when authority changes | Permission removed between opening and saving | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “Si el permiso de pedidos se retira entre abrir y guardar, sale el aviso” |
| Reject writes before queueing when authority changes | Locked or phrase phase | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “Con la sesión cerrada o cambiada, la fase bloqueada o frase, o el PIN puesto, la escritura se rechaza antes de encolar.” |
| Never report failure after queueing a write | Store check changes after queueing | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “Nada se marca como fallido después de encolarlo.” |
| Never report failure after queueing a write | Reload fails after charging an order | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “Si falla la relectura tras cobrar, la fila queda optimista” |
| Show the saved booking and release busy | Booking saved across a sync | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “Apartar y el folio de reserva muestran lo guardado y liberan el estado ocupado aunque una sync cruce el guardado.” |
| Show the saved booking and release busy | Reserve folio across a sync | Manual `docs/residencia/evidence/E-574-guardados-estables-web.md` “Apartar y el folio de reserva muestran lo guardado y liberan el estado ocupado aunque una sync cruce el guardado.” |
| Answer calendar questions without overwriting other phones | Full list of days without delivery | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “también la de lista llena de días sin envío con su texto y su botón «Entendido»” |
| Answer calendar questions without overwriting other phones | Old queued calendar write without a base snapshot | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “también con una escritura vieja en la cola sin base” |
| Answer calendar questions without overwriting other phones | Row answered without a base snapshot | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “Sin base, la pregunta dice lo que hay en cada teléfono y no afirma quién quitó o agregó” |
| Answer calendar questions without overwriting other phones | Cannot recover a custom date at the limit | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “Tienes 30 fechas propias; quita una para recuperar esta.” |
| Expire old calendar questions | Row changes or disappears | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “Una pregunta caduca cuando su fila cambia o desaparece, y no se vuelve a ofrecer.” |
| Expire old calendar questions | Row already removed | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “«Usar la mía» sobre una fila ya quitada no la revive ni escribe nada.” |
| Expire old calendar questions | More than 20 questions in one list | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “Se guardan como máximo las 20 preguntas más recientes de cada lista” |
| Expire old calendar questions | Whole-field question and this phone's own upload | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “Una pregunta de campo completo ya no caduca al subir una edición propia” |
| Expire old calendar questions | Old «Usar la mía» on an expired whole-field question | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “su «Usar la mía» vieja avisa que ya no aplica” |
| Explain removed calendar rows and announce calmly | A row was removed on the other phone | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “el texto dice «En el otro teléfono se quitó X.» y los botones son «Quitarla también» y «Conservarla»” |
| Explain removed calendar rows and announce calmly | Question appears in Dates117 | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “La pregunta se anuncia una vez en la región viva de la pantalla, sin interrumpir, y el filete entre secciones se conserva.” |
| Explain removed calendar rows and announce calmly | Live region on a change of questions | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “La región viva lee solo las preguntas nuevas y el aviso de caducada dice cuál ya no aplica.” |
| Keep the other phone's rows when a calendar list is full | Full list of days keeps the other phone's days | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “se conservan siempre los días del otro teléfono” |
| Keep the other phone's rows when a calendar list is full | Own days before, between and after the other phone's | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “los propios entran mientras quepan, primero los de hoy en adelante” |
| Keep the other phone's rows when a calendar list is full | Full list of dates names the row | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “se nombra la fila que no cupo y el resto del cambio sí se guarda” |
| Show special-date questions with the section closed | Question visible with the details closed | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “la sección se abre sola cuando llegan” |
| Save calendar without promising a reload | Read-back fails after queueing | Manual `docs/residencia/evidence/E-572-fechas-preguntas-web.md` “Si la relectura falla después de encolar, el cambio queda guardado, no se duplica y no se informa un falso error.” |
| Edit workshop rules and prices on the web | Open the screen | Vitest `product/app/src/ui/rules117.web.test.ts` “la pantalla muestra el ejemplo con un ramo del taller y los valores guardados” |
| Edit workshop rules and prices on the web | Reject an invalid value | Vitest `product/app/src/order/rules117.test.ts` “rechaza valores inválidos en su campo sin guardar nada”<br>Vitest `product/app/src/order/rules117.test.ts` “exige al menos un turno y nombres no vacíos, y rechaza repetidos sin importar mayúsculas, acentos ni espacios” |
| Edit workshop rules and prices on the web | Discard changes | Vitest `product/app/src/order/rules117.test.ts` “Descartar cambios devuelve los campos a la revisión leída sin escribir” |
| Explain reference prices | Read a row | Vitest `product/app/src/ui/rules117.web.test.ts` “la fila de referencia muestra +160 % aunque el nombre sea personalizado” |
| Explain reference prices | Try the sample factors | Vitest `product/app/src/order/rules117.test.ts` “Probar con 2.6, 1.8 y 1.75 llena las filas sin cambiar el registro hasta Guardar reglas” |
| Save rules without losing concurrent changes | Another phone saved first | Vitest `product/app/src/order/rulesStore117.test.ts` “dos sesiones: una revisión local más nueva reaplica las filas y conserva lo ajeno”<br>Vitest `product/app/src/order/rulesStore117.test.ts` “dos sesiones: otro teléfono que renombra un turno conserva su cambio al recibir un turno nuevo”<br>Vitest `product/app/src/order/rulesStore117.test.ts` “dos sesiones: otro teléfono que agrega una zona conserva su cambio al renombrar una existente” |
| Save rules without losing concurrent changes | Conservar la otra in prices after another rebase | Vitest `product/app/src/order/rules117.test.ts` “Conservar la otra en precios conserva la fila del choque anterior tras otro rebase”<br>Vitest `product/app/src/ui/rules117.mounted.test.ts` “Conservar la otra en precios aplica también la fila del choque anterior tras otro rebase” |
| Save rules without losing concurrent changes | The scalar write lands and the row write conflicts | Vitest `product/server/test/delivery.test.ts` “si la escritura escalar entra y la de filas choca, el estado intermedio vale y la pregunta es solo para la fila” |
| Save rules without losing concurrent changes | A shift with orders is removed from the text | Vitest `product/app/src/order/rulesStore117.test.ts` “quitar un turno usado y agregar otro lo apaga y agrega, nunca como renombre”<br>Vitest `product/app/src/order/rules117.test.ts` “apaga un turno con pedidos y conserva sus horas y sus días, sin tomarlo como renombre” |
| Save rules without losing concurrent changes | Prices change after a quote was sent | Vitest `product/app/src/order/rulesStore117.test.ts` “una cotización enviada conserva su factor efectivo y su precio final tras guardar precios nuevos” |
| Save rules without losing concurrent changes | The session is revoked | Vitest `product/app/src/order/rulesStore117.test.ts` “no escribe si la sesión ya no está vigente” |
| Confirm a shorter retention period | Lower the period | Vitest `product/app/src/order/rules117.test.ts` “Bajar el plazo de retiro pide confirmación y dice de cuánto a cuánto” |
| Confirm a shorter retention period | Raise the period | Vitest `product/app/src/order/rules117.test.ts` “Subir el plazo de retiro guarda sin pedir confirmación” |
| Review flagged payments in the connected web app | Flag a payment | Manual `docs/residencia/evidence/E-550-revisar-pagos-web.md` “Marcar escribe solo paymentChecks117 en el pedido y deja intacto el pago.” |
| Review flagged payments in the connected web app | Confirm a payment | Manual `docs/residencia/evidence/E-550-revisar-pagos-web.md` “Confirmar escribe result verificado, resolvedAt y resolvedBy sin tocar el pago y lo saca de la lista.” |
| Review flagged payments in the connected web app | Void a payment with confirmation | Manual `docs/residencia/evidence/E-550-revisar-pagos-web.md` “Anular pide confirmación en un diálogo modal, registra la reversa y result anulado en la misma transacción y conserva el original.” |
| Review flagged payments in the connected web app | Keep the void when the order trace loses a conflict | Vitest `product/server/test/payment-review.test.ts` “M1: a batch whose order trace loses a conflict keeps the void with its reason, and it is not pending again” |
| Review flagged payments in the connected web app | Correct the date atomically | Manual `docs/residencia/evidence/E-550-revisar-pagos-web.md` “Corregir fecha anota un solo pago nuevo con replaces, el mismo importe y método” |
| Review flagged payments in the connected web app | Reject double correction or correcting a reversed payment | Manual `docs/residencia/evidence/E-550-revisar-pagos-web.md` “Una segunda corrección, corregir un pago reversado o cambiar importe, método o fecha se rechaza sin efectos.” |
| Review flagged payments in the connected web app | Keep stale or foreign checks untouched | Manual `docs/residencia/evidence/E-550-revisar-pagos-web.md` “Una revisión vieja, un pago de otro pedido o taller, campos de dinero o más de 8 KiB se rechazan sin modificar el estado.” |
| Review flagged payments in the connected web app | Older app receives the update notice | Manual `docs/residencia/evidence/E-550-revisar-pagos-web.md` “recibe 426 protocol_unsupported con minProtocolVersion 4 y muestra el aviso de actualizar la app.” |
| Book from the workshop web quote draft | Book the visible option | Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “guarda, anota enviada y aceptada en la opción que se ve y abre Apartar diciendo cuál opción”<br>Vitest `product/app/src/quote/bookFromEditor117.test.ts` “anota la cotización enviada por otro medio y luego aceptada en la opción que se ve, en dos escrituras”<br>Vitest `product/server/test/paired-quote117.test.ts` “#597: booking from the draft needs send then answer, and answer null then undo; one combined op is invalid” |
| Book from the workshop web quote draft | Draft with two options | Edge `docs/residencia/evidence/E-597-apartar-desde-borrador.md` “Dos opciones: «Apartar opción 2» abre Apartar sin pasar por el anfitrión, con «Opción 2 · Brisa · Normal» y el foco en el título” |
| Book from the workshop web quote draft | No permission to write orders | Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “sin permiso de pedidos no guarda ni anota nada”<br>Edge `docs/residencia/evidence/E-597-apartar-desde-borrador.md` “Sin permiso de pedidos: el pie solo ofrece «Revisar mensaje»” |
| Book from the workshop web quote draft | Recording fails | Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “si no se pudo anotar se queda en el mismo borrador con un aviso para reintentar”<br>Vitest `product/app/src/quote/bookFromEditor117.test.ts` “si la aceptación no entra quita el envío; si tampoco puede, dice que quedó en Por responder”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “si se anotó el envío y se quitó, reabre el borrador desde lo guardado antes de pedir que reintente”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “si la aceptación no entra y el envío tampoco se quita, abre «Por responder» y lo dice” |
| Book from the workshop web quote draft | Back from Apartar opened from the draft | Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “«Volver» en Apartar deshace la aceptación y el envío y reabre el borrador”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “«Volver» en Apartar que no puede deshacer abre Mis cotizaciones en «Falta apartar» y lo dice”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “mientras se deshace, Apartar queda ocupado y un segundo toque no escribe dos veces”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “Apartar sigue a la vista hasta que el borrador se reabre: no asoma el inicio de Cotizar” |
| Book from the workshop web quote draft | Tab from Apartar opened from the draft | Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “una pestaña en Apartar deshace primero y va a donde se tocó con el aviso de guardado”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “«Cotizar» en Apartar deshace y vuelve al inicio; si no puede, abre «Falta apartar»”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “la cuenta tocada en Apartar no deshace ni sale: avisa que aún no está y se queda” |
| Book from the workshop web quote draft | Book the same option again | Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “el formulario de Apartar vuelve si se aparta otra vez la misma opción, y no si cambia la opción” |
| Leave the workshop web quote draft by saving it | Back from the draft | Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “«Volver» guarda como «Guardar y salir» y vuelve a Cotizar si se empezó ahí”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “«Volver» de un borrador abierto desde Mis cotizaciones regresa a la lista”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “«Volver» regresa a la pestaña de la lista que la florista eligió”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “«Volver» de un borrador empezado desde la ficha de una clienta regresa a Clientes” |
| Leave the workshop web quote draft by saving it | Tab from the draft | Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “la barra guarda y luego abre el destino con el aviso de guardado”<br>Vitest `product/app/src/shell/connectedQuote117.test.ts` “#597: al llegar desde el borrador por la barra avisa que quedó guardado; desde el editor sin guardar no navega” |
| Leave the workshop web quote draft by saving it | Save fails on leaving | Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “si no se pudo guardar lo escrito, pregunta antes de salir y «Seguir editando» se queda”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “«Salir sin guardar» va a donde se tocó sin decir que guardó”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “la ventana dice la causa probable solo si falta lo de una opción, y «se pierden los cambios» en un borrador ya guardado” |
| Leave the workshop web quote draft by saving it | Leave an empty new draft | Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “un borrador nuevo sin nada escrito sale sin preguntar y sin aviso”<br>Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “una foto, una descripción, un precio escrito, un ramo, una clienta o un encargo cuentan como escrito: pregunta”<br>Vitest `product/app/src/quote/workspace117.test.ts` “un borrador recién abierto desde cero no está tocado, aunque tenga canal; un encargo, una clienta o un presupuesto sí” |
| Leave the workshop web quote draft by saving it | Undo pending on leaving | Vitest `product/app/src/ui/quoteDesk117.book.test.ts` “con Deshacer pendiente no guarda ni sale” |
| Show workshop settings on the web | Open as an administrator | Manual `docs/residencia/evidence/E-557-ajustes-personas-web.md` “En Ajustes se conservan Apariencia, Acceso y Compras.” |
| Show workshop settings on the web | Open as a collaborator | Vitest `product/app/src/ui/settings117Ui.test.ts` “«Reglas y precios» sigue a #549: la administradora, la colaboradora con catálogo y las demás lo ven” |
| Show workshop settings on the web | Open Reglas y precios with catalog rights | Vitest `product/app/src/shell/connectedQuote117.test.ts` “Ajustes del taller abre «Reglas y precios» de #549: %s y vuelve a Ajustes del taller” |
| Show workshop settings on the web | Open Reglas y precios without catalog rights | Vitest `product/app/src/shell/connectedQuote117.test.ts` “Ajustes del taller abre «Reglas y precios» de #549: %s y vuelve a Ajustes del taller” |
| Show workshop settings on the web | Allow entry without an account | Vitest `product/app/src/order/settings117.test.ts` “cuando el despliegue la permite refleja la preferencia local del navegador” |
| Choose when workshop stock is discounted on the web | Change the mode | Manual `docs/residencia/evidence/E-557-ajustes-personas-web.md` “Se guardó y retomó el modo de compras.” |
| Choose when workshop stock is discounted on the web | Another device saved first | Vitest `product/app/src/order/shelfStore117.test.ts` “rechaza una base obsoleta cuando la revisión avanzó” |
| Choose when workshop stock is discounted on the web | No catalog rights | Vitest `product/app/src/ui/settings117Ui.test.ts` “const readOnlyCollaborator = render(settings({ admin: false, canCatalog: false })); expect(readOnlyCollaborator).toContain('Reglas y precios'); expect(readOnlyCollaborator).toContain('disabled=""');” |
| Defer workshop list batches until the bin is available | The batch section is hidden while #555 is pending | Vitest `product/app/src/ui/settings117Ui.test.ts` “la sección de borrado en lote de «Datos del taller» espera a #555 y no aparece (M1)” |
| Defer workshop list batches until the bin is available | A collaborator tries to change bin fields | Vitest `product/server/test/sync.test.ts` “El veto de papelera impide a una colaboradora limpiar su propio bin reciente (m8)” |
| Defer workshop list batches until the bin is available | An administrator restores records from a batch | Vitest `product/server/test/sync.test.ts` “administradora borra en lote y recupera con update” |
| Manage workshop people on the web | Open as an administrator | Vitest `product/app/src/order/people117.test.ts` “separa Por aprobar, Con acceso y Sin acceso conservando el orden” |
| Manage workshop people on the web | Open as a collaborator | Vitest `product/app/src/shell/connectedQuote117.test.ts` “una colaboradora que abre Personas ve Mi cuenta con sus callbacks (#562)” |
| Manage workshop people on the web | An active administrator is not managed from the web | Vitest `product/app/src/order/people117.test.ts` “nunca ofrece acciones sobre la propia cuenta ni sobre una administradora activa” |
| Manage workshop people on the web | Approve a request | Vitest `product/app/src/order/people117.test.ts` “construye aprobar con permisos elegidos, cambiar, devolver y las acciones de confirmación” |
| Manage workshop people on the web | Remove and give back access | Vitest `product/server/test/accounts.test.ts` “quitar conserva la fila sin_acceso, saca allowlist y devolver la restaura con sus permisos” |
| Manage workshop people on the web | Forget a removed account after 90 days | Vitest `product/server/test/retention.test.ts` “runRetention olvida cuentas sin_acceso de más de 90 días aunque no haya plazos de registros” |
| Manage workshop people on the web | Reject a request | Vitest `product/server/test/accounts.test.ts` “rechazar borra la solicitud: no queda nombre ni correo” |
| Manage workshop people on the web | Protect the last administrator | Vitest `product/server/test/accounts.test.ts` “estricto: dos bajas en carrera conservan una administradora y la otra recibe last_admin (m1)” |
| Manage workshop people on the web | Another device decided first | Vitest `product/app/src/order/people117.test.ts` “reconoce cuando otra sesión ya decidió la cuenta para cerrar el detalle y recargar” |
| Manage workshop people on the web | A collaborator calls the operations | Vitest `product/server/test/accounts.test.ts` “una colaboradora recibe 403 en listar y en aprobar, rechazar, cambiar, quitar y devolver” |
| Manage workshop people on the web | Hold account removal while preparing a compatible rollback | Vitest `product/server/test/accounts.test.ts` “quitar una cuenta con HOLD_ACCOUNT_REMOVAL117 rechaza y conserva allowlist” |
| Existencias y faltantes desde Ajustes web v1.17 | Consultar existencias desde Ajustes | Edge `docs/residencia/evidence/E-603-ajustes-abre-compras.md` “Edge de PC y WebKit móvil pasan ruta, regreso con Enter y foco en el botón de Ajustes.” |
| Existencias y faltantes desde Ajustes web v1.17 | Volver a Más al entrar por el menú | Vitest `product/app/src/shell/connectedQuote117.test.ts` “#603: el foco de regreso a Ajustes solo se arma al abrir Compras desde su botón” |
| Seleccionar presentaciones debajo del insumo en v1.17 | Añadir la única presentación válida | Edge `docs/residencia/evidence/E-608-selector-presentaciones-web.md` “Añade Cinta directamente a la receta.” |
| Seleccionar presentaciones debajo del insumo en v1.17 | Elegir entre varias presentaciones | Edge `docs/residencia/evidence/E-608-selector-presentaciones-web.md` “Debajo de Rosa aparecen Grande y Chica, con unidad y costo.” |
| Seleccionar presentaciones debajo del insumo en v1.17 | Presentación sin costo | Edge `docs/residencia/evidence/E-608-selector-presentaciones-web.md` “La presentación pendiente se anuncia y no se puede añadir.” |
| Seleccionar presentaciones debajo del insumo en v1.17 | Cerrar la selección | Edge `docs/residencia/evidence/E-608-selector-presentaciones-web.md` “El cierre conserva el control de regreso y la receta.” |
| Faltantes, apartados y existencias por presentación | Dos presentaciones con la misma unidad en pedidos | Vitest `product/app/src/order/purchases117.test.ts` “separates two presentations of the same material and unit, keeping legacy balance on its own key”<br>Edge `docs/residencia/evidence/E-612-existencias-presentaciones.md` “Cambiar el saldo de uno conservó el otro y ajustó solo su faltante.” |
| Faltantes, apartados y existencias por presentación | Extras y compra anterior | Vitest `product/app/src/order/purchases117.test.ts` “keeps an old order line in legacy and preserves presentation ID and label in extras” |
| Preferencia local de vista de insumos y ramos | Cambiar y recargar | Edge `docs/residencia/evidence/E-614-vista-presentaciones.md` “Volver a Agrupadas comprueba la reversión.” |
| Preferencia local de vista de insumos y ramos | Dos navegadores | Edge `docs/residencia/evidence/E-614-vista-presentaciones.md` “Dos contextos del mismo taller prueban independencia y alternancia sin conexión.” |
| Recuperación dentro de la entrada web v1.17 | Reingresar con pendientes | Edge `docs/residencia/evidence/E-594-entrada-compatible-v117.md` “Reingresar con la misma cuenta después de un 401 conserva el mismo almacenamiento y restaura el taller.” |
| Recuperación dentro de la entrada web v1.17 | Necesitar una versión compatible | Edge `docs/residencia/evidence/E-594-entrada-compatible-v117.md` “Actualizar recarga el mismo origen y ejecuta un bundle distinto.” |
| Recuperación dentro de la entrada web v1.17 | Revocación | Edge `docs/residencia/evidence/E-594-entrada-compatible-v117.md` “En ambas revocaciones el taller queda cerrado y no se envían cambios.” |
| Operación web legada durante la pausa de presentaciones | Guardar un dato de la ficha existente | Edge `docs/residencia/evidence/E-621-actualizar-antes-del-corte.md` “Edge en PC y WebKit a 360 × 800 editaron y guardaron un precio legado sin alterar las presentaciones existentes.” |
| Bandeja de pagos por revisar desde Más web v1.17 | Abrir la bandeja global con permiso | Edge `docs/residencia/evidence/E-605-pagos-desde-mas-v117.md` “Se abrió la bandeja desde Más” |
| Bandeja de pagos por revisar desde Más web v1.17 | Denegar la consulta cuando no hay permiso | Edge `docs/residencia/evidence/E-605-pagos-desde-mas-v117.md` “permiso insuficiente” |
| Bandeja de pagos por revisar desde Más web v1.17 | Volver al detalle desde la revisión de un pedido | Edge `docs/residencia/evidence/E-605-pagos-desde-mas-v117.md` “devuelve el foco al detalle al volver” |
| Browse the workshop bin on the web | Open the bin | Edge `docs/residencia/evidence/E-555-papelera-web.md` “Edge en Windows y WebKit móvil completaron Más → Papelera” |
| Browse the workshop bin on the web | Show the empty states | Edge `docs/residencia/evidence/E-555-papelera-web.md` “los filtros y vacíos” |
| Browse the workshop bin on the web | Search by name or folio | Vitest `product/app/src/ui/Bin555.test.ts` “filtra por tipo y busca por nombre o folio sin acentos, con su vacío” |
| Move records to the bin with undo | Read the sheet | Vitest `product/app/src/ui/Bin555.test.ts` “ofrece conservar con el nombre del tipo, el enlace rojo y la nota de v1.17” |
| Move records to the bin with undo | Move and undo | Vitest `product/server/test/bin555.test.ts` “Deshacer de quien movió pasa sin ser administradora; otra colaboradora no recupera” |
| Move records to the bin with undo | Deshacer after 15 minutes | Vitest `product/server/test/bin555.test.ts` “Deshacer de una no administradora vale menos de 15 minutos, por el reloj del servidor (m2, vuelta 3)” |
| Move records to the bin with undo | Active order basket and delivered box | Vitest `product/app/src/ui/f9f10Mounted.test.ts` “en Agenda la caja archiva un entregado de forma reversible y el cesto de un activo abre Cancelar” |
| Move records to the bin with undo | Keep historical references | Vitest `product/server/test/bin555.test.ts` “rechaza una cotización nueva con una clienta en la papelera y conserva las ya escritas” |
| Only an administrator recovers | An administrator recovers | Vitest `product/server/test/bin555.test.ts` “una administradora recupera lo que movió otra persona” |
| Only an administrator recovers | A collaborator tries to recover | Vitest `product/app/src/ui/Bin555.test.ts` “quien no es administradora ve la papelera sin recuperar ni reactivar” |
| Only an administrator recovers | The session is revoked | Vitest `product/server/test/bin555.test.ts` “una sesión revocada durante la recuperación devuelve forbidden sin cambiar la fila ni dejar ACK” |
| Prevent duplicates on recovery | An active duplicate exists | Vitest `product/app/src/ui/Bin555.test.ts` “una administradora recupera y, con un duplicado activo, lo avisa sin escribir” |
| Prevent duplicates on recovery | Two sessions recover at once | Vitest `product/server/test/bin555.test.ts` “dos sesiones que recuperan copias del mismo teléfono: entra una y la otra sigue en la papelera” |
| Reactivate a cancelled order while it keeps its delivery data | Reactivate in time | Vitest `product/server/test/bin555.test.ts` “una administradora lo reactiva al estado que dejó y conserva su cierre” |
| Reactivate a cancelled order while it keeps its delivery data | The cancellation refunded the money | Vitest `product/server/test/bin555.test.ts` “reactiva con reembolso en un solo batch: asientos negativos desde el pago real y saldo exacto” |
| Reactivate a cancelled order while it keeps its delivery data | A refund without its reversals | Vitest `product/server/test/bin555.test.ts` “el caso real: cancelar con reembolso no escribe reversa; reactivar exige la reversa de cada pago y deja «Recibido» en 0 (M2, vuelta 3)” |
| Reactivate a cancelled order while it keeps its delivery data | Delivery data already retired | Vitest `product/app/src/ui/Bin555.test.ts` “un pedido con datos retirados no ofrece reactivar” |
| Reactivate a cancelled order while it keeps its delivery data | The cancellation recorded a refund or credit | Vitest `product/server/test/bin555.test.ts` “con crédito vuelve a confirmado y conserva su pago”<br>Vitest `product/app/src/ui/Bin555.test.ts` “reactivar con reembolso dice que se cobrará el anticipo otra vez antes de escribir y confirma Agenda solo con el acuse canónico” |
| Retirar y recuperar una presentación | Recuperar una presentación retirada | Edge `docs/residencia/evidence/E-609-union-presentaciones-v117.md` “La presentación restaurada recuperó su identificador” |
| Open my account on the web | Open without an account | Manual `docs/residencia/evidence/E-562-cuenta-ayuda-v117.md` “La entrada del taller sigue exigiendo cuenta según #594.” |
| Open my account on the web | Open with an account | Manual `docs/residencia/evidence/E-562-cuenta-ayuda-v117.md` “verificaron acceso desde Más y cabecera, retorno del foco” |
| Open my account on the web | A collaborator reads her permissions | Manual `docs/residencia/evidence/E-562-cuenta-ayuda-v117.md` “permisos de colaboradora, edición de perfil y cancelación de las confirmaciones” |
| Open my account on the web | A collaborator reaches Personas | Vitest `product/app/src/shell/connectedQuote117.test.ts` “una colaboradora que abre Personas ve Mi cuenta con sus callbacks (#562)” |
| Edit my profile | Save the profile | Vitest `product/server/test/account-profile117.test.ts` “guarda el perfil de la sesión, conserva lo ausente y limpia con null” |
| Edit my profile | Photo that cannot be read | Vitest `product/server/test/account-profile117.test.ts` “rechaza cuerpo no estricto, nombre, bio y foto inválidos sin tocar la fila” |
| Edit my profile | Name already used | Vitest `product/server/test/account-profile117.test.ts` “el nombre normalizado es único entre cuentas activas, también en carrera” |
| Edit my profile | Another account tries to change the profile | Vitest `product/server/test/account-profile117.test.ts` “solo la sesión activa edita su cuenta: rechaza uid/keys y no expone datos ajenos” |
| Erase profile data with the account or when access is removed | Delete the account erases profile data | Vitest `product/server/test/accounts.test.ts` “baja propia de una cuenta sin_acceso borra su fila; la última administradora sigue sin poder irse” |
| Erase profile data with the account or when access is removed | Remove a person erases profile data at once | Vitest `product/server/test/account-profile117.test.ts` “quitar borra bio y foto en el acto, respeta retención y última administradora” |
| Erase profile data with the account or when access is removed | Forget a removed account after 90 days | Vitest `product/server/test/retention.test.ts` “runRetention olvida cuentas sin_acceso de más de 90 días aunque no haya plazos de registros” |
| Sign in or create an account without losing local work | Request an account | Vitest `product/server/test/accounts.test.ts` “quien se registra queda pendiente y no entra hasta que una administradora la aprueba” |
| Sign in or create an account without losing local work | Sign in with local work | Vitest `product/app/src/shell/carryLocal.test.ts` “asks first, carries on «Llevarlo a mi cuenta», and erasing wins if both were asked” |
| Sign in or create an account without losing local work | An account without access signs in | Vitest `product/app/src/shell/useSession.test.ts` “la misma cuenta vinculada antes de recargar conserva su flujo de borrar” |
| Sign out and delete my account safely | Sign out with unsent changes | Parcial: Manual `docs/residencia/evidence/E-562-cuenta-ayuda-v117.md` “cancelación de las confirmaciones” |
| Sign out and delete my account safely | Delete the account | Vitest `product/app/src/shell/useSession.test.ts` “la fila pide el correo, y con el correo y la contraseña de su dueña se borra aunque otra cuenta esté dentro” |
| Sign out and delete my account safely | The last administrator tries to delete her account | Vitest `product/server/test/accounts.test.ts` “baja propia de una cuenta sin_acceso borra su fila; la última administradora sigue sin poder irse” |
| Sign out and delete my account safely | Leave or switch the account | Vitest `product/app/src/shell/useSession.test.ts` “cambio de cuenta: con pendientes de la cuenta original no manda al taller, oculta identidades y no descarta nada” |
| Open help and the walkthrough | Replay a walkthrough | Manual `docs/residencia/evidence/E-562-cuenta-ayuda-v117.md` “«Recorrer el taller» y «Cómo sale el precio» abren los recorridos reales.” |
| Open help and the walkthrough | Read the operating assumptions | Manual `docs/residencia/evidence/E-562-cuenta-ayuda-v117.md` “Los supuestos de anticipo, anticipación y retención se leen de Reglas y Ajustes.” |
| Open help and the walkthrough | Keep the workshop sign-in boundary | Manual `docs/residencia/evidence/E-562-cuenta-ayuda-v117.md` “La entrada del taller sigue exigiendo cuenta según #594.” |
| Open help and the walkthrough | Read the version | Vitest `product/app/src/ui/appVersion.test.ts` “Ayuda web y nativa derivan la versión de app.json, igual a package.json” |
| Turn on order tracking from workshop settings | Turn on for new orders | Vitest `product/server/test/tracking-sync.test.ts` “un pedido nuevo con el ajuste canónico encendido sale con código y su instante” |
| Turn on order tracking from workshop settings | Turn on an earlier order by folio | Manual `docs/residencia/evidence/E-560-seguimiento-web-v117.md` “Ajustes y detalle se verificaron con un montaje de las pantallas integradas.” |
| Turn on order tracking from workshop settings | Copy the link | Manual `docs/residencia/evidence/E-560-seguimiento-web-v117.md` “Copiar confirma el resultado y ofrece un campo seleccionable cuando el navegador lo impide.” |
| Turn on order tracking from workshop settings | Unknown folio | sin cobertura |
| Turn on order tracking from workshop settings | Account without permission | Vitest `product/server/test/tracking-sync.test.ts` “revalida dispositivo, cuenta y permiso en D1 dentro de tracking” |
| Generate the tracking code on the server | First activation | Vitest `product/server/test/tracking.test.ts` “adds a new code and its instant when tracking turns on” |
| Generate the tracking code on the server | Turn off and on again | Vitest `product/server/test/tracking-sync.test.ts` “encender guarda un código; apagar lo conserva; volver a encender lo cambia” |
| Generate the tracking code on the server | A device sets the code | Vitest `product/server/test/tracking-sync.test.ts` “un dispositivo no escribe el código ni su instante” |
| Open public tracking only with folio and code | Open a shared link | Vitest `product/server/test/tracking.test.ts` “opens with folio and code, field by field” |
| Open public tracking only with folio and code | Folio alone or wrong code | Vitest `product/server/test/tracking.test.ts` “answers the same 404 to everything that does not open” |
| Open public tracking only with folio and code | Network failure | Manual `docs/residencia/evidence/E-560-seguimiento-web-v117.md` “Si una lectura falla, conserva la etapa y dice «Sin conexión».” |
| Open public tracking only with folio and code | Too many attempts | Vitest `product/server/test/tracking.test.ts` “answers 429 when the address limiter says no or fails” |
| Show only minimal public data | Read the tracking | Vitest `product/server/test/tracking.test.ts` “opens with folio and code, field by field” |
| Show only minimal public data | Stage by modality | Vitest `product/server/test/tracking.test.ts` “reads the pickup labels” |
| Show only minimal public data | Order without deposit | Vitest `product/shared/test/tracking117.test.ts` “Aceptada · Falta apartar” |
| Show only minimal public data | Keep private data out | Vitest `product/server/test/tracking.test.ts` “never sends money, time, people, notes, codes or photo keys” |
| Show only minimal public data | Choose a reference photo | Vitest `product/server/test/tracking.test.ts` “refuses a reference photo of this order or of any other record” |
| Expire public tracking | After the retention period | Vitest `product/server/test/tracking.test.ts` “expires with the workshop retention days, counting from the later receipt” |
| Expire public tracking | Delivery data removed | Vitest `product/server/test/tracking.test.ts` “answers the same 404 to everything that does not open” |
| Expire public tracking | Turned off | Vitest `product/server/test/tracking.test.ts` “answers the same 404 to everything that does not open” |
| Edit delivery in the v1.17 order detail | Reopen an unfinished edit | Manual `docs/residencia/evidence/E-622-editar-entrega-web.md` “El borrador permanece al volver.” |
| Edit delivery in the v1.17 order detail | Explain a delivery rule override | Manual `docs/residencia/evidence/E-622-editar-entrega-web.md` “La excepción de anticipación anuncia la regla y pide motivo antes de guardar.” |
| Platform order flow in web v1.17 | Complete the platform capture | Manual `docs/residencia/evidence/E-094-plataforma-web.md` “el acuse inicial y el reintento devolvieron el foco visible al resumen del pedido” |
| Platform order flow in web v1.17 | Focus a missing required field | Manual `docs/residencia/evidence/E-094-plataforma-web.md` “El motivo de excepción recibió el foco cuando faltaba.” |
| Avisos del taller web | Resumen y destinos reales | Manual `docs/residencia/evidence/E-096-avisos-web-v117.md` “«Hoy» abre el resumen del pedido y lo enfoca.” |
| Avisos del taller web | Cambio de permiso o sesión | Vitest `product/app/src/order/notices117.test.ts` “la lista vacía no inventa avisos y una sesión inactiva no publica los del alcance anterior” |
| Avisos del taller web | Descartar y volver a mostrar | Manual `docs/residencia/evidence/E-096-avisos-web-v117.md` “El descarte actualiza el contador y se conserva tras recargar.” |
| Show the Club Florece progress in the web client profile | A garden in progress | Vitest `product/app/src/club/club117.test.ts` “3 of 8: progress” |
| Show the Club Florece progress in the web client profile | A full garden | Vitest `product/app/src/club/club117.test.ts` “8 of 8 on a Thursday” |
| Redeem a full garden for a surprise arrangement on the web | Confirm the redemption | Vitest `product/server/test/club-sync.test.ts` “applies the redemption and the $0 gift order in one transaction” |
| Redeem a full garden for a surprise arrangement on the web | The write fails | Vitest `product/server/test/club-sync.test.ts` “a refused redemption leaves no redemption and no gift on the phone” |
| Choose an allowed pickup day | The first available day | Vitest `product/app/src/club/club117.test.ts` “the first day to pick up is Saturday” |
| Choose an allowed pickup day | High-demand days | Vitest `product/app/src/club/club117.test.ts` “the high seasons of #547” |
| Choose an allowed pickup day | A no-delivery day | Vitest `product/app/src/club/club117.test.ts` “and the no-delivery days move the first day” |
| Choose an allowed pickup day | A stale phone sends a forbidden day | Vitest `product/server/test/club-sync.test.ts` “a calendar setting changed after planning aborts the stale pickup-day check” |
| Redeem each card once across phones | Two phones redeem the same card | Vitest `product/server/test/club-sync.test.ts` “two offline sessions redeem the same card” |
| Redeem each card once across phones | A redemption without its gift | Vitest `product/server/test/club-sync.test.ts` “never stores a redemption without its gift order” |
| Redeem each card once across phones | A phone with an old count redeems | Vitest `product/server/test/club-sync.test.ts` “a payment deleted after planning aborts the stale garden recount” |
| Undo the redemption before the gift is delivered | Undo in time | Vitest `product/server/test/club-sync.test.ts` “marks the redemption undone and cancels the gift in one write” |
| Undo the redemption before the gift is delivered | Deliver and undo at once | Vitest `product/server/test/club-sync.test.ts` “deliver and undo at once from two clients” |
| Undo the redemption before the gift is delivered | The gift is cancelled in Pedidos | Vitest `product/server/test/club-sync.test.ts` “cancelling the gift gives the stamps back in the same write” |
| Undo the redemption before the gift is delivered | Undo with unsent writes | sin cobertura |
| Show the state without a full garden | Another phone redeemed first | Vitest `product/server/test/club-sync.test.ts` “a phone that lost the race holds the stored redemption and gifts at once” |
| Keep the redemptions saved on a phone | A phone with earlier redemptions | sin cobertura |
| Open Mi página on the web | Open the start screen | Vitest `product/app/src/ui/MyPage117.test.ts` “abre el inicio con «Vista previa», precios, las cinco filas” |
| Open Mi página on the web | Open from a bouquet | sin cobertura |
| Open Mi página on the web | Demo actions are absent | sin cobertura |
| Open Mi página on the web | Florist without permission | sin cobertura |
| Choose visible bouquets and authorize prices | Hide a bouquet | Vitest `product/app/src/ui/MyPage117.test.ts` “oculta y vuelve a mostrar un ramo desde su fila” |
| Choose visible bouquets and authorize prices | Binned or inactive bouquet | Vitest `product/app/src/page/pageStore117.test.ts` “lee ramos activos fuera de la Papelera” |
| Choose visible bouquets and authorize prices | Prices start off | Vitest `product/app/src/page/pageStore117.test.ts` “precios de hoy y estado inicial apagado” |
| Choose visible bouquets and authorize prices | No visible bouquet | sin cobertura |
| Choose visible bouquets and authorize prices | Hide prices keeps the selection | Vitest `product/app/src/page/pageStore117.test.ts` “autoriza precios juntos, oculta conservando la copia” |
| Choose visible bouquets and authorize prices | Show prices together | Vitest `product/shared/test/page-prices117.test.ts` “juntos: todos o ninguno” |
| Choose visible bouquets and authorize prices | Unreviewed cost pauses all prices | Vitest `product/app/src/ui/MyPage117.test.ts` “deja todos los precios en pausa cuando un ramo visible tiene un costo sin revisar” |
| Choose visible bouquets and authorize prices | Some bouquets still unauthorized | sin cobertura |
| Choose visible bouquets and authorize prices | Cost changes after authorization | sin cobertura |
| Choose the 3D showcase bouquet | Featured bouquet is hidden | sin cobertura |
| Choose the 3D showcase bouquet | Link a prepared model | sin cobertura |
| Choose the 3D showcase bouquet | No visible bouquet with a model | sin cobertura |
| Publish photos, reviews and posts safely | Renew a Nosotras photo in place | sin cobertura |
| Publish photos, reviews and posts safely | Add a review | sin cobertura |
| Publish photos, reviews and posts safely | Reject a reference photo | sin cobertura |
| Publish photos, reviews and posts safely | Add a social post | sin cobertura |
| Publish photos, reviews and posts safely | Empty filter | sin cobertura |
| Serve the public page data read-only | Read the public page | Vitest `product/server/test/public-page.test.ts` “contrato: sin dispositivo, caché pública de 5 minutos y lista blanca” |
| Serve the public page data read-only | No private data | Vitest `product/server/test/public-page.test.ts` “no sale ningún dato privado ni foto de referencia” |
| Serve the public page data read-only | Unpublished image key | sin cobertura |
| Serve the public page data read-only | Route not configured | Vitest `product/server/test/public-page.test.ts` “ambas rutas responden 404” |
| Serve the public page data read-only | Too many requests | Vitest `product/server/test/public-page.test.ts` “peticiones por minuto y responde 429” |
| Serve the public page data read-only | Landing fallback | Vitest `product/server/test/public-page.test.ts` “sin nada guardado responde vacío y la landing conserva su paquete” |
| Keep client portraits private and contact channels explicit | Edit and recover a private portrait | Edge `docs/residencia/evidence/E-636-retrato-contacto-v117.md` “Deshacer, la confirmación del servidor y el JPEG exacto tras recargar” |
| Keep client portraits private and contact channels explicit | Keep portraits private through storage and restore | Manual `docs/residencia/evidence/E-636-retrato-contacto-v117.md` “El respaldo diario recupera el retrato. El mensual omite los campos personales” |
| Keep client portraits private and contact channels explicit | Contact the client through a valid channel | Manual `docs/residencia/evidence/E-636-retrato-contacto-v117.md` “El destino de Instagram se comprobó interceptando la apertura” |
| Compare and reunite customer profiles without rewriting their business history | Keep duplicate profiles separate | Vitest `product/server/test/client-profiles117.test.ts` “mantener separadas descarta y Deshacer restaura la sugerencia con recibos idempotentes” |
| Compare and reunite customer profiles without rewriting their business history | Confirm and acknowledge one reversible reunification | Vitest `product/server/test/client-profiles117.test.ts` “sugiere sólo por teléfono normalizado, conserva filas y documentos, y proyecta/deshace con recibos mínimos” |
| Compare and reunite customer profiles without rewriting their business history | Separate profiles after new work on the primary profile | Vitest `product/server/test/client-profiles117.test.ts` “sugiere sólo por teléfono normalizado, conserva filas y documentos, y proyecta/deshace con recibos mínimos” |
| Compare and reunite customer profiles without rewriting their business history | Refuse stale, cross-workshop, or unsafe changes | Vitest `product/server/test/client-profiles117.test.ts` “aborta con club_changed si un alias #91 entra entre la lectura del grafo y la instantánea del Club” |
| Compare and reunite customer profiles without rewriting their business history | Recover memberships and older profiles | Manual `docs/residencia/evidence/E-629-reunir-separar-fichas-v117.md` “El respaldo diario recuperó la membresía y el recibo con sus identificadores intactos.” |
| Canon web v1.18 y alcance del protocolo | Un cambio visible posterior a la elección de v1.18 | sin cobertura |
| Canon web v1.18 y alcance del protocolo | Se consulta la fuente privada | sin cobertura |
| Canon web v1.18 y alcance del protocolo | Una pieza queda en tránsito | sin cobertura |
| Canon web v1.18 y alcance del protocolo | Se consulta el canon de folio | sin cobertura |
| Selección, estados y piezas del taller v1.18 | Se elige una fila o un control | sin cobertura |
| Selección, estados y piezas del taller v1.18 | Se muestra un estado del pedido v1.18 | sin cobertura |
| Selección, estados y piezas del taller v1.18 | Se muestra el estado legado P-53 | sin cobertura |
| Selección, estados y piezas del taller v1.18 | Se abre y se cierra una hoja | sin cobertura |
| Selección, estados y piezas del taller v1.18 | Un vacío o un detalle iconográfico | sin cobertura |
| Escritorio, medidas y temas v1.18 | Se abre la web en escritorio | sin cobertura |
| Escritorio, medidas y temas v1.18 | Se abre Clientes desde 1100 px | sin cobertura |
| Escritorio, medidas y temas v1.18 | Clientes se compone a 1024 px | Parcial: Manual `docs/residencia/evidence/E-656-agenda-pared-v118.md` “una columna hasta 1099” |
| Escritorio, medidas y temas v1.18 | Se elige pared o lista de Agenda según ancho y filtros | Parcial: Manual `docs/residencia/evidence/E-656-agenda-pared-v118.md` “Agenda en pared desde 1180 px sin búsqueda ni filtro” |
| Escritorio, medidas y temas v1.18 | Se cambia de tema | sin cobertura |
| Escritorio, medidas y temas v1.18 | Se revisan medidas y tipografía | sin cobertura |
| Movimiento y salvaguardas v1.18 | Se activa movimiento reducido | sin cobertura |
| Movimiento y salvaguardas v1.18 | Una acción mueve dinero o borra | sin cobertura |
| Movimiento y salvaguardas v1.18 | Una acción es irreversible | sin cobertura |
| Movimiento y salvaguardas v1.18 | Se usa un tiempo de movimiento | sin cobertura |
| Tokens exactos del kit v1.18 en capa lista | Se revisan los tokens nuevos | sin cobertura |
| Tokens exactos del kit v1.18 en capa lista | Se abre una ruta actual | sin cobertura |
| Sonido y vibración web independientes con preferencias guardadas | No hay preferencias guardadas | Vitest `product/app/src/platform/kitWeb.test.ts` “mantiene ambos interruptores apagados por defecto, independientes y con alias guardados” |
| Sonido y vibración web independientes con preferencias guardadas | Solo se enciende uno de los interruptores | Vitest `product/app/src/platform/kitWeb.test.ts` “mantiene ambos interruptores apagados por defecto, independientes y con alias guardados” |
| Sonido y vibración web independientes con preferencias guardadas | Se usan los callers existentes | sin cobertura |
| Movimiento reducido según sistema y almacén actual | El sistema pide movimiento reducido | Vitest `product/app/src/platform/kitWeb.test.ts` “respeta movimiento reducido del sistema o guardado y solo la muestra explícita fuerza el sonido” |
| Movimiento reducido según sistema y almacén actual | La preferencia guardada pide movimiento reducido | Vitest `product/app/src/platform/kitWeb.test.ts` “respeta movimiento reducido del sistema o guardado y solo la muestra explícita fuerza el sonido” |
| Movimiento reducido según sistema y almacén actual | No hay movimiento reducido | Vitest `product/app/src/platform/kitWeb.test.ts` “respeta movimiento reducido del sistema o guardado y solo la muestra explícita fuerza el sonido” |
| Fanfarria del kit y hápticos por evento sin duplicados | Se dispara la victoria | Vitest `product/app/src/platform/kitWeb.test.ts` “no solapa fanfarrias repetidas, desconecta nodos finitos y se recupera de ausencia, rechazo, cierre o falla” |
| Fanfarria del kit y hápticos por evento sin duplicados | Se dispara un evento háptico | Vitest `product/app/src/platform/kitWeb.test.ts` “mantiene ambos interruptores apagados por defecto, independientes y con alias guardados” |
| Fanfarria del kit y hápticos por evento sin duplicados | Falta la API o hay rechazo | Vitest `product/app/src/platform/kitWeb.test.ts` “no solapa fanfarrias repetidas, desconecta nodos finitos y se recupera de ausencia, rechazo, cierre o falla” |
| Fanfarria del kit y hápticos por evento sin duplicados | Se repite un disparo dentro de la ventana del toque | Vitest `product/app/src/platform/kitWeb.test.ts` “no pierde el primer lápiz por reloj bajo, rechaza duraciones inválidas y no consume debounce si no inicia” |
| Alcance acotado de la fase 1 | Se revisa el diff de la fase | sin cobertura |
| Client directory groups active work and keeps search fixed | Grouped directory with active and idle clients | Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Directorio agrupa En curso y Sin pedido” |
| Client directory groups active work and keeps search fixed | Fixed search and empty search result | Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Búsqueda por nombre con foco y resultado vacío” |
| Client directory groups active work and keeps search fixed | Row shows nearest delivery and gold balance | Parcial: Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Próxima entrega y Resta visibles” |
| Client profile keeps one primary action and complete history | Start a quote for the client and return | Parcial: Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Ficha abre el editor con Lía Ficticia preseleccionada” |
| Client profile keeps one primary action and complete history | Favor balance and history | sin cobertura |
| Client profile keeps one primary action and complete history | Client action sheet keeps context | sin cobertura |
| Club Florece lists only stamp-earning orders and explains its rule through a question button | Non-counting orders are absent from the Club detail | Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Club omite los pedidos que no ganaron sello” |
| Club Florece lists only stamp-earning orders and explains its rule through a question button | Rules dialog opens from the question button | Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Reglas del Club con ventana accesible y devolución de foco” |
| Club Florece lists only stamp-earning orders and explains its rule through a question button | No stamp-earning orders yet | sin cobertura |
| Redeem eight stamps with delivery and dedication and undo before delivery | Confirm redemption and undo before delivery | Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Canje con dedicatoria y Deshacer antes de entrega” |
| Redeem eight stamps with delivery and dedication and undo before delivery | Invalid pickup or failed write | Parcial: Vitest `product/app/src/club/club117.test.ts` “refuses a forbidden day, a missing time, an incomplete garden and a stale session, writing nothing” |
| Redeem eight stamps with delivery and dedication and undo before delivery | Gift delivered or another phone redeems first | sin cobertura |
| Desktop split layout and 200 percent reflow without horizontal overflow | Select another client beside the list | Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Escritorio permite cambiar ficha junto al directorio” |
| Desktop split layout and 200 percent reflow without horizontal overflow | Breakpoint and 200 percent reflow | Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Reflujo al 200 % en 360, 390 y 1280 px” |
| Client form offers four channels, preserves legacy channels on read, and validates conditional phone | Four-channel form and legacy preservation | Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Cuatro canales para altas y edición compatible de Plataforma” |
| Client form offers four channels, preserves legacy channels on read, and validates conditional phone | Conditional phone requirement | sin cobertura |
| Client form offers four channels, preserves legacy channels on read, and validates conditional phone | Duplicate phone offers the existing profile | Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Alta ofrece la ficha existente y no persiste otra” |
| Reunification and separation reuse the existing writer and undo | Join and undo through the existing writer | Manual `docs/residencia/evidence/E-645-clientes-club-v118.md` “Reunir y Deshacer persisten en Worker y D1 locales” |
| Reunification and separation reuse the existing writer and undo | Keep separate, split and unsafe operations | Parcial: Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Mantener separadas, separar y reintentar” |
| Gestures are shortcuts, focus is preserved, and effects follow reduced motion and preferences | Alternative path without gestures | sin cobertura |
| Gestures are shortcuts, focus is preserved, and effects follow reduced motion and preferences | Reduced motion and effect switches | Parcial: Vitest `product/app/src/platform/kitWeb.test.ts` “respeta movimiento reducido del sistema o guardado y solo la muestra explícita fuerza el sonido” |
| Client data stays private, scoped and verified on the real shell | External views and fixtures keep private data out | Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Foto y nota internas, externalShares vacío” |
| Client data stays private, scoped and verified on the real shell | Real end-to-end flows pass | Parcial: Edge `docs/residencia/evidence/E-645-clientes-club-v118.md` “Cliente a cotización montada y persistencia real de alta y reunión” |
| Cotizar y Mis cotizaciones web v1.18 | Inicio Cotizar en teléfono y escritorio | Edge `docs/residencia/evidence/E-647-cotizar-v118.md` “Tres tarjetas de inicio y Mis cotizaciones en móvil y escritorio” |
| Cotizar y Mis cotizaciones web v1.18 | Revisión visual de una pantalla visible | Edge `docs/residencia/evidence/E-647-cotizar-v118.md` “Revisión visual de Cotizar de día y noche en 360, 390 y 1280 px” |
| Cotizar y Mis cotizaciones web v1.18 | La Web se usa con texto al 200 % o movimiento reducido | Edge `docs/residencia/evidence/E-647-cotizar-v118.md` “Editor al 200 % y con movimiento reducido, sin desborde ni palabras cortadas” |
| Pantallas F13 del taller v1.18 con estados, temas y accesibilidad | Recorrido F13 en teléfono de día y de noche | Parcial: Edge `docs/residencia/evidence/E-649-catalogo-v118.md` “Insumos y Compras montados a 360 y 390 en ambos temas” |
| Pantallas F13 del taller v1.18 con estados, temas y accesibilidad | Texto al 200 % y teclado | Parcial: Edge `docs/residencia/evidence/E-649-catalogo-v118.md` “24 comprobaciones al 200 % sin corte, desborde ni error de JS” |
| Pantallas F13 del taller v1.18 con estados, temas y accesibilidad | Movimiento reducido | sin cobertura |
| Pantallas F13 del taller v1.18 con estados, temas y accesibilidad | Sin conexión o rechazo en F13 | sin cobertura |
| Pantallas F14 del taller v1.18: Administrar ramos y receta de libreta | Recorrido F14 en teléfono y escritorio | Parcial: Edge `docs/residencia/evidence/E-649-catalogo-v118.md` “Ramos y ficha montados a 360, 390 y 1280” |
| Pantallas F14 del taller v1.18: Administrar ramos y receta de libreta | Panel de flores con foco y teclado | Parcial: Edge `docs/residencia/evidence/E-649-catalogo-v118.md` “Panel cierra con Listo y regresa foco a Añadir flores e insumos” |
| Pantallas F14 del taller v1.18: Administrar ramos y receta de libreta | Salir con cambios o error de foto | sin cobertura |
| Pantallas F14 del taller v1.18: Administrar ramos y receta de libreta | Acciones reversibles de tamaño | Edge `docs/residencia/evidence/E-649-catalogo-v118.md` “Ocultar y Deshacer visibles, talla guardada sigue oculta tras recargar” |
| Flujos F11/F13/F14/F20 con tira, toques medidos y reversión | Se revisa la tira antes de codificar | sin cobertura |
| Flujos F11/F13/F14/F20 con tira, toques medidos y reversión | Una acción reversible nueva | sin cobertura |
| Flujos F11/F13/F14/F20 con tira, toques medidos y reversión | Los toques no coinciden con el prototipo | sin cobertura |
| Apartar v1.18 con seis canales, calendario kraft y validación | Apartar con clienta existente o nueva | Parcial: Vitest `product/app/src/ui/orders118.mounted.test.ts` “ofrece seis canales, calendario kraft y alta explícita de clienta con teléfono opcional en Facebook” |
| Apartar v1.18 con seis canales, calendario kraft y validación | Calendario y hora inválidos | sin cobertura |
| Apartar v1.18 con seis canales, calendario kraft y validación | Anticipo y reglas reales | Parcial: Vitest `product/app/src/order/book117Wiring.test.ts` “valida antes de escribir y no deja pedido, pago ni cambio de cotización si el importe es inválido” |
| Apartar v1.18 con seis canales, calendario kraft y validación | Movimiento reducido | sin cobertura |
| Confirmación única de pedido y anticipo ante reintentos y fallos | Respuesta perdida y reintento | sin cobertura |
| Confirmación única de pedido y anticipo ante reintentos y fallos | Fallo o rechazo del Worker | Parcial: Vitest `product/app/src/order/book117Wiring.test.ts` “si se retira el permiso de pedidos a mitad, falla con el aviso de permiso y no crea nada” |
| Confirmación única de pedido y anticipo ante reintentos y fallos | Dos sesiones reservan la misma cotización | sin cobertura |
| Confirmación única de pedido y anticipo ante reintentos y fallos | Cambio en la Agenda tras confirmación | sin cobertura |
| Agenda Corcho y estados v1.18 con atajos compatibles | Abrir Agenda en teléfono y en ancho grande | Parcial: Edge `docs/residencia/evidence/E-648-pedidos-v118.md` “Agenda Corcho muestra estados mediante texto y color” |
| Agenda Corcho y estados v1.18 con atajos compatibles | Estados y filtros | Parcial: Vitest `product/app/src/ui/orders118.mounted.test.ts` “muestra los seis estados por palabra y leyenda, con menú y calendario accesibles” |
| Agenda Corcho y estados v1.18 con atajos compatibles | Atajos compatibles y límite de F7 | sin cobertura |
| Comanda v1.18 con folio, cotización de lectura y cobro primero | Abrir la comanda con saldo | Parcial: Vitest `product/app/src/ui/orders118.mounted.test.ts` “con saldo la acción principal es cobrar y entregar con saldo es explícita, con receptor y sin cobro automático” |
| Comanda v1.18 con folio, cotización de lectura y cobro primero | Ver cotización en solo lectura | Vitest `product/app/src/ui/orders118.mounted.test.ts` “muestra folio copiable, abre «Ver cotización» en solo lectura y no ofrece editar ni cobrar dentro” |
| Comanda v1.18 con folio, cotización de lectura y cobro primero | Pedido pagado o cancelado | Parcial: Vitest `product/app/src/ui/orders118.mounted.test.ts` “cancelado con crédito muestra saldo a favor y reabrir solo aparece a administración con confirmación que nombra el crédito” |
| Entrega con saldo explícita y receptor a domicilio | Entrega a domicilio con receptor | sin cobertura |
| Entrega con saldo explícita y receptor a domicilio | Entregar con saldo | Parcial: Vitest `product/app/src/ui/orders118.mounted.test.ts` “con saldo la acción principal es cobrar y entregar con saldo es explícita, con receptor y sin cobro automático” |
| Entrega con saldo explícita y receptor a domicilio | Falta el receptor | sin cobertura |
| Cancelación con crédito y reapertura reversible | Cancelar con crédito | Parcial: Vitest `product/server/test/order-marks118.test.ts` “writes the cancellation mark atomically with the order cancel and covers retry, refusal, old reader and recancel” |
| Cancelación con crédito y reapertura reversible | Reabrir un cancelado con crédito | Parcial: Vitest `product/server/test/bin555.test.ts` “con crédito vuelve a confirmado y conserva su pago” |
| Cancelación con crédito y reapertura reversible | Reabrir un cancelado con reembolso | Parcial: Vitest `product/server/test/bin555.test.ts` “reactiva con reembolso en un solo batch: asientos negativos desde el pago real y saldo exacto” |
| Cancelación con crédito y reapertura reversible | Sin permiso o sin datos de entrega | Parcial: Vitest `product/app/src/ui/f9f10Mounted.test.ts` “shows cancelled orders (new and legacy) with admin-only Reactivar and keeps them out of the old Papelera” |
| Mis pedidos v1.18 con archivo y cesto reversibles | Mis pedidos con sus tres listas | Parcial: Vitest `product/app/src/ui/f9f10Mounted.test.ts` “lists delivered rows with stamp, total and rest, archives and unarchives with effective exclusion, and trashes with Deshacer” |
| Mis pedidos v1.18 con archivo y cesto reversibles | Archivar y sacar del archivo | Parcial: Vitest `product/app/src/ui/f9f10Mounted.test.ts` “lists delivered rows with stamp, total and rest, archives and unarchives with effective exclusion, and trashes with Deshacer” |
| Mis pedidos v1.18 con archivo y cesto reversibles | Cesto activo y caja de entregado | Vitest `product/app/src/ui/f9f10Mounted.test.ts` “en Agenda la caja archiva un entregado de forma reversible y el cesto de un activo abre Cancelar” |
| Mis pedidos v1.18 con archivo y cesto reversibles | Mandar a la Papelera con Deshacer | Parcial: Vitest `product/app/src/ui/f9f10Mounted.test.ts` “lists delivered rows with stamp, total and rest, archives and unarchives with effective exclusion, and trashes with Deshacer” |
| Una sola Papelera en Más sobre Bin555 y descarte #635 | Abrir la Papelera única | Parcial: Edge `docs/residencia/evidence/E-648-pedidos-v118.md` “Papelera reúne cinco tipos de registro” |
| Una sola Papelera en Más sobre Bin555 y descarte #635 | Cotizaciones y descarte #635 | Parcial: Vitest `product/app/src/ui/f9f10Mounted.test.ts` “muestra papelitos por tipo, recupera pedido y cotización desde su sidecar y pide administración” |
| Una sola Papelera en Más sobre Bin555 y descarte #635 | Pedidos cancelados y antiguos | Vitest `product/app/src/order/marks118.test.ts` “lists order sidecar rows and quote sidecar rows in the single Papelera, keeping legacy cancelled orders recoverable” |
| Una sola Papelera en Más sobre Bin555 y descarte #635 | Permisos de recuperación | Vitest `product/server/test/bin555.test.ts` “Deshacer de quien movió pasa sin ser administradora; otra colaboradora no recupera” |
| Contrato compatible con lector v1.17 y aislamiento de #645/#647 | Lector v1.17 lee registros después del cambio | Parcial: Manual `docs/residencia/evidence/E-648-pedidos-v118.md` “El Worker anterior lee el pedido entregado, por el mismo enlace y desde el mismo D1” |
| Contrato compatible con lector v1.17 y aislamiento de #645/#647 | Dependencia de integración con #647 y #645 | Parcial: Vitest `product/app/src/order/book117Wiring.test.ts` “usa el id real de la clienta en el pedido y actualiza la cotización en el mismo lote” |
| Contrato compatible con lector v1.17 y aislamiento de #645/#647 | Rollback conserva datos | Parcial: Manual `docs/residencia/evidence/E-648-pedidos-v118.md` “La reversión conserva el importe y la marca lateral en D1 y responde en salud” |
| Sin purga ni automatismos en este cambio | No hay acciones de purga nuevas | sin cobertura |
| Portar Personas, Cuenta, Entrada, PIN y Ayuda al canon P-134 | Superficie visible en móvil y escritorio | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “En Noche efectiva desde Preferencias” |
| Portar Personas, Cuenta, Entrada, PIN y Ayuda al canon P-134 | Texto ampliado y teclado | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “En esos anchos se comprobó reflujo al 200 %” |
| Personas del taller usa solicitudes y permisos reales | Administradora resuelve una solicitud | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “Personas permite aprobar, quitar y devolver acceso” |
| Personas del taller usa solicitudes y permisos reales | Colaboradora sin permiso de administración | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “Una colaboradora no puede administrar” |
| Personas del taller usa solicitudes y permisos reales | Cuenta propia o administradora activa | sin cobertura |
| Personas del taller usa solicitudes y permisos reales | Quitar y devolver acceso | Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “Personas permite aprobar, quitar y devolver acceso” |
| Personas del taller usa solicitudes y permisos reales | Solicitud ya decidida o error de red | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “una decisión simultánea se recarga sin volver a enviar permisos” |
| Mi cuenta muestra el gafete, datos vigentes y vuelve al origen | Abrir y volver desde distintos orígenes | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “Mi cuenta recupera el origen y el foco” |
| Mi cuenta muestra el gafete, datos vigentes y vuelve al origen | Perfil cargando o sin conexión | sin cobertura |
| Mi cuenta muestra el gafete, datos vigentes y vuelve al origen | Guardar perfil con datos inválidos o fallo | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “Conserva el borrador cuando el guardado falla” |
| Mi cuenta muestra el gafete, datos vigentes y vuelve al origen | Invitada abre Mi cuenta | sin cobertura |
| Mi cuenta muestra el gafete, datos vigentes y vuelve al origen | Cerrar sesión o borrar con trabajo pendiente | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “muestra trabajo pendiente antes de cerrar sesión” |
| La entrada mantiene caminos separados y conserva el trabajo local | Invitada no permitida | sin cobertura |
| La entrada mantiene caminos separados y conserva el trabajo local | Crear cuenta | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “Entrada mantiene el acceso, el alta, la recuperación y la invitada en caminos separados” |
| La entrada mantiene caminos separados y conserva el trabajo local | Recuperar contraseña | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “Entrada mantiene el acceso, el alta, la recuperación y la invitada en caminos separados” |
| La entrada mantiene caminos separados y conserva el trabajo local | Trabajo sin cuenta al entrar | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “En el cambio de cuenta se preserva el trabajo apartado” |
| La entrada mantiene caminos separados y conserva el trabajo local | Error de red o envío repetido | sin cobertura |
| La entrada mantiene caminos separados y conserva el trabajo local | Cuenta revocada o actualización requerida | sin cobertura |
| El PIN local bloquea la entrada sin duplicar la configuración de #651 | Desbloquear con el teclado o el táctil | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “PIN conserva intentos y espera, permite teclado” |
| El PIN local bloquea la entrada sin duplicar la configuración de #651 | Intentos fallidos consecutivos | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “PIN conserva intentos y espera, permite teclado” |
| El PIN local bloquea la entrada sin duplicar la configuración de #651 | Olvidé mi PIN con cierre fallido | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “borra el PIN solo después de cerrar la sesión correctamente” |
| El PIN local bloquea la entrada sin duplicar la configuración de #651 | Olvidé mi PIN con cierre exitoso | Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “borra el PIN solo después de cerrar la sesión correctamente” |
| Ayuda ofrece diez temas, recorridos y diagnóstico | Abrir un tema | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “Ayuda muestra diez temas” |
| Ayuda ofrece diez temas, recorridos y diagnóstico | Diagnóstico correcto o con fallo | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “permite repetir el diagnóstico de guardado si falla” |
| Ayuda ofrece diez temas, recorridos y diagnóstico | Pruebas sin cuenta en cuenta vinculada | sin cobertura |
| Ayuda ofrece diez temas, recorridos y diagnóstico | Volver a ver un recorrido | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “conserva el foco al volver” |
| First-run welcome | First opening without an account | sin cobertura |
| First-run welcome | Forgotten password | sin cobertura |
| First-run welcome | The welcome only once | sin cobertura |
| A reading width on wide screens | A computer at 1280 × 800 | sin cobertura |
| A reading width on wide screens | A phone and a tablet keep the bar | sin cobertura |
| Quote in ordered steps | Budget filters the same grid | sin cobertura |
| Quote in ordered steps | New client from the quote | sin cobertura |
| Quote in ordered steps | Leave the client for later | sin cobertura |
| Private client photos in the quote | Add a photo | sin cobertura |
| Season results stay out of the daily path | Looking for the results of a season | sin cobertura |
| Reserved confirmation | Reserved for delivery | sin cobertura |
| Marco móvil, navegación, cabeceras y pie común v1.18 | Navegar en teléfono y escritorio | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “Edge previo y capturas locales” |
| Marco móvil, navegación, cabeceras y pie común v1.18 | Texto al 200 % y movimiento reducido | sin cobertura |
| Marco móvil, navegación, cabeceras y pie común v1.18 | Dock al 200 % desde 360, 390 y escritorio | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “test-dock-118.mjs” |
| Marco móvil, navegación, cabeceras y pie común v1.18 | Error o pérdida de red dentro del marco | sin cobertura |
| Más en cuatro grupos con destinos reales y sin repetición | Abrir Más con permisos de administración | sin cobertura |
| Más en cuatro grupos con destinos reales y sin repetición | Colaboradora sin permiso de catálogo o administración | sin cobertura |
| Más en cuatro grupos con destinos reales y sin repetición | Teléfono y escritorio | sin cobertura |
| Ajustes único con personalización, temas, seis estilos de Agenda y cambio de post-it | Cambiar tema y estilo | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “Contraste seis estilos Día/Noche: PASS” |
| Ajustes único con personalización, temas, seis estilos de Agenda y cambio de post-it | Seis estilos exactos en una fila, con Corcho por omisión | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “Contraste seis estilos Día/Noche: PASS” |
| Ajustes único con personalización, temas, seis estilos de Agenda y cambio de post-it | Cambio de post-it y pizarra con gis | sin cobertura |
| Ajustes único con personalización, temas, seis estilos de Agenda y cambio de post-it | Sistema cambia mientras la app está abierta | sin cobertura |
| Sonido, vibración, movimiento reducido y PIN/sesión | Activar solo sonido o solo vibración | sin cobertura |
| Sonido, vibración, movimiento reducido y PIN/sesión | Vista previa sin tocar datos | sin cobertura |
| Sonido, vibración, movimiento reducido y PIN/sesión | PIN, bloqueo y PIN olvidado | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “PIN crear/quitar y guardas: PASS” |
| Reglas y precios en libreta con guardas existentes | Editar y guardar reglas | sin cobertura |
| Reglas y precios en libreta con guardas existentes | Error, salida con cambios y revisión obsoleta | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “ariaSnapshot” |
| Reglas y precios en libreta con guardas existentes | Plazo más corto y modo solo lectura | sin cobertura |
| Avisos navegables con campana, grupos y retorno | Abrir un aviso y volver | sin cobertura |
| Avisos navegables con campana, grupos y retorno | Aviso cuyo dato ya no existe o falla la lectura | sin cobertura |
| Avisos navegables con campana, grupos y retorno | Descartar y recuperar | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “descartar enfoca «Deshacer»” |
| Avisos navegables con campana, grupos y retorno | Avisos fuera de la app no disponibles | sin cobertura |
| Limpieza del taller con controles de administración y acciones manuales reversibles de la Papelera | Limpieza con #648 integrado y administración en línea | sin cobertura |
| Limpieza del taller con controles de administración y acciones manuales reversibles de la Papelera | Pausa, incompatibilidad o falta de permiso dejan lectura | sin cobertura |
| Limpieza del taller con controles de administración y acciones manuales reversibles de la Papelera | Acción manual con deshacer real | sin cobertura |
| Pantallas operativas en carga, vacío, error, sin red y sesión cambiada | Abrir Ajustes o Reglas sin conexión | sin cobertura |
| Pantallas operativas en carga, vacío, error, sin red y sesión cambiada | Sesión o taller cambian durante una edición | Parcial: Manual `docs/residencia/evidence/E-651-limpieza-taller-v118.md` “cambio de sesión/taller remonta la pantalla” |
| Pagos por revisar v1.18 uses the cash-book presentation and draws its empty state | Pending payments appear on the cash book | Parcial: Manual `docs/residencia/evidence/E-655-revision-pagos-folio-v118.md` “Pagos por revisar” |
| Pagos por revisar v1.18 uses the cash-book presentation and draws its empty state | No pending payments shows the drawn receipt | Parcial: Manual `docs/residencia/evidence/E-655-revision-pagos-folio-v118.md` “Todo cuadra” |
| Pagos por revisar v1.18 keeps loading, error, permission, stale, and recovery states visible | Offline or server failure is not shown as empty | sin cobertura |
| Pagos por revisar v1.18 keeps loading, error, permission, stale, and recovery states visible | Missing permission or stale review | sin cobertura |
| Pagos por revisar v1.18 keeps loading, error, permission, stale, and recovery states visible | Undo and deferred recovery | sin cobertura |
| Consulta pública de folio v1.18 follows the landing folio canon and shows only allowed states | Open an active order through the access link | Parcial: Manual `docs/residencia/evidence/E-655-revision-pagos-folio-v118.md` “enlace compartido directo con un solo POST” |
| Consulta pública de folio v1.18 follows the landing folio canon and shows only allowed states | Cancelled or closed order | sin cobertura |
| Consulta pública de folio v1.18 follows the landing folio canon and shows only allowed states | Folio without a bound access code | Parcial: Manual `docs/residencia/evidence/E-655-revision-pagos-folio-v118.md` “La entrada sin código no envía POST de seguimiento” |
| Consulta pública v1.18 shows photos only for active opted-in orders and uses a local preview | Active order with active opt-in and an allowed photo | sin cobertura |
| Consulta pública v1.18 shows photos only for active opted-in orders and uses a local preview | Non-active, pending, cancelled, closed, or expired order never shows a photo | sin cobertura |
| Consulta pública v1.18 shows photos only for active opted-in orders and uses a local preview | Tracking off, no chosen photo, or disallowed private source | sin cobertura |
| Consulta pública v1.18 shows photos only for active opted-in orders and uses a local preview | Private fields never reach the public surface | sin cobertura |
| Landing entry reaches the public folio page without duplicating the app or weakening the code contract | Generic landing entry opens the public page | Parcial: Manual `docs/residencia/evidence/E-655-revision-pagos-folio-v118.md` “GET y HEAD a Seguimiento devuelven 302” |
| Landing entry reaches the public folio page without duplicating the app or weakening the code contract | Shared link keeps the code contract | Parcial: Manual `docs/residencia/evidence/E-655-revision-pagos-folio-v118.md` “el navegador conserve” |
| Landing entry reaches the public folio page without duplicating the app or weakening the code contract | Fallback without landing API configuration | Parcial: Manual `docs/residencia/evidence/E-655-revision-pagos-folio-v118.md` “respaldo estático accesible” |
| Pagos por revisar and consulta pública v1.18 meet accessibility, themes, and reflow minimums | Keyboard, zoom, and theme review | Parcial: Manual `docs/residencia/evidence/E-655-revision-pagos-folio-v118.md` “Edge” |
| Pagos por revisar and consulta pública v1.18 meet accessibility, themes, and reflow minimums | Reduced motion and disabled effects | sin cobertura |
| Agenda de pared semanal v1.18 y barra única de escritorio | Anchos de barra, lista, pared y Clientes | sin cobertura |
| Agenda de pared semanal v1.18 y barra única de escritorio | Búsqueda o filtro devuelve la lista y limpiar recupera la pared | sin cobertura |
| Agenda de pared semanal v1.18 y barra única de escritorio | Navegar semanas sin escribir ni retroceder de hoy | sin cobertura |
| Agenda de pared semanal v1.18 y barra única de escritorio | Pared vacía y estados de la pared | sin cobertura |
| Seis estilos de Agenda v1.18, cambio de post-it y movimiento reducido | Estilos y persistencia en la pared | sin cobertura |
| Seis estilos de Agenda v1.18, cambio de post-it y movimiento reducido | Cambio de post-it y Pizarra con gis | sin cobertura |
| Seis estilos de Agenda v1.18, cambio de post-it y movimiento reducido | Movimiento reducido en la pared | sin cobertura |
| Acciones reales de la pared, menú visible y teclado equivalente a todo gesto | Recorrido completo solo con teclado y menú visible | sin cobertura |
| Acciones reales de la pared, menú visible y teclado equivalente a todo gesto | Arrastre cancelado o con error no escribe ni deja estado falso | sin cobertura |
| Acciones reales de la pared, menú visible y teclado equivalente a todo gesto | Cesto activo, caja de entregado y dinero intacto | sin cobertura |
| Acciones reales de la pared, menú visible y teclado equivalente a todo gesto | Reflujo, estilos y foco al 200 % | sin cobertura |
| Ayuda flotante y estados de la pared sin tapar el tablero | Abrir y cerrar la ayuda de la pared | sin cobertura |
| Ayuda flotante y estados de la pared sin tapar el tablero | Leyenda y filtro por estado | sin cobertura |
| Workshop dates and promotions use the v1.18 almanac, lists, and short sheets | Almanac strip and legend show the next twelve months | Parcial: Edge `docs/residencia/evidence/E-653-fechas-ventas-mi-pagina-v118.md` “3 columnas × 4 filas” |
| Workshop dates and promotions use the v1.18 almanac, lists, and short sheets | New peak and new promotion sheets show a live preview | sin cobertura |
| Workshop dates and promotions use the v1.18 almanac, lists, and short sheets | Long press or context menu opens the same actions as visible controls | sin cobertura |
| Workshop dates and promotions use the v1.18 almanac, lists, and short sheets | Removal and repeat next year are reversible | sin cobertura |
| Workshop dates and promotions use the v1.18 almanac, lists, and short sheets | Factory annual date is removed reversibly like any special date | Parcial: Edge `docs/residencia/evidence/E-653-fechas-ventas-mi-pagina-v118.md` “Navidad” |
| Workshop dates and promotions use the v1.18 almanac, lists, and short sheets | Unauthorized or invalid calendar changes write nothing | sin cobertura |
| Season sales use the v1.18 read-only presentation with charts and period shortcuts | Open with thirty days and switch periods | Parcial: Edge `docs/residencia/evidence/E-653-fechas-ventas-mi-pagina-v118.md` “periodo activo (30 días)” |
| Season sales use the v1.18 read-only presentation with charts and period shortcuts | Summary shows existing figures and ten banknotes | sin cobertura |
| Season sales use the v1.18 read-only presentation with charts and period shortcuts | Charts bucket by delivery date and rank bouquets separately | sin cobertura |
| Season sales use the v1.18 read-only presentation with charts and period shortcuts | Empty, invalid, failed or revoked states | sin cobertura |
| Mi página presents five sections with synchronized local preview | Desktop preview stays in place across sections | sin cobertura |
| Mi página presents five sections with synchronized local preview | Mobile preview is collapsible per section | sin cobertura |
| Mi página presents five sections with synchronized local preview | Unsaved edits appear only in the local preview | sin cobertura |
| Mi página presents five sections with synchronized local preview | Existing entry and return paths continue | sin cobertura |
| Precios «Desde» uses three cards and reviewed cost freshness | Choose one of the three price modes | sin cobertura |
| Precios «Desde» uses three cards and reviewed cost freshness | Cost review expires after seventy-two hours | sin cobertura |
| Precios «Desde» uses three cards and reviewed cost freshness | Mark today's cost review | Parcial: Vitest `product/app/src/page/pageStore117.test.ts` “«Ya revisé los costos de hoy» escribe solo costChecked117 en el material real y conserva precio y ajuste” |
| Precios «Desde» uses three cards and reviewed cost freshness | No visible bouquets or no permission | sin cobertura |
| Reviews use a featured polaroid, polaroid deck, and reversible visibility | Featured review and deck render from saved reviews | sin cobertura |
| Reviews use a featured polaroid, polaroid deck, and reversible visibility | Add or edit review metadata | Parcial: Edge `docs/residencia/evidence/E-653-fechas-ventas-mi-pagina-v118.md` “vista previa refleja la cita nueva” |
| Reviews use a featured polaroid, polaroid deck, and reversible visibility | Change the featured review | sin cobertura |
| Reviews use a featured polaroid, polaroid deck, and reversible visibility | Hide, restore, remove and undo | sin cobertura |
| Reviews use a featured polaroid, polaroid deck, and reversible visibility | Concurrent review edits are not overwritten | Parcial: Vitest `product/app/src/page/pageStore117.test.ts` “fusiona campos de metadatos de una reseña entre teléfonos y pregunta si ambos cambian el mismo campo” |
| Mi página saves photos and visibility safely and accessibly | Unsaved or failed photo save changes nothing | sin cobertura |
| Mi página saves photos and visibility safely and accessibly | Hidden content stays stored but unpublished | sin cobertura |
| Mi página saves photos and visibility safely and accessibly | Reference photo is refused on the real write path | sin cobertura |
| Mi página saves photos and visibility safely and accessibly | Accessibility, motion and constrained states | Parcial: Edge `docs/residencia/evidence/E-653-fechas-ventas-mi-pagina-v118.md` “objetivos/teclado/foco/movimiento reducido” |
| Motor único de gestos web con umbrales, scroll, sistema y zoom primero | Umbrales exactos y prioridad al scroll y zoom | Parcial: Edge `docs/residencia/evidence/E-657-gestos-journeys-taller-v118.md` “E0 navegador real” |
| Motor único de gestos web con umbrales, scroll, sistema y zoom primero | Deslizar izquierdo revela y nunca ejecuta | sin cobertura |
| Motor único de gestos web con umbrales, scroll, sistema y zoom primero | Deslizar derecho avanza solo en la Agenda | sin cobertura |
| Motor único de gestos web con umbrales, scroll, sistema y zoom primero | Pérdida de puntero o Escape cancela sin escribir | Parcial: Edge `docs/residencia/evidence/E-657-gestos-journeys-taller-v118.md` “E0 navegador real” |
| Motor único de gestos web con umbrales, scroll, sistema y zoom primero | El clic síntoma se ignora y el toque normal sigue funcionando | sin cobertura |
| Acciones listadas, equivalentes visibles y menú accesible | Menú por pulsación, clic derecho y teclado | sin cobertura |
| Acciones listadas, equivalentes visibles y menú accesible | Acción sin equivalente visible no se registra | sin cobertura |
| Foco alternativo, teclado, lector y movimiento reducido | Foco alternativo al desaparecer la fila | sin cobertura |
| Foco alternativo, teclado, lector y movimiento reducido | Movimiento reducido y texto al 200 % | Parcial: Edge `docs/residencia/evidence/E-657-gestos-journeys-taller-v118.md` “46 capturas ficticias privadas” |
| Recorridos J1–J3 montados en Edge con Worker local y D1 real aislado según `03-journeys` | J1 montado con gestos y escrituras verificadas | Parcial: Edge `docs/residencia/evidence/E-657-gestos-journeys-taller-v118.md` “J1 15 713 ms” |
| Recorridos J1–J3 montados en Edge con Worker local y D1 real aislado según `03-journeys` | J2 montado con transferencia, recibo y enlace público | Parcial: Edge `docs/residencia/evidence/E-657-gestos-journeys-taller-v118.md` “J2 12 645 ms” |
| Recorridos J1–J3 montados en Edge con Worker local y D1 real aislado según `03-journeys` | J3 montado con origen plataforma, domicilio y confirmación pública | Parcial: Edge `docs/residencia/evidence/E-657-gestos-journeys-taller-v118.md` “J3 21 972 ms” |
| Recorridos J1–J3 montados en Edge con Worker local y D1 real aislado según `03-journeys` | Cierre condicionado a todos los ports | sin cobertura |

### [product-foundation](../../openspec/specs/product-foundation/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Shared dictionary validation | An immutable field changes | sin cobertura |
| Shared dictionary validation | A device tries to delete the settings | sin cobertura |
| Seeded settings | A fresh database | sin cobertura |
| Bounded pull pages | Large records | sin cobertura |
| Encrypted, locked and linked app | A non-allowlisted account | Vitest `product/server/test/link.test.ts` “rechaza una cuenta autorregistrada que no está en el allowlist, sin crear dispositivo” |
| Encrypted, locked and linked app | A new browser opens straight away | sin cobertura |
| Encrypted, locked and linked app | Turning «Máxima seguridad» on | sin cobertura |
| Encrypted, locked and linked app | Turning «Máxima seguridad» off | sin cobertura |
| Encrypted, locked and linked app | A device that already had a passphrase | sin cobertura |
| Product CI | A failing test | sin cobertura |
| Local writes respect the session data scope | Revocation while a local write is queued | sin cobertura |
| Local writes respect the session data scope | The editor remains in its data scope | sin cobertura |
| Local writes respect the session data scope | A persisted revocation is already known | sin cobertura |
| Local writes respect the session data scope | An expired credential is renewed | sin cobertura |
| Compatible promotional quote references | Promotional reference round-trip across devices | sin cobertura |
| Encrypted daily backup | A daily backup | Vitest `product/server/test/backup.test.ts` “el cron arranca una sola instancia del Workflow por día y la copia queda completa” |
| Encrypted daily backup | No public key | Vitest `product/server/test/backup.test.ts` “sin llave pública no escribe trozos y deja el estado sin_llave” |
| Encrypted daily backup | Retention | Vitest `product/server/test/backup.test.ts` “conserva las 30 copias completas más recientes y borra las incompletas viejas” |
| Encrypted daily backup | Monthly backup without personal data | Vitest `product/server/test/retention.test.ts` “la primera corrida del mes deja una copia mensual sin datos personales y se conservan 12” |
| Restore into a new database with an epoch change | Restore drill with two devices | Vitest `product/server/test/backup.test.ts` “restaura una base perdida con dos dispositivos sin revivir borrados ni perder ediciones en silencio” |
| Restore into a new database with an epoch change | Wrong key or altered chunk | Vitest `product/server/test/backup.test.ts` “rechaza otra llave privada y un trozo alterado” |
| Restore into a new database with an epoch change | Live target database | sin cobertura |
| Bounded and rate-limited API requests | Oversized body without a credential | sin cobertura |
| Bounded and rate-limited API requests | Spent IP | sin cobertura |
| Bounded and rate-limited API requests | Client keeps its outbox | sin cobertura |
| Bounded and rate-limited API requests | Photo queue meets the limit | sin cobertura |
| Diagnostics headers off by default | Production answer | sin cobertura |
| Rejected and restore-lost work stays visible and recoverable | A rejected order change names its order | sin cobertura |
| Rejected and restore-lost work stays visible and recoverable | A record lost in a server restore | sin cobertura |
| Rejected and restore-lost work stays visible and recoverable | The account was not read yet after the restore | sin cobertura |
| Rejected and restore-lost work stays visible and recoverable | The account has another version | sin cobertura |
| Switching account keeps unsent work | The switch is interrupted at any write | Vitest `product/app/src/shell/accountSwitch.test.ts` “on the way out, a cut at each write and a second cut while it resumes keep Ana\'s work whole”<br>Vitest `product/app/src/shell/accountSwitch.test.ts` “on the way back${betyWork ? ', with Bety\'s own work to keep aside,' : ''} a cut at each write never loses nor doubles a change”<br>Vitest `product/app/src/shell/accountSwitch.test.ts` “a cut at each write, and a second one while it resumes, keeps Ana\'s copy until the switch is done” |
| Switching account keeps unsent work | The copy is incomplete | Vitest `product/app/src/shell/accountSwitch.test.ts` “the copy is read back before the wipe: a copy that does not hold everything stops the switch and erases nothing”<br>Vitest `product/app/src/shell/accountSwitch.test.ts` “a copy that lost what the restore took stops the switch too, and erases nothing”<br>Vitest `product/app/src/shell/accountSwitch.test.ts` “a copy of Bety\'s work that does not read back stops the switch, and Ana\'s copy is not erased either” |
| Switching account keeps unsent work | The owner account comes back | sin cobertura |
| Revocation clears the right scope | The device is revoked | sin cobertura |
| Revocation clears the right scope | Only the account leaves the allowlist | sin cobertura |
| Interrupted disconnection | The app closes while it is being disconnected | sin cobertura |
| Interrupted disconnection | Forgetting the key on the web | sin cobertura |
| A restore-lost record can be hidden without erasing it | The florist already captured a lost order | sin cobertura |
| A restore-lost record can be hidden without erasing it | Every row is hidden | sin cobertura |
| A restore-lost record can be hidden without erasing it | The record is lost again | sin cobertura |
| Accounts are requested in the app and approved by an administrator | Someone with the link creates an account | Vitest `product/server/test/accounts.test.ts` “quien se registra queda pendiente y no entra hasta que una administradora la aprueba” |
| Accounts are requested in the app and approved by an administrator | An administrator approves a request | Vitest `product/server/test/accounts.test.ts` “quien se registra queda pendiente y no entra hasta que una administradora la aprueba” |
| Roles and permissions limit what an account changes | A collaborator without catalog permission edits a price | Vitest `product/server/test/accounts.test.ts` “una colaboradora sin permisos cotiza y registra clientas, pero no toca catálogo ni pedidos”<br>Vitest `product/server/test/accounts.test.ts` “con el permiso de catálogo sí guarda insumos” |
| The last administrator stays | The only administrator tries to delete her account | Vitest `product/server/test/accounts.test.ts` “rechaza actuar sobre la propia cuenta, salvo la baja propia que sigue protegida si es la última”<br>Vitest `product/server/test/accounts.test.ts` “legado: la fundadora en allowlist sin fila cuenta como admin y quitar no da LAST_ADMIN falso” |
| Signing out and deleting the account | An administrator removes a helper | Vitest `product/server/test/accounts.test.ts` “quitar conserva la fila sin_acceso, saca allowlist y devolver la restaura con sus permisos”<br>Vitest `product/server/test/accounts.test.ts` “devolver en taller aislado rota credenciales como aprobar: teléfonos viejos piden entrar otra vez”<br>Vitest `product/server/test/accounts.test.ts` “requestAccess de una cuenta sin_acceso responde not_allowed/sin_acceso y no la vuelve solicitud”<br>Vitest `product/server/test/accounts.test.ts` “vincular una cuenta sin_acceso responde not_allowed/sin_acceso en vez de un rechazo genérico”<br>Vitest `product/server/test/accounts.test.ts` “forgetRemovedAccounts olvida a los 91 días y conserva a los 89; listAccounts y la baja propia limpian” |
| Dedicated workshop access boundary | Explicit membership and legacy compatibility | Vitest `product/server/test/isolated-workshop.test.ts` “roles explícitos y compatibilidad histórica”<br>Vitest `product/server/test/isolated-membership.test.ts` “una solicitud pendiente no sube por la lista”<br>Vitest `product/server/test/accounts.test.ts` “quitar conserva la baja histórica de una pendiente autorizada manualmente” |
| Dedicated workshop access boundary | Reject mismatched resources and recover | Vitest `product/server/test/isolated-workshop.test.ts` “pausa por recursos cruzados y recuperación”<br>Vitest `product/server/test/isolated-membership.test.ts` “proyecto y recursos obligatorios” |
| Dedicated workshop access boundary | Separate two workshops and recheck revocations | Vitest `product/server/test/isolated-workshop.test.ts` “dos talleres con claves repetidas y revocación”<br>Vitest `product/server/test/isolated-membership.test.ts` “readmisión sin resucitar credenciales” |
| Isolated installation and workshop recovery | Distinct installation identities | Vitest `product/app/src/platform/workshop-install.test.ts` “rejects native A when JavaScript uses B”<br>Manual `docs/residencia/evidence/E-445-continuidad.md` “El ensayo de configuración A → B → A devolvió dos identidades distintas” |
| Isolated installation and workshop recovery | Recover only into the original scope | Vitest `product/server/test/workshop-backup.test.ts` “rejects wrong KV and target workshop mismatch before modifying the target”<br>Vitest `product/server/test/workshop-backup.test.ts` “rejects missing manifest, missing chunk, and tampered manifest atomically, then restores after repair”<br>Vitest `product/server/test/workshop-backup.test.ts` “restores a backup, preserves source erasure, advances epoch, and rejects replay to a live target” |
| Isolated installation and workshop recovery | Resume a private catalog plan | Vitest `product/shared/test/workshop-preflight.test.ts` “is idempotent across interruption and a lost acknowledgement”<br>Vitest `product/shared/test/workshop-preflight.test.ts` “inventory source outside current package without receipt” |
| Account and retention walkthrough coverage | Switch accounts without losing pending work | Edge `docs/residencia/evidence/E-447-edge.md` “Cambio de cuenta y recuperación en Edge” |
| Account and retention walkthrough coverage | Enforce retention on a linked browser | Edge `docs/residencia/evidence/E-447-edge.md` “Retención y borrado en Edge” |
| Worker valida y recupera catálogo, existencias y fotos v1.18 con idempotencia | Recuperación de bandera tras escritor legado | Vitest `product/server/test/sizes118.test.ts` “guarda el contrato aditivo y recupera los ocultos si un escritor v1.17 omite la clave” |
| Worker valida y recupera catálogo, existencias y fotos v1.18 con idempotencia | Desocultar explícito no se revierte | Vitest `product/server/test/sizes118.test.ts` “desocultar con lista vacía es explícito y manda sobre la recuperación” |
| Worker valida y recupera catálogo, existencias y fotos v1.18 con idempotencia | Conteo con revisión obsoleta o sin permiso | sin cobertura |
| Worker valida y recupera catálogo, existencias y fotos v1.18 con idempotencia | Reintento, desconexión o duplicado | sin cobertura |
| Worker valida y recupera catálogo, existencias y fotos v1.18 con idempotencia | Foto privada y límites | sin cobertura |
| Worker valida y recupera catálogo, existencias y fotos v1.18 con idempotencia | Pausa de presentaciones intacta | Vitest `product/app/src/ui/catalogoV118.mounted.test.ts` “en modo fila única oculta el buscador y respeta la pausa #615 de presentaciones” |
| Compatibilidad de contrato con otros frentes sin tocar Cotizar ni Apartar | Integración con Cotizar #647 | Parcial: Vitest `product/app/src/catalog/sizes118.test.ts` “marca ocultos en fromModel117 pero conserva la talla para historial y precios” |
| Compatibilidad de contrato con otros frentes sin tocar Cotizar ni Apartar | Guarda de compatibilidad de contrato | Vitest `product/server/test/sizes118.test.ts` “rechaza contratos malformados y el que ocultaría todas las tallas sin escribir” |
| La autoridad de cuentas y permisos permanece en el servidor | Operación sin privilegios | sin cobertura |
| La autoridad de cuentas y permisos permanece en el servidor | Última administradora | sin cobertura |
| La autoridad de cuentas y permisos permanece en el servidor | Conflicto de decisión simultánea | sin cobertura |
| La sesión y el trabajo guardado conservan sus fronteras | Dos cuentas ficticias en el mismo navegador | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “Los 37 pasos de cambio de cuenta en Edge verificaron trabajo pendiente y restitución” |
| La sesión y el trabajo guardado conservan sus fronteras | Invitada vinculada y restaurada | sin cobertura |
| La sesión y el trabajo guardado conservan sus fronteras | Restauración y recarga | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “Los 37 pasos de cambio de cuenta en Edge verificaron trabajo pendiente y restitución” |
| La sesión y el trabajo guardado conservan sus fronteras | Revocación de dispositivo o cuenta | sin cobertura |
| La sesión y el trabajo guardado conservan sus fronteras | Cierre de sesión con trabajo pendiente | Parcial: Edge `docs/residencia/evidence/E-654-personas-cuenta-v118.md` “muestra trabajo pendiente antes de cerrar sesión” |
| Work done without an account can go to the account | She takes her work to her account | sin cobertura |
| Work done without an account can go to the account | Prices stay out | sin cobertura |
| Work done without an account can go to the account | The network is cut in the middle | sin cobertura |
| Work done without an account can go to the account | She tries again | sin cobertura |
| Signing in never erases work done without an account unasked | She signs in with work done without an account | sin cobertura |
| Signing in never erases work done without an account unasked | She keeps working without an account | sin cobertura |
| Signing in never erases work done without an account unasked | She confirms the erase | sin cobertura |
| Signing in never erases work done without an account unasked | Nothing waits on the phone | sin cobertura |
| The workshop production publishes only on demand | Merge to main | sin cobertura |
| The workshop production publishes only on demand | Manual publish | sin cobertura |
| The workshop production publishes only on demand | Backup watcher | sin cobertura |
| Changing the password from «Cuenta» | Wrong current password | sin cobertura |
| Changing the password from «Cuenta» | The saved e-mail opens another account | sin cobertura |
| Changing the password from «Cuenta» | Password changed | sin cobertura |
| The privacy notice is reachable from «Cuenta» | Build without an approved address | sin cobertura |
| Deployed workers use the isolated workshop entry | Requests carry the workshop marker | sin cobertura |
| Deployed workers use the isolated workshop entry | Backup runs through the isolated entry | sin cobertura |
| Deployed workers use the isolated workshop entry | Missing workshop identifier | sin cobertura |
| Ejecución de limpieza por taller con autorización, idempotencia y trazabilidad | Reintento y ejecución simultánea | sin cobertura |
| Ejecución de limpieza por taller con autorización, idempotencia y trazabilidad | Autorización insuficiente o taller equivocado | sin cobertura |
| Ejecución de limpieza por taller con autorización, idempotencia y trazabilidad | Operación manual pendiente, deshacer y vencimiento | sin cobertura |
| Ejecución de limpieza por taller con autorización, idempotencia y trazabilidad | Falla de corrida y auditoría consultable | sin cobertura |
| La limpieza no cambia precios, reglas, permisos ni datos ajenos | Archivo y purga no tocan dinero ni configuración | sin cobertura |

### [product-maintenance](../../openspec/specs/product-maintenance/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Avisos de mantenimiento | Cambian las referencias | sin cobertura |
| Avisos de mantenimiento | Se reemplaza el contenido de un aviso | sin cobertura |
| Avisos de mantenimiento | Se quita un aviso durante la entrada | sin cobertura |
| Avisos de mantenimiento | Una foto queda solo en el dispositivo | sin cobertura |

### [product-orders](../../openspec/specs/product-orders/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Convert accepted quote to order and counter sale | Converting an accepted quote | sin cobertura |
| Convert accepted quote to order and counter sale | Counter sale in one action | sin cobertura |
| Convert accepted quote to order and counter sale | The account does not take an offline order | sin cobertura |
| Convert accepted quote to order and counter sale | Conversion batch fails and retries | Vitest `product/server/test/orders.test.ts` “rolls back a failed counter batch and repeats the same canonical order on retry” |
| Convert accepted quote to order and counter sale | Quote snapshot is forged | Vitest `product/server/test/orders.test.ts` “rejects forged inherited fields and keeps the quote reserved after deletion” |
| Convert accepted quote to order and counter sale | Offline duplicate conversion of the same quote | Vitest `product/server/test/orders.test.ts` “allows only one of two conversions whose batches are prepared before either commits” |
| Convert accepted quote to order and counter sale | Duplicate conversion after soft deletion | Parcial: Vitest `product/server/test/orders.test.ts` “rejects forged inherited fields and keeps the quote reserved after deletion” |
| Unique offline folio and suffix review | Offline folio generation | sin cobertura |
| Unique offline folio and suffix review | Repeated folio after device restore | Vitest `product/server/test/sync.test.ts` “acepta un folio repetido con sufijo y lo marca para revisión” |
| Unique offline folio and suffix review | Practice-only folio | sin cobertura |
| External platform orders | Capturing an approved platform order | Manual `docs/residencia/evidence/E-094-plataforma-web.md` “Compras mostró 4 tallos por pedido, 8 en total, una sola vez por folio.” |
| External platform orders | Active platform reference has priority | Vitest `product/server/test/platform-order117.test.ts` “prioriza y bloquea un folio externo activo normalizado, incluso entre operaciones del mismo push” |
| External platform orders | Review a possible duplicate | Manual `docs/residencia/evidence/E-094-plataforma-web.md` “«Ver pedido existente» abrió el pedido original sin crear otro.” |
| External platform orders | Retry after a missing acknowledgement | Vitest `product/server/test/platform-order117.test.ts` “guarda el pedido confirmado con receta/presentación congeladas, sin cotización ni pago, y el replay es idempotente” |
| External platform orders | Optional platform reference and possible duplicate | sin cobertura |
| Order states, transitions, delivery and cancellation | Delivery evidence without photos or signatures | sin cobertura |
| Order states, transitions, delivery and cancellation | States in the florists' words | sin cobertura |
| Order states, transitions, delivery and cancellation | Backward state correction | Vitest `product/app/src/order/state.test.ts` “uses the authenticated author, retains history and requires a reason for corrections” |
| Order states, transitions, delivery and cancellation | Recording a delivery again after a correction | Vitest `product/app/src/order/state.test.ts` “appends a second shipping delivery and preserves the recipient and author of the first”<br>Vitest `product/server/test/orders.test.ts` “preserves the original shipping delivery when a second florist corrects and delivers again” |
| Order states, transitions, delivery and cancellation | Cancelling an order | Vitest `product/app/src/order/state.test.ts` “keeps a cancellation terminal and records the selected agreement” |
| Order states, transitions, delivery and cancellation | Continue without an advance | sin cobertura |
| Append-only informative payments and derived balance | Cash payment received by store staff | sin cobertura |
| Append-only informative payments and derived balance | Two concurrent offline payments and single reversal | Vitest `product/server/test/sync.test.ts` “conserva dos anticipos registrados sin conexión en cuentas distintas y bloquea una doble reversa” |
| Append-only informative payments and derived balance | Concurrent payment and deletion | Vitest `product/server/test/orders.test.ts` “commits a payment only if the order is active in the batch (reversal %s)” |
| Append-only informative payments and derived balance | Rejected payment survives restart | sin cobertura |
| Append-only informative payments and derived balance | Overpayment and zero balance | sin cobertura |
| Append-only informative payments and derived balance | The source quote is deleted while the florist is offline | Vitest `product/server/test/orders.test.ts` “keeps a rejected conversion across engine restart after a second client deletes its quote (advance %s)” |
| Append-only informative payments and derived balance | Payment against a deleted order | sin cobertura |
| Append-only informative payments and derived balance | Payment already recorded in order A when reviewing for order B | sin cobertura |
| Append-only informative payments and derived balance | Concurrent retries and pre-write failures preserve a single payment | sin cobertura |
| Safe shareable order receipt | Re-sharing after a state change without leaking internal fields | Vitest `product/app/src/order/receipt.test.ts` “shares only allowlisted fields and recomputes the new state on re-share”<br>Vitest `product/app/src/order/receipt.test.ts` “offers the frozen catalog photo only with consent and keeps its key out of messages” |
| Safe shareable order receipt | Receipt sentinels across all outputs | sin cobertura |
| Safe shareable order receipt | Sharing the order receipt with fixed footer, photo recovery, and text fallback | sin cobertura |
| Safe shareable order receipt | Generic reminders after sign-out | sin cobertura |
| Safe shareable order receipt | Sharing the order receipt | sin cobertura |
| Safe shareable order receipt | A delivery with a cost reads as a sum | Vitest `product/app/src/order/receipt.test.ts` “pone «Ramo», «Envío» y al final «Total» como suma, con el pagado y el saldo sobre el total”<br>Vitest `product/app/src/order/receipt.test.ts` “deja el comprobante como hoy en una recolección y en un envío sin costo”<br>Vitest `product/app/src/order/receipt.test.ts` “una recolección con costo de envío que cuadra no muestra «Ramo» ni «Envío · $…»”<br>Vitest `product/app/src/order/receipt.test.ts` “no muestra una suma que no cuadre con el total guardado”<br>Vitest `product/app/src/order/receipt.test.ts` “el desglose no saca costos internos ni la receta” |
| Agenda and confirmed supplies summary | Supplies summary includes platform orders and excludes adjustments | sin cobertura |
| Agenda and confirmed supplies summary | Mixed package and unit quantities | sin cobertura |
| Agenda and confirmed supplies summary | Incompatible recipe units | sin cobertura |
| Agenda and confirmed supplies summary | Agenda timezone and cancelled history | Vitest `product/app/src/order/agenda.test.ts` “uses Monday–Sunday and separates today, tomorrow and upcoming days strictly while keeping dates on cancelled orders” |
| Agenda and confirmed supplies summary | Operational details on an agenda card | Parcial: Vitest `product/app/src/ui/ordersMounted.test.ts` “trunca calle o número si una colonia no tiene coma separadora y evita confundir turno con hora acordada”<br>Vitest `product/app/src/ui/ordersMounted.test.ts` “muestra la modalidad de recolección en su fila” |
| Agenda and confirmed supplies summary | Overdue orders come first | sin cobertura |
| Agenda and confirmed supplies summary | Who owes | sin cobertura |
| Agenda and confirmed supplies summary | One day in the calendar | sin cobertura |
| Agenda and confirmed supplies summary | Global search across tabs | Parcial: Vitest `product/app/src/order/agenda.test.ts` “matches folio, suffix, customer and bouquet globally across days and cancelled orders” |
| Configurable operational rules with non-blocking warnings | Shipping an order with remaining balance | sin cobertura |
| Configurable operational rules with non-blocking warnings | Suggested shipping corrected by florist | sin cobertura |
| Local reminders, daily summary and web alerts | Recalculating generic reminders after sync | sin cobertura |
| Local reminders, daily summary and web alerts | The shop's day changes with nothing new to sync | Vitest `product/app/src/shell/syncRefresh.test.ts` “replanea cuando cambia el día de la tienda o nunca se planeó” |
| Local reminders, daily summary and web alerts | The device clock goes back the same day | Vitest `product/app/src/shell/syncRefresh.test.ts` “replanea cuando el reloj vuelve a una hora anterior a la del último plan, el mismo día” |
| Local reminders, daily summary and web alerts | Opening the order named in a reminder | sin cobertura |
| Local reminders, daily summary and web alerts | Opening a reminder without a single active order | sin cobertura |
| Local reminders, daily summary and web alerts | Permission denied | sin cobertura |
| Local reminders, daily summary and web alerts | Cross-device duplicate notification preference | sin cobertura |
| Server and shared dictionary validation of orders and payments | Invalid total or missing backward-correction reason on server | sin cobertura |
| Server and shared dictionary validation of orders and payments | Every transition records its authenticated actor | Vitest `product/server/test/orders.test.ts` “binds transitions and payments to the signed-in author and preserves earlier audit” |
| Server and shared dictionary validation of orders and payments | Effective and captured delivery times | Vitest `product/server/test/orders.test.ts` “allows six hours of skew in capture and effective instants and validates delivery authorship” |
| Server and shared dictionary validation of orders and payments | Atomic payment active-order guard | Vitest `product/server/test/orders.test.ts` “commits a payment only if the order is active in the batch (reversal %s)” |
| Server and shared dictionary validation of orders and payments | Pilot boundary | sin cobertura |
| In-place order detail and actions | Identify an existing order | sin cobertura |
| In-place order detail and actions | Choose how to deliver with an outstanding balance | Parcial: Vitest `product/app/src/ui/DeliverScreen.test.ts` “pregunta por lo que falta, pide cómo pagó y guarda el cobro con la entrega”<br>Vitest `product/app/src/ui/DeliverScreen.test.ts` “«Todavía no» entrega sin anotar un pago, y no hace falta decir quién recibió” |
| In-place order detail and actions | Confirm a delivery | Parcial: Vitest `product/app/src/ui/DeliverScreen.test.ts` “«Otra persona» guarda el nombre escrito; tocar la misma opción la quita”<br>Vitest `product/app/src/order/stage.test.ts` “propone a quien lo esperaba; en la tienda no pregunta por vecinos”<br>Vitest `product/app/src/order/advance.test.ts` “una hora que no ha llegado se rechaza antes de anotar el pago” |
| In-place order detail and actions | Orders are paused while confirming delivery | sin cobertura |
| In-place order detail and actions | The balance changes while collecting from delivery | Parcial: Vitest `product/app/src/order/advance.test.ts` “si el saldo cambió por otro pago, no cobra dos veces ni entrega” |
| In-place order detail and actions | Review payments on a settled order | Parcial: Vitest `product/app/src/ui/OrdersComponents.test.ts` “muestra el saldo de un pedido con %s centavos pagados y solo cobra lo que falta” |
| In-place order detail and actions | Complete or leave a write | Parcial: Vitest `product/app/src/ui/DeliverScreen.test.ts` “si no se guarda, se queda en la pantalla y deja volver a intentar” |
| In-place order detail and actions | Save a payment | sin cobertura |
| In-place order detail and actions | Review a longer history | Vitest `product/app/src/ui/OrdersComponents.test.ts` “el historial es un renglón que dice cuántos movimientos hay; su hoja los muestra todos, del último al primero” |
| In-place order detail and actions | Reach existing order tools | Parcial: Vitest `product/app/src/ui/OrdersComponents.test.ts` “enseña la receta y las fotos de la clienta sin abrir nada”<br>Vitest `product/app/src/ui/OrdersComponents.test.ts` “presenta la hora y quién recoge, y lo entregado ya no se puede cancelar” |
| Single-screen in-place order conversion and counter sale | Reserve an accepted quote with an explicit date | sin cobertura |
| Single-screen in-place order conversion and counter sale | Convert an accepted quote or record a counter sale on one screen | Vitest `product/app/src/ui/ReserveSteps.test.ts` “a domicilio pide turno y calle; el envío se suma a lo que falta y no al anticipo”<br>Vitest `product/app/src/ui/StoreSaleScreen.test.ts` “muestra la venta en tienda en una sola pantalla sin pasos ni segmentos” |
| Single-screen in-place order conversion and counter sale | Keep the date and the deposit in view | Vitest `product/app/src/ui/ReserveSteps.test.ts` “a domicilio pide turno y calle; el envío se suma a lo que falta y no al anticipo” |
| Single-screen in-place order conversion and counter sale | Collapse delivery summary while editing deposit | sin cobertura |
| Single-screen in-place order conversion and counter sale | Clear hidden fields and enforce validations on save | Vitest `product/app/src/ui/orderReserveView.test.ts` “cambiar a tienda no guarda el domicilio que quedó escrito” |
| Single-screen in-place order conversion and counter sale | Protect against double submission and Back during save | sin cobertura |
| Single-screen in-place order conversion and counter sale | Resume only a counter sale interrupted today | sin cobertura |
| Single-screen in-place order conversion and counter sale | Correct a completed counter sale | sin cobertura |
| Shipment contact and cost in the order detail | Call the recipient of a shipment | Vitest `product/app/src/ui/OrdersComponents.test.ts` “muestra la dirección con «Abrir mapa», el teléfono mexicano con sus acciones y el costo del envío”<br>Vitest `product/app/src/ui/OrdersComponents.test.ts` “abre el marcador y WhatsApp con el número canónico de quien recibe”<br>Vitest `product/app/src/ui/OrdersComponents.test.ts` “P-12 A: el número va en su propia línea y no se parte con letra grande (#260)” |
| Shipment contact and cost in the order detail | An incomplete phone | Manual `docs/residencia/evidence/E-067-order-recipient-contact-p12-archive.md` “Sin teléfono, en blanco, incompleto” |
| Shipment contact and cost in the order detail | Missing data | Vitest `product/app/src/ui/OrdersComponents.test.ts` “conserva el costo si falta el teléfono y omite la fila cuando el teléfono está en blanco”<br>Vitest `product/app/src/ui/OrdersComponents.test.ts` “conserva un teléfono internacional sin inventar costo para un envío gratuito”<br>Vitest `product/app/src/ui/OrdersComponents.test.ts` “omite ambas filas si no hay teléfono ni costo” |
| Shipment contact and cost in the order detail | Pickup or anonymized order | Vitest `product/app/src/ui/OrdersComponents.test.ts` “omite los datos de envío residuales si el pedido se recoge en tienda”<br>Vitest `product/app/src/ui/OrdersComponents.test.ts` “protege el teléfono residual de un pedido anonimizado y conserva el costo” |
| Rejected payments wait for review with their details | An invalid payment is rejected | sin cobertura |
| Rejected payments wait for review with their details | A payment with a future date | sin cobertura |
| Rejected payments wait for review with their details | A similar payment already exists | sin cobertura |
| Rejected payments wait for review with their details | A rejected reversal | sin cobertura |
| Order wizard offers only shifts in force | Date without delivery | Vitest `product/app/src/order/offeredShifts.test.ts` “una fecha sin envío no ofrece turnos, igual que un día sin turnos” |
| Order wizard offers only shifts in force | Shift turned off | Vitest `product/app/src/order/offeredShifts.test.ts` “no ofrece el turno apagado y ordena por hora de inicio” |
| Saved order delivery changes | Save a new delivery date | Manual `docs/residencia/evidence/E-622-editar-entrega-web.md` “el reintento guarda 17:50” |
| Saved order delivery changes | Conflict or missing permission | Vitest `product/server/test/delivery-edit117.test.ts` “#622: si retiran el permiso de la sesión entre la lectura y el lote, rechaza sin escribir el pedido” |
| Saved order delivery changes | Pickup replacing an active trip | Vitest `product/server/test/delivery-edit117.test.ts` “aplica una corrección En ruta → Recoge con revisión exacta, trazas y sin tocar importes, receta ni pagos” |
| Venta en mostrador desde cotización web v1.17 | Cobra y entrega en mostrador | Manual `docs/residencia/evidence/E-624-venta-mostrador-v117.md` “La entrega inmediata quedó Entregada.” |
| Venta en mostrador desde cotización web v1.17 | Cobra y prepara para recoger | Manual `docs/residencia/evidence/E-624-venta-mostrador-v117.md` “La otra quedó Lista y Pagada en Agenda.” |
| Venta en mostrador desde cotización web v1.17 | Repite una confirmación interrumpida | Vitest `product/app/src/order/counterQuote117.test.ts` “resumes an interrupted sale with deterministic attempt/scope and keeps one payment” |
| Venta en mostrador desde cotización web v1.17 | Deshace una venta recién registrada | Manual `docs/residencia/evidence/E-624-venta-mostrador-v117.md` “compensó $260, dejó el pedido cancelado y devolvió el foco a «Venta en mostrador».” |
| Keep queued workshop orders across the compatible reader change | An older device reaches the new reader | Vitest `product/server/test/order-contract628.test.ts` “rechaza push y pull p5 con 426 y minProtocolVersion 7 antes de escribir o transferir” |
| Keep queued workshop orders across the compatible reader change | The updated device resumes its existing queue | Vitest `product/server/test/order-contract628.test.ts` “transmite en sobre p7 una cola p5 de precio y legado sin alterarla, la aplica una vez y la reconoce en replay” |
| Keep queued workshop orders across the compatible reader change | New writes are paused | Vitest `product/server/test/order-contract628.test.ts` “con pedidos pausados en p6 mantiene Presentaciones activa”<br>Vitest `product/server/test/platform-order117.test.ts` “mantiene el alta desactivada sin ORDER_EXTENSIONS117_ENABLED === true y permite leer filas antiguas” |
| Keep queued workshop orders across the compatible reader change | The workshop restores during an order write | Vitest `product/server/test/delivery-edit117.test.ts` “#622 epoch: si la época cambia entre la validación del push HTTP y el lote, responde epoch_changed sin filas ni recibos” |
| A full Club Florece card is redeemed only once | Two taps on the same full card | sin cobertura |
| A full Club Florece card is redeemed only once | Two phones redeem offline | sin cobertura |
| A full Club Florece card is redeemed only once | One person with two merged client cards | sin cobertura |
| A full Club Florece card is redeemed only once | Two records of one card meet after a gift was delivered | sin cobertura |
| A full Club Florece card is redeemed only once | One phone undoes card 1 while another redeems card 2 offline | sin cobertura |
| A full Club Florece card is redeemed only once | An order that already counted is cancelled | sin cobertura |
| A full Club Florece card is redeemed only once | The redemption is undone | sin cobertura |
| A full Club Florece card is redeemed only once | Undo with an unknown gift state | sin cobertura |
| Unfinished deliveries and outstanding balances | Shop midnight with open deliveries | sin cobertura |
| Unfinished deliveries and outstanding balances | Delivery and collection are independent | sin cobertura |
| Preserve the quoted advance | Shipping added after sending | sin cobertura |
| Preserve the quoted advance | Explicit settlement | sin cobertura |
| Explicit receipt of an advance | Still awaiting payment | sin cobertura |
| Explicit receipt of an advance | Earlier transfer | sin cobertura |
| Explicit receipt of an advance | Missing method or invalid receipt date | sin cobertura |
| Non-blocking lead time warning | Threshold | sin cobertura |
| Non-blocking lead time warning | Short notice | sin cobertura |
| Advance through four visible order stages | Advance a shipment without recording departure first | sin cobertura |
| Advance through four visible order stages | Start making without an advance | sin cobertura |
| Advance through four visible order stages | Undo a stage advance | sin cobertura |
| Recover after collecting during handover | Delivery fails after recording collection | sin cobertura |
| Show collection status after delivery | Deliver without collecting | sin cobertura |
| Show collection status after delivery | Annul a payment on a delivered order | sin cobertura |
| Let the florist notify the client | Share the delivery update | sin cobertura |
| Contrato coherente de archivo y Papelera de pedidos para la retención | Integración con el contrato de #648 integrado | sin cobertura |
| Contrato coherente de archivo y Papelera de pedidos para la retención | Sacar del archivo conserva la excepción en la marca de #648 | sin cobertura |
| Contrato coherente de archivo y Papelera de pedidos para la retención | Contrato de #648 ausente o incompatible | sin cobertura |
| Contrato coherente de archivo y Papelera de pedidos para la retención | Purga de pedido solo desde la Papelera posterior a la activación | sin cobertura |
| Pagos por revisar v1.18 reuses append-only payments, permissions, reversals, and date corrections | Confirm, void, and correct a flagged payment | sin cobertura |
| Pagos por revisar v1.18 reuses append-only payments, permissions, reversals, and date corrections | Duplicate reversal, second correction, or stale write | sin cobertura |
| Pagos por revisar v1.18 reuses append-only payments, permissions, reversals, and date corrections | Order trace loses a conflict | sin cobertura |
| Pagos por revisar v1.18 preserves idempotency, two-session conflicts, and deferred undo | Idempotent retry after an ambiguous response | sin cobertura |
| Pagos por revisar v1.18 preserves idempotency, two-session conflicts, and deferred undo | Two sessions act on the same payment | sin cobertura |
| Consulta pública de folio reuses the existing read-only tracking contract | Existing routes serve a valid access | Parcial: Manual `docs/residencia/evidence/E-655-revision-pagos-folio-v118.md` “Edge real y Worker local Miniflare” |
| Consulta pública de folio reuses the existing read-only tracking contract | Invalid, disabled, or expired access | sin cobertura |
| Consulta pública de folio reuses the existing read-only tracking contract | Access code stays out of logs and traces | sin cobertura |
| Consulta pública de folio reuses the existing read-only tracking contract | Two sessions toggle tracking | sin cobertura |
| Public folio serves photos only for active opted-in orders with allowed sources | Photo allowed only for an active opted-in order | Parcial: Manual `docs/residencia/evidence/E-655-revision-pagos-folio-v118.md` “foto solo con pedido activo” |
| Public folio serves photos only for active opted-in orders with allowed sources | Pending «Falta apartar», cancelled, or closed order is denied a photo | sin cobertura |
| Public folio serves photos only for active opted-in orders with allowed sources | Minimum projection stays private | sin cobertura |
| Public folio serves photos only for active opted-in orders with allowed sources | Expiration by retention | sin cobertura |
| Wall Agenda actions reuse existing order writers and preserve money history | Mover entrega y deshacer conserva historial y pagos | sin cobertura |
| Wall Agenda actions reuse existing order writers and preserve money history | Destino inválido, revisión obsoleta o permiso/sesión rechazados | sin cobertura |
| Wall Agenda actions reuse existing order writers and preserve money history | Avanzar con saldo o entrega usa el flujo existente sin cobrar ni entregar solo | sin cobertura |
| Wall Agenda actions reuse existing order writers and preserve money history | Cesto activo abre Cancelar y caja de entregado archiva reversible | sin cobertura |
| Wall Agenda actions reuse existing order writers and preserve money history | Ninguna acción de pared borra o edita un movimiento de dinero | sin cobertura |
| Season sales keep settlement and refund accounting unchanged | Period shortcuts and inclusive delivery dates | sin cobertura |
| Season sales keep settlement and refund accounting unchanged | Payment reversal nets into collected and outstanding | sin cobertura |
| Season sales keep settlement and refund accounting unchanged | Cancelled or refunded order is excluded and reactivated order returns | sin cobertura |
| Season sales keep settlement and refund accounting unchanged | Practice, shipping, extras and split bouquets keep existing ranking rules | sin cobertura |
| Season sales keep settlement and refund accounting unchanged | Read-only and session-scoped behavior | sin cobertura |
| Gestos de Agenda y avance mediante escritores autorizados con Deshacer | Avanzar con gesto y deshacer autorizado | Parcial: Edge `docs/residencia/evidence/E-657-gestos-journeys-taller-v118.md` “Agenda de hoy 10/10” |
| Gestos de Agenda y avance mediante escritores autorizados con Deshacer | Avanzar con saldo o domicilio abre la hoja existente | sin cobertura |
| Gestos de Agenda y avance mediante escritores autorizados con Deshacer | Archivar y cancelar desde gesto son reversibles y no tocan dinero | sin cobertura |
| Gestos de Agenda y avance mediante escritores autorizados con Deshacer | Conflicto, permiso o fallo no escriben de forma parcial | Parcial: Edge `docs/residencia/evidence/E-657-gestos-journeys-taller-v118.md` “Se rechazan otras sesiones, estados y pagos.” |

### [product-quoting](../../openspec/specs/product-quoting/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Quote from a catalog bouquet | Price in two taps | sin cobertura |
| Quote from a catalog bouquet | Adjusting the quote keeps the bouquet | sin cobertura |
| Quote from a catalog bouquet | Saving the adjustment as a new bouquet | sin cobertura |
| Quote from a catalog bouquet | A size | sin cobertura |
| Quote from a catalog bouquet | Only looking | sin cobertura |
| Quote from a catalog bouquet | Parity between opening a size from the catalog and resizing inside the quoter | sin cobertura |
| Quote from a catalog bouquet | Size prices on the bouquet sheet match the quoter | sin cobertura |
| Quote from a catalog bouquet | Small positive scaled quantities remain reachable in both paths | sin cobertura |
| Quote from a catalog bouquet | Consecutive size switches and manual adjustments keep fidelity | sin cobertura |
| Reference prices and the final price | References and the effective factor | sin cobertura |
| Reference prices and the final price | Choosing a reference price in one tap | sin cobertura |
| Reference prices and the final price | A chosen reference follows the recipe | sin cobertura |
| Reference prices and the final price | A discount below the lowest reference | Manual `docs/residencia/evidence/E-494-motivo-opcional.md` “Con costo de 100 y referencia mínima de 175 se admitió un precio escrito de 170 sin motivo y se mantuvo la señal de descuento.” |
| Reference prices and the final price | Only lines charged at their own price | sin cobertura |
| Reference prices and the final price | Below the cost of the lines charged at their own price | Manual `docs/residencia/evidence/E-494-motivo-opcional.md` “La prueba de precio bajo costo conservó el aviso y permitió preparar la versión con el motivo vacío.” |
| Reference prices and the final price | Independent references in a new quote | sin cobertura |
| Season prices in a quote | Turning season prices on | sin cobertura |
| Draft snapshot, price notice and freeze | The catalog changes while a quote is a draft | sin cobertura |
| Draft snapshot, price notice and freeze | A sent quote | sin cobertura |
| Draft snapshot, price notice and freeze | Editing a sent quote on the server | sin cobertura |
| Draft snapshot, price notice and freeze | A draft has an earlier calculation snapshot | sin cobertura |
| Quote states and history | Sending a draft | sin cobertura |
| Quote states and history | Falling back to text | sin cobertura |
| Quote states and history | The client answers | sin cobertura |
| Quote states and history | Dismissing a status confirmation | sin cobertura |
| Quote states and history | An expired quote | sin cobertura |
| Quote states and history | Sharing the customer card | sin cobertura |
| Quote states and history | Android cannot tell what happened | sin cobertura |
| Quote states and history | The share sheet closes without sending | sin cobertura |
| Quote states and history | The share sheet does not open | Vitest `product/app/src/quote/send.test.ts` “un cierre seguro o un error antes de abrir la hoja no escriben nada”<br>Vitest `product/app/src/quote/send.test.ts` “si la app pasó a segundo plano y la hoja no abrió, regresa lo que se había escrito” |
| Quote states and history | The phone closes the app behind the share sheet | sin cobertura |
| Quote states and history | The sheet returns after midnight | sin cobertura |
| Quote states and history | A tap right after midnight | sin cobertura |
| Quote states and history | The share sheet fails and the correction cannot be written | Vitest `product/app/src/quote/send.test.ts` “si tampoco se pudo deshacer, dice que quedó por responder para poder corregirla” |
| Quote states and history | Prices changed before sending again | sin cobertura |
| Quote states and history | One phone accepts while the other takes the quote back | sin cobertura |
| Quote states and history | The message was not sent after all | Vitest `product/app/src/quote/repository.test.ts` “«No la mandé» deja un borrador común: sin envío ni vigencia, editable y con los precios de hoy a la vista (P-06)” |
| Quote states and history | Marking a quote sent by other means | sin cobertura |
| Quote states and history | Tapping twice on «No la mandé» | sin cobertura |
| Quote states and history | Taking back «No la mandé» | Vitest `product/app/src/quote/repository.test.ts` “un «No la mandé» por error se corrige sin reescribir la fecha, la vigencia, el anticipo ni la foto (P-06)” |
| Quote states and history | Undoing an answer | sin cobertura |
| Quote states and history | The partner changes the quote while an answer waits | sin cobertura |
| Quote states and history | Back after sending | sin cobertura |
| Quote states and history | A transition the data model does not allow | sin cobertura |
| Quote states and history | Another version | sin cobertura |
| Quote states and history | Quotes waiting for an answer | sin cobertura |
| Quote states and history | Editing a sent quote on the server | sin cobertura |
| Quote states and history | Converting an accepted quote | sin cobertura |
| Quote states and history | Offline conversion and canonical conflict recovery | sin cobertura |
| Minimal client file | Searching by phone | sin cobertura |
| Minimal client file | Sending without a client | sin cobertura |
| Minimal client file | A repeated phone | sin cobertura |
| Minimal client file | The list shows only people | sin cobertura |
| Minimal client file | The relationship datum has one priority | sin cobertura |
| Minimal client file | Level boundaries | sin cobertura |
| Minimal client file | A file without a phone | sin cobertura |
| Minimal client file | Contact actions never act by themselves | sin cobertura |
| Minimal client file | Leaving a new client without saving | sin cobertura |
| Minimal client file | An incomplete phone | sin cobertura |
| Minimal client file | A phone with a stray plus sign | sin cobertura |
| Minimal client file | An equal name | sin cobertura |
| Minimal client file | A client's orders | sin cobertura |
| Minimal client file | A new quote for this client | sin cobertura |
| Minimal client file | The account is disconnected with something written | sin cobertura |
| Minimal client file | The app locks with a sheet open | Parcial: Vitest `product/app/src/ui/sheet.test.ts` “con MACA bloqueada ninguna ventana dibuja nada, y vuelve al desbloquear” |
| Safe shared quote | Internal values never leave | sin cobertura |
| Safe shared quote | The preview | sin cobertura |
| Safe shared quote | A bouquet with a catalogue photo | sin cobertura |
| Sharing without automatic messages | Sharing on the phone | sin cobertura |
| Sharing without automatic messages | A browser that cannot share | sin cobertura |
| Sharing without automatic messages | The image cannot be made | sin cobertura |
| Server validation of quotes and clients | Numbers that do not match the lines | sin cobertura |
| Server validation of quotes and clients | A field only the server writes | sin cobertura |
| Server validation of quotes and clients | A phone number in another format | sin cobertura |
| Server validation of quotes and clients | The way of quoting changes | sin cobertura |
| Calculation cases through the quote | Running the private cases | sin cobertura |
| Direct Excel comparison for the thesis | The private copy is recalculated | sin cobertura |
| Direct Excel comparison for the thesis | A direct comparison is missing | sin cobertura |
| Quote edits stay in place | Adding or replacing a recipe line | sin cobertura |
| Quote edits stay in place | Choosing a client before preview | sin cobertura |
| Quote edits stay in place | Returning from a counter sale | sin cobertura |
| Quote edits stay in place | An invalid quantity in a collapsed recipe | sin cobertura |
| Quote edits stay in place | Back with changes | sin cobertura |
| Quote edits stay in place | Copying an adjusted bouquet from the preview | sin cobertura |
| Quote edits stay in place | Removing a line with undo in its place | sin cobertura |
| Quote edits stay in place | Several pending undos | sin cobertura |
| Quote edits stay in place | Season prices in one tap | sin cobertura |
| Promotional price selection and customer card | Customer card displays promo strike-through and gold label | sin cobertura |
| Acceptance after «No la mandé» matches the accepted version | Same version | sin cobertura |
| Acceptance after «No la mandé» matches the accepted version | Same send date and another price | sin cobertura |
| Acceptance after «No la mandé» matches the accepted version | The partner already had the answer | sin cobertura |
| Acceptance after «No la mandé» matches the accepted version | No catalog loaded | sin cobertura |
| Quote by budget | Bouquets that fit $900 | Vitest `product/shared/test/budget.test.ts` “charges the budget or the 100 %, whichever is lower”<br>Vitest `product/shared/test/budget.test.ts` “with $900 lists the $871 bouquet first and charges its 100 %”<br>Vitest `product/app/src/quote/budget.test.ts` “cobra el monto cuando el 100 % lo pasa, y el monto se queda al cambiar la receta” |
| Quote by budget | A promotion does not lower the floor | Vitest `product/shared/test/budget.test.ts` “a promotion that is on does not lower the floor” |
| Quote by budget | No bouquet fits | Vitest `product/shared/test/budget.test.ts` “when none fits, offers the 3 closest with how much they go over at 100 %”<br>Vitest `product/app/src/quote/budget.test.ts` “si ninguno entra, abre al 100 % para ir quitando flores” |
| Quote by budget | Another version keeps the budget | Vitest `product/app/src/quote/budget.test.ts` “guarda el presupuesto y la entrada, los lee de vuelta y «Hacer otra versión» los conserva” |
| Quote a special bouquet | Picking flowers adds up the price | Vitest `product/app/src/quote/scratch.test.ts` “arma las líneas en el orden elegido y deja fuera cantidades en cero, vacías o de un insumo dado de baja”<br>Vitest `product/app/src/quote/scratch.test.ts` “el pie suma al 100 % mientras se eligen flores, y sin flores no hay suma” |
| Quote a special bouquet | From a budget | Edge `docs/residencia/evidence/E-074-special-bouquet-p09.md` “Los 26 recorridos de la app, entre ellos `test-special-flow.mjs`, pasaron.” |
| Quote a special bouquet | The card does not show costs | Vitest `product/app/src/quote/scratch.test.ts` “la tarjeta lleva lo que la clienta ve: flores y follaje con su cantidad, sin precios ni insumos”<br>Vitest `product/app/src/ui/QuoteFlow.test.ts` “la lista escrita a mano sigue ahí al volver a abrir el mismo borrador, y se rehace si cambia la receta” |
| Quote a special bouquet | Sending a special bouquet | Vitest `product/app/src/quote/scratch.test.ts` “marcar como enviado un Ramo especial guarda la lista que vio la clienta, y la escrita a mano también” |
| Quote a special bouquet | Half a meter | Vitest `product/app/src/quote/scratch.test.ts` “una cantidad escrita «.5» o «5.» entra a la receta y al pie” |
| Quote a special bouquet | Nothing picked | Vitest `product/app/src/quote/scratch.test.ts` “sin flores no abre: el modelo pide al menos una línea” |
| Quote a special bouquet | Tapping + twice on the same spot | Edge `docs/residencia/evidence/E-074-special-bouquet-p09.md` “Los 26 recorridos de la app, entre ellos `test-special-flow.mjs`, pasaron.” |
| Quote a special bouquet | Back from the editor and «Seguir» again | Vitest `product/app/src/quote/scratch.test.ts` “al volver del editor, la lista muestra lo que tiene el borrador y sin cambios lo reabre igual”<br>Vitest `product/app/src/quote/scratch.test.ts` “con otras flores actualiza la receta del mismo borrador: un precio escrito se queda, uno ligado sigue la regla” |
| Quote a special bouquet | A flower in two lines of the editor | Vitest `product/app/src/quote/scratch.test.ts` “una flor que el editor tiene en dos líneas sale con su suma, y agregar otra flor no la cambia”<br>Vitest `product/app/src/quote/scratch.test.ts` “con dos líneas de rosa, + suma una rosa y no cuatro, y la rosa queda en una línea” |
| Quote a special bouquet | Season prices in the draft | Vitest `product/app/src/quote/scratch.test.ts` “el pie de Ramo especial suma lo mismo que el borrador con precios de temporada” |
| Quote a special bouquet | An amount that cannot count | sin cobertura |
| A quote never points at an erased client | Erasing a client with quotes | sin cobertura |
| A quote never points at an erased client | A quote for an erased client reaches the server | sin cobertura |
| Independent fractional quote calculation and order projection example | Keep fractional costs until the final rounding | Vitest `product/shared/test/quote-parity.test.ts` “calcula la variante ${quoteCase.variantId} con cantidades, costo, referencia y factor manual” |
| Independent fractional quote calculation and order projection example | Distinguish an absent price from zero | Vitest `product/shared/test/quote-parity.test.ts` “distingue precio ausente de precio cero en dictionary” |
| Independent fractional quote calculation and order projection example | Detect an altered reference | Vitest `product/shared/test/quote-parity.test.ts` “calcula la variante ${quoteCase.variantId} con cantidades, costo, referencia y factor manual” |
| Independent fractional quote calculation and order projection example | Project the supplied accepted alternative | Vitest `product/shared/test/quote-parity.test.ts` “proyecta explícitamente la variante B aceptada sin simular selección” |
| Sent quote option identity and reserved folios | Select an option from a sent version | Vitest `product/shared/test/sent-quote.test.ts` “acepta B de la versión enviada aunque se consulte A” |
| Sent quote option identity and reserved folios | Copy a proposal without carrying a decision | Vitest `product/shared/test/sent-quote.test.ts` “copia sin heredar aceptación ni reserva”<br>Vitest `product/shared/test/sent-quote.test.ts` “envía congelado, proyecta y valida opciones” |
| Sent quote option identity and reserved folios | Replay and reverse a reservation | Vitest `product/shared/test/sent-quote.test.ts` “reserva, reintenta, vincula y anula sin reutilizar”<br>Vitest `product/shared/test/sent-quote.test.ts` “rechaza colisiones de reserva y folio”<br>Vitest `product/shared/test/sent-quote.test.ts` “rechaza enlaces y anulaciones inválidas” |
| Rank budget options for v1.17 | Offer every fitting size | Manual `docs/residencia/evidence/E-478-presupuesto.md` “Al alcanzar el mínimo se ofrecen todos los tamaños que caben, en orden descendente de sugerencia y en orden de catálogo al empatar.” |
| Rank budget options for v1.17 | Explain the shortfall | Manual `docs/residencia/evidence/E-478-presupuesto.md` “Sin coincidencias se devuelven como máximo tres tamaños por mínimo ascendente, con la diferencia al mínimo y la referencia normal para el editor.” |
| Rank budget options for v1.17 | Withhold incomplete bouquets | Manual `docs/residencia/evidence/E-478-presupuesto.md` “Un costo pendiente o una cantidad fuera del contrato en un solo tamaño retira el ramo entero hasta que se corrija.” |
| Rank budget options for v1.17 | Identify the latest sale | Manual `docs/residencia/evidence/E-478-presupuesto.md` “El historial conserva la venta aceptada más reciente de ese taller, ramo y tamaño, sin regalos, anulaciones ni opciones sin aceptar.” |
| Recalculate the v1.17 editor option price | Recalculate a budget | Manual `docs/residencia/evidence/E-482-precio-automatico.md` “Al cambiar la receta o regresar al modo automático, el presupuesto limita el primer precio regular solo si alcanza el mínimo.” |
| Recalculate the v1.17 editor option price | Keep a selected rule | Manual `docs/residencia/evidence/E-482-precio-automatico.md` “La regla elegida sigue su identidad al reordenar y se rechaza si falta o comparte identidad con una promoción.” |
| Recalculate the v1.17 editor option price | Respect a fixed amount | Manual `docs/residencia/evidence/E-494-motivo-opcional.md` “Los descuentos y promociones conservaron los centavos con motivo opcional y las notas escritas permanecieron privadas.” |
| Recalculate the v1.17 editor option price | Stop on incomplete costs | Manual `docs/residencia/evidence/E-482-precio-automatico.md` “Los costos pendientes, obsoletos o inválidos impiden aceptar la opción.” |
| Edit the v1.17 draft recipe by line identity | Adjust an existing material | Manual `docs/residencia/evidence/E-484-cantidades-receta.md` “Al editar se redondea a centésimas y cada paso suma o resta una unidad o medio paquete, sin cambiar las demás líneas.” |
| Edit the v1.17 draft recipe by line identity | Choose a supply | Manual `docs/residencia/evidence/E-484-cantidades-receta.md` “La misma elección incrementa una unidad, otra presentación se separa y un costo incompatible detiene el cambio.” |
| Edit the v1.17 draft recipe by line identity | Restore a removed line | Manual `docs/residencia/evidence/E-484-cantidades-receta.md` “Al retirar y deshacer se recuperan cantidad, datos y posición original una vez en el historial vigente.” |
| Edit the v1.17 draft recipe by line identity | Reject an outdated operation | Manual `docs/residencia/evidence/E-484-cantidades-receta.md` “Un cambio de taller, sesión, propuesta, opción o revisión impide aplicar la operación anterior.” |
| Compose two v1.17 quote options for review | Edit the active option | Manual `docs/residencia/evidence/E-488-dos-opciones.md` “Al cambiar de tamaño o de receta solo se modificó la opción activa y se mantuvo la intención de precio.” |
| Compose two v1.17 quote options for review | Compare and restore | Manual `docs/residencia/evidence/E-488-dos-opciones.md` “Al retirar una opción y deshacer se recuperaron el orden, la selección y las cantidades originales aunque el llamador hubiera cambiado su copia.” |
| Compose two v1.17 quote options for review | Refuse invalid transitions | Manual `docs/residencia/evidence/E-494-motivo-opcional.md` “La segunda opción aceptó una rebaja sin motivo, mientras que un precio cero o un evento obsoleto impidieron continuar.” |
| Compose two v1.17 quote options for review | Review without private fields | Manual `docs/residencia/evidence/E-488-dos-opciones.md` “El resultado de revisión quedó congelado sin claves de foto ni descripciones privadas y permitió elegir una opción distinta de la última consultada.” |
| Bind a v1.17 editor to the workshop catalog | Resolve a scoped catalog choice | Manual `docs/residencia/evidence/E-490-editor-catalogo.md` “Se abrió una receta vacía y se resolvieron ramo y tamaño desde catálogo o presupuesto, rechazando ofertas obsoletas, inventario pendiente y ámbitos ajenos.” |
| Bind a v1.17 editor to the workshop catalog | Apply an edit to one option | Manual `docs/residencia/evidence/E-490-editor-catalogo.md` “Una cantidad modificó solo su opción, el precio escrito sobrevivió al cambio de tamaño y la referencia automática volvió a calcularse al elegirla.” |
| Bind a v1.17 editor to the workshop catalog | Block an incomplete review | Manual `docs/residencia/evidence/E-490-editor-catalogo.md` “Un importe incompleto en cualquiera de las dos opciones impidió preparar la revisión sin perder el texto ingresado.” |
| Bind a v1.17 editor to the workshop catalog | Compare independently and prepare review | Manual `docs/residencia/evidence/E-490-editor-catalogo.md` “Tras retirar y recuperar una opción o línea se conservaron los valores y se avanzó la revisión, y la versión preparada coincidió con ambos precios sin incluir la clave privada.” |
| Encode and restore private v1.17 draft options as a unit | Restore both draft options | Manual `docs/residencia/evidence/E-492-guardar-opciones.md` “Al reconstruir las dos opciones se conservaron el orden, la activa, los identificadores de línea, los tamaños, el presupuesto, la pertenencia de cada precio y las referencias privadas de foto.” |
| Encode and restore private v1.17 draft options as a unit | Rebind the session | Manual `docs/residencia/evidence/E-492-guardar-opciones.md` “La sesión nueva sustituyó a la anterior, se reiniciaron las revisiones y se rechazó otro taller o propuesta sin recuperar la posibilidad anterior de deshacer.” |
| Encode and restore private v1.17 draft options as a unit | Reject a partial or inconsistent input | Manual `docs/residencia/evidence/E-492-guardar-opciones.md` “Un importe alterado en la opción inactiva, una versión desconocida, una identidad duplicada o una propiedad ajena hicieron fallar el conjunto sin modificar el original.” |
| Encode and restore private v1.17 draft options as a unit | Observe the byte limit | Manual `docs/residencia/evidence/E-492-guardar-opciones.md` “Se aceptó el ejemplo multibyte dentro de 16 KiB y se rechazó en ambos sentidos el que superaba el límite en bytes aunque su longitud en JavaScript parecía caber.” |
| Project a scoped workshop catalog into the v1.17 quote flow | Read the authorized catalog | Manual `docs/residencia/evidence/E-496-catalogo-del-taller.md` “El catálogo cargó los modelos activos con las reglas y presentaciones del taller, sin autor, notas administrativas ni claves de fotos.” |
| Project a scoped workshop catalog into the v1.17 quote flow | Open a scoped selection | Manual `docs/residencia/evidence/E-496-catalogo-del-taller.md` “La opción grande elegida por presupuesto llegó al editor con costo 800 y precio 1500 en centavos, y la apertura directa del tamaño base produjo 400 y 1040.” |
| Project a scoped workshop catalog into the v1.17 quote flow | Refuse an unsafe selection | Manual `docs/residencia/evidence/E-496-catalogo-del-taller.md` “Se rechazaron el catálogo anterior, otra sesión, un precio alterado, tamaños repetidos, una compra sin precio y la ausencia de ajustes del taller.” |
| Project a scoped workshop catalog into the v1.17 quote flow | Isolate price history and catalog changes | Manual `docs/residencia/evidence/E-496-catalogo-del-taller.md` “Una venta de otro taller quedó excluida y los cambios posteriores en los registros originales no alteraron la presentación ni la oferta.” |
| Save and reopen both v1.17 quote options through one protected writer | Persist a complete proposal | Manual `docs/residencia/evidence/E-498-borrador-protegido.md` “En la nueva sesión se recuperaron las dos opciones, la selección, la receta, el precio y el motivo privado sin reutilizar la sesión anterior.” |
| Save and reopen both v1.17 quote options through one protected writer | Prevent partial edits | Manual `docs/residencia/evidence/E-498-borrador-protegido.md` “El precio parcial de la opción inactiva, una foto pendiente, la sesión vencida y una edición con base obsoleta impidieron confirmar el guardado.” |
| Save and reopen both v1.17 quote options through one protected writer | Keep the legacy writer separate | Manual `docs/residencia/evidence/E-498-borrador-protegido.md` “La lectura anterior conservó las cotizaciones clásicas y no pudo abrir ni enviar la pareja como receta única.” |
| Pick workshop supplies for the active v1.17 quote option | Find a confirmed supply | Manual `docs/residencia/evidence/E-500-insumos-receta.md` “La búsqueda de nombre respetó el orden, ignoró mayúsculas y acentos y excluyó insumos pendientes, inactivos o sin precio vigente.” |
| Pick workshop supplies for the active v1.17 quote option | Add the same supply twice | Manual `docs/residencia/evidence/E-500-insumos-receta.md` “Volver a elegir una flor sumó exactamente una unidad sin crear otra línea, modificar la segunda opción ni sustituir el precio manual.” |
| Pick workshop supplies for the active v1.17 quote option | Reject a stale or incompatible selection | Manual `docs/residencia/evidence/E-500-insumos-receta.md` “La selección anterior, otro catálogo, el cambio de taller o sesión y las compras incompatibles no modificaron la receta.” |
| Protect the private details of a v1.17 quote draft | Reopen a named draft | Manual `docs/residencia/evidence/E-508-detalles-cotizar.md` “Al reabrir con otra sesión del mismo taller se recuperaron encargo, canal, nombres por identidad, opción activa y precio. El título permaneció neutro.” |
| Protect the private details of a v1.17 quote draft | Validate details before writing | Manual `docs/residencia/evidence/E-508-detalles-cotizar.md` “Se rechazaron el encargo demasiado largo, un canal ajeno, opciones de catálogo, identidades repetidas o fuera de orden y un nombre que superaba el límite en bytes.” |
| Protect the private details of a v1.17 quote draft | Protect existing drafts | Manual `docs/residencia/evidence/E-508-detalles-cotizar.md` “La propuesta sin detalles conservó los bytes del escritor anterior. Los escritores local y remoto rechazaron la degradación de una propuesta con detalles.” |
| Protect the private details of a v1.17 quote draft | Keep one current revision | Manual `docs/residencia/evidence/E-508-detalles-cotizar.md` “La operación repetida no creó otra versión, el dispositivo con base anterior recibió conflicto y quedó la revisión 2 con el encargo actualizado.” |
| Protect the private details of a v1.17 quote draft | Restore or remove private content | Manual `docs/residencia/evidence/E-508-detalles-cotizar.md` “La restauración privada recuperó los detalles. La copia mensual no los contenía y el servicio rechazó reinsertarlos tras anonimizar la cotización.” |
| Persist the v1.17 workspace and guard explicit option withdrawal | Reopen an edited workspace | Manual `docs/residencia/evidence/E-510-guardar-recorrido.md` “Al guardar y reabrir en otra sesión se conservaron las dos recetas, la opción activa, los nombres, el precio, la cantidad, el encargo y el canal. El resultado indicaba guardado local.” |
| Persist the v1.17 workspace and guard explicit option withdrawal | Undo before saving | Manual `docs/residencia/evidence/E-510-guardar-recorrido.md` “Mientras estuvo disponible Deshacer no se guardó la retirada. Tras deshacer, se guardaron los dos nombres con sus opciones originales.” |
| Persist the v1.17 workspace and guard explicit option withdrawal | Commit a deliberate withdrawal | Manual `docs/residencia/evidence/E-510-guardar-recorrido.md` “La retirada de la primera o de la segunda opción conservó la otra receta. Solo se guardó el identificador de la opción retirada, sin su nombre ni su contenido.” |
| Persist the v1.17 workspace and guard explicit option withdrawal | Reject accidental replacement | Manual `docs/residencia/evidence/E-510-guardar-recorrido.md` “Una sustitución, una retirada sin autorización o reutilizada y una edición de otra sesión se rechazaron sin modificar el borrador.” |
| Persist the v1.17 workspace and guard explicit option withdrawal | Retry and recover | Manual `docs/residencia/evidence/E-510-guardar-recorrido.md` “El reintento obtuvo duplicado y el segundo dispositivo recibió conflicto. El respaldo privado recuperó la opción superviviente y la copia mensual omitió la extensión.” |
| Distinguish an explicit discount from a freely typed final price | Subtract an amount | Manual `docs/residencia/evidence/E-514-descuento-explicito.md` “Una rebaja de 41 centavos deja 999 sobre 1040 y 459 sobre un precio manual de 500. La otra opción conserva 1040.” |
| Distinguish an explicit discount from a freely typed final price | Apply a current promotion | Manual `docs/residencia/evidence/E-514-descuento-explicito.md` “Una promoción del 6,25 % sobre la primera referencia regular de 1040 centavos deja 975. El 3,125 % deja 1008 después del redondeo.” |
| Distinguish an explicit discount from a freely typed final price | Reject invalid adjustments | Manual `docs/residencia/evidence/E-514-descuento-explicito.md` “Se rechazan importes incompletos, fechas vencidas, identificadores repetidos y gestos antiguos incluso si se repite el número de revisión.” |
| Distinguish an explicit discount from a freely typed final price | Review discounted options | Manual `docs/residencia/evidence/E-514-descuento-explicito.md` “El borrador con un motivo vacío se guarda y se recupera, pero la revisión comprueba también la opción inactiva. Reponer el motivo desbloquea la revisión. El precio libre sigue disponible sin motivo.” |
| Distinguish an explicit discount from a freely typed final price | Preserve price intent | Manual `docs/residencia/evidence/E-514-descuento-explicito.md` “El importe fijo de 999 centavos sobrevive al cambio de cantidad y la proyección no contiene el motivo privado.” |
| Retain private v1.17 reference photos by stable option identity | Save a private reference | Manual `docs/residencia/evidence/E-518-fotos-por-opcion.md` “Cada opción conserva su clave y su precio al cambiar la selección.” |
| Retain private v1.17 reference photos by stable option identity | Preserve an older draft | Manual `docs/residencia/evidence/E-518-fotos-por-opcion.md` “Los borradores anteriores sin índice siguen siendo legibles.” |
| Retain private v1.17 reference photos by stable option identity | Reject an inconsistent index | Manual `docs/residencia/evidence/E-518-fotos-por-opcion.md` “Una clave inválida o un índice incoherente se rechazan sin cambiar el registro.” |
| Retain private v1.17 reference photos by stable option identity | Remove a reference | Manual `docs/residencia/evidence/E-518-fotos-por-opcion.md` “La última retirada deja el índice vacío y conserva las referencias compartidas.” |
| Retain private v1.17 reference photos by stable option identity | Recover without disclosure | Manual `docs/residencia/evidence/E-518-fotos-por-opcion.md` “La restauración diaria recupera la referencia de su opción y el mensual excluye las claves privadas.” |
| Discard and restore a paired quote draft in place | Discard a current paired draft | Vitest `product/server/test/paired-quote117.test.ts` “discards and restores the exact paired draft with repeat-safe writes” |
| Discard and restore a paired quote draft in place | Undo the paired draft discard | Vitest `product/server/test/paired-quote117.test.ts` “discards and restores the exact paired draft with repeat-safe writes” |
| Discard and restore a paired quote draft in place | Refuse a stale or converted draft | Vitest `product/server/test/paired-quote117.test.ts` “guards discard permission, author and exact revision against concurrent changes” |
| Inicio, catálogo y Por monto v1.18 | Buscar y filtrar desde un ramo | Edge `docs/residencia/evidence/E-647-cotizar-v118.md` “Catálogo de Cotizar abre, busca y filtra ramos” |
| Inicio, catálogo y Por monto v1.18 | Tamaños ocultos quedan fuera | sin cobertura |
| Inicio, catálogo y Por monto v1.18 | Por monto con ofertas y sin ofertas | Edge `docs/residencia/evidence/E-647-cotizar-v118.md` “Por monto abre ofertas y explica el vacío de resultados” |
| Inicio, catálogo y Por monto v1.18 | Error o reintento al abrir catálogo o presupuesto | sin cobertura |
| Editor y tarjeta v1.18 | Ajustar receta, margen y descuento | Edge `docs/residencia/evidence/E-647-cotizar-v118.md` “El editor ajusta receta, ganancia y descuentos” |
| Editor y tarjeta v1.18 | Dos opciones y tamaño | Parcial: Edge `docs/residencia/evidence/E-647-cotizar-v118.md` “El editor cambia opción y tamaño sin reescribir la otra” |
| Editor y tarjeta v1.18 | Foto y tarjeta | Parcial: Edge `docs/residencia/evidence/E-647-cotizar-v118.md` “La tarjeta viva refleja los campos de la opción actual” |
| Editor y tarjeta v1.18 | Cierre, recarga o reintento conserva el borrador | sin cobertura |
| Compartir cotización v1.18 sin datos internos | Compartir la opción elegida | sin cobertura |
| Compartir cotización v1.18 sin datos internos | Fallo al compartir y reintento | sin cobertura |
| Compartir cotización v1.18 sin datos internos | Abrir, compartir y Apartar conservan la opción | Parcial: Edge `docs/residencia/evidence/E-647-cotizar-v118.md` “La edición y Apartar mantienen la opción elegida” |
| Mis cotizaciones v1.18, archivo y Papelera única de Más | Filtros exactos y búsqueda | Vitest `product/app/src/quote/marks118.test.ts` “matches previous statuses, search without accents and exact filters without rewriting status” |
| Mis cotizaciones v1.18, archivo y Papelera única de Más | Estados anteriores sin reescritura | Vitest `product/app/src/quote/marks118.test.ts` “projects legacy states and hides binned/discarded rows while keeping archived ones” |
| Mis cotizaciones v1.18, archivo y Papelera única de Más | Archivar, sacar del archivo y mover a la única Papelera de Más | Parcial: Vitest `product/server/test/quote-marks118.test.ts` “handles stale revision, idempotent replay, archive + bin, admin recovery and 15-minute own undo” |
| Mis cotizaciones v1.18, archivo y Papelera única de Más | Propiedad de la papelera en la coordinación con #648 | sin cobertura |
| Mis cotizaciones v1.18, archivo y Papelera única de Más | Error y reintento del historial | sin cobertura |
| Compatibilidad observable con clientes v1.17 y estados previos | Cotización marcada leída por ambas versiones | Manual `docs/residencia/evidence/E-647-cotizar-v118.md` “El lector v1.17 y el candidato mantienen legible la cotización marcada” |
| Compatibilidad observable con clientes v1.17 y estados previos | Edición v1.17 con marca lateral vigente | Vitest `product/server/test/quote-marks118.test.ts` “creates marks without touching quote and accepts v1.17 edits on active and archived quotes” |
| Compatibilidad observable con clientes v1.17 y estados previos | Conflicto, reintento y transición rechazada | Vitest `product/server/test/quote-marks118.test.ts` “handles stale revision, idempotent replay, archive + bin, admin recovery and 15-minute own undo” |
| Save a typed client without inferring a contact channel | Name from the quote | sin cobertura |
| Save a typed client without inferring a contact channel | Known contact details | sin cobertura |
| Save a typed client without inferring a contact channel | A phone that is already saved | sin cobertura |
| Acciones de fila de Cotizaciones por escritores existentes con Deshacer | Compartir, archivar y eliminar desde gesto o menú | sin cobertura |
| Acciones de fila de Cotizaciones por escritores existentes con Deshacer | Cotización convertida muestra solo acciones válidas | sin cobertura |

### [production-architecture-decision](../../openspec/specs/production-architecture-decision/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Owner-approved versioned architecture decision | The owner approves the ADR | sin cobertura |
| Owner-approved versioned architecture decision | Product work is proposed before approval | sin cobertura |
| Owner-approved versioned architecture decision | The owner does not approve | sin cobertura |
| Per-component cost, limits, license, exit and rollback | A hard free limit is reached | sin cobertura |
| Per-component cost, limits, license, exit and rollback | A component requires a payment method | sin cobertura |
| Per-component cost, limits, license, exit and rollback | A verified fact changes | sin cobertura |
| Zero-cost baseline with a scaling path | The business owner declines the Apple account | sin cobertura |
| Zero-cost baseline with a scaling path | Usage crosses a scaling trigger | sin cobertura |
| Evidence-based approval through timeboxed spikes | A spike passes | sin cobertura |
| Evidence-based approval through timeboxed spikes | A spike exceeds its timebox | sin cobertura |
| Evidence-based approval through timeboxed spikes | A surface cannot be tested | sin cobertura |
| Isolated, fictitious and secret-free spikes | A secret reaches a versioned file | sin cobertura |
| Isolated, fictitious and secret-free spikes | A provider asks for a card or a paid plan | sin cobertura |
| Isolated, fictitious and secret-free spikes | Real MACA data is proposed for a spike | sin cobertura |
| Synchronization verified by a convergence simulator | An invariant fails | sin cobertura |
| Synchronization verified by a convergence simulator | A response is lost after the server applied an operation | sin cobertura |
| Synchronization verified by a convergence simulator | Consecutive offline edits of the same quote | sin cobertura |
| Device-bound identity with negative cases | A self-registered account tries to link a device | sin cobertura |
| Device-bound identity with negative cases | A device expires after 30 days without use | sin cobertura |
| Device-bound identity with negative cases | A device is revoked | sin cobertura |
| Evidence profiles declared before activation | A product change declares its product surfaces | sin cobertura |
| Evidence profiles declared before activation | A product change omits a product surface | sin cobertura |
| Evidence profiles declared before activation | A change lacks the product-surface review | sin cobertura |
| Evidence profiles declared before activation | A change omits the documentation surface | sin cobertura |
| Evidence profiles declared before activation | A design-only change | sin cobertura |
| Evidence profiles declared before activation | The constructor fixes the active profile set | sin cobertura |
| Evidence profiles declared before activation | A profile becomes eligible for global activation | sin cobertura |
| Evidence profiles declared before activation | A product change is proposed before the migration closes | sin cobertura |
| Evidence profiles declared before activation | A product change starts before activation | sin cobertura |
| Real-data gate by data type | Personal data before the retention confirmation | sin cobertura |
| Real-data gate by data type | Business data before the restore rehearsal | sin cobertura |

### [public-florist-showcase](../../openspec/specs/public-florist-showcase/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Navegación y medios del escaparate | Abrir Berenice desde móvil | Edge `docs/residencia/evidence/E-086-landing-l06.md` “El modal abre la foto y el GLB de Berenice en móvil” |
| Navegación y medios del escaparate | Recorrer Nosotras en móvil | Edge `docs/residencia/evidence/E-086-landing-l06.md` “un gesto rápido recorre un capítulo de Nosotras” |
| Guía y actividad de la tienda | Abrir Cómo pedir desde el inicio | Edge `docs/residencia/evidence/E-086-landing-l06.md` “Cómo pedir abre centrado antes de desplazar en escritorio y móvil” |
| Guía y actividad de la tienda | Consultar métodos de pago | Edge `docs/residencia/evidence/E-086-landing-l06.md` “En escritorio los métodos se ven uno por vez” |
| Guía y actividad de la tienda | Abrir el estado de un pedido | Edge `docs/residencia/evidence/E-086-landing-l06.md` “abren la página temporal de seguimiento” |
| Guía y actividad de la tienda | Ver publicaciones anteriores | Edge `docs/residencia/evidence/E-086-landing-l06.md` “Redes amplía de seis a nueve publicaciones” |
| Ajustes independientes de audio y luz | Sostener la luna | Edge `docs/residencia/evidence/E-086-landing-l06.md` “el salto y la señal táctil empiezan juntos” |
| Public catalog preview contract example | Restrict the catalog to public content | Vitest `product/shared/test/public-catalog-preview.test.ts` “proyecta en orden solo campos públicos” |
| Public catalog preview contract example | Verify current price and media authorization | Vitest `product/shared/test/public-catalog-preview.test.ts` “valida precio y medios con permisos vigentes” |
| Public catalog preview contract example | Confirm and roll back against the live revision | Vitest `product/shared/test/public-catalog-preview.test.ts` “confirma la revisión exacta y revierte sin recuperar medios retirados” |
| La lectura pública de Mi página v1.18 conserva respaldo y privacidad | Respuesta v1.18 con reseña destacada y mazo | Parcial: Vitest `product/shared/test/landing-pagina-datos.test.ts` “normaliza opcionales de reseña y ordena la destacada primero sin confiar en valores inválidos” |
| La lectura pública de Mi página v1.18 conserva respaldo y privacidad | Respuesta antigua o incompleta | sin cobertura |
| La lectura pública de Mi página v1.18 conserva respaldo y privacidad | Sin página, error o tiempo agotado | Parcial: Vitest `product/shared/test/landing-pagina-datos.test.ts` “carga /datos/pagina.json con tope y devuelve null si la ruta falla o no responde (respaldo fijo)” |
| La lectura pública de Mi página v1.18 conserva respaldo y privacidad | Seguridad y accesibilidad de la lectura | sin cobertura |
| Lo que publica el taller entra en los marcos de hoy | El taller no ha publicado un grupo | Manual `docs/residencia/evidence/E-690-mi-pagina-en-sus-marcos.md` “ninguna pieza cambia de lugar ni de tamaño” |
| Lo que publica el taller entra en los marcos de hoy | Agregar o quitar una reseña | Vitest `product/shared/test/landing-pagina-datos.test.ts` “una reseña nueva entra al mazo con su foto publicada y las cuentas suben” |
| Lo que publica el taller entra en los marcos de hoy | Publicación de redes con su enlace | Manual `docs/residencia/evidence/E-690-mi-pagina-en-sus-marcos.md` “Vista previa oficial; si no carga, quedan el título y el enlace” |
| Lo que publica el taller entra en los marcos de hoy | Foto con otra proporción | Manual `docs/residencia/evidence/E-690-mi-pagina-en-sus-marcos.md` “Se recortan dentro del marco de hoy” |
| Lo que publica el taller entra en los marcos de hoy | Elegir la portada | Vitest `product/shared/test/landing-pagina-datos.test.ts` “solo cambió la portada: tres ramos del paquete por su slug; un lugar que no existe queda vacío” |
| Lo que publica el taller entra en los marcos de hoy | Datos dañados | Manual `docs/residencia/evidence/E-690-mi-pagina-en-sus-marcos.md` “Ninguna marcó errores, ejecutó HTML ni se salió de la pantalla” |

### [release-pipeline](../../openspec/specs/release-pipeline/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Current repository README | A developer opens the repository | sin cobertura |
| Continuous delivery to QA | The published Worker or page fails its probe | sin cobertura |
| Continuous delivery to QA | QA secrets are missing | sin cobertura |
| Continuous delivery to QA | The workshop ID or the backup key is missing | sin cobertura |
| Signed private Android releases | A matching tag builds successfully | sin cobertura |
| Signed private Android releases | The repository is public | sin cobertura |
| Signed private Android releases | Signing settings are missing | sin cobertura |
| Signed private Android releases | Someone downloads the intermediate artifact | sin cobertura |
| Resolve a published production Android download | Compare versions across pages | Vitest `product/app/src/platform/productionApk.test.ts` “fetches pages sequentially, uses numeric page numbers, and compares versions numerically” |
| Resolve a published production Android download | Block incomplete publication | Vitest `product/app/src/platform/productionApk.test.ts` “errors without fallback when newest has %s” |
| Resolve a published production Android download | Avoid downgrades | Vitest `product/app/src/platform/productionApk.test.ts` “returns none when eligible releases are older than installed” |
| Resolve a published production Android download | Recover from a failed lookup | Vitest `product/app/src/platform/productionApk.test.ts` “allows immediate retry after cancel and ignores stale fulfillment/cross-abort” |
| Restrict browser access for the Android release lookup | Allow pagination on the release listing | Edge `docs/residencia/evidence/E-452-consulta-web.md` “La segunda página llegó al interceptor.” |
| Restrict browser access for the Android release lookup | Deny unrelated connections | Edge `docs/residencia/evidence/E-452-consulta-web.md` “Se rechazaron una subruta, otro repositorio, otro dominio y HTTP.” |
| Refresh the cached web document when headers change | Change only the document headers | Manual `docs/residencia/evidence/E-455-politica-sin-conexion.md` “Cambiar solo las cabeceras cambia la revisión del documento y mantiene la del script.” |
| Refresh the cached web document when headers change | Restore the previous connection policy | Edge `docs/residencia/evidence/E-455-politica-sin-conexion.md` “Edge aplica la política anterior, la nueva y la anterior de nuevo sin perder la operación pendiente.” |
| Isolate Metro transformations by installation and public configuration | Change access with a shared cache | Edge `docs/residencia/evidence/E-465-cache-taller.md` “La segunda compilación exigió iniciar sesión sin borrar la caché de la primera.” |
| Isolate Metro transformations by installation and public configuration | Change installation or restore an earlier build | Manual `docs/residencia/evidence/E-465-cache-taller.md` “El otro taller recibió su propia identidad y el regreso a la configuración inicial reprodujo la huella original en web y Android.” |
| Preserve configuration dependencies in isolated browser walkthroughs | Build a route lab | Edge `docs/residencia/evidence/E-469-laboratorio-edge.md` “Bienvenida y formularios ejecutaron sus doce pruebas en Edge sin omisiones. El recorrido de descarte también regresó sin escribir.” |
| Preserve configuration dependencies in isolated browser walkthroughs | Detect an incomplete copy | Manual `docs/residencia/evidence/E-469-laboratorio-edge.md` “La comprobación de Node detectó el módulo ausente en la lista incompleta y verificó la lista real contra las dos configuraciones.” |
| Publicar la recuperación antes de elevar el transporte | Aplicar la pausa durante la recuperación | Vitest `product/server/test/presentation-hold621.test.ts` “con hold bloquea listas nuevas, retirar, borrar y claves de presentación; legado y replay siguen” |
| Activación compatible y reversión de presentaciones | Prueba previa | Manual `docs/residencia/evidence/E-615-activacion-presentaciones.md` “El ensayo del workflow con servicios ficticios pasó 41 pruebas de publicación y reversión.” |
| Activate compatible order writes only after the exact paused reader | Prepare the compatible order reader | Manual `docs/residencia/evidence/E-628-activacion-pedidos-v117.md` “La preparación comprobó Worker y web con p6 en pausa y Presentaciones activa.” |
| Activate compatible order writes only after the exact paused reader | Activate against the exact paused reader | Manual `docs/residencia/evidence/E-628-activacion-pedidos-v117.md` “La activación exigió el lector previo en pausa con Worker y SHA exactos.” |
| Activate compatible order writes only after the exact paused reader | Refuse an incompatible prior deployment | Manual `docs/residencia/evidence/E-628-activacion-pedidos-v117.md` “La fase se detuvo antes de desplegar con marcadores ausentes, repetidos o incompatibles.” |
| Activate compatible order writes only after the exact paused reader | Preserve the active contract after the cut | Manual `docs/residencia/evidence/E-628-activacion-pedidos-v117.md` “La publicación habitual conservó el escritor p6 y Presentaciones activa.” |
| Activate compatible order writes only after the exact paused reader | Return to a compatible order reader | Manual `docs/residencia/evidence/E-628-activacion-pedidos-v117.md` “Una sonda fallida recuperó el lector p6 previo para el primer corte y el escritor p6 previo para una actualización habitual.” |
| Activate compatible order writes only after the exact paused reader | Refuse the retired presentation cut during p6 | Manual `docs/residencia/evidence/E-628-activacion-pedidos-v117.md` “Las fases retiradas de Presentaciones se rechazaron antes de exportar o migrar.” |
| Export the authorized welcome art for the workshop | The two authorized pieces are available | Manual `docs/residencia/evidence/E-569-bienvenida-produccion-v117.md` “Se verificaron las huellas exactas de la foto y del adorno antes de escribirlos.” |
| Export the authorized welcome art for the workshop | The dedicated namespace is not configured | Manual `docs/residencia/evidence/E-569-bienvenida-produccion-v117.md` “Si la referencia no existe, el paso anota la omisión y exporta la Bienvenida con su marca.” |
| Export the authorized welcome art for the workshop | Welcome art fails validation | Manual `docs/residencia/evidence/E-569-bienvenida-produccion-v117.md` “Incluye ruta configurada, secreto ausente, descarga fallida, base64 inválido, archivo de tamaño o huella incorrectos, taller no coincidente y retiro de credenciales antes de Expo.” |
| Prepare and activate the compatible workshop p7 reader | Upgrade a valid p6 queue | Vitest `product/server/test/order-contract628.test.ts` “transmite en sobre p7 una cola p6 de cotización sin alterar su identidad, época y revisión, y la reconoce en replay” |
| Prepare and activate the compatible workshop p7 reader | Pause new workshop writers | Vitest `product/server/test/isolated.test.ts` “sin variables p7 en env publica un único estado pausa consistente” |
| Prepare and activate the compatible workshop p7 reader | Activate only the exact compatible reader | Manual `docs/residencia/evidence/E-640-activacion-taller-p7-v117.md` “La activación exige el lector p7 previo exacto en pausa, revisión 7, UUID y el mismo SHA.” |
| Prepare and activate the compatible workshop p7 reader | Recover after the first new records | Manual `docs/residencia/evidence/E-640-activacion-taller-p7-v117.md` “La primera preparación vuelve al p6 verificado, la primera activación al p7 en pausa y una actualización al p7 activo verificado.” |
| Stage the client profile membership writer independently | Prepare and activate the exact client profile reader | Manual `docs/residencia/evidence/E-629-reunir-separar-fichas-v117.md` “El ensayo de publicación aceptó la primera activación solo después del lector compatible en pausa del mismo SHA.” |
| Stage the client profile membership writer independently | Recover or update after client links exist | Manual `docs/residencia/evidence/E-629-reunir-separar-fichas-v117.md` “El ensayo de rollback conservó un lector compatible después de la activación.” |
| Manual production deployment | The web export is incomplete | sin cobertura |
| Manual production deployment | The account has no workers.dev subdomain | sin cobertura |
| Manual production deployment | Migrations are pending and the last good backup is old | sin cobertura |
| Manual production deployment | A first deployment finds applied migrations | sin cobertura |
| Manual production deployment | A first deployment finds tables without a migration record | sin cobertura |
| Manual production deployment | The daily backup runs while the deployment migrates | sin cobertura |
| Manual production deployment | A migration changes existing rows | sin cobertura |
| Required QA separation | A QA reference is missing | sin cobertura |
| Required QA separation | The Firebase web key belongs to another project | sin cobertura |
| Required QA separation | Production signs with the QA certificate | sin cobertura |
| Production APK release | The production tag already exists elsewhere | sin cobertura |
| Production APK release | The repository is public | sin cobertura |
| Backup watcher | The stored state carries free text | sin cobertura |
| Backup watcher | Someone renames the alert issue | sin cobertura |
| Allowlist removal and addition | The first administrator already requested access | sin cobertura |
| Allowlist removal and addition | The operator tries to remove the last administrator | sin cobertura |
| Allowlist removal and addition | An account already lost access | sin cobertura |
| Separate test app package | The first QA build after the change | sin cobertura |

### [residency-document-maintenance](../../openspec/specs/residency-document-maintenance/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Versioned residency guides | Owner needs the current project direction | sin cobertura |
| Versioned residency guides | A historical guide contradicts current scope | sin cobertura |
| Per-change document review artifact | A guide changed because of the implementation | sin cobertura |
| Per-change document review artifact | A guide was reviewed and remains correct | sin cobertura |
| Per-change document review artifact | A guide is not applicable to a bounded change | sin cobertura |
| Document review blocks archive readiness | Review artifact is missing | sin cobertura |
| Document review blocks archive readiness | Review entry is incomplete or invalid | sin cobertura |
| Document review blocks archive readiness | Review contract is complete | sin cobertura |
| Private source boundary | Historical source contains private operating data | sin cobertura |
| Private source boundary | Private material is stored inside the working tree | sin cobertura |
| Private source boundary | The private folder becomes trackable | sin cobertura |
| Private source boundary | A versioned historical file contains private operating data | sin cobertura |
| Private source boundary | The repository is about to become public or shared with third parties | sin cobertura |
| A single explicit archive selector for both checks | Several changes coexist | Manual `docs/residencia/evidence/E-SDD-435.md` “Selección única entre 23 cambios” |
| A single explicit archive selector for both checks | Missing, invalid or ambiguous name | Manual `docs/residencia/evidence/E-SDD-435.md` “Selector inválido, ausente o duplicado” |
| A single explicit archive selector for both checks | A prerequisite or the constructor fails | Manual `docs/residencia/evidence/E-SDD-435.md` “Propagación de fallos” |

### [residency-source-of-truth](../../openspec/specs/residency-source-of-truth/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Findable sanitised residence context | A contributor needs to understand the current scope | sin cobertura |
| Findable sanitised residence context | A historical statement conflicts with a current decision | sin cobertura |
| Findable sanitised residence context | A contributor needs the user perspective | sin cobertura |
| Single official-hours accounting | A reviewer totals the official plan | sin cobertura |
| Single official-hours accounting | Actual work differs from the official estimate | sin cobertura |
| Evidence before closure | A completed change is prepared for archive | sin cobertura |
| Evidence before closure | A proposed evidence item contains private operating data | sin cobertura |
| Project reflects useful active work without hour duplication | A reviewer opens the Project after reconciliation | sin cobertura |
| Project reflects useful active work without hour duplication | An obsolete or duplicate issue is found | sin cobertura |
| Every entry of the project folder has an owner | A contributor checks the main checkout after a cleanup | sin cobertura |
| Every entry of the project folder has an owner | A worktree holds work that is not on origin | sin cobertura |
| Context map and contradiction register | Two sources contradict each other | sin cobertura |
| Context map and contradiction register | A change adds a source that agents load | sin cobertura |
| Truthful instructions and one entry point | A new session starts work | sin cobertura |
| Truthful instructions and one entry point | The instructions describe a skill | sin cobertura |
| Delegated decisions stay reviewable | A decision needs Ignacio while he is away | sin cobertura |
| Delegated decisions stay reviewable | Ignacio reverses a delegated choice | sin cobertura |

### [residency-thesis](../../openspec/specs/residency-thesis/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Thesis structure follows the official final report format | A reviewer checks rubric coverage | sin cobertura |
| Thesis structure follows the official final report format | Chapter I is checked against its rubric items | sin cobertura |
| Chapters advance one approved SDD cycle at a time | A chapter is ready to archive | sin cobertura |
| Chapters advance one approved SDD cycle at a time | The owner requests changes | sin cobertura |
| Only verified sources are cited | A statistic appears in the text | sin cobertura |
| Only verified sources are cited | A reference was verified only by its bibliographic record | sin cobertura |
| Only verified sources are cited | A reference is unused | sin cobertura |
| Thesis text protects MACA's private data | A chapter mentions the business owners | sin cobertura |
| Thesis text protects MACA's private data | A chapter cites MACA's own material | sin cobertura |
| Thesis text protects MACA's private data | A reviewer looks for names outside the acknowledgements | sin cobertura |
| Problems, objectives and hypotheses trace to project evidence | A problem is listed | sin cobertura |
| Problems, objectives and hypotheses trace to project evidence | A hypothesis is evaluated at the end of the project | sin cobertura |
| Problems, objectives and hypotheses trace to project evidence | The measurement was cancelled before the comparison | sin cobertura |
| Problems, objectives and hypotheses trace to project evidence | An objective is checked for completion | sin cobertura |
| Chapter II describes the company, its process and the resident's position | A reviewer checks chapter II against its rubric item | sin cobertura |
| Chapter II describes the company, its process and the resident's position | The company has not confirmed a fact | sin cobertura |
| The registered title is not stated as confirmed without the internal advisor | A reader looks for the title status | sin cobertura |
| The registered title is not stated as confirmed without the internal advisor | The advisor reads chapter I | sin cobertura |
| Chapter III presents the theoretical foundations and every tool with its source | A reviewer checks a tool in chapter III | sin cobertura |
| The theoretical framework neither reproduces company data nor claims legal compliance | A reader looks for the company's factors or a compliance claim | sin cobertura |
| Chapter IV describes the method, the procedure and the validation with project evidence | A reviewer checks how a change was carried out | sin cobertura |
| The methodology separates what was done from what is scheduled | A reader looks for the results of the session with the florists | sin cobertura |
| Chapter V describes system development with traceable evidence | A reader checks how an implementation was validated | sin cobertura |
| Chapter V describes system development with traceable evidence | An approved design or unmerged implementation is described | sin cobertura |
| Chapter V preserves privacy and discloses missing figures | A reader opens the chapter before layout is complete | sin cobertura |
| Chapter V preserves privacy and discloses missing figures | A figure is prepared for publication | sin cobertura |
| The thesis includes its general introduction, competencies, and glossary | A reader opens the thesis index | sin cobertura |
| The thesis can be exported with a neutral cover | An author exports chapters I through V without cover data | sin cobertura |
| The thesis summary states what was built and what is still to be measured | A reader looks for the measured impact in the summary | sin cobertura |
| The conclusions answer each specific objective with its evidence | A reviewer traces a conclusion to its objective | sin cobertura |
| Chapter IV separates completed activities from programmed activities | A reader looks for the session with MACA in chapter IV | sin cobertura |
| The hypothesis measures the active quoting time in every chapter | A reviewer compares the measurement in chapters I and IV | sin cobertura |
| The hypothesis measures the active quoting time in every chapter | A reviewer checks the sample size in chapter I | sin cobertura |
| The hypothesis measures the active quoting time in every chapter | A reviewer checks whether the measurement is still announced | sin cobertura |
| The hypothesis measures the active quoting time in every chapter | A reader looks for how long the shop takes to answer | sin cobertura |
| The development chapter describes the system at a single stated cut | A reviewer checks a block that was integrated after the previous cut | sin cobertura |
| The development chapter describes the system at a single stated cut | A reviewer compares the status of a check in chapters V and VI | sin cobertura |
| The development chapter describes the system at a single stated cut | A redesign replaced a screen described in chapter V | sin cobertura |
| The development chapter describes the system at a single stated cut | A reviewer compares the cut across the thesis | sin cobertura |
| The results chapter separates verified results from pending measurements | A reviewer looks for the median quoting time | sin cobertura |
| The results chapter separates verified results from pending measurements | A reviewer looks for the usability result | sin cobertura |
| The results chapter separates verified results from pending measurements | The author prepares the final delivery | sin cobertura |
| The export follows the ITESZ example layout | An author exports with the private cover file | sin cobertura |
| The export follows the ITESZ example layout | A reviewer checks the structure against Anexo XXVIII | sin cobertura |
| The export follows the ITESZ example layout | An annex holds a table | sin cobertura |
| The printed thesis reads without unexplained repository jargon | A reviewer reads the methodology chapter | sin cobertura |
| The printed thesis reads without unexplained repository jargon | A reference names a repository file | sin cobertura |
| The conclusions close the general objective and the hypothesis | A reviewer reads the general conclusion before the second round | sin cobertura |
| The conclusions close the general objective and the hypothesis | A reviewer checks the status of the timing objective | sin cobertura |
| The conclusions answer the research questions | A reviewer looks for the answer to a research question | sin cobertura |
| Tables and figures are introduced before they appear | An author adds a table without mentioning it | sin cobertura |
| Tables and figures are introduced before they appear | A table has narrow columns | sin cobertura |
| The thesis keeps apart the sources of the quoting delay | A reviewer checks who said what about the delay | sin cobertura |
| The thesis keeps apart the sources of the quoting delay | A reader looks for the effect of the system on the burden of quoting | sin cobertura |
| The acknowledgements thank the florists and the internal advisor | The thesis is exported without the private cover | sin cobertura |

### [technical-discovery-architecture](../../openspec/specs/technical-discovery-architecture/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Technical selection remains evidence-gated | A preferred framework is discussed | sin cobertura |
| Technical selection remains evidence-gated | The owner approves a technical direction | sin cobertura |
| Offline universality is tested, not assumed | A local storage library appears to support multiple platforms | sin cobertura |
| Offline universality is tested, not assumed | Two accounts change the same record while disconnected | sin cobertura |

### [reference-photos](../../openspec/specs/reference-photos/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Reference photo limit and note | Fourth photo | sin cobertura |
| Reference photo limit and note | Note too long | sin cobertura |
| Reference photo limit and note | Photo without note | sin cobertura |
| Synchronization of reference photo notes | Older device changes the attachment list | sin cobertura |
| Synchronization of reference photo notes | Note for a different photo | sin cobertura |
| Synchronization of reference photo notes | Notes on conversion | sin cobertura |
| Reference photo retention | Delivered order | sin cobertura |
| Reference photo retention | Rejected quote or cancelled order | sin cobertura |
| Reference photo retention | Photo moved to the order | sin cobertura |
| Reference photo retention | Photo still in use | sin cobertura |
| Photos excluded from shared data | Sharing a quote or order | sin cobertura |

### [season-results](../../openspec/specs/season-results/spec.md)

| Requisito | Escenario | Evidencia |
| --- | --- | --- |
| Season report from orders and quotes | Grouping states and separating sold from to-reserve | sin cobertura |
| Season report from orders and quotes | Acceptance percentage with few quotes | sin cobertura |
| Season report from orders and quotes | Empty season | sin cobertura |
| Season results screen | Opening the results from Ajustes | sin cobertura |
| Season results screen | Choosing a custom range | sin cobertura |
| Season results screen | Drilling into a state row | sin cobertura |
| Season results screen | A season without orders | sin cobertura |
