# Spikes del ADR #88: arquitectura universal de producción

Estos son micro-spikes aislados del change `select-universal-production-architecture` ([#88](https://github.com/IgnacioBarEsp/maca-cotizador/issues/88)). Sirven para probar las incógnitas que deciden el ADR, antes de escribir código de producto. **No son código de producto.**

## Reglas de aislamiento

- **Datos:** solo datos ficticios. Nunca se cargan datos de MACA: ni nombres, teléfonos, recetas, costos o precios.
- **Cuentas:** solo las cuentas de desarrollo de Ignacio. Ningún recurso de producción ni cuenta de MACA.
- **Secretos:** nunca se versionan.
  - Viven en `.dev.vars`, en los secretos de Wrangler o en las variables de EAS.
  - Los identificadores reales de recursos van en `wrangler.deploy.jsonc`.
  - Esos archivos, las llaves de firma y las carpetas generadas están en `.gitignore`.
- **Pagos:** si un proveedor pide tarjeta o un plan de pago, el paso se detiene y decide Ignacio.

## Partes

| Carpeta | Qué es | Cómo se prueba |
|---|---|---|
| `protocol/` | Protocolo de sincronización v1 en TypeScript puro: tipos, motor del cliente, store en memoria y suite de contrato. No tiene dependencias. | Desde `server/` (contrato y simulador) y desde `client/` (contrato sobre IndexedDB, IndexedDB cifrado y SQLite). |
| `server/` | Cloudflare Worker con D1, KV, vínculo con Firebase, push y pull. Cuenta las sentencias de D1 de cada petición (máximo 50). | `npm test` corre todo en `workerd` local, sin cuenta ni red: atomicidad, guarda, presupuesto, vínculo, sincronización, sesión, contrato y simulador. |
| `client/` | App Expo SDK 57. En web usa IndexedDB, service worker, pestaña única y detección de `standalone`; `web-crypto.ts` es el prototipo del cifrado con una frase de acceso, que la app del spike todavía no usa. En Android usa SQLCipher con la llave en SecureStore, bloqueo con PIN o biometría y avisos locales con texto genérico. | `npm test` corre en Node la suite de contrato sobre IndexedDB, sobre IndexedDB cifrado y sobre la lógica SQL del adaptador nativo (`node:sqlite`, sin SQLCipher). La pantalla "Diagnóstico" la corre en el navegador o en el teléfono, sobre SQLCipher. |

## Cómo correr el servidor en local

```bash
cd spikes/production-architecture/server
npm ci
npm run typecheck
npm test
```

- **Variables del simulador:** `SIMULATOR_SEEDS` (12 por defecto) y `SIMULATOR_STEPS` (150 por defecto) controlan cuántas corridas hace.
- **Repetir una corrida:** si una semilla falla, el mensaje incluye la semilla para reproducirla.
- **Red:** las pruebas no salen a internet; solo la URL del JWKS de Google responde, y con una llave de prueba generada al arrancar.

## Qué decide cada prueba

| Prueba | Decisión del ADR que respalda |
|---|---|
| `atomicity.test.ts` | Cada operación se aplica en un solo `db.batch()` de D1, con una guarda que aborta el lote; no hace falta un Durable Object. |
| `guard.test.ts` | La guarda protege la ruta de la app cuando otro escritor cambia el registro entre la verificación previa y el lote. Sin la guarda, estas pruebas fallan. |
| `budget.test.ts` | Ninguna petición pasa de 50 sentencias de D1 (límite del plan gratuito); cada intento reserva 12, y el servidor responde un prefijo cuando no alcanzan. |
| `link.test.ts` | Firebase se usa solo para vincular. Solo entran las cuentas del allowlist, y el dispositivo recibe una credencial propia que se guarda como hash. |
| `sync.test.ts` | Último cambio aceptado por campo, cadena de ediciones, pedido único por cotización, pagos solo por anexión, el borrado gana, fusión de clientes y folio con sufijo. |
| `session.test.ts` | Revocación con borrado local, caducidad que conserva el outbox, cambio de época y versión de protocolo. |
| `contract.test.ts` | El contrato de `RecordStore` que deben cumplir IndexedDB y SQLCipher. |
| `simulator.test.ts` | El simulador de convergencia y su caso negativo. |

## Cómo correr el cliente

```bash
cd spikes/production-architecture/client
npm ci
npm run typecheck
npm test
npm run export:web
```

- **Para servir la web en el mismo origen que la API:** desde `server/`, `npm run dev:app` aplica las migraciones locales y abre `wrangler dev` en `http://localhost:8787`.
- **Sin cuenta de Firebase:** la app arranca en "modo local sin vincular". Lo capturado se queda en el navegador y se borra al vincular.
- **Variables locales:**
  - `EXPO_PUBLIC_FIREBASE_API_KEY` (la llave web de Firebase, pública por diseño);
  - `EXPO_PUBLIC_SPIKE_API_URL` (la URL del Worker, solo en Android).

  Van en `client/.env.local`, que Git ignora.
- **Archivos por plataforma:** Metro elige los archivos `.native.ts` en Android e iPhone, así que el bundle web no incluye `expo-sqlite`, SecureStore ni los avisos.
- **Build de Android:** usa `eas.json` (perfil `development`, APK interno). El `.easignore` de la raíz limita lo que se sube a EAS al cliente y al protocolo. Antes de cada primer build se corre `eas build:inspect --stage archive` hacia una carpeta fuera del repositorio y después `node scripts/check-eas-archive.mjs <carpeta>`; solo se compila si el resultado es PASA.

## Pruebas contra el Worker desplegado (opcionales)

Requieren la sesión de `wrangler` y `server/wrangler.deploy.jsonc`, que Git ignora. Las credenciales de los dispositivos de prueba se guardan en un directorio **fuera del repositorio**, y los scripts se niegan a escribir dentro de él.

```bash
cd spikes/production-architecture/server
npm run remote:seed -- <directorio-fuera-del-repo>
REMOTE_URL=<url-del-worker> REMOTE_SEED_DIR=<directorio-fuera-del-repo> npm run remote:test
npm run remote:teardown -- <directorio-fuera-del-repo>
```

- **Sin esas variables:** la suite remota queda en SKIP, que nunca cuenta como PASS.
- **Limpieza:** `remote:teardown` revoca los dispositivos sembrados y quita la cuenta de prueba del allowlist.
- **Diagnóstico:** el Worker del spike responde `x-spike-d1-statements` y `x-spike-batch-retries` en push y pull, para que las pruebas remotas vean el presupuesto y la guarda en D1 real. No forman parte del protocolo de producto.

## `app.json` y la cuenta de Expo

`eas init` agrega a `client/app.json` el `owner` y el `extra.eas.projectId` de la cuenta de Expo. Son identificadores de cuenta y **no se versionan**:
- la versión publicada de `app.json` no los incluye, y la copia local queda igual a la publicada;
- sus valores se guardan en `client/.env.eas.local`, que Git ignora;
- para volver a compilar el spike, se vuelve a correr `eas init` o se copian esos valores a la copia local solo mientras se compila. Antes de cualquier commit se revisa que `app.json` no los tenga.
