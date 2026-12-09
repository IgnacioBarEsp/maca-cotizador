## Context

D-036 fija el diseño: un Workflow diario con bindings, copias cifradas con la llave pública de MACA, 30 diarias y 12 mensuales sin datos personales, Time Travel de 7 días y restauración en una base nueva con rotación de época y reaplicación del registro de borrados. El plan Free da 10 ms de CPU por paso, por eso se pagina.

## Goals / Non-Goals

Respaldar D1 todos los días sin que nadie en Cloudflare pueda leer las copias, y poder restaurar en una base nueva sin que reviva una clienta borrada ni se pierda en silencio una edición.

Quedan fuera:
- el panel de estado en la app, que es visible y pasa por el protocolo 08;
- las 12 copias mensuales sin datos personales: dependen de la lista de campos personales que define #97;
- la exportación del negocio desde la app;
- copiar las imágenes de KV;
- crear las cuentas de MACA y su par de llaves real (#65).

## Decisions

1. **Un trozo por página.** Cada paso del Workflow lee hasta 500 filas de una tabla por `rowid`, las cifra y las escribe en `respaldo/<id>/<tabla>/<n>`. Devuelve solo metadatos: clave, filas, SHA-256 del sobre y el último `rowid`. Ningún dato pasa por el estado del Workflow.
2. **Una llave por trozo.** Cada trozo usa una llave AES-256-GCM aleatoria, envuelta con RSA-OAEP-256. Así ninguna llave simétrica queda en el estado del Workflow, que se ve en el panel de Cloudflare. El sobre es binario: `MR1`, la longitud de la llave envuelta, la llave envuelta, el IV de 12 bytes y el texto cifrado. La clave de KV va como dato asociado, así un trozo no se puede cambiar de lugar.
3. **El manifiesto se escribe al final.** Una copia sin manifiesto está incompleta y la restauración la rechaza. El manifiesto guarda el formato, el id, la fecha, la época, el corte (`MAX(seq)` de `change_log` al empezar), la huella de la llave pública y, por tabla, sus trozos con filas y SHA-256. No guarda datos.
4. **Corte al empezar.** El respaldo no es una instantánea. Con `restored_at_seq` igual al corte inicial, un cambio hecho durante el respaldo tiene `seq` mayor que el corte, así que los dispositivos lo guardan como recuperado en vez de perderlo en silencio. El cron corre a las 09:00 UTC, de madrugada en México.
5. **Sin llave, nada.** Si falta `BACKUP_PUBLIC_JWK` o no es una llave RSA-OAEP válida, el Workflow escribe `respaldo/estado` con `sin_llave` y termina sin escribir trozos.
6. **Retención.** Después del manifiesto se listan las copias por prefijo y se borran todas las que no estén entre las 30 más recientes con manifiesto, incluidas las incompletas más viejas.
7. **Restauración en una computadora.** `scripts/respaldo.mjs restaurar` verifica el SHA-256 de cada trozo, lo descifra con la llave privada y comprueba la tabla y las filas. El SQL que arma:
   - empieza con una guarda que inserta NULL en `abort_guard` si la base ya tiene dispositivos o registros del negocio, para no pisar una base viva;
   - vacía las tablas que sembraron las migraciones y carga las filas;
   - reaplica cada entrada de `erasure/` como borrado del sistema, con su propia fila de `change_log`;
   - rota la época y fija `restored_at_seq` al corte.
8. **Sin elevar `seq` a mano.** El ADR dice «se eleva seq». Aquí no hace falta: cada push y cada pull comparan la época, y un dispositivo que cambia de época vuelve a leer desde el cursor 0. Además, D1 no garantiza acceso a `sqlite_sequence`.
9. **El formato es compartido.** `src/backup-format.ts` no importa nada y solo usa WebCrypto, así que lo usan el Worker y el script de Node 24, que quita los tipos al cargarlo.
10. **Ensayo automatizado.** En workerd, dos dispositivos ficticios crean y sincronizan, corre el respaldo, siguen los cambios (una clienta borrada, un registro nuevo confirmado y ediciones pendientes) y se pierde la base. La restauración carga la copia en la misma base, que hace de base nueva. Los dispositivos reciben `epoch_changed` y se comprueba el estado final.
