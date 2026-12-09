# Cobertura de los criterios de aceptación

- **Estado:** corte del 9 de diciembre de 2026 sobre `main` en `8be034f` (#62, change `acceptance-coverage-map`).
- **Qué es:** cada criterio de [11-acceptance-criteria.md](11-acceptance-criteria.md) con las pruebas que lo cubren y lo que falta. La corrida consolidada de las suites está en [E-042](evidence/E-042-acceptance-coverage-run.md).
- **Cómo se mantiene:** `npm run acceptance:map:check` falla si un criterio falta o sobra en este mapa, si un estado no es de la lista, o si un archivo o un título de prueba citado ya no existe. Corre en el job `shared` del [CI de producto](../../.github/workflows/product.yml), así que el PR que renombra o borra una prueba citada actualiza este mapa.
- **Fuera de este mapa:** la cobertura por línea de código. El mapa responde qué criterio está probado, no qué porcentaje de líneas se ejecuta.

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
| Calidad, seguridad y despliegue | 14 | 1 | 7 | 1 | 3 | 2 |
| Capacitación y medición posterior | 2 | 0 | 0 | 0 | 0 | 2 |
| Documentación y entrega | 5 | 0 | 0 | 0 | 0 | 5 |
| Total | 62 | 27 | 13 | 3 | 8 | 11 |

## Hallazgos del corte

1. **CA-CAL-09, exportar el negocio desde la app:** D-036 la promete, pero no hay función ni issue abierto; #64 la dejó entre sus no objetivos.
2. **CA-NOT-02, varias opciones en un mensaje:** solo existe el campo `optionGroupId` en el diccionario. Ninguna pantalla agrupa opciones y #54 está cerrado.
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
| CA-COT-02 | Automatizada | `product/shared/test/pricing.test.ts` “CA-COT-02: sin costo con factor, el factor efectivo queda vacío”<br>`product/shared/test/quote.test.ts` “CA-COT-02: un descuento debajo de la referencia más baja pide motivo” · “CA-COT-02: solo líneas a su propio precio no tienen factor; debajo de su costo pide motivo”<br>`product/app/src/quote/repository.test.ts` “guarda un borrador con descuento mientras falta el motivo y lo exige antes de enviar” | — |
| CA-COT-03 | Manual | — | Usa material privado de MACA. El resultado, sin montos, está en [E-013](evidence/E-013-calculation-validation-cases.md); se repite desde la carpeta privada si cambia el cálculo. |
| CA-COT-04 | Automatizada | `product/shared/test/quote.test.ts` “copia nombre, tipo, unidad y nota de cada línea y nunca cambia el ramo”<br>`product/app/src/quote/repository.test.ts` “CA-COT-04: ajustar, cambiar de tamaño o guardar como ramo nuevo conserva la receta original” | — |
| CA-COT-05 | Pendiente | — | La búsqueda por presupuesto (#48). Inicio ya muestra la entrada «Por presupuesto». |
| CA-COT-06 | Automatizada | `product/shared/test/quote.test.ts` “CA-COT-06: un borrador detecta precios viejos y «Usar los precios de hoy» no toca el precio final” · “CA-COT-06: detecta el cambio de un precio que no se usó y conserva los snapshots previos”<br>`product/app/src/quote/repository.test.ts` “CA-COT-06: avisa en borrador y conserva el precio final. Después de enviar congela la cotización” · “avisa aunque los dos modos den el mismo importe y preserva la procedencia hasta actualizar”<br>`product/server/test/quote.test.ts` “congela el precio y la vigencia de una cotización incluso después de su aceptación” | — |
| CA-COT-07 | Parcial | `product/shared/test/pricing.test.ts` “CA-COT-07: un ajuste especial de monto libre con o sin factor”<br>`product/app/src/quote/repository.test.ts` “CA-COT-04: ajustar, cambiar de tamaño o guardar como ramo nuevo conserva la receta original” | El cálculo del ajuste especial y guardar como ramo nuevo están probados; faltan la cotización desde cero (#49) y el ajuste especial en el editor (#48). |
| CA-COT-08 | Automatizada | `product/shared/test/quote.test.ts` “CA-COT-08: con precios de temporada, solo las flores que lo tienen cambian”<br>`product/app/src/quote/repository.test.ts` “CA-COT-08: la temporada solo cambia las flores que la tienen y no borra el aviso de precios” | — |
| CA-COT-09 | Parcial | `product/server/test/quote.test.ts` “solo fija la foto pública al enviar y excluye las imágenes de referencia del cliente”<br>`product/server/test/images.test.ts` “rechaza una foto de más de 400 KB, vacía o de otro tipo”<br>`product/app/src/quote/share.test.ts` “nunca toma la imagen de referencia del cliente ni cambia el permiso de compartirla”<br>`product/app/src/order/receipt.test.ts` “makes the photo opt-in only with consent and never publishes its key in a message” | Está probado que la imagen de referencia no sale en lo compartido. Faltan agregarla en la cotización, pasarla al pedido y su revisión manual (#92). |
| CA-COT-10 | Parcial | `product/app/src/quote/repository.test.ts` “normaliza, busca por nombre o teléfono y advierte un teléfono repetido en el mismo equipo”<br>`product/app/src/quote/clientRelationship.test.ts` “cuenta cinco de ocho por quoteId aunque el pedido sea pendiente o de otra ficha”<br>`product/server/test/sync.test.ts` “fusiona clientes en sentidos opuestos hacia el más antiguo y registra el borrado sin datos”<br>`product/server/test/guard.test.ts` “una fusión de clientes que pierde la carrera no deja el alias sin el tombstone”<br>`product/server/test/simulator.test.ts` “las semillas ejercitan conflictos, borrados, fusiones, fallas de red y folios repetidos” | La app no propone la fusión de dos fichas con el mismo teléfono ni fusiona a mano dos fichas sin teléfono; el protocolo sí fusiona. Sin issue abierto (#91 está cerrado). |
| CA-COT-11 | Automatizada | `product/app/src/ui/pricingPreview.test.ts` “muestra $200 de costo, $360 para Al 69 % y $520 para la base” · “la calculadora usa la valoración de la lista y cuantiza antes de mostrar”<br>`product/shared/test/workshop-pricing.test.ts` “renombra 80/75 como 69/67 y conserva los factores y el orden del Excel”<br>`product/server/test/pricing.test.ts` “hace converger dos cuentas y guarda una cadena propia y reglas sin perder el par después de perder el ACK” | El criterio dice «Al 80 %»: desde #121 la fila de × 1.80 se llama «Al 69 %» ($360) y los $416 son el 80 % de la base en la calculadora. |
| CA-COT-12 | Automatizada | `product/app/src/ui/pricingPreview.test.ts` “cotiza el ramo ficticio de E-020 con los factores %j” | La tabla de la comparación va en la tesis, con [E-020](evidence/E-020-prices-and-discounts.md). |

## Nota al cliente

| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-NOT-01 | Automatizada | `product/app/src/quote/share.test.ts` “comparte solo los campos públicos (CA-NOT-01)” | — |
| CA-NOT-02 | Pendiente | — | Solo existe `optionGroupId` en el diccionario; ninguna pantalla agrupa opciones ni las comparte juntas. Sin issue abierto (#54 está cerrado). |
| CA-NOT-03 | Manual | `product/app/src/platform/share.test.ts` “copia el texto cuando no existe la hoja de compartir” · “si se cierra la hoja, no copia el texto en el portapapeles”<br>`product/app/src/platform/share.native.test.ts` “adjunta PNG y texto en la misma intención de WhatsApp y libera el archivo después del plazo” | El registro en Android y en la web, con fecha y dispositivo, va en el lote del S21. |
| CA-NOT-04 | Automatizada | `product/app/src/order/receipt.test.ts` “shares only allowlisted fields and recomputes the new state on re-share” · “makes the photo opt-in only with consent and never publishes its key in a message”<br>`product/app/src/ui/OrdersComponents.test.ts` “renderiza tarjeta y comprobante con una acción de compartir y omite datos privados de origen” | — |
| CA-NOT-05 | Automatizada | `product/app/src/order/receipt.test.ts` “shares only allowlisted fields and recomputes the new state on re-share”<br>`product/app/src/platform/share.native.test.ts` “distingue fallo de recaptura al volver a compartir para habilitar Compartir texto (#173)” | — |

## Pedidos

| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-PED-01 | Automatizada | `product/server/test/sync.test.ts` “respeta UNIQUE(order.quote_id): la segunda conversión recibe el pedido existente como conflicto”<br>`product/server/test/orders.test.ts` “allows only one of two conversions whose batches are prepared before either commits”<br>`product/app/src/order/repository.test.ts` “rejects two local order IDs for the same accepted quote before enqueueing a second write”<br>`product/server/test/simulator.test.ts` “semilla ${seed}: converge sin violar invariantes con fallas de red” | — |
| CA-PED-02 | Automatizada | `product/server/test/sync.test.ts` “acepta un folio repetido con sufijo y lo marca para revisión” · “rechaza un folio fuera del formato sin romper el push (N4)”<br>`product/server/test/simulator.test.ts` “las semillas ejercitan conflictos, borrados, fusiones, fallas de red y folios repetidos” | — |
| CA-PED-03 | Automatizada | `product/app/src/ui/OrdersComponents.test.ts` “muestra la conversión y la venta en tienda en una sola pantalla sin pasos ni segmentos”<br>`product/app/src/order/repository.test.ts` “keeps counter acceptance, folio and one intent together through interruption and reopen”<br>`product/server/test/quote.test.ts` “exige comenzar como borrador y rechaza saltar a aceptada salvo en mostrador”<br>`product/server/test/orders.test.ts` “rolls back a failed counter batch and repeats the same canonical order on retry” | — |
| CA-PED-04 | Pendiente | `product/shared/test/order-dictionary.test.ts` “checks snapshot limits, totals, origin and real local calendar dates” | El diccionario ya admite el origen «plataforma» sin cotización, pero la app no crea esos pedidos (#94). |
| CA-PED-05 | Automatizada | `product/app/src/order/state.test.ts` “uses the authenticated author, retains history and requires a reason for corrections” · “keeps a cancellation terminal and records the selected agreement” · “appends a second shipping delivery and preserves the recipient and author of the first”<br>`product/shared/test/order-dictionary.test.ts` “requires delivery audit and recipient information, and a reason for corrections”<br>`product/shared/test/order.test.ts` “separates shipping from pickup and keeps cancellation terminal” | — |
| CA-PED-06 | Automatizada | `product/app/src/order/payments.test.ts` “tracks overpayment, effective date, author and one reversal despite parallel taps”<br>`product/shared/test/order.test.ts` “derives the remaining balance and keeps positive, zero and excess payments”<br>`product/shared/test/order-dictionary.test.ts` “protects ownership fields and requires only exact negative reversals”<br>`product/server/test/orders.test.ts` “allows only one of two reversals whose batches are prepared before either commits” | — |
| CA-PED-07 | Automatizada | `product/server/test/sync.test.ts` “conserva dos anticipos registrados sin conexión en cuentas distintas y bloquea una doble reversa”<br>`product/server/test/simulator.test.ts` “detecta un cliente defectuoso que duplica pagos con ids nuevos (caso negativo)” | — |
| CA-PED-08 | Automatizada | `product/server/test/sync.test.ts` “el borrado gana: una edición o un pago posterior sobre lo borrado se rechaza”<br>`product/server/test/orders.test.ts` “commits a payment only if the order is active in the batch (reversal %s)”<br>`product/app/src/ui/deviceNotices.test.ts` “dirige los rechazos de pago a Pedidos sin pedir volver a guardar” | — |
| CA-PED-09 | Automatizada | `product/app/src/ui/OrdersComponents.test.ts` “filtra los pedidos por %s y muestra zona y saldo en tinta sin domicilio completo”<br>`product/app/src/order/agenda.test.ts` “matches folio, suffix, customer and bouquet globally across days and cancelled orders” | — |
| CA-PED-10 | Parcial | `product/shared/test/order.test.ts` “orders dates, configured shifts and local times”<br>`product/app/src/ui/OrdersComponents.test.ts` “valida fechas reales de calendario y sanea campos ocultos al preparar la conversión” | Ninguna prueba comprueba que la zona solo propone el costo de envío y que se conserva el que se escribe a mano (`OrderWizard.tsx`). |

## Seguimiento y reglas

| ID | Estado | Pruebas | Falta |
|---|---|---|---|
| CA-SEG-01 | Automatizada | `product/app/src/order/agenda.test.ts` “uses Monday–Sunday and separates today, tomorrow and upcoming days strictly while keeping dates on cancelled orders”<br>`product/app/src/ui/OrdersComponents.test.ts` “filtra los pedidos por %s y muestra zona y saldo en tinta sin domicilio completo” · “muestra la modalidad de recolección en su fila” · “trunca calle o número si una colonia no tiene coma separadora y evita confundir turno con hora acordada” | — |
| CA-SEG-02 | Pendiente | — | El resumen de materiales por comprar (#60). |
| CA-SEG-03 | Parcial | `product/app/src/order/notifications.test.ts` “computes only today and tomorrow with bounded generic payloads, including identifiers” · “reuses schedules after restart, recomputes counts, and clears them on revocation or sign-out”<br>`product/app/src/platform/notifications.native.test.ts` “programa sólo conteo y ordinal en el canal privado y limpia sólo los avisos propios” | Los avisos de Android con texto genérico están probados. La app no muestra la hora de la última sincronización; las alertas dentro de la web son #96; el registro en Android va en el lote del S21. |
| CA-SEG-04 | Pendiente | — | El resumen diario de la jornada (#96). |
| CA-SEG-05 | Parcial | `product/app/src/order/state.test.ts` “uses the authenticated author, retains history and requires a reason for corrections” | Solo la regla del anticipo avisa y pide motivo. Anticipación, turno, cambio de turno, liquidación antes de enviar, ventana de cancelación y su edición en Ajustes son #95. |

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
| CA-CAL-03 | Parcial | `product/app/src/ui/saveStatus.test.ts` “distingue «sin internet» de «guardando» cuando hay pendientes” · “sin cuenta dice que se guarda solo aquí, también en una computadora” | El estado distingue los pendientes, pero solo se ve en Ajustes desde #171; falta un aviso permanente en la web mientras haya cambios sin sincronizar. |
| CA-CAL-04 | Parcial | `product/app/src/storage/web-crypto.test.ts` “no deja texto legible de campos, operaciones ni metadatos en IndexedDB” · “la misma frase vuelve a abrir los datos y una equivocada no” · “un almacén abierto con otra llave no puede leer los datos” | La web está probada. SQLCipher se revisa por configuración (`useSQLCipher` en `product/app/app.json`), porque el adaptador SQLite se prueba en Node sin cifrado; el HTTPS se confirma en el despliegue (#65). |
| CA-CAL-05 | Parcial | `product/server/test/session.test.ts` “un dispositivo revocado recibe device_revoked y borra sus datos locales” · “revocar exige una contraseña reciente” · “un dispositivo caducado conserva su outbox, pide la contraseña y sincroniza al volver a vincularse”<br>`product/shared/test/engine.test.ts` “rechaza escrituras en cola al revocar y deja vacío el almacén” | El bloqueo con PIN o biometría (`lock.native.ts`) no tiene prueba automatizada; E-009 lo comprobó en el spike y falta su registro con la app de producto en el lote del S21. |
| CA-CAL-06 | Parcial | `product/server/test/link.test.ts` “rechaza una cuenta autorregistrada que no está en el allowlist, sin crear dispositivo” · “rechaza un token ${name}” · “rechaza un token mal formado” · “una cuenta que sale del allowlist deja de sincronizar” | Las pruebas corren en workerd; falta repetirlas contra el despliegue en las cuentas de MACA (#65). |
| CA-CAL-07 | Parcial | `product/app/src/catalog/repository.test.ts` “guarda el autor y el instante de creación y valida antes de escribir”<br>`product/server/test/quote.test.ts` “una ficha o cotización nueva pertenece a su creadora autenticada”<br>`product/server/test/orders.test.ts` “binds transitions and payments to the signed-in author and preserves earlier audit” · “allows six hours of skew only in capture instants and validates delivery authorship”<br>`product/app/src/ui/OrdersComponents.test.ts` “muestra tres movimientos recientes y permite abrir el historial completo” | Autor y fechas se guardan y se validan, y los movimientos del pedido se muestran. Ninguna prueba revisa que el catálogo y las cotizaciones muestren quién capturó y cuándo. |
| CA-CAL-08 | Parcial | `product/server/test/backup.test.ts` “restaura una base perdida con dos dispositivos sin revivir borrados ni perder ediciones en silencio” · “tras un Time Travel de D1 vuelve a borrar a la clienta y cambia la época” | El ensayo está registrado en [E-038](evidence/E-038-encrypted-backup-and-restore-drill.md) con workerd; falta repetirlo en las cuentas de MACA antes de cargar datos reales (#65). |
| CA-CAL-09 | Pendiente | — | Exportar el negocio desde la app (D-036). Sin función ni issue: #64 la dejó entre sus no objetivos. |
| CA-CAL-10 | Pendiente | — | La retención está en el PR #209 (#97), con sus pruebas en `product/server/test/retention.test.ts`; este mapa la cita cuando se fusione. |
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
