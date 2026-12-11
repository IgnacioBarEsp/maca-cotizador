## 1. Prueba que falla antes

- [x] 1.1 `product/server/test/retention-clock.test.ts` con reloj atrasado (clienta, pedido entregado y cotización que ocupa a su clienta), registro que sube semanas después, plazo vencido con edición no personal, reloj adelantado y datos de antes del cambio. Sobre `b1174c2` más la migración: 5 de 7 fallan ([E-063](../../../../docs/residencia/evidence/E-063-retention-server-receipt-time.md#prueba-que-falla-antes)).

## 2. Servidor

- [x] 2.1 Migración `0004_record_received.sql`: columna `received` nula en `records`, solo agrega.
- [x] 2.2 `receivedInstants` y `RETENTION_DATE_FIELDS` en `retention.ts`; `sync.ts` guarda `received` en altas, ediciones, venta en tienda y pedido con pago inicial, sin enviarlo a los teléfonos.
- [x] 2.3 Las consultas de la retención cuentan desde la más reciente entre la fecha del teléfono y su hora de llegada, también para la actividad de la clienta.
- [x] 2.4 Caso de venta en tienda (cotización nueva y borrador existente) y dos mutaciones que hacen fallar las pruebas.
- [x] 2.5 `tsc --noEmit`, Vitest completo del servidor y `node --test scripts/respaldo.test.mjs` en verde.

## 3. Documentación y cierre

- [x] 3.1 Sección 6 de `docs/residencia/10-data-model.md`, E-063 y su entrada en el índice de evidencia.
- [x] 3.2 Revisión adversarial en contexto limpio: hallazgos clasificados en E-063.
- [x] 3.3 `openspec:validate`, `project-os:check` y `sdd:ready:archive -- --change retention-server-receipt-time --run-local`, con sus resultados reales en E-063.

## 4. Revisión de Orquestador sobre `dab4bc6` (0 Blocker, 4 Major, 2 Minor)

- [x] 4.1 Segunda entrega, cancelación, envío, aceptación o cierre renuevan la hora aunque la fecha se repita (D2).
- [x] 4.2 La clienta se revisa sin actividad en la misma escritura que la anonimiza (D8).
- [x] 4.3 Las fotos se borran de KV después de anonimizar y solo si la escritura se aplicó; una falla queda pendiente para la siguiente corrida (D9).
- [x] 4.4 Lo que escribe un Worker revertido cuenta desde su escritura en `change_log`, y el diseño corrige la garantía de la vuelta a publicar (D7).
- [x] 4.5 Menores: reaplicar borrados de un respaldo deja `received` nulo; una fecha ilegible no vence, como antes (D3).
- [x] 4.6 Guía 06: tras un Time Travel anterior a 0004, aplicar las migraciones antes del SQL posterior y de abrir la app.
- [x] 4.7 Una prueba por hallazgo y una mutación que la hace fallar; suite completa, `tsc`, gates y E-063 actualizados.

## 5. Revisión de Claude (nube) sobre `5faeb26` (0 Blocker, 1 Major, 2 Minor)

- [x] 5.1 La retención escribe `received` en el mismo `UPDATE` que anonimiza, con la hora que ya tenía cada fecha; anonimizar no reinicia la actividad de la clienta (D10).
- [x] 5.2 Pruebas: clienta vencida con un pedido de antes de 0004 y con uno de un Worker revertido, borrada en la corrida que toca; dos corridas seguidas no mueven nada; sin hora confiable cuenta una sola vez.
- [x] 5.3 Fechas que no existen: el servidor las rechaza al escribirlas, una vieja no traba la sincronización y lo guardado cuenta desde la hora del servidor (D3, D11).
- [x] 5.4 Cuatro mutaciones que las pruebas detectan; suite del servidor y de shared, `tsc` y gates en verde (E-063).

## 6. Segunda revisión de Codex sobre `5c65a41` (0 Blocker, 5 Major, 2 Minor)

- [x] 6.1 Una foto que otro registro vivo tiene en cualquier campo de imagen no se borra; una sola lista compartida (D12).
- [x] 6.2 Cada corrida retira solo sus anotaciones de fotos pendientes, y el respaldo copia `meta` después de `records` (D13).
- [x] 6.3 Una fecha legada que SQLite mueve de día cuenta desde la hora del servidor o la última escritura (D3).
- [x] 6.4 Solo se validan como instantes los campos que lo son; un título con forma de fecha entra (D11).
- [x] 6.5 Una corrida que salta un registro dice `incompleto`; sin el marcador de 0004 la retención se pausa y dice `sin_marcador` (D14).
- [x] 6.6 Riesgos aceptados de un Worker anterior y de la 0004 sin marcador, con la regla en la guía 06 y en la de despliegue.
- [x] 6.7 Siete pruebas que fallan en `5c65a41` y pasan ahora, más una de regresión; suites, `tsc` y gates en verde (E-063).

## 7. Cierre: revisión de Claude (nube) sobre `bc6377b` (aprobado, 0 Blocker, 0 Major, 3 Minor)

- [x] 7.1 Fusionar `main` (`1bd5eb6`) con merge normal; el conflicto del índice de evidencia conserva E-062, E-065, E-067, E-068 y E-063.
- [x] 7.2 Propuesta y readiness con una sola reversa (corregir hacia adelante, conservar 0004) y con el estado `sin_marcador`; la propuesta nombra `backup.ts` y `dictionary.ts`.
- [x] 7.3 Guía 06: cómo leer `retencion/estado` y el SQL que repone `received_since_seq`, con una prueba que corre ese SQL y falla con `MAX(seq)` sin filtro.
- [x] 7.4 Riesgo del rollback automático de `deploy-qa.yml` en el despliegue que aplica 0004, anotado en E-063 y en la guía de despliegue, sin cambiar los workflows.
- [x] 7.5 Suites, `tsc` y gates sobre el árbol fusionado; archivar el change y sincronizar `openspec/specs` ([E-063](../../../../docs/residencia/evidence/E-063-retention-server-receipt-time.md#cierre)).

El PR, el CI y el despliegue no forman parte de este trabajo en la nube: quedan para Orquestador.
