## 1. Prueba que falla antes

- [x] 1.1 `product/server/test/retention-clock.test.ts` con reloj atrasado (clienta, pedido entregado y cotización que ocupa a su clienta), registro que sube semanas después, plazo vencido con edición no personal, reloj adelantado y datos de antes del cambio. Sobre `b1174c2` más la migración: 5 de 7 fallan ([E-063](../../../docs/residencia/evidence/E-063-retention-server-receipt-time.md#prueba-que-falla-antes)).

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

El archivo de OpenSpec, el PR, el CI y el despliegue no forman parte de este trabajo en la nube: quedan para Orquestador.
