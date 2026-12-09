# E-038 — Respaldo cifrado diario y ensayo de restauración (#64)

- Fecha: 8 de diciembre de 2026.
- Issue: [#64](https://github.com/IgnacioBarEsp/maca-cotizador/issues/64).
- Change OpenSpec: [encrypted-backup-and-restore-drill](../../../openspec/changes/archive/2026-12-09-encrypted-backup-and-restore-drill/proposal.md).
- Decisiones: D-036 y D-039 en [03-decisions](../03-decisions.md), y las secciones 4.4 y 5.5 del [ADR](../08-architecture-decision.md).
- Runbook: [06 RESPALDO Y RESTAURACION](<../guia/06 RESPALDO Y RESTAURACION.md>).
- Datos: solo ficticios, creados por las pruebas. Las llaves de prueba se generan en cada corrida y no se guardan.

## Qué cambió

| Pieza | Antes | Ahora |
|---|---|---|
| Respaldo de D1 | No existía | Workflow `maca-respaldo` diario a las 09:00 UTC; un trozo cifrado por cada página de 500 filas, manifiesto al final, estado y 30 copias |
| Cifrado | — | AES-256-GCM con llave aleatoria por trozo, envuelta con RSA-OAEP-256 (llave pública de MACA, 3072 bits o más); la clave de KV es el dato asociado |
| Sin llave | — | No escribe trozos; el estado dice `sin_llave`. Una llave privada en lugar de la pública también se rechaza |
| Restauración | El cliente ya cambiaba de época; no había cómo restaurar | `scripts/respaldo.mjs` (`llaves`, `descargar`, `restaurar`, `tras-time-travel`) arma el SQL con guarda contra base viva, verificación de cada trozo, reaplicación de `erasure/`, época nueva y corte |
| Time Travel | Sin procedimiento | La orden `tras-time-travel` reaplica los borrados y rota la época, para que los dispositivos se enteren |
| Accesos | Sin revisión escrita | Tabla de accesos para la entrega en el runbook |

No cambian la app, `product/shared`, el protocolo ni las dependencias.

## Validaciones

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `npx openspec validate encrypted-backup-and-restore-drill --strict` | PASS | Change válido |
| Worker `npx tsc --noEmit` | PASS | Sin errores |
| Worker Vitest en workerd | PASS | 16 archivos y 134 pruebas, 6 de ellas en `test/backup.test.ts` |
| Script `node --test scripts/respaldo.test.mjs` (Node 24.18) | PASS | 7 pruebas |
| `wrangler deploy --dry-run` con `wrangler.jsonc` | PASS | Enlaza `env.BACKUP_WORKFLOW (BackupWorkflow)`, KV, D1 y la variable de Firebase |
| `npm run -s debt:check` | PASS | Assessment `encrypted-backup-and-restore-drill` limpio; plan `product-roadmap` en 4/5 |
| Ensayo en el S21 y la web contra una base de pruebas | SKIP | Va con el despliegue en las cuentas de MACA (#65), con la base de pruebas aparte que exige el ADR. No se cuenta como verificado |

### Lo que prueba `test/backup.test.ts`

1. **Ensayo con dos dispositivos.** A y B crean una clienta y dos insumos ficticios y sincronizan. Corre el respaldo. Ningún valor de KV contiene el nombre, el teléfono ni los nombres de los insumos. Después, A borra a la clienta y confirma un insumo nuevo; B edita un insumo y crea otro sin sincronizar. La guarda rechaza el SQL sobre la base viva sin cambiar nada. Se pierde la base y se restaura. Resultado:
   - la época cambia;
   - `restored_at_seq` es el corte;
   - la clienta sigue borrada y sin campos;
   - los dos dispositivos reciben `epoch_changed`;
   - el insumo que A confirmó después del corte queda en A como recuperado;
   - la edición pendiente y el insumo nunca confirmado de B llegan al servidor;
   - B ve a la clienta borrada, sin datos personales.
2. **Workflow real.** El cron arranca la instancia `respaldo-2026-12-14`; un segundo arranque el mismo día no la duplica. La instancia termina `complete` con salida `ok` y su manifiesto se abre.
3. **Time Travel.** Tras regresar la base a antes de un borrado, la salida posterior vuelve a borrar a la clienta, fija el corte y cambia la época; el dispositivo lo detecta.
4. **Sin llave.** Sin llave, con una llave privada en su lugar o con una llave corta: no hay trozos y el estado dice `sin_llave`.
5. **Llave equivocada o trozo alterado.** Otra llave privada, un byte cambiado o un trozo movido a otra clave no se abren. Un trozo faltante en las filas de una tabla detiene el SQL.
6. **Retención.** Con 31 copias viejas completas y una incompleta, quedan las 30 completas más recientes y se borra la incompleta.

### Lo que prueba `scripts/respaldo.test.mjs`

- El par de llaves y que la privada no se sobrescribe.
- El SQL: guarda primero, filas con comillas escapadas, borrado reaplicado con `seq = (SELECT MAX(seq) FROM change_log)`, época nueva y corte.
- Rechazo por otra llave (`llave_distinta`), trozo alterado (`huella_distinta`), trozo faltante y copia sin manifiesto.
- Rechazo de un manifiesto dañado: corte que no es un conteo, época inválida, trozo de otra copia, filas que no suman y tabla repetida.
- La descarga con wrangler, siempre con `--remote`, tolera un encabezado antes de la lista, y la descarga solo del registro de borrados.
- El SQL posterior a Time Travel en el orden corte → borrados → época.
- La salida del script no imprime filas y avisa que el SQL en claro se borra al cargarlo.

## Advertencias clasificadas

- **«The Workers runtime canceled this request because it detected that your Worker's code had hung»** aparece una vez por corrida de Vitest, al cerrar. Se reproduce con una prueba mínima que solo crea una instancia del Workflow, sin pasos de este change que esperar. La instancia termina `complete` con salida `ok`, y Vitest sale con código 0. Se clasifica como ruido del motor local de Workflows de workerd en `@cloudflare/vitest-pool-workers` 0.22.0, no como falla del respaldo.

## Riesgos y límites

- **CPU.** Los 10 ms de CPU por paso del plan Free no se pueden medir en local. Se pagina de 500 en 500 filas, como dice el ADR, y se mide en el primer despliegue con llave.
- **No es instantánea.** Un cambio hecho durante el respaldo queda con `seq` mayor que el corte, y los dispositivos lo guardan como recuperado. El cron corre de madrugada.
- **Llave pública.** `BACKUP_PUBLIC_JWK` es una variable visible. Quien controle la cuenta de Cloudflare podría cambiarla por la suya y leer las copias futuras, pero también podría leer D1 directamente. Por eso la cuenta va con verificación en dos pasos (ADR, sección 13).
- **Fotos.** Las imágenes viven en KV y no se copian.
- **Registro de borrados.** Se escribe antes del lote de D1. Si el lote falla, la restauración puede borrar de más, que es el lado seguro para la privacidad.
- **Elevar `seq`.** El ADR dice «se eleva seq». No hace falta, porque cada push y cada pull comparan la época y el dispositivo vuelve a leer desde el cursor 0 (diseño, decisión 8).

## Hallazgo fuera de alcance

La app no tiene un botón para revocar otro dispositivo: el endpoint existe y el runbook explica cómo usarlo. Un botón es un cambio visible y pasa por el protocolo 08.

## Revisión adversarial

La hizo Claude el 9 de diciembre de 2026, a pedido de Ignacio, en lugar de esperar a Codex. Cero Blockers. El Major, que el SQL de restauración queda con los datos en claro sin una instrucción para borrarlo, se corrigió en el script y en el runbook. El manifiesto quedó endurecido. Los Minors se aceptaron con su razón. La tabla completa está en el [diseño del change](../../../openspec/changes/archive/2026-12-09-encrypted-backup-and-restore-drill/design.md). El change no toca nada visible, así que no lleva mitad de diseño.
