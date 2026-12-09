# Línea base: respaldo cifrado y ensayo de restauración (#64)

Corte de partida: `bb3bf3a` (`main`, tras fusionar la tesis en el PR #206). Pre-propose con 13/13 PASS en #64.

## Estado previo en el código

1. **Época (`product/server/migrations/0001_init.sql`, `src/auth.ts`, `src/index.ts`):** `meta` guarda `epoch` y `restored_at_seq`. Push y pull responden `epoch_changed` (409) con la época nueva y el corte cuando la época del dispositivo no coincide.
2. **Cliente (`product/shared/src/protocol/engine.ts`, `changeEpoch`):** guarda como recuperados los registros con `seq` mayor que el corte, quita sus operaciones, reenvía lo nunca confirmado y vuelve a leer desde el cursor 0. El contrato compartido lo prueba.
3. **Registro de borrados (`src/sync.ts`):** al borrar una clienta, el Worker escribe en KV `erasure/<fecha>-<opId>` con la entidad, el id y la fecha, sin contenido.
4. **Sin respaldo:** no hay Workflow, cron, cifrado, manifiesto, script de restauración ni ensayo. `wrangler.jsonc` y `wrangler.app.jsonc` solo declaran D1, KV y `FIREBASE_PROJECT_ID`.
5. **Despliegue de QA (`.github/workflows/deploy-qa.yml`):** copia `wrangler.app.jsonc` a una configuración ignorada con los identificadores reales y despliega desde `main`.

## Tablas de D1

`meta`, `allowlist`, `devices`, `records`, `change_log`, `applied_ops`, `order_quote`, `folios`, `payment_reversal`, `client_alias` y `abort_guard` (siempre vacía).
