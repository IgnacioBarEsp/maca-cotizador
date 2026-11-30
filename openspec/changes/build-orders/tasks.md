Issue de origen [#123](https://github.com/IgnacioBarEsp/maca-cotizador/issues/123). **Closes**, al aprobar el piloto según la [propuesta](proposal.md): [#56](https://github.com/IgnacioBarEsp/maca-cotizador/issues/56), [#57](https://github.com/IgnacioBarEsp/maca-cotizador/issues/57), [#58](https://github.com/IgnacioBarEsp/maca-cotizador/issues/58), [#59](https://github.com/IgnacioBarEsp/maca-cotizador/issues/59) y [#93](https://github.com/IgnacioBarEsp/maca-cotizador/issues/93). **Advances:** [#54](https://github.com/IgnacioBarEsp/maca-cotizador/issues/54), [#55](https://github.com/IgnacioBarEsp/maca-cotizador/issues/55), [#60](https://github.com/IgnacioBarEsp/maca-cotizador/issues/60), [#91](https://github.com/IgnacioBarEsp/maca-cotizador/issues/91), [#94](https://github.com/IgnacioBarEsp/maca-cotizador/issues/94), [#95](https://github.com/IgnacioBarEsp/maca-cotizador/issues/95) y [#96](https://github.com/IgnacioBarEsp/maca-cotizador/issues/96).

Cada tarea se marca solo cuando su evidencia existe. El primer entregable es un piloto verificable a más tardar el 8 de diciembre; ninguna capacidad se considera terminada por tener solo diseño o una compilación.

Orden de entrega corregido por M7: primero se valida el mínimo de piloto con dos dispositivos; los extras se liberan después solo con aprobación y fecha registrada en la sesión del 2–3 de diciembre. Esto no cancela las promesas de D-024/D-043.

## 0. Preparación

- [ ] 0.1 Crear el issue del change a partir de `issue-pedidos.md` con Historia Original, Enriquecida y el bloque `project-os-readiness:pre-propose` (`change: build-orders`, `dependencies: [112]`, superficies `documentation`, `ui`, `auth-security`, `backend-api`, `data-migration-sync` e `infra-deploy`). Agregarlo al Project y comentar alcance en #55–#60, #91, #93–#96 y #54.
  - **Evidencia:** salida de `npm run sdd:ready:propose -- --issue <n>` con 0 `FAIL`.
- [ ] 0.2 Confirmar con MACA mediante el formulario y la videollamada de [D-049](../../../docs/residencia/03-decisions.md#confirmación-a-distancia-28-de-noviembre-de-2026) (#35, #37) la matriz de correcciones terminales Q1, los avisos y permisos por teléfono Q2, la identidad y unicidad de `originRef` Q3, horarios de entrega y corte de cambios, etiquetas de estados, detalle de domicilio en el comprobante de sorpresa, horario del resumen diario, plazos de retención, iOS nativo o web, tablet personal o compartida y alcance post-piloto. Ignacio registra aprobación, responsable y fecha en la sesión del 2–3 de diciembre.
  - **Evidencia:** actualización en `03-decisions.md` y `seed.ts` (o nota de confirmación sin cambios).
- [ ] 0.3 Si los avisos nativos entran al piloto, instalar y fijar `expo-notifications` `57.0.21` (MIT) y generar el APK preview en el primer corte; no dejar la compilación nativa hasta el final.
  - **Evidencia:** versión exacta, `npm ls` sin conflictos, `tsc` limpio, APK preview instalado, alineación de 16 KB PASS y prueba física en dos dispositivos/Galaxy S21 registrada en `E-017`.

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
  - **Verificación física:** instalación, cuatro pestañas, tres pasos y folio en el [Galaxy S21](../../../docs/residencia/evidence/E-017-build-orders.md#galaxy-s21--release-v030).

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
  - **Edge v0.3.1:** el botón único entregó un PNG real y el texto público juntos al receptor de prueba de Web Share. [E-017](../../../docs/residencia/evidence/E-017-build-orders.md#repetición-con-v031--29-de-noviembre-de-2026).
  - **Galaxy S21 v0.3.1:** el compositor de WhatsApp mostró la imagen del comprobante y el pie público del pedido ficticio. Se canceló antes de enviar. [E-017](../../../docs/residencia/evidence/E-017-build-orders.md#galaxy-s21--release-v031).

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

## 3. Corte 3 — Agenda, flores e insumos por comprar y pedidos de plataforma (#60, #94)

- [x] 3.1 Pilotear la agenda `Hoy | Mañana` con búsqueda por folio/base/sufijo, cliente o ramo; mostrar por separado último pull exitoso y hora de captura local. Definir semana lunes–domingo en `America/Mexico_City`, ordenar por fecha/turno/hora y ofrecer historial searchable de cancelados fuera del total activo.
  - **Evidencia:** pruebas de cambio de zona/medianoche, límites de semana, orden, estado de sincronización vs captura y búsqueda de cancelados. La agenda piloto renderizada comprueba colonia, recolección, saldo y búsqueda por folio o sufijo. `CA-SEG-01` completo y el cierre de #60 esperan la evidencia de alcance ampliado.
- [ ] 3.2 (Post-piloto, aprobar alcance antes de iniciar) Construir «Flores e insumos por comprar»: agrupar solo unidades de receta compatibles, convertir `unidad`/`paquete` por aritmética racional usando snapshot `unitsPerPackage`, destacar incompatibles; excluir `ajuste` y cancelados.
  - **Evidencia:** cantidades unidad+paquete, cambio posterior del tamaño de paquete sin alterar snapshots, plataforma si está aprobada, ajustes/cancelados excluidos; sin palabra prohibida «materiales» (`CA-SEG-02`).
- [ ] 3.3 (Post-piloto, aprobación/identidad antes de guardar) Construir «Pedido de plataforma» solo después de decidir unicidad de `originRef`; por defecto opcional, aviso de posible duplicado y edición/revisión antes de guardar.
  - **Evidencia:** `CA-PED-04`, ausencia de unicidad impuesta, aviso duplicado revisable; ruta directa sin `quoteId` solo si el alcance está aprobado.

## 4. Corte 4 — Reglas configurables con avisos y avisos locales/web (#95, #96)

- [ ] 4.1 (Post-piloto, aprobación registrada) Construir «Mis reglas de entrega y pagos» en `Más`; `setting/global` es la autoridad única del anticipo. Precedencia: fecha especial > cierre por fecha/día > zona/turno ordinarios; un cambio posterior al corte aplica al siguiente turno elegible.
  - **Evidencia:** prueba de guardado/sync, precedencia, corte de turno y única fuente del anticipo; shipping sugerido/corregido a mano (`CA-SEG-05`, `CA-PED-10`) y captura en 360 px.
- [ ] 4.2 (Post-piloto, aprobación registrada) Conectar las seis reglas no bloqueantes. En el piloto conservar únicamente el aviso/motivo necesario al continuar sin anticipo; mostrar CTA por etiquetas de Ignacio y «En camino» solo para envíos.
  - **Evidencia:** pruebas cubriendo los 6 avisos con motivo obligatorio y registro en `ruleOverrides` (`CA-SEG-05`, `CA-CAL-07`).
- [ ] 4.3 Pilotear avisos locales genéricos, recalculados tras sincronización y al volver al frente; avisos siempre usan conteos/turnos. El resumen diario y la paridad de avisos web quedan post-piloto hasta aprobación:
  - límite menor de 64; cero PII en payload persistido/oculto; cancelar al cerrar sesión o revocar permiso;
  - **Evidencia:** pruebas de payload, recálculo, reinicio, salida/revocación y permiso denegado; prueba física en S21/dos dispositivos.
  - **Avance físico:** el S21 programó la alarma del siguiente turno y se desactivaron los avisos al terminar. Falta observar el aviso entregado en la pantalla bloqueada. [E-017](../../../docs/residencia/evidence/E-017-build-orders.md#galaxy-s21--release-v031).
- [x] 4.4 Extender `vocabulary.test.ts` a pedidos/avisos y `designContract.test.ts` a asistente, agenda, pagos y comprobante; capturar esas vistas junto a dirección B/contrato visual en S21.
  - **Evidencia:** `vocabulary.test.ts` en verde (incluyendo su caso negativo).
  - **Verificación física:** asistente, agenda, anillo y comprobante comparados con Edge en [E-017](../../../docs/residencia/evidence/E-017-build-orders.md#galaxy-s21--release-v030).
  - **Repetición en Edge v0.3.1:** 21 vistas comparadas a 360 × 800. Se registró el contorno negro de foco y el recorte del inicio de textos largos. [Auditoría DOM](../../../docs/residencia/evidence/E-017/edge-v031/auditoria-dom.json).

## 5. Entorno QA, Galaxy S21 y documentación

- [ ] 5.1 Desplegar el Worker actualizado en QA antes que el cliente; medir lotes mixtos, contención, fallos parciales, CPU y máximo 12 sentencias por intento. Ensayar rollback real a versión previa con pedidos ya sincronizados.
  - **Evidencia:** trazas/mediciones y consulta de invariantes antes/después del rollback en `E-017`; borrar QA no cuenta como rollback.
- [ ] 5.2 Construir APK `preview`, verificar alineación de 16 KB (`check-16kb-alignment.mjs`) y probar en Galaxy S21 + navegador QA:
  - flujo completo sin conexión (convertir cotización, anotar pago, cambiar estado) y sincronización bidireccional (~12 s, `CA-CAL-01`, `CA-CAL-02`);
  - compartir comprobante real por WhatsApp sin costos;
  - avisos locales genéricos en S21 sin datos personales; resumen diario solo si queda aprobado y entra en su corte.
  - TalkBack completo y revisión de movimiento `D-047` (10× escala e interrupción).
  - **Evidencia:** capturas S21, medición de latencias, salida 16 KB PASS y hallazgos de TalkBack en `E-017`, sin datos reales de MACA.
  - **Avance v0.3.1:** conversión y mostrador en modo avión, folios canónicos confirmados en S21 y Edge QA, compositor de WhatsApp sin envío y `gfxinfo` de agenda y detalle. Falta la entrega en bloqueo, el flujo bidireccional y la revisión completa de TalkBack y movimiento. [E-017](../../../docs/residencia/evidence/E-017-build-orders.md#galaxy-s21--release-v031).
- [x] 5.3 Redactar `docs/residencia/evidence/E-017-build-orders.md` (capturas lado a lado, licencias, seguridad, pruebas), actualizar `04-history.md`, `05-backlog-and-hours.md`, `03-decisions.md` (si aplica) y revisar las seis guías en `residency-state-review.json`.
  - **Evidencia:** `npm run residency:state:check` PASS.

## 6. Calidad y cierre

- [ ] 6.1 Ejecutar revisión adversarial independiente (técnica de diccionario/Worker/concurrencia/privacidad + mirada de florista y heurísticas de Nielsen + revisión de movimiento); corregir todos los *Blockers* y *Majors* y re-verificar únicamente esas correcciones (`D-043`).
  - **Evidencia:** tabla de hallazgos y re-verificación con 0 *Blockers* y 0 *Majors* en `E-017`.
- [ ] 6.2 Ejecutar todas las validaciones (`shared`, `server`, `app`, `tsc`, exportación web, `openspec:validate`, `project-os:check`, `debt:check`, barrido de secretos y datos privados) y pasar el gate de archivo.
  - **Evidencia:** salida de `npm run sdd:ready:archive -- --change build-orders --run-local` sin `FAIL`.

## Cierre del repositorio

Fuera de la lista de tareas:
- archivar `build-orders` y redactar el `Purpose` de la nueva spec `product-orders`;
- commits por rutas explícitas;
- al aprobar el piloto, usar el [borrador de PR](pr-body.md) con los cierres y avances de la propuesta;
- verificación de los tres jobs de `product.yml` en verde antes de fusionar a `main` (`D-043`).
