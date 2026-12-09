## Why

D-036 y la sección 5.5 del ADR prometen un respaldo diario cifrado y una restauración en una base nueva. D-039 pone un gate: el catálogo y las recetas reales solo se cargan en las cuentas de MACA después del ensayo de restauración. Al 8 de diciembre de 2026 el Worker ya tiene la época, `restored_at_seq` y el registro `erasure/` de borrados de clientas, y el cliente ya sabe cambiar de época. Pero no existe el respaldo, ni su cifrado, ni el script de restauración, ni el ensayo. Sin eso, el despliegue en las cuentas de MACA (#65) no puede recibir datos reales.

Issue de origen [#64](https://github.com/IgnacioBarEsp/maca-cotizador/issues/64).

## What Changes

- Un Workflow `BackupWorkflow`, disparado por un cron diario a las 09:00 UTC, que lee cada tabla de D1 de 500 en 500 filas con su binding.
- Cada página se cifra con AES-256-GCM y una llave aleatoria propia, que se envuelve con la llave pública RSA-OAEP-256 de MACA (`BACKUP_PUBLIC_JWK`). El nombre del trozo va como dato asociado.
- Un manifiesto sin datos personales y el estado del último respaldo en KV. Se conservan las 30 copias más recientes.
- Sin llave pública configurada, no se escribe ningún trozo y el estado dice `sin_llave`.
- `product/server/scripts/respaldo.mjs` con tres órdenes: `llaves`, `descargar` y `restaurar`. La última verifica cada trozo y arma un SQL que se detiene si la base de destino ya tiene datos, rota la época, fija `restored_at_seq` y reaplica el registro de borrados.
- Un ensayo automatizado con dos dispositivos ficticios en workerd.
- Un runbook de respaldo y restauración, con Time Travel y la revisión de accesos para la entrega a MACA.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-foundation` agrega el respaldo cifrado diario y la restauración con cambio de época.

## Impact

Superficies de documentación, backend, sincronización, seguridad y despliegue: `product/server/src/backup.ts`, `backup-format.ts`, `index.ts`, `env.ts`, `wrangler.jsonc`, `wrangler.app.jsonc`, `vitest.config.ts`, `package.json` (scripts), `product/server/scripts/respaldo.mjs` y sus pruebas, y el runbook `docs/residencia/guia/06 RESPALDO Y RESTAURACION.md`. No cambian la app, `product/shared`, el protocolo ni las dependencias. Al fusionar, el despliegue de QA recibe el cron y el Workflow; sin `BACKUP_PUBLIC_JWK` en QA, el respaldo solo registra `sin_llave`.

La evidencia se registra en [E-038](../../../docs/residencia/evidence/E-038-encrypted-backup-and-restore-drill.md). Para retroceder, se revierte el PR y, si hace falta, `wrangler rollback`.
