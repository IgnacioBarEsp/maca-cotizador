# Tareas: `encrypted-backup-and-restore-drill` (#64)

- [x] 1. Crear el change OpenSpec (propuesta, TLDR, línea base, diseño, tareas, readiness y delta de `product-foundation`) y validarlo en modo estricto.
- [x] 2. Escribir `src/backup-format.ts`: sobre de cifrado, huella de la llave, SHA-256 y armado del SQL de restauración.
- [x] 3. Escribir `src/backup.ts` con el Workflow, el cron, el manifiesto, el estado y la retención, y declarar el Workflow, el cron y `BACKUP_PUBLIC_JWK` en las configuraciones de Wrangler.
- [x] 4. Escribir `scripts/respaldo.mjs` (`llaves`, `descargar`, `restaurar`) y sus pruebas con `node --test`.
- [x] 5. Escribir el ensayo `test/backup.test.ts` con dos dispositivos ficticios, sin llave, retención, llave equivocada, trozo alterado y base viva. Correr Vitest y `tsc` del Worker.
- [x] 6. Escribir el runbook de respaldo y restauración, con Time Travel y la revisión de accesos, enlazado desde las guías.
- [x] 7. Revisión adversarial de código y corrección de los Blockers y Majors. La hizo Claude el 9 de diciembre: el Major se corrigió y el manifiesto quedó endurecido; el detalle está en `design.md`.
- [x] 8. Redactar E-038, capturar el assessment de deuda y pasar `debt:check`, `sdd:ready:archive --run-local` y los checks del constructor. El ensayo con el S21 y la web contra QA queda en SKIP para el lote de APK o #65.
