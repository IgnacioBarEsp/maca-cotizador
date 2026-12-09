# Tareas: `retention-anonymization` (#97)

- [x] 1. Crear el change OpenSpec `retention-anonymization`: propuesta, TLDR, línea base, diseño, tareas y deltas de `product-data-model` y `product-foundation`. Validarlo en modo estricto.
- [x] 2. Agregar en `shared` `PERSONAL_FIELDS`, `anonymizeFields` y la regla de obligatorios con `anonymizedAt`, con sus pruebas.
- [x] 3. Agregar `product/server/src/retention.ts` con las consultas de candidatos, el lote por registro, la purga de imágenes, el presupuesto por página y `retencion/estado`.
- [x] 4. Correr la retención en el Workflow antes del respaldo, aislada en un `try`, y rechazar en `sync.ts` las escrituras personales sobre registros anonimizados.
- [x] 5. Agregar la copia mensual sin datos personales, la limpieza por separado de 30 diarias y 12 mensuales, y los ids mensuales en `backup-format.ts` y `respaldo.mjs`.
- [x] 6. En la app, descartar en `readClient` la ficha anonimizada, con su prueba.
- [x] 7. Agregar las pruebas del Worker en workerd: fronteras de cada plazo, actividad por ficha fusionada, pedido abierto, imágenes y foto del catálogo, dispositivo que recibe el cambio, rechazo `anonymized`, segunda corrida sin cambios, falla aislada y copia mensual. Ejecutar Vitest y `tsc` de shared, del Worker y de la app, y `node --test` del script.
- [ ] 8. Actualizar el runbook 06 con la retención, la copia mensual y el paso tras restaurar.
- [ ] 9. Revisión adversarial de código y de privacidad, y corrección de los Blockers y Majors.
- [ ] 10. Redactar E-040, capturar el assessment de deuda y pasar `debt:check`, la readiness de archivo y los checks del constructor.
