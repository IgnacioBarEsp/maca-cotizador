Originating issue: `#<issue-build-orders>` (borrador en `issue-pedidos.md`), que cierra [#55](https://github.com/IgnacioBarEsp/maca-cotizador/issues/55), [#56](https://github.com/IgnacioBarEsp/maca-cotizador/issues/56), [#57](https://github.com/IgnacioBarEsp/maca-cotizador/issues/57), [#58](https://github.com/IgnacioBarEsp/maca-cotizador/issues/58), [#59](https://github.com/IgnacioBarEsp/maca-cotizador/issues/59), [#60](https://github.com/IgnacioBarEsp/maca-cotizador/issues/60), [#93](https://github.com/IgnacioBarEsp/maca-cotizador/issues/93), [#94](https://github.com/IgnacioBarEsp/maca-cotizador/issues/94), [#95](https://github.com/IgnacioBarEsp/maca-cotizador/issues/95) y [#96](https://github.com/IgnacioBarEsp/maca-cotizador/issues/96), y avanza [#54](https://github.com/IgnacioBarEsp/maca-cotizador/issues/54) y [#91](https://github.com/IgnacioBarEsp/maca-cotizador/issues/91).

Cada tarea se marca solo cuando su evidencia existe.

Las tareas siguen los 4 cortes verticales definidos en `exploracion-pedidos.md` (del 3 al 10 de diciembre, D-043): cada corte deja la app compilable, probada y usable por sí misma antes de pasar al siguiente.

## 0. Preparación

- [ ] 0.1 Crear el issue del change a partir de `issue-pedidos.md` con Historia Original, Enriquecida y el bloque `project-os-readiness:pre-propose` (`change: build-orders`, `dependencies: [112]`, superficies `documentation`, `ui`, `auth-security`, `backend-api`, `data-migration-sync` e `infra-deploy`). Agregarlo al Project y comentar alcance en #55–#60, #91, #93–#96 y #54.
  - **Evidencia:** salida de `npm run sdd:ready:propose -- --issue <n>` con 0 `FAIL`.
- [ ] 0.2 Incorporar los acuerdos confirmados por MACA en la sesión del 2 o 3 de diciembre (#35, #37) si modifican algún supuesto precargado (horario Turno 1, corte 20:00, nombres de los 7 estados, detalle de domicilio en comprobante o cuenta Apple/tablet).
  - **Evidencia:** actualización en `03-decisions.md` y `seed.ts` (o nota de confirmación sin cambios).
- [ ] 0.3 Instalar y fijar `expo-notifications` `57.0.21` (MIT) con `npx expo install` para sacar la compilación nativa del APK de la ruta crítica.
  - **Evidencia:** `product/app/package.json` y `package-lock.json` con versión exacta, `npm ls` sin conflictos y `tsc` limpio.

## 1. Corte 1 — Diccionario, Worker, conversión a pedido, mostrador y folio (#56, #58, #93 base)

- [ ] 1.1 Crear el módulo compartido `product/shared/src/domain/order.ts` con:
  - los 7 estados de `10-data-model.md` §5 (`pendiente_anticipo`, `confirmado`, `en_produccion`, `listo`, `en_camino`, `entregado`, `cancelado`), transiciones permitidas y correcciones hacia atrás con motivo;
  - etiquetas contextuales de `listo` («Listo para recoger» y «Listo, falta enviarlo»);
  - cálculo derivado de saldo (`totalCents - sum(payments)`), agenda por fecha/turno y suma de «Flores e insumos por comprar» (excluyendo `ajuste`);
  - evaluadores puros de las 6 reglas operativas de D-018 (`anticipo`, `anticipacion`, `turno`, `cambio_turno`, `liquidacion_envio`, `ventana_cancelacion`).
  - **Evidencia:** pruebas unitarias en `product/shared` cubriendo estados, saldo, agregación y las 6 reglas (PASS).
- [ ] 1.2 Agregar `order` y `payment` al diccionario compartido (`product/shared/src/domain/dictionary.ts`):
  - reglas de campo y de registro completo (`totalCents === itemsCents + shippingCents`, requisitos de `envio` con excepción `anonymizedAt`, campos duros de `entregado` y `cancelado`, motivo obligatorio en retrocesos de `stateHistory`);
  - campos inmutables (`quoteId`, `folio`, `origin`, `createdBy`, `createdAt`) y campos solo de servidor (`folioReview`, `anonymizedAt`);
  - validación de `payment` (importe entero distinto de cero, `method`, `effectiveDate`, `reverses`).
  - **Evidencia:** pruebas positivas y negativas del diccionario en `product/shared` en verde.
- [ ] 1.3 Actualizar `product/server/src/sync.ts` (orden de despliegue: Worker antes que app, sin migración D1 nueva):
  - adoptar los 7 estados de `order.ts` y validar transiciones y retrocesos contra `stateHistory`;
  - en `prepareOrder`, aceptar `origin: 'plataforma'` con `quoteId` nulo/ausente (sin escribir en `order_quote`), exigir `quote.status === 'aceptada'` para `propio` y `mostrador`, y guardar booleano `folioReview: true` (en lugar de `1`);
  - exigir `createdBy === device.uid` en `create` de `order` y `append` de `payment`;
  - actualizar las fábricas de pruebas del servidor y el simulador de convergencia de 12 semillas.
  - **Evidencia:** suite completa de `product/server` en `workerd` (incluyendo pruebas de `order_quote`, `folioReview`, plataforma, retroceso sin motivo y doble reversa) y simulador de 12 semillas en verde sin superar las 12 sentencias de D1 por intento.
- [ ] 1.4 Crear el repositorio de pedidos y folios en `product/app/src/order/` (`repository.ts`, `folio.ts`):
  - asignación de folio offline `D<code>-NNNN` desde `folioHighWater` persistido en el almacén local (y respaldo `L0-NNNN` en modo local sin cuenta);
  - conversión desde cotización aceptada (sin recaptura, copiando `imageKeys`), flujo de mostrador en 1 paso (`entry: 'mostrador'` -> `aceptada` -> `order`, cliente opcional), y manejo limpio de conflicto `order_exists` (`CA-PED-01`).
  - **Evidencia:** pruebas de integración de `CA-PED-01`, `CA-PED-02` y `CA-PED-03` en `product/app` en verde.
- [ ] 1.5 Construir la interfaz del Corte 1:
  - puente en `QuoteShareScreen` («Convertir en pedido» / «Ver pedido <folio>») y botón «Venta en tienda»;
  - asistente «Convertir en pedido» en 3 pasos (`P2`: entrega/turno/envío, receptor/tarjeta y anticipo/folio);
  - 5.ª pestaña `Pedidos` en `Root.tsx` con lista inicial, variante `danger` en `Tag` y altura mínima ≥ 48 px en campos numéricos (cerrando los dos menores de `E-015`).
  - **Evidencia:** capturas a 360 × 800 px del puente, los 3 pasos y la pestaña `Pedidos` comparadas con la dirección B y el prototipo, con 0 errores de consola en Edge y auditoría DOM ≥ 48 px.

## 2. Corte 2 — Seguimiento de estados, entrega, cancelación, pagos y comprobante (#57, #59, #93 cierre)

- [ ] 2.1 Construir el detalle del pedido (`P4`) con línea de tiempo, aviso no bloqueante de `folioReview`, botón primario único de siguiente estado, «Volver a un estado anterior» con motivo obligatorio, receta para producción y fotos de referencia internas.
  - **Evidencia:** recorrido automatizado en navegador cubriendo transiciones completas, etiqueta dual de `listo` y retroceso con motivo (`CA-PED-05`).
- [ ] 2.2 Construir las hojas de entrega (`D-028`) y cancelación (`D-027`) (`P6`):
  - «Marcar entregado» con `deliveredAt`, `receiverName` y `receiverRelation` en envío (o `receiverName` si `pickupByOther` en recolección), sin fotos ni firmas;
  - «Cancelar pedido» con `cancelledAt`, `cancelOutcome` (`credito`, `reembolso`, `ninguno`) y nota.
  - **Evidencia:** pruebas en `order/repository.test.ts` y navegador verificando campos obligatorios según modalidad y ausencia de fotos/firmas (`CA-PED-05`).
- [ ] 2.3 Construir «Anotar pago», historial de pagos y anulaciones por reversa (`P5`), además de mostrar los pedidos del cliente dentro de su ficha en `ClientsScreen` (`#91`):
  - atajos «Anticipo sugerido» y «Liquidar restante», 4 formas de pago, `effectiveDate`, autoría («Lo anotaste tú» / «Lo anotó tu socia») y «Anular pago» de un solo uso (`payment_reversal`);
  - manejo visible si un pago llega para un pedido borrado en el otro teléfono (`CA-PED-08`).
  - **Evidencia:** pruebas de `CA-PED-06`, `CA-PED-07`, `CA-PED-08` y ficha de cliente con pedidos en `product/app` y `product/server`.
- [ ] 2.4 Construir `OrderReceiptScreen` y `product/app/src/order/receipt.ts` (`P7`):
  - tarjeta dirección B y texto WhatsApp con folio, estado, entrega, total, pagado y saldo/«Liquidado ✓»;
  - toggle «Incluir foto de referencia» apagado por defecto (`CA-NOT-04`) y reenvío tras cambio de estado (`CA-NOT-05`).
  - **Evidencia:** prueba automática con valores centinela demostrando 0 fugas de costos, márgenes, receta, motivos ni notas internas (`CA-NOT-04`), y PNG real generado en Edge y Galaxy S21.

## 3. Corte 3 — Agenda, flores e insumos por comprar y pedidos de plataforma (#60, #94)

- [ ] 3.1 Completar la agenda de `Pedidos` (`P3`): filtros `Hoy | Mañana | Semana | Todos`, tarjeta resumen del día con última actualización («Última actualización»), búsqueda por folio (incluyendo sufijos `-B`/`-C`, `CA-PED-09`), cliente o ramo, y `Fab` `+ Nuevo pedido`.
  - **Evidencia:** pruebas unitarias/repositorio de agenda y búsqueda por folio con sufijo + recorrido en Edge (`CA-SEG-01`, `CA-PED-09`).
- [ ] 3.2 Construir «Flores e insumos por comprar» (`P8`): agrupación por `KIND_GROUPS` (`Flores`, `Surtido y follaje`, `Insumos`, `Regalos y adicionales`), filtros `Hoy | Mañana | Semana`, suma exacta de `Confirmado`, `En producción` y `Listo` (incluyendo `plataforma`, excluyendo `ajuste`), desglose de folios por ítem y aviso de que no descuenta existencias.
  - **Evidencia:** prueba unitaria verificando inclusión de `plataforma` y exclusión de `cancelado` y `ajuste` (`CA-SEG-02`) + captura sin la palabra prohibida «materiales».
- [ ] 3.3 Construir «Pedido de plataforma» (`P9`): captura manual con número en plataforma (`originRef`), elección de ramo o armado libre con `Stepper`, fecha, turno, domicilio, tarjeta y monto, creando directo en `Confirmado` sin cotización ni anticipo.
  - **Evidencia:** prueba de integración `CA-PED-04` en app y Worker (`quoteId: null`) + verificación en agenda y en «Flores e insumos por comprar».

## 4. Corte 4 — Reglas configurables con avisos y avisos locales/web (#95, #96)

- [ ] 4.1 Construir «Mis reglas de entrega y pagos» (`P10`) en `Más`, editando los campos de `setting/global` (anticipo %, horas de anticipación, turnos y lunes, días sin entrega, fechas sin/con entrega, corte de turno 20:00, liquidar antes de enviar, ventana de cancelación y zonas con costo sugerido) y preferencia local de hora del resumen diario.
  - **Evidencia:** prueba de guardado y sincronización de `setting/global` y captura en 360 px (`CA-SEG-05`).
- [ ] 4.2 Conectar la evaluación no bloqueante de las 6 reglas operativas en `P2`, `P4` y `P6`: mostrar aviso cálido y motivos rápidos que guardan `{ rule, reason, at, by }` en `order.ruleOverrides` sin impedir guardar, cambiar turno, salir a envío o cancelar (`D-018`).
  - **Evidencia:** pruebas cubriendo los 6 avisos con motivo obligatorio y registro en `ruleOverrides` (`CA-SEG-05`, `CA-CAL-07`).
- [ ] 4.3 Implementar `product/app/src/platform/notifications.ts` (no-op web) y `notifications.native.ts` (`expo-notifications` `57.0.21`) más alertas dentro de la app en web (`#96`):
  - recálculo tras cada sincronización exitosa y al volver al frente;
  - límite seguro debajo de 64 avisos programados, texto estrictamente genérico sin nombres/teléfonos/domicilios (`CA-SEG-03`) y resumen diario (`CA-SEG-04`);
  - aviso amigable si los permisos o alarmas están apagados y tira de alertas en web.
  - **Evidencia:** pruebas en Node verificando payloads genéricos sin datos personales y recálculo al sincronizar + prueba física de avisos en Galaxy S21.
- [ ] 4.4 Extender `product/app/src/ui/vocabulary.test.ts` a `src/order/` y `src/platform/notifications*.ts`, verificando la guía de voz en todas las pantallas y avisos nuevos.
  - **Evidencia:** `vocabulary.test.ts` en verde (incluyendo su caso negativo).

## 5. Entorno QA, Galaxy S21 y documentación

- [ ] 5.1 Desplegar el Worker actualizado en el entorno QA antes que el cliente (`10-data-model.md` §8) y verificar `cpuTime` de `push`/`pull` de `order` y `payment` (≤ 10 ms) y ensayo de *rollback* a versión previa.
  - **Evidencia:** salida de `wrangler tail` ≤ 10 ms y sondeo de *rollback* en `E-017`.
- [ ] 5.2 Construir APK `preview`, verificar alineación de 16 KB (`check-16kb-alignment.mjs`) y probar en Galaxy S21 + navegador QA:
  - flujo completo sin conexión (convertir cotización, anotar pago, cambiar estado) y sincronización bidireccional (~12 s, `CA-CAL-01`, `CA-CAL-02`);
  - compartir comprobante real por WhatsApp sin costos;
  - avisos locales y resumen diario en S21 sin datos personales;
  - TalkBack completo y revisión de movimiento `D-047` (10× escala e interrupción).
  - **Evidencia:** capturas S21, medición de latencias, salida 16 KB PASS y hallazgos de TalkBack en `E-017`, sin datos reales de MACA.
- [ ] 5.3 Redactar `docs/residencia/evidence/E-017-build-orders.md` (capturas lado a lado, licencias, seguridad, pruebas), actualizar `04-history.md`, `05-backlog-and-hours.md`, `03-decisions.md` (si aplica) y revisar las seis guías en `residency-state-review.json`.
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
- PR que cierre el issue del change, `#55`–`#60` y `#93`–`#96`, con comentarios de avance en `#54` y `#91`;
- verificación de los tres jobs de `product.yml` en verde antes de fusionar a `main` (`D-043`).
