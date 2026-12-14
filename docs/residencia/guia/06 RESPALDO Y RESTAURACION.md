# 06 Respaldo y restauración

Runbook del respaldo cifrado de la app (D-036, [ADR, sección 5.5](../08-architecture-decision.md)) y de los accesos que se entregan a MACA. Lo escribió el change `encrypted-backup-and-restore-drill` (#64); la evidencia del ensayo está en [E-038](../evidence/E-038-encrypted-backup-and-restore-drill.md). La retención de datos personales y las copias mensuales llegaron con `retention-anonymization` (#97, [E-041](../evidence/E-041-retention-anonymization.md)).

## Qué se respalda

- **Qué:** las 10 tablas de D1 con datos. Las fotos viven en KV y no se copian.
- **Cuándo:** todos los días a las 09:00 UTC, de madrugada en México, con un cron que arranca el Workflow `maca-respaldo`.
- **Dónde:** en el mismo KV del Worker. Cada copia guarda un trozo cifrado por cada página de 500 filas en `respaldo/AAAA-MM-DD/<tabla>/<n>` y, al final, su `respaldo/AAAA-MM-DD/manifiesto`. Una copia sin manifiesto está incompleta.
- **Cifrado:**
  - cada trozo usa una llave AES-256-GCM propia, envuelta con la llave pública RSA-OAEP de MACA;
  - el Worker solo tiene la llave pública, así que ni él ni quien entre a la cuenta de Cloudflare puede leer las copias;
  - la llave privada vive en el gestor de contraseñas de MACA.
- **Cuántas:**
  - se conservan las 30 copias diarias completas más recientes;
  - la primera corrida de cada mes escribe además `respaldo/mensual-AAAA-MM/…`, sin nombres, teléfonos, notas, destinatarios, quien recibió ni imágenes de referencia, y con `anonymizedAt` en cada registro;
  - se conservan las 12 mensuales más recientes, aparte de las diarias.
- **Estado:** `respaldo/estado` dice `ok` (con el id y el total de filas), `sin_llave` o `error`, sin contenido. Si se aplica una migración mientras la copia corre, termina en `error` y sin manifiesto, porque sus páginas podrían mezclar dos esquemas (CX-65R4); se repone lanzándola a mano después de migrar, con otro id de instancia (guía 07, 4.3).
- **Registro de borrados:** cuando una florista borra a una clienta, el Worker escribe `erasure/<fecha>-<operación>` con la entidad, el id y la fecha. La restauración lo vuelve a aplicar, para que nada borrado reviva.

## Retención de datos personales

- **Qué hace:** cada día, en el mismo Workflow y antes del respaldo, el Worker aplica los plazos de Ajustes (D-029):
  - borra el nombre, el teléfono y las notas de una clienta sin actividad en `retentionClientMonths` (24), contando las fichas fusionadas con ella y sin ningún pedido abierto;
  - borra la dirección, el destinatario, la tarjeta, quien recibió y las imágenes de un pedido entregado o cancelado hace más de `retentionRecipientDays` (30);
  - borra las imágenes de referencia de una cotización rechazada, cancelada, enviada sin respuesta (90 días) o en borrador (90 días).
- **Qué conserva:** folio, fechas, montos, receta, origen y estado, con `anonymizedAt`. Los teléfonos reciben el cambio al sincronizar; una clienta anonimizada ya no aparece en la lista.
- **Estado:** `retencion/estado` dice `ok` con cuántas clientas, pedidos y cotizaciones anonimizó; `incompleto`, con las mismas cuentas, si el límite de páginas, el de 300 imágenes borradas por día o un registro que cambió a medio camino dejó trabajo para la siguiente corrida; `sin_plazos`, `sin_marcador` o `error`, sin contenido. `sin_marcador` quiere decir que falta `received_since_seq` en `meta` (una 0004 vieja o una restauración con un restaurador anterior): la retención no borra nada hasta corregirlo con [«Si `retencion/estado` dice `sin_marcador`»](#si-retencionestado-dice-sin_marcador). Si la retención falla, el respaldo del día sigue.
- **Regla (#268):** no se regresa a un Worker anterior a #268 ni se restaura con un restaurador anterior; un error se corrige publicando un Worker nuevo. Con un Worker anterior, una receptora entregada de nuevo podría borrarse antes de su plazo.
- **Gate:** no se cargan datos personales reales hasta que MACA confirme los plazos (D-019). Los de fábrica son los propuestos.

## Preparar el respaldo (una vez, al desplegar en las cuentas de MACA, #65)

1. En una computadora con el repositorio, dentro de `product/server`, generar el par de llaves:

   ```powershell
   node scripts/respaldo.mjs llaves --privada C:\ruta\privada-respaldo-maca.jwk
   ```

   El script imprime la huella y la llave pública. No sobrescribe un archivo que ya exista.
2. Guardar el contenido del archivo privado en el gestor de contraseñas de MACA, con la huella en el nombre, y borrar el archivo.
3. En la copia de despliegue ignorada por Git (`wrangler.deploy.jsonc`), agregar `BACKUP_PUBLIC_JWK` en `vars` con la llave pública impresa. Es pública: no es un secreto.
4. Desplegar el Worker. Al día siguiente, revisar el estado:

   ```powershell
   node node_modules/wrangler/bin/wrangler.js kv key get respaldo/estado --binding KV --remote --config wrangler.deploy.jsonc
   ```

Sin `BACKUP_PUBLIC_JWK`, el Workflow no escribe ningún trozo y el estado dice `sin_llave`. Así está QA, a propósito.

## Revisar cada semana

- `respaldo/estado` debe decir `ok` con la fecha de ayer o de hoy. Si tiene 48 horas o más o dice `error`, revisar el Workflow `maca-respaldo` en el panel de Cloudflare.
- `retencion/estado` debe decir `ok` con la misma fecha; `incompleto` es normal mientras haya un rezago y baja solo. Si dice `error`, revisar los pasos `retencion-…` del mismo Workflow; lo que no se anonimizó se intenta otra vez al día siguiente. Si dice `sin_marcador`, seguir la sección siguiente. Esta revisión es el único aviso: el Worker solo deja una línea en su registro (`console.error`) y nada más lee el estado.

   ```powershell
   node node_modules/wrangler/bin/wrangler.js kv key get retencion/estado --binding KV --remote --config wrangler.deploy.jsonc
   ```
- Errores esperables del plan Free:
  - 10 ms de CPU por paso;
  - mil escrituras de KV al día;
  - cinco crons por cuenta.
  Todos fallan sin cobrar.

## Si `retencion/estado` dice `sin_marcador`

Falta la fila `received_since_seq` en `meta`. Pasa con una 0004 aplicada sin ella o con una restauración hecha con un restaurador anterior a #268. Mientras falte, la retención no borra nada y los datos personales se quedan más allá de su plazo; el respaldo sigue.

1. Confirmar que la migración 0004 está aplicada y que la fila falta:

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 execute DB --remote --command "SELECT name, applied_at FROM d1_migrations WHERE name = '0004_record_received.sql'; SELECT value FROM meta WHERE key = 'received_since_seq';" --config wrangler.deploy.jsonc
   ```

   Si 0004 no aparece, aplicar antes las migraciones (`d1 migrations apply`, como en Time Travel).
2. Reponer el marcador con el último `seq` escrito antes de aplicar 0004:

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 execute DB --remote --command "INSERT OR REPLACE INTO meta (key, value) SELECT 'received_since_seq', CAST(COALESCE(MAX(seq), 0) AS TEXT) FROM change_log WHERE julianday(at) < (SELECT julianday(applied_at) FROM d1_migrations WHERE name = '0004_record_received.sql');" --config wrangler.deploy.jsonc
   ```

   - Lo escrito antes de 0004 sigue la regla de antes: vence por la fecha del teléfono.
   - Lo escrito después sin su hora de llegada (un Worker anterior a #268) cuenta desde su escritura en `change_log`.
   - Tras restaurar con un restaurador anterior, `applied_at` es la hora de la restauración: todo lo restaurado cuenta como de antes de 0004. Si se conoce el `seq` de la 0004 original (por ejemplo, en `meta` de una copia posterior), usar ese número, que es menor: un número menor nunca acorta un plazo, solo puede alargarlo.
   - Si `d1_migrations` no tiene la fila de 0004 (la columna se agregó a mano), el comando escribe 0: todo lo que no trae hora cuenta desde su última escritura. Es el lado seguro.
3. Al día siguiente, después de la corrida de las 09:00 UTC, revisar que `retencion/estado` diga `ok` o `incompleto`.

La prueba «la reparación de la guía 06 repone el marcador…» de `product/server/test/retention-clock.test.ts` corre este mismo SQL.

## Deshacer rápido: Time Travel (hasta 7 días)

Sirve para deshacer una migración o un error masivo de hoy. Regresa la misma base a un momento, sin clonarla.

1. Restaurar la base con Time Travel:

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 time-travel restore DB --timestamp <instante ISO> --config wrangler.deploy.jsonc
   ```

2. Si el instante es anterior a la migración `0004_record_received` (#268), aplicar las migraciones antes de seguir y antes de abrir la app. Sin la columna `received`, el SQL del paso 4 y el Worker fallan:

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 migrations apply DB --remote --config wrangler.deploy.jsonc
   ```

3. Descargar el registro de borrados y armar el SQL posterior:

   ```powershell
   node scripts/respaldo.mjs descargar --config wrangler.deploy.jsonc --carpeta C:\ruta\borrados
   ```

   ```powershell
   node scripts/respaldo.mjs tras-time-travel --carpeta C:\ruta\borrados --salida C:\ruta\tras-time-travel.sql
   ```

4. Ejecutarlo:

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 execute DB --remote --file C:\ruta\tras-time-travel.sql --config wrangler.deploy.jsonc
   ```

   Vuelve a borrar a las clientas borradas después del instante, fija el corte en el último `seq` restaurado y rota la época. Si falta este paso, los dispositivos no se enteran del cambio y sus datos divergen del servidor.

## Restaurar una copia en una base nueva

Úsalo si la base se perdió o el error tiene más de 7 días. La base de MACA nunca se usa para ensayar: los ensayos van en una base de pruebas aparte.

1. Descargar la copia y el registro de borrados en una carpeta nueva; el script no sobrescribe archivos:

   ```powershell
   node scripts/respaldo.mjs descargar --config wrangler.deploy.jsonc --id AAAA-MM-DD --carpeta C:\ruta\copia
   ```

2. Con la llave privada del gestor guardada en un archivo temporal, armar el SQL:

   ```powershell
   node scripts/respaldo.mjs restaurar --carpeta C:\ruta\copia --id AAAA-MM-DD --llave C:\ruta\privada.jwk --salida C:\ruta\restauracion.sql
   ```

   `--id` también acepta una copia mensual, `mensual-AAAA-MM`: restaura sin datos personales y con `anonymizedAt` en todo: las clientas activas desaparecen de la app y un pedido abierto con envío pierde su dirección. Sirve solo para recuperar las cuentas cuando ya no queda ninguna copia diaria, nunca para seguir trabajando.

   El script verifica la huella de la llave, el SHA-256 y la etiqueta GCM de cada trozo, y las filas de cada tabla. Con otra llave, un trozo alterado o uno faltante, se detiene sin escribir nada. Imprime solo conteos. Borra el archivo de la llave al terminar.
3. Crear una base nueva y aplicarle las migraciones:

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 create maca-restaurada-AAAAMMDD
   ```

   Poner su `database_id` en `wrangler.deploy.jsonc` y luego:

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 migrations apply DB --remote --config wrangler.deploy.jsonc
   ```

4. Cargar el SQL:

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 execute DB --remote --file C:\ruta\restauracion.sql --config wrangler.deploy.jsonc
   ```

   Su primera sentencia se detiene si la base ya tiene dispositivos o registros del negocio, para no pisar una base viva.

   En cuanto termine, borrar `restauracion.sql`: tiene los datos de las clientas en claro. La carpeta de la copia puede quedarse, porque sigue cifrada.
5. Desplegar el Worker con la base nueva.

**Qué ven las floristas.** Cada dispositivo recibe el cambio de época en su siguiente sincronización. Lo confirmado antes del corte vuelve del servidor. Lo confirmado después del corte queda en el teléfono como recuperado, para capturarlo otra vez. Lo que nunca se confirmó y las ediciones pendientes se reenvían. Un teléfono vinculado después del corte debe vincularse de nuevo. El ensayo automatizado de todo esto está en `product/server/test/backup.test.ts`.

**Tras restaurar, la retención.** Una copia anterior, o un Time Travel, puede traer datos que la retención ya había borrado. La regla depende solo de las fechas y de los plazos, así que la siguiente corrida diaria los vuelve a anonimizar. Al día siguiente, revisar que `retencion/estado` diga `ok`.

Si la llave privada se pierde, las copias no se pueden leer. Quedan Time Travel, de 7 días, y la exportación desde la app.

## Accesos para la entrega (revisión de roles)

| Acceso | Quién lo tiene al entregar | Cómo se da o se quita |
|---|---|---|
| Usar la app | Las cuentas de Mayra y Stephanie en Firebase, una por persona (D-003, D-034) | Tabla `allowlist` de D1 con su `uid`. Antes de quitar una cuenta, se sincronizan sus dispositivos: al salir del allowlist, sus teléfonos borran lo de esa cuenta, incluido lo no sincronizado. Lo apartado de otras cuentas se conserva; solo revocar el teléfono lo borra también (ADR, sección 5.4; D-053 y D-054). |
| Un teléfono o computadora | Cada dispositivo vinculado, con una credencial propia | El Worker revisa la revocación, el allowlist y la caducidad de 30 días en cada petición. La app todavía no tiene un botón para revocar otro dispositivo: se hace con el endpoint `POST /api/v1/devices/<id>/revoke` y la contraseña de una cuenta del allowlist, o marcando `revoked_at` en la tabla `devices` con `wrangler d1 execute`. Un botón en la app es un cambio visible y pasa por el protocolo 08. **Antes de revocar:** revocar borra todo lo que guarda el teléfono, también lo apartado de otras cuentas en «Sigue solo en este teléfono» (D-053). Si esa sección muestra algo, la cuenta dueña entra en ese teléfono y lo envía antes; lo que quede se pierde. |
| Cuenta de Cloudflare (Worker, D1, KV, Workflow) | MACA, con correo dedicado y verificación en dos pasos (ADR, sección 13) | Ignacio sale de la cuenta al terminar la entrega; ve las copias cifradas, no su contenido. |
| Proyecto de Firebase | MACA | Registro y borrado de cuentas por las usuarias deshabilitados (D-041). |
| Llave privada de respaldos | Solo el gestor de contraseñas de MACA | Nunca en Cloudflare, en el repositorio ni en un modelo externo. |
| Repositorio y Releases del APK, con la llave de firma de Android | Ignacio, hasta que MACA decida otra cosa en #65 | Secretos de GitHub por nombre: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` y `ANDROID_KEY_PASSWORD`. |

La app no tiene roles distintos entre Mayra y Stephanie: las dos cuentas pueden lo mismo, y la autoría de cada cambio queda en `change_log` con el código del dispositivo (D-014).
