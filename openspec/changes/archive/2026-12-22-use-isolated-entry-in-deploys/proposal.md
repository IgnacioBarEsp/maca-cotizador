## Why

QA y producción despliegan la entrada histórica `src/index.ts`. Los caminos v1.17 de la sincronización exigen el marcador `isolatedWorkshop`, que solo pone `src/isolated.ts`, así que fuera del laboratorio rechazan cotizaciones, envíos y reservas (hallazgo A1). Esa entrada solo exportaba `fetch`: cambiarla sin más dejaba el despliegue sin cron ni Workflow de respaldo.

## What Changes

- `src/isolated.ts` envuelve `fetch`, `scheduled` y `BackupWorkflow` con el mismo marcador de taller. Sin `WORKSHOP_ID` válido, el cron y el Workflow fallan sin copiar nada.
- `wrangler.app.jsonc` usa `main: src/isolated.ts` y la variable `WORKSHOP_ID`.
- `scripts/produccion.mjs`, Desplegar QA, Desplegar producción y el vigilante del respaldo exigen `QA_WORKSHOP_ID` o `PROD_WORKSHOP_ID` y fallan si falta, no es válido o la configuración no usa la entrada aislada.
- La app sube a 0.6.3 en `app.json`, `package.json` y `package-lock.json`, sin etiqueta.

## Capabilities

### Modified Capabilities

- `product-foundation` · Despliegue con la entrada aislada del taller.

## Impact

[#551](https://github.com/IgnacioBarEsp/maca-cotizador/issues/551), parte de [#65](https://github.com/IgnacioBarEsp/maca-cotizador/issues/65). Antes del siguiente despliegue hay que crear `QA_WORKSHOP_ID` y `PROD_WORKSHOP_ID` y sembrar las marcas de [E-443](../../../../docs/residencia/evidence/E-443-acceso-taller.md) en D1 y KV de cada entorno. Fuera de alcance: desplegar, etiquetar, crear secretos o sembrar datos reales.
