#!/usr/bin/env node
// Producción de MACA (#65): configuración de despliegue, estado del respaldo y alta de cuentas autorizadas.
//
//   node scripts/produccion.mjs configurar [--salida wrangler.deploy.jsonc]
//       Arma la copia de despliegue desde wrangler.app.jsonc con las variables PROD_* del entorno.
//       Termina en error si falta alguna, si BACKUP_PUBLIC_JWK no es una llave pública RSA que el Worker acepte,
//       o si trae una parte privada (d, p, q, dp, dq, qi, oth). Imprime solo nombres y la huella de la llave pública.
//   node scripts/produccion.mjs estado-respaldo --config wrangler.deploy.jsonc [--max-horas 48]
//       Lee respaldo/estado del KV remoto. Sale con código 1 si dice sin_llave o error, si falta,
//       o si la última copia buena tiene más de --max-horas. Imprime solo el estado, la fecha y la edad.
//   node scripts/produccion.mjs alta-cuenta --config wrangler.deploy.jsonc --uid <uid> [--ejecutar si]
//       Agrega una cuenta de Firebase al allowlist de D1. Sin --ejecutar solo imprime el comando.
//       Con --ejecutar si, inserta (sin duplicar) y comprueba que quedó una fila con ese uid.
//
// Nunca imprime valores de secretos ni filas de datos.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { importPublicKey, keyThumbprint } from '../src/backup-format.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const SERVER = join(HERE, '..');
const WRANGLER = join(SERVER, 'node_modules', 'wrangler', 'bin', 'wrangler.js');

/** Variables obligatorias del entorno «produccion» que necesita la copia de despliegue. */
export const REQUIRED = [
  'PROD_CLOUDFLARE_ACCOUNT_ID',
  'PROD_WORKER_NAME',
  'PROD_D1_DATABASE_NAME',
  'PROD_D1_DATABASE_ID',
  'PROD_KV_NAMESPACE_ID',
  'PROD_FIREBASE_PROJECT_ID',
  'PROD_BACKUP_PUBLIC_JWK',
  'PROD_EXPO_PUBLIC_API_URL',
];

/** Valores de ejemplo de wrangler.app.jsonc: nunca deben llegar a producción. */
const PLACEHOLDERS = new Set(['local-only', 'maca-product-sync', 'maca-producto-ficticio']);
/** Miembros privados de un JWK RSA (RFC 7518, sección 6.3.2). */
const PRIVATE_MEMBERS = ['d', 'p', 'q', 'dp', 'dq', 'qi', 'oth'];
const HEX32 = /^[0-9a-f]{32}$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Un uid de Firebase tiene hasta 128 caracteres; los de la consola son 28 alfanuméricos. Sin comillas ni espacios. */
const UID = /^[A-Za-z0-9_-]{1,128}$/;

/** Parses `--name value` pairs. */
export function options(args) {
  const parsed = {};
  for (let index = 0; index < args.length; index += 2) {
    const name = args[index];
    const value = args[index + 1];
    if (!name?.startsWith('--') || value === undefined || value.startsWith('--')) throw new Error(`opcion_invalida:${name ?? ''}`);
    parsed[name.slice(2)] = value;
  }
  return parsed;
}

const filled = (value) => typeof value === 'string' && value.trim().length > 0;

/**
 * Comprueba que el texto es una llave pública RSA que el Worker acepta (misma función que usa el respaldo).
 * Devuelve su huella RFC 7638. Lanza llave_privada si trae cualquier parte privada.
 */
export async function checkPublicJwk(text) {
  let jwk;
  try {
    jwk = JSON.parse(text);
  } catch {
    throw new Error('llave_invalida:no es JSON');
  }
  if (jwk === null || typeof jwk !== 'object' || Array.isArray(jwk)) throw new Error('llave_invalida:no es un objeto JWK');
  const leaked = PRIVATE_MEMBERS.filter((member) => member in jwk);
  if (leaked.length) throw new Error(`llave_privada:${leaked.join(',')}`);
  try {
    await importPublicKey(text);
  } catch {
    throw new Error('llave_invalida:el Worker no la acepta (kty RSA, n de 3072 bits o más, e)');
  }
  return keyThumbprint(text);
}

/**
 * Builds the production deploy config from wrangler.app.jsonc. Returns { config, thumbprint }.
 * Collects every problem and throws one error that names variables only, never their values.
 */
export async function productionConfig(baseText, env) {
  const problems = REQUIRED.filter((name) => !filled(env[name])).map((name) => `falta ${name}`);
  const value = (name) => env[name]?.trim();
  const check = (name, test, message) => {
    if (filled(env[name]) && !test(value(name))) problems.push(`${name} ${message}`);
  };
  check('PROD_CLOUDFLARE_ACCOUNT_ID', (v) => HEX32.test(v), 'no parece un ID de cuenta (32 hexadecimales)');
  check('PROD_D1_DATABASE_ID', (v) => UUID.test(v), 'no parece un ID de D1 (UUID)');
  check('PROD_KV_NAMESPACE_ID', (v) => HEX32.test(v), 'no parece un ID de KV (32 hexadecimales)');
  for (const name of ['PROD_WORKER_NAME', 'PROD_D1_DATABASE_NAME', 'PROD_FIREBASE_PROJECT_ID']) {
    check(name, (v) => !PLACEHOLDERS.has(v), 'tiene el valor de ejemplo de wrangler.app.jsonc');
  }
  check('PROD_EXPO_PUBLIC_API_URL', (v) => {
    try {
      const origin = new URL(v);
      return origin.protocol === 'https:' && origin.origin === v.replace(/\/$/, '');
    } catch {
      return false;
    }
  }, 'debe ser un origen HTTPS sin ruta');
  if (filled(env.PROD_EXPO_PUBLIC_API_URL) && filled(env.QA_EXPO_PUBLIC_API_URL)
    && value('PROD_EXPO_PUBLIC_API_URL').replace(/\/$/, '') === value('QA_EXPO_PUBLIC_API_URL').replace(/\/$/, '')) {
    problems.push('PROD_EXPO_PUBLIC_API_URL es el mismo origen que QA');
  }

  let thumbprint;
  if (filled(env.PROD_BACKUP_PUBLIC_JWK)) {
    try {
      thumbprint = await checkPublicJwk(value('PROD_BACKUP_PUBLIC_JWK'));
    } catch (error) {
      const [code, detail] = String(error.message).split(':');
      problems.push(code === 'llave_privada'
        ? `PROD_BACKUP_PUBLIC_JWK trae la parte privada (${detail}); usa solo la llave pública`
        : `PROD_BACKUP_PUBLIC_JWK no es válida: ${detail}`);
    }
  }
  if (problems.length) throw new Error(`configuracion_invalida:\n- ${problems.join('\n- ')}`);

  const config = JSON.parse(baseText.replace(/^\s*\/\/.*$/gm, ''));
  config.name = value('PROD_WORKER_NAME');
  config.account_id = value('PROD_CLOUDFLARE_ACCOUNT_ID');
  config.workers_dev = true;
  config.d1_databases[0].database_name = value('PROD_D1_DATABASE_NAME');
  config.d1_databases[0].database_id = value('PROD_D1_DATABASE_ID');
  config.kv_namespaces[0].id = value('PROD_KV_NAMESPACE_ID');
  config.vars = {
    ...config.vars,
    FIREBASE_PROJECT_ID: value('PROD_FIREBASE_PROJECT_ID'),
    // Wrangler pisa en cada deploy las variables puestas en el panel: la llave tiene que ir aquí.
    BACKUP_PUBLIC_JWK: value('PROD_BACKUP_PUBLIC_JWK'),
  };
  return { config, thumbprint };
}

/**
 * Decides whether the backup status needs attention. `statusText` is the raw value of respaldo/estado (or empty).
 * Returns { alerta: boolean, mensaje } with the state, date and age only.
 */
export function backupAlert(statusText, now = new Date(), maxHours = 48) {
  if (!filled(statusText)) return { alerta: true, mensaje: 'respaldo/estado está vacío: el cron no ha corrido nunca o no arrancó' };
  let status;
  try {
    status = JSON.parse(statusText);
  } catch {
    return { alerta: true, mensaje: 'respaldo/estado no es JSON' };
  }
  const at = Date.parse(status?.en ?? '');
  const hours = Number.isFinite(at) ? Math.floor((now.getTime() - at) / 3_600_000) : null;
  const age = hours === null ? 'sin fecha' : `hace ${hours} h`;
  if (status?.estado === 'sin_llave') return { alerta: true, mensaje: `sin_llave (${age}): el Worker desplegado no tiene BACKUP_PUBLIC_JWK válida; no hay respaldo` };
  if (status?.estado === 'error') return { alerta: true, mensaje: `error en la copia ${status.id ?? '?'} (${age}): revisar el Workflow maca-respaldo` };
  if (status?.estado !== 'ok') return { alerta: true, mensaje: `estado desconocido (${age})` };
  if (hours === null) return { alerta: true, mensaje: 'ok pero sin fecha legible' };
  if (hours > maxHours) return { alerta: true, mensaje: `la última copia buena (${status.id ?? '?'}) es de hace ${hours} h, más de ${maxHours} h` };
  return { alerta: false, mensaje: `ok: copia ${status.id ?? '?'} de hace ${hours} h` };
}

/** SQL for one allowlist account; refuses anything that is not a plain Firebase uid. */
export function allowlistSql(uid) {
  if (!UID.test(uid ?? '')) throw new Error('uid_invalido: solo letras, números, - y _, hasta 128');
  return {
    insert: `INSERT INTO allowlist (uid) VALUES ('${uid}') ON CONFLICT (uid) DO NOTHING`,
    check: `SELECT COUNT(*) AS n FROM allowlist WHERE uid = '${uid}'`,
  };
}

function runWrangler(args) {
  const result = spawnSync(process.execPath, [WRANGLER, ...args], { cwd: SERVER, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`wrangler_fallo:${args.slice(0, 3).join(' ')}`);
  return result.stdout;
}

/** Count of the first row of `wrangler d1 execute --json` output. */
export function countFromJson(output) {
  const parsed = JSON.parse(output);
  const n = parsed?.[0]?.results?.[0]?.n;
  if (typeof n !== 'number') throw new Error('salida_inesperada');
  return n;
}

export async function main(argv, { env = process.env, print = console.log, run = runWrangler, now = new Date() } = {}) {
  const [command, ...rest] = argv;
  const parsed = options(rest);
  if (command === 'configurar') {
    const output = parsed.salida ?? join(SERVER, 'wrangler.deploy.jsonc');
    const { config, thumbprint } = await productionConfig(readFileSync(join(SERVER, 'wrangler.app.jsonc'), 'utf8'), env);
    writeFileSync(output, JSON.stringify(config), { mode: 0o600 });
    print(`Configuración de producción lista. Huella de la llave pública de respaldo: ${thumbprint}`);
    return 0;
  }
  if (command === 'estado-respaldo') {
    if (!parsed.config) throw new Error('falta_opcion:--config');
    const maxHours = parsed['max-horas'] === undefined ? 48 : Number(parsed['max-horas']);
    if (!Number.isInteger(maxHours) || maxHours < 1) throw new Error('max_horas_invalido');
    let text = '';
    try {
      text = run(['kv', 'key', 'get', 'respaldo/estado', '--binding', 'KV', '--remote', '--text', '--config', parsed.config]);
    } catch {
      // Wrangler sale con error si la llave no existe; se trata igual que vacío.
      text = '';
    }
    const { alerta, mensaje } = backupAlert(text, now, maxHours);
    print(`${alerta ? 'ALERTA' : 'PASS'} respaldo: ${mensaje}`);
    return alerta ? 1 : 0;
  }
  if (command === 'alta-cuenta') {
    if (!parsed.config) throw new Error('falta_opcion:--config');
    const { insert, check } = allowlistSql(parsed.uid);
    const target = parsed.local === 'si' ? ['--local'] : ['--remote'];
    const persist = parsed['persistir-en'] ? ['--persist-to', parsed['persistir-en']] : [];
    const base = ['d1', 'execute', 'DB', ...target, ...persist, '--config', parsed.config];
    if (parsed.ejecutar !== 'si') {
      print('Comando (no se ejecutó; agrega --ejecutar si):');
      print(`node node_modules/wrangler/bin/wrangler.js ${base.join(' ')} --command "${insert}"`);
      return 0;
    }
    run([...base, '--yes', '--command', insert]);
    const n = countFromJson(run([...base, '--json', '--command', check]));
    print(n === 1 ? 'PASS alta: la cuenta está en el allowlist (1 fila).' : `FAIL alta: se esperaba 1 fila y hay ${n}.`);
    return n === 1 ? 0 : 1;
  }
  throw new Error('comando_desconocido: usa configurar, estado-respaldo o alta-cuenta');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  }).catch((error) => {
    console.error(String(error.message));
    process.exitCode = 1;
  });
}
