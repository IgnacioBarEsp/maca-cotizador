# Base de trabajo

`wrangler.app.jsonc` despliega `src/index.ts`. La entrada aislada solo exportaba `fetch`, sin `scheduled` ni `BackupWorkflow`. Los caminos v1.17 de la sincronización exigen `isolatedWorkshop`. `produccion.mjs` y los flujos no conocían `WORKSHOP_ID`. La app estaba en 0.6.2.

[isolated.ts](../../../../product/server/src/isolated.ts), [index.ts](../../../../product/server/src/index.ts), [backup.ts](../../../../product/server/src/backup.ts), [wrangler.app.jsonc](../../../../product/server/wrangler.app.jsonc), [produccion.mjs](../../../../product/server/scripts/produccion.mjs), [deploy-qa.yml](../../../../.github/workflows/deploy-qa.yml), [deploy-produccion.yml](../../../../.github/workflows/deploy-produccion.yml), [vigilar-respaldo-produccion.yml](../../../../.github/workflows/vigilar-respaldo-produccion.yml).
