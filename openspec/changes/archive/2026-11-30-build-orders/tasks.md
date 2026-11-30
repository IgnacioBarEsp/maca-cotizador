Issue de origen [#123](https://github.com/IgnacioBarEsp/maca-cotizador/issues/123). **Closes**, al aprobar el piloto según la [propuesta](proposal.md): [#56](https://github.com/IgnacioBarEsp/maca-cotizador/issues/56), [#57](https://github.com/IgnacioBarEsp/maca-cotizador/issues/57), [#58](https://github.com/IgnacioBarEsp/maca-cotizador/issues/58), [#59](https://github.com/IgnacioBarEsp/maca-cotizador/issues/59) y [#93](https://github.com/IgnacioBarEsp/maca-cotizador/issues/93). **Advances:** [#54](https://github.com/IgnacioBarEsp/maca-cotizador/issues/54), [#55](https://github.com/IgnacioBarEsp/maca-cotizador/issues/55), [#60](https://github.com/IgnacioBarEsp/maca-cotizador/issues/60), [#91](https://github.com/IgnacioBarEsp/maca-cotizador/issues/91), [#94](https://github.com/IgnacioBarEsp/maca-cotizador/issues/94), [#95](https://github.com/IgnacioBarEsp/maca-cotizador/issues/95) y [#96](https://github.com/IgnacioBarEsp/maca-cotizador/issues/96).

Cada tarea se marca solo cuando su evidencia existe. El primer entregable es un piloto verificable a más tardar el 8 de diciembre; ninguna capacidad se considera terminada por tener solo diseño o una compilación.

Orden de entrega corregido por M7: primero se valida el mínimo de piloto con dos dispositivos; los extras se liberan después solo con aprobación y fecha registrada en la sesión del 2–3 de diciembre. Esto no cancela las promesas de D-024/D-043.

## 0. Preparación

- [x] 0.1 Verificar la Historia Original, la Enriquecida y el bloque `project-os-readiness:pre-propose` en [#123](https://github.com/IgnacioBarEsp/maca-cotizador/issues/123), que figura en [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
  - **Evidencia:** `sdd:ready:propose` registró 13 PASS y 0 FAIL en [E-017](../../../../docs/residencia/evidence/E-017-build-orders.md#alcance-comprobado). Los issues de alcance siguen como referencias del piloto.

La confirmación de MACA (0.2) se registra como excepción manual en [readiness.json](readiness.json) y en [#35](https://github.com/IgnacioBarEsp/maca-cotizador/issues/35#issuecomment-7265187281).

- [x] 0.3 Fijar `expo-notifications` `57.0.21` (MIT) y generar el APK preview con avisos locales.
  - **Evidencia:** versión exacta con `npm ls`, TypeScript en verde, Release v0.3.1 instalada en S21 y firma y alineación de 16 KB verificadas. [E-017](../../../../docs/residencia/evidence/E-017-build-orders.md#galaxy-s21--release-v031).

## 1. Corte 1 — Diccionario, Worker, conversión a pedido, mostrador y folio (#56, #58, #93 base)

- [x] 1.1 Crear el módulo compartido `product/shared/src/domain/order.ts` con:
  - los 7 estados de `10-data-model.md` §5 (`pendiente_anticipo`, `confirmado`, `en_produccion`, `listo`, `en_camino`, `entregado`, `cancelado`), transiciones permitidas y correcciones hacia atrás con motivo;
  - etiquetas contextuales de `listo` («Listo para recoger» y «Listo, falta enviarlo»);
  - cálculo derivado de saldo (`totalCents - sum(payments)`) y orden de agenda por fecha/turno;
  - saldo derivado con pagos concurrentes y sobrepago; normalización post-piloto de insumos con `Rational` y `unitsPerPackage` congelado;
  - el módulo deja las seis reglas editables/evaluadores fuera del gate de piloto, hasta aprobación expresa del alcance posterior.
  - **Evidencia:** pruebas unitarias de estados, saldo positivo/cero/negativo, unidades compatibles/incompatibles y aritmética racional (PASS).
- [x] 1.2 Agregar `order` y `payment` al diccionario compartido (`product/shared/src/domain/dictionary.ts`):
  - reglas de campo y de registro completo (`totalCents === itemsCents + shippingCents`, requisitos de `envio` con excepción `anonymizedAt`, campos duros de `entregado` y `cancelado`, motivo obligatorio en retrocesos de `stateHistory`);
  - campos inmutables (`quoteId`, `folio`, `origin`, `createdBy`, `createdAt`) y campos solo de servidor (`folioReview`, `anonymizedAt`);
  - validación de `payment` (importe positivo seguro salvo reversa exacta negativa del pago positivo original en el mismo pedido, `method`, `effectiveDate`, `reverses`).
  - **Evidencia:** pruebas positivas y negativas del diccionario en `product/shared` en verde.
- [x] 1.3 Actualizar `product/server/src/sync.ts` (Worker antes que app, sin migración D1 nueva):
  - adoptar los 7 estados de `order.ts` y validar transiciones y retrocesos contra `stateHistory`;
  - convertir cotización y pedido como una intención lógica durable e idempotente; en el Worker usar un `D1.batch()` único para validar/aceptar la cotización cuando proceda, marcar `applied_ops`, guardar pedido, `order_quote`, `folios`, contador, auditoría y log. Eliminar la posibilidad de confirmar solo un prefijo;
  - derivar/cotejar receta, cliente, ramo/modelo/tamaño, imágenes internas y precio congelado de la cotización aceptada. La ruta plataforma queda detrás de la aprobación de alcance;
  - reusar `createOrder`/`formatFolio`; asignar `folioReview` booleano, distinguir folios `L0` de práctica y no reenviarlos al vincular;
  - aceptar `origin: 'plataforma'` solo cuando el alcance posterior lo apruebe; exigir cotización aceptada para `propio`/`mostrador`;
  - condicionar dentro del mismo batch la inserción de un pago a que su pedido siga activo, con guarda que haga abortar el lote; conservar reversa única en `payment_reversal`;
  - retener `order_quote` ante baja lógica para impedir una segunda conversión de la misma cotización;
  - exigir `createdBy === device.uid` en `create` de `order` y `append` de `payment`;
  - actualizar las fábricas de pruebas del servidor y el simulador de convergencia de 12 semillas.
  - **Evidencia:** suite `workerd` verifica atomicidad de conversión y reintento idempotente; fallo inyectado no deja prefijo ni filas en `applied_ops`, `records`, `order_quote` o `folios`; prueba concurrente pago/baja cubre ambas órdenes y reversa. Cubrir snapshot discrepante, reserva tras baja, sufijo booleano, autoría e historial. Simulador de 12 semillas PASS y máximo 12 sentencias D1 por intento.
- [x] 1.4 Extender el repositorio y la transacción local para conversión durable:
  - reutilizar `SyncEngine.createOrder` y `formatFolio`, manteniendo folio, high-water y outbox en una transacción local; `L0-NNNN` queda marcado como práctica y no se sincroniza;
  - capturar todos los datos antes de «Guardar venta»; comprometer cotización mostrador aceptada, pedido, folio y una única operación idempotente en un commit local;
  - en interrupción dejar «Pendiente de sincronizar», recuperar al reabrir y reintentar con el mismo ID;
  - conflicto `order_exists`: presentar «Ver pedido» con folio canónico, agenda, instrucciones y revisión manual de pagos, sin relink automático.
  - **Evidencia:** pruebas de transacción local interrumpida antes/después del commit, respuesta parcial, reinicio y reintento demuestran cero duplicados y recuperación visible; `CA-PED-01`–`03` PASS.
- [x] 1.5 Construir la interfaz del Corte 1:
  - puente en `QuoteShareScreen` («Convertir en pedido» / «Ver pedido <folio>») y botón «Venta en tienda»;
  - asistente «Convertir en pedido» en 3 pasos (`P2`: entrega/turno/envío, receptor/tarjeta y anticipo/folio);
  - barra de cuatro pestañas en `Root.tsx`: `Cotizar`, `Pedidos`, `Catálogo`, `Más`; `Pedidos` reemplaza `Cotizaciones`, con lista inicial, variante `danger` en `Tag` y altura mínima ≥ 48 px en campos numéricos (cerrando los dos menores de `E-015`).
  - **Evidencia:** capturas a 360 × 800 px del puente, los pasos y `Pedidos` comparadas con dirección B/prototipo; abrir `docs/residencia/ux/07-contrato-visual.md` antes de construir. Extender `designContract.test.ts` para asistente, agenda, pagos y comprobante; auditoría DOM ≥ 48 px y cero errores de consola en Edge, con contraste S21 en `E-017`.
  - **Verificación física:** instalación, cuatro pestañas, tres pasos y folio en el [Galaxy S21](../../../../docs/residencia/evidence/E-017-build-orders.md#galaxy-s21--release-v030).

## 2. Corte 2 — Seguimiento de estados, entrega, cancelación, pagos y comprobante (#57, #59, #93 cierre)

- [x] 2.1 Construir el detalle del pedido (`P4`) con línea de tiempo, aviso no bloqueante de `folioReview`, botón primario único, «Volver a un estado anterior» con motivo y una entrada concordante en cada transición de `stateHistory`; actor autenticado y captura UTC.
  - **Evidencia:** recorrido automatizado cubriendo transiciones, etiqueta dual de `listo`, autoría y retroceso; prueba rechaza actor falsificado e historial previo perdido (`CA-PED-05`).
- [x] 2.2 Construir las hojas de entrega (`D-028`) y cancelación (`D-027`) (`P6`):
  - «Marcar entregado» con `deliveredAt` efectivo, `deliveryCapturedAt`/`deliveryCapturedBy` de captura autenticada, `receiverName` y `receiverRelation` en envío (o `receiverName` si `pickupByOther`), sin fotos ni firmas;
  - «Cancelar pedido» con `cancelledAt`, `cancelOutcome` (`credito`, `reembolso`, `ninguno`) y nota.
  - **Evidencia:** pruebas de campos/autoría por modalidad, ausencia de fotos/firmas, captura offline tardía, reloj 6 h adelantado y medianoche de Ciudad de México (`CA-PED-05`, `CA-CAL-07`).
- [x] 2.3 Construir «Anotar pago», historial de pagos y anulaciones por reversa (`P5`), además de mostrar los pedidos del cliente dentro de su ficha en `ClientsScreen` (`#91`):
  - atajos «Anticipo sugerido» y «Liquidar restante», 4 formas de pago, `effectiveDate`, autoría («Lo anotaste tú» / «Lo anotó tu socia») y «Anular pago» de un solo uso (`payment_reversal`);
  - «Liquidar restante» solo con saldo positivo; sobrepago se conserva y se muestra como «Pagado de más»; segunda reversa informa «Ya se anuló este pago»;
  - pago rechazado porque ganó la baja queda persistido para revisión humana, no afecta saldo y reaparece tras reiniciar; reconciliar requiere confirmar que no se anotó previamente.
  - **Evidencia:** `CA-PED-06`–`08`, dos órdenes de carrera, doble reversa, sobrepago, saldo cero y restauración de cola de rechazados tras cierre/reapertura; ficha de cliente.
- [x] 2.4 Construir `OrderReceiptScreen` y `product/app/src/order/receipt.ts` (`P7`):
  - tarjeta dirección B y texto WhatsApp con folio, estado, entrega, total, pagado y saldo/«Liquidado ✓»;
  - una proyección pública allowlist única para texto, tarjeta, vista previa y PNG; excluir teléfono, receptor, domicilio completo, referencias de entrega y tarjeta personal;
  - foto apagada por defecto, solo con consentimiento vigente; la vista previa muestra exactamente la salida de todos los formatos (`CA-NOT-04`) y permite reenvío después de cambio de estado (`CA-NOT-05`).
  - **Evidencia:** centinelas en texto, árbol de la tarjeta, vista previa y contenido/PNG real en Edge y S21; ningún costo, margen, receta, motivo, dato excluido o imagen sin consentimiento aparece.
  - **Edge v0.3.1:** el botón único entregó un PNG real y el texto público juntos al receptor de prueba de Web Share. [E-017](../../../../docs/residencia/evidence/E-017-build-orders.md#repetición-con-v031--29-de-noviembre-de-2026).
  - **Galaxy S21 v0.3.1:** el compositor de WhatsApp mostró la imagen del comprobante y el pie público del pedido ficticio. Se canceló antes de enviar. [E-017](../../../../docs/residencia/evidence/E-017-build-orders.md#galaxy-s21--release-v031).

- [x] 2.5 Actualizar el puente de `QuoteShareScreen` y la prueba de Cotizaciones:
  - conservar la confirmación explícita de «Ya aceptó»/«No le interesó» y dejar la cotización intacta al cancelar;
  - al crear otra versión refrescar los snapshots de líneas/referencias con el catálogo actual, conservando el precio final negociado y su motivo;
  - tras conversión/conflicto mostrar «Convertir en pedido» o «Ver pedido» con folio canónico.
  - **Evidencia:** test de confirmación cancelada, copia de precio/motivo negociados, líneas actualizadas, conversión offline y conflicto a pedido ganador (`M8`, `CA-PED-01`, `CA-PED-03`).

- [x] 2.6 Llevar el historial a `Cotizar` mediante «Tus cotizaciones» y rediseñarlo según `docs/residencia/ux/07-contrato-visual.md`:
  - mantener debajo de los tres caminos «Borradores» y «Por responder»; «Tus cotizaciones» abre el historial con búsqueda y filtros por estado;
  - usar tarjetas de papel con foto del ramo, nombre en serif, precio protagonista en crema-dorado y estado; presentar los filtros en un control segmentado o menú, nunca en siete píldoras;
  - en una cotización aceptada ya convertida, mostrar «Ver pedido» con su folio; conservar «Convertir en pedido» si aún no se ha convertido;
  - ampliar `designContract.test.ts` para comprobar las tarjetas, filtros, CTA y navegación de cuatro pestañas.
  - **Evidencia:** capturas del historial en Galaxy S21 comparadas con el contrato visual y guardadas en `E-017`; prueba de contrato ampliada en verde, incluyendo el caso de que siete píldoras o una tarjeta genérica fallen.

## 3. Corte 3 — Agenda piloto (#60)

- [x] 3.1 Pilotear la agenda `Hoy | Mañana` con búsqueda por folio/base/sufijo, cliente o ramo; mostrar por separado último pull exitoso y hora de captura local. Definir semana lunes–domingo en `America/Mexico_City`, ordenar por fecha/turno/hora y ofrecer historial searchable de cancelados fuera del total activo.
  - **Evidencia:** pruebas de cambio de zona/medianoche, límites de semana, orden, estado de sincronización vs captura y búsqueda de cancelados. La agenda piloto renderizada comprueba colonia, recolección, saldo y búsqueda por folio o sufijo. `CA-SEG-01` completo y el cierre de #60 esperan la evidencia de alcance ampliado.

## 4. Corte 4 — Avisos locales del piloto (#96)

- [x] 4.3a Programar avisos locales genéricos por conteo y turno, recalcular tras sincronizar y al volver al frente, y cancelar al salir o revocar permiso. El límite es menor de 64 y el payload no lleva datos personales.
  - **Evidencia:** suites nativas de payload, recálculo, reinicio y salida/revocación. El S21 programó la alarma del 30 de noviembre a las 12:00 y se desactivaron los avisos al terminar. [E-017](../../../../docs/residencia/evidence/E-017-build-orders.md#galaxy-s21--release-v031).

La entrega en pantalla bloqueada (4.3b) se conserva como excepción manual de comprobación física en [readiness.json](readiness.json). El resumen diario y la paridad web esperan aprobación en #96.
- [x] 4.4 Extender `vocabulary.test.ts` a pedidos/avisos y `designContract.test.ts` a asistente, agenda, pagos y comprobante; capturar esas vistas junto a dirección B/contrato visual en S21.
  - **Evidencia:** `vocabulary.test.ts` en verde (incluyendo su caso negativo).
  - **Verificación física:** asistente, agenda, anillo y comprobante comparados con Edge en [E-017](../../../../docs/residencia/evidence/E-017-build-orders.md#galaxy-s21--release-v030).
  - **Repetición en Edge v0.3.1:** 21 vistas comparadas a 360 × 800. Pasaron el foco dorado y la lectura del inicio del texto largo tras pulsar Tab. [Auditoría DOM](../../../../docs/residencia/evidence/E-017/edge-v031/auditoria-dom-cierre.json).

## 5. Entorno QA, Galaxy S21 y documentación

- [x] 5.1 Verificar el despliegue y la restauración de QA y medir lotes mixtos, contención, fallos parciales, CPU y presupuesto D1 localmente.
  - **Evidencia:** QA restauró la versión anterior el 29 de noviembre. Workerd local alternó los dos artefactos con la misma base ficticia y comprobó los invariantes. El push mixto usó 29 sentencias en tres rondas, con un máximo de 12 por intento en la suite y el tiempo de CPU registrado a la resolución disponible. [E-017](../../../../docs/residencia/evidence/E-017-build-orders.md#validaciones-del-cierre).
- [x] 5.2 Verificar publicación, firma y alineación de 16 KB del APK `preview` y probar la versión v0.3.1 en Galaxy S21 y navegador QA.
  - **Evidencia:** conversión y mostrador en modo avión, folios canónicos confirmados en S21 y Edge QA, comprobante en el compositor de WhatsApp sin envío y `gfxinfo` de agenda y detalle. [E-017](../../../../docs/residencia/evidence/E-017-build-orders.md#galaxy-s21--release-v031).
  - La entrega en bloqueo (4.3b), la vuelta web → S21 y TalkBack y movimiento completo (`D-047`, 10× e interrupción) conservan su verificación pendiente de piloto.
- [x] 5.3 Redactar `docs/residencia/evidence/E-017-build-orders.md` (capturas lado a lado, licencias, seguridad, pruebas), actualizar `04-history.md`, `05-backlog-and-hours.md`, `03-decisions.md` (si aplica) y revisar las seis guías en `residency-state-review.json`.
  - **Evidencia:** `npm run residency:state:check` PASS.

## 6. Calidad y cierre

- [x] 6.1 Ejecutar revisión adversarial independiente de diccionario, Worker, concurrencia, privacidad, experiencia de la florista y movimiento. Corregir los *Blockers* y *Majors* y volver a comprobar las correcciones (`D-043`).
  - **Evidencia:** [informe y correcciones](../../../../docs/residencia/evidence/E-017-revision-adversarial.md) con 0 *Blockers* y 0 *Majors* abiertos de implementación.
- [x] 6.2 Ejecutar las validaciones (`shared`, `server`, `app`, `tsc`, exportación web, `openspec:validate`, `project-os:check`, `debt:check`, barrido de secretos y datos privados) y ejecutar el gate de archivo.
  - **Evidencia:** [resultados y bloqueos del gate](../../../../docs/residencia/evidence/E-017-build-orders.md#validaciones-del-cierre).

## Cierre del repositorio

Fuera de la lista de tareas:
- archivar `build-orders` y redactar el `Purpose` de la nueva spec `product-orders`;
- commits por rutas explícitas;
- al aprobar el piloto, usar el [borrador de PR](pr-body.md) con los cierres y avances de la propuesta;
- verificación de los tres jobs de `product.yml` en verde antes de fusionar a `main` (`D-043`).
