## Why

D-019 pide guardar solo lo necesario. Hay que anonimizar los datos de las clientas sin compras y los de los destinatarios después de la entrega, conservando folio, fechas, montos, receta y origen. D-029 y D-044 proponen los plazos:
- 24 meses para las clientas;
- 30 días tras la entrega o la cancelación para destinatarios y quien recibe;
- 30 o 90 días para las imágenes de referencia de cotizaciones sin pedido.

El diccionario ya tiene `anonymizedAt` como campo solo del servidor, y los plazos ya viven en `setting/global`. Pero ningún proceso los aplica: hoy los datos personales se quedan para siempre. El ADR (sección 5.5) también pide 12 copias mensuales sin columnas personales, y #64 solo hizo las diarias.

Issue de origen [#97](https://github.com/IgnacioBarEsp/maca-cotizador/issues/97).

## What Changes

- **Diccionario (`product/shared`):**
  - `PERSONAL_FIELDS` marca los campos personales de `client`, `quote` y `order`, según la sección 6 de `10-data-model.md`;
  - `anonymizeFields` los quita, limpia a quien recibió en el historial de entregas y pone `anonymizedAt`;
  - un campo personal obligatorio deja de exigirse cuando el registro tiene `anonymizedAt`.
- **Retención (`product/server/src/retention.ts`):**
  - corre en el Workflow `maca-respaldo`, antes del respaldo, en páginas pequeñas;
  - cada registro se actualiza en su propio lote, con revisión, `change_log` y `seq`, y la guarda aborta si el registro cambió mientras tanto;
  - las imágenes se borran de KV antes del registro;
  - escribe `retencion/estado` solo con conteos;
  - si falla, el respaldo sigue.
- **Rechazo (`sync.ts`):** una actualización de un teléfono que escribe un campo personal en un registro anonimizado se rechaza como `anonymized`.
- **App (`quote/repository.ts`):** una clienta con `anonymizedAt` se trata como una fusionada o borrada: no se lista ni se ofrece.
- **Copias mensuales (`backup.ts`):**
  - la primera corrida de cada mes escribe además la copia `mensual-AAAA-MM`, con cada registro pasado por `anonymizeFields`;
  - se conservan 12;
  - `respaldo.mjs` las restaura con el mismo formato.
- **Documentación:** el runbook 06 explica la retención, la copia mensual y qué hacer tras una restauración.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-data-model`: la retención define la actividad de una clienta, la corrida diaria, el rechazo de datos personales sobre lo anonimizado y la repetición sin cambios.
- `product-foundation`: el respaldo agrega las copias mensuales sin datos personales y corre después de la retención.

## Impact

Superficies:
- documentación;
- interfaz, solo la lectura de clientas en la app, sin pantallas nuevas;
- seguridad de datos personales;
- backend: el Worker y el Workflow;
- datos: los registros de D1 y las imágenes de KV.

No cambian las dependencias ni la configuración de wrangler. La evidencia va en E-040. Para retroceder, se revierte el commit; lo ya anonimizado no se recupera, que es el objetivo.
