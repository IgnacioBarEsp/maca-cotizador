#!/usr/bin/env node
// Producción de MACA (#65): llave de respaldo, configuración de despliegue, compuertas del flujo, estado del
// respaldo y cuentas autorizadas. Nunca imprime valores de secretos ni filas de datos.
//
//   node scripts/produccion.mjs verificar-llave --archivo <llave-publica.jwk>
//       Antes de subir la llave a GitHub: comprueba que es pública y que el Worker la acepta; imprime la huella
//       y la forma limpia ({kty, n, e, alg}) para pegar. Si trae una parte privada, falla sin mostrarla.
//   node scripts/produccion.mjs configurar [--salida wrangler.deploy.jsonc]
//       Arma la copia de despliegue desde wrangler.app.jsonc con las variables PROD_* del entorno.
//   node scripts/produccion.mjs version-anterior --config <archivo>
//       Imprime «anterior=<id>» (una sola versión activa al 100 %) o «nuevo» solo si Cloudflare responde que el
//       Worker no existe [code: 10007]. Cualquier otro error o reparto de tráfico: sale con 1.
//   node scripts/produccion.mjs revisar-migraciones --config <archivo>
//       Lista las migraciones remotas pendientes y falla si alguna borra, cambia o renombra datos sin
//       «-- destructiva-aprobada: <motivo>» en su primera línea.
//   node scripts/produccion.mjs confirmar-version --config <archivo> --registro <salida-de-wrangler-deploy>
//       Comprueba que la versión que acaba de publicar wrangler deploy es la única activa al 100 %.
//   node scripts/produccion.mjs estado-respaldo --config <archivo> [--max-horas 48]
//       Lee respaldo/estado del KV remoto; sale con 1 si no está bien.
//   node scripts/produccion.mjs lista-cuentas --config <archivo>
//   node scripts/produccion.mjs alta-cuenta --config <archivo> --uid <uid> [--ejecutar si]
//   node scripts/produccion.mjs baja-cuenta --config <archivo> --uid <uid> [--ejecutar si --dispositivos-sincronizados si]
//       Cuentas del allowlist de D1. Alta y baja solo imprimen el comando si no llevan --ejecutar si.
//       Comunes: --local si y --persistir-en <carpeta> para probar contra una D1 local.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { importPublicKey, keyThumbprint } from '../src/backup-format.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const SERVER = join(HERE, '..');
const WRANGLER = join(SERVER, 'node_modules', 'wrangler', 'bin', 'wrangler.js');

/** Valores obligatorios del entorno «produccion» que necesita la copia de despliegue. */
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

/**
 * Valores de QA que producción no puede repetir. El flujo los recibe como SHA-256 desde un job del entorno «qa»,
 * así que ni este script ni el entorno «produccion» ven los valores de QA.
 */
export const QA_HASHES = {
  PROD_CLOUDFLARE_ACCOUNT_ID: 'QA_SHA256_CLOUDFLARE_ACCOUNT_ID',
  PROD_WORKER_NAME: 'QA_SHA256_WORKER_NAME',
  PROD_D1_DATABASE_NAME: 'QA_SHA256_D1_DATABASE_NAME',
  PROD_D1_DATABASE_ID: 'QA_SHA256_D1_DATABASE_ID',
  PROD_KV_NAMESPACE_ID: 'QA_SHA256_KV_NAMESPACE_ID',
  PROD_EXPO_PUBLIC_API_URL: 'QA_SHA256_EXPO_PUBLIC_API_URL',
};

const PLACEHOLDERS = new Set(['local-only', 'maca-product-sync', 'maca-producto-ficticio']);
const HEX32 = /^[0-9a-f]{32}$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BASE64URL = /^[A-Za-z0-9_-]+$/;
const WORKER_NAME = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
/** Un uid de Firebase tiene hasta 128 caracteres; los de la consola son 28 alfanuméricos. Sin comillas ni espacios. */
const UID = /^[A-Za-z0-9_-]{1,128}$/;
/** Miembros que puede traer la llave pública; cualquier otro (d, D, «d », p, un objeto anidado…) se rechaza. */
const JWK_MEMBERS = new Set(['kty', 'n', 'e', 'alg', 'use', 'key_ops', 'ext', 'kid']);
const PRIVATE_MEMBERS = ['d', 'p', 'q', 'dp', 'dq', 'qi', 'oth'];
const VERSION_LINE = /Current Version ID:\s*([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

const ACCOUNT_OPTIONS = ['config', 'local', 'persistir-en'];
const ALLOWED_OPTIONS = {
  'verificar-llave': ['archivo'],
  configurar: ['salida'],
  'version-anterior': ['config'],
  'revisar-migraciones': ['config'],
  'confirmar-version': ['config', 'registro'],
  'estado-respaldo': ['config', 'max-horas'],
  'lista-cuentas': ACCOUNT_OPTIONS,
  'alta-cuenta': [...ACCOUNT_OPTIONS, 'uid', 'ejecutar'],
  'baja-cuenta': [...ACCOUNT_OPTIONS, 'uid', 'ejecutar', 'dispositivos-sincronizados'],
};

/** Parses `--name value` pairs and refuses options the command does not take. */
export function options(args, allowed) {
  const parsed = {};
  for (let index = 0; index < args.length; index += 2) {
    const name = args[index];
    const value = args[index + 1];
    if (!name?.startsWith('--') || value === undefined || value.startsWith('--')) throw new Error(`opcion_invalida:${name ?? ''}`);
    const key = name.slice(2);
    if (allowed && !allowed.includes(key)) throw new Error(`opcion_desconocida:${name}`);
    if (key in parsed) throw new Error(`opcion_repetida:${name}`);
    parsed[key] = value;
  }
  return parsed;
}

const filled = (value) => typeof value === 'string' && value.trim().length > 0;
const sha256 = (text) => createHash('sha256').update(text).digest('hex');
const normalUrl = (text) => text.trim().replace(/\/$/, '');

/**
 * Checks MACA's public key and rebuilds it from kty, n and e only. Returns { publicJwk, thumbprint }.
 * Throws llave_privada (naming the members, never their values) or llave_invalida.
 */
export async function checkPublicJwk(text) {
  let jwk;
  try {
    jwk = JSON.parse(text);
  } catch {
    throw new Error('llave_invalida:no es JSON');
  }
  if (jwk === null || typeof jwk !== 'object' || Array.isArray(jwk)) throw new Error('llave_invalida:no es un objeto JWK');
  const unknown = Object.keys(jwk).filter((member) => !JWK_MEMBERS.has(member));
  if (unknown.length) {
    // Las partes privadas de RSA (RFC 7518, 6.3.2) se nombran; el resto solo se cuenta, por si trae datos.
    const privateParts = unknown.filter((member) => PRIVATE_MEMBERS.includes(member));
    if (privateParts.length) throw new Error(`llave_privada:${privateParts.join(',')}`);
    throw new Error(`llave_invalida:trae ${unknown.length} campo(s) que una llave pública no lleva`);
  }
  const { kty, n, e, alg, use, key_ops: ops, ext, kid } = jwk;
  if (kty !== 'RSA') throw new Error('llave_invalida:kty no es RSA');
  if (typeof n !== 'string' || typeof e !== 'string' || !BASE64URL.test(n) || !BASE64URL.test(e)) {
    throw new Error('llave_invalida:n y e deben ser base64url sin relleno');
  }
  if (alg !== undefined && alg !== 'RSA-OAEP-256') throw new Error('llave_invalida:alg debe ser RSA-OAEP-256');
  if (use !== undefined && use !== 'enc') throw new Error('llave_invalida:use debe ser enc');
  if (ops !== undefined && (!Array.isArray(ops) || ops.some((op) => !['wrapKey', 'encrypt'].includes(op)))) {
    throw new Error('llave_invalida:key_ops solo puede tener wrapKey o encrypt');
  }
  if (ext !== undefined && typeof ext !== 'boolean') throw new Error('llave_invalida:ext debe ser booleano');
  if (kid !== undefined && typeof kid !== 'string') throw new Error('llave_invalida:kid debe ser texto');
  const publicJwk = JSON.stringify({ kty, n, e, alg: 'RSA-OAEP-256' });
  try {
    await importPublicKey(publicJwk);
  } catch {
    throw new Error('llave_invalida:el Worker no la acepta (RSA de 3072 bits o más)');
  }
  return { publicJwk, thumbprint: await keyThumbprint(publicJwk) };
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
  check('PROD_WORKER_NAME', (v) => WORKER_NAME.test(v), 'no es un nombre de Worker válido (minúsculas, números y guiones)');
  for (const name of ['PROD_WORKER_NAME', 'PROD_D1_DATABASE_NAME', 'PROD_FIREBASE_PROJECT_ID']) {
    check(name, (v) => !PLACEHOLDERS.has(v), 'tiene el valor de ejemplo de wrangler.app.jsonc');
  }
  let host = '';
  check('PROD_EXPO_PUBLIC_API_URL', (v) => {
    try {
      const url = new URL(v);
      host = url.hostname;
      return url.protocol === 'https:' && url.origin === normalUrl(v);
    } catch {
      return false;
    }
  }, 'debe ser un origen HTTPS sin ruta');
  // Sin dominio propio, el origen es el workers.dev del mismo Worker (workers_dev: true en la copia).
  if (host && filled(env.PROD_WORKER_NAME) && WORKER_NAME.test(value('PROD_WORKER_NAME'))) {
    if (!new RegExp(`^${value('PROD_WORKER_NAME')}\\.[a-z0-9-]+\\.workers\\.dev$`).test(host)) {
      problems.push('PROD_EXPO_PUBLIC_API_URL no es el workers.dev de PROD_WORKER_NAME');
    }
  }
  for (const [name, qaHash] of Object.entries(QA_HASHES)) {
    if (!filled(env[name]) || !filled(env[qaHash])) continue;
    const mine = name === 'PROD_EXPO_PUBLIC_API_URL' ? normalUrl(value(name)) : value(name);
    if (sha256(mine) === value(qaHash).toLowerCase()) problems.push(`${name} es el mismo valor que QA`);
  }

  let key;
  if (filled(env.PROD_BACKUP_PUBLIC_JWK)) {
    try {
      key = await checkPublicJwk(value('PROD_BACKUP_PUBLIC_JWK'));
    } catch (error) {
      const [code, detail] = String(error.message).split(/:(.*)/s);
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
    // Wrangler pisa en cada deploy las variables puestas en el panel: la llave tiene que ir aquí, ya limpia.
    BACKUP_PUBLIC_JWK: key.publicJwk,
  };
  return { config, thumbprint: key.thumbprint };
}

/** The single version at 100 % of the newest deployment, or null. */
export function activeVersion(listJson) {
  let deployments;
  try {
    deployments = JSON.parse(listJson);
  } catch {
    return null;
  }
  if (!Array.isArray(deployments) || !deployments.length) return null;
  const newest = [...deployments].sort((a, b) => Date.parse(b?.created_on) - Date.parse(a?.created_on))[0]?.versions;
  if (!Array.isArray(newest) || newest.length !== 1 || newest[0]?.percentage !== 100) return null;
  return UUID.test(newest[0]?.version_id ?? '') ? newest[0].version_id : null;
}

/** Decides from `wrangler deployments list --json` whether there is a version to return to, or the Worker is new. */
export function previousVersion({ status, stdout = '', stderr = '' }) {
  if (status === 0) {
    const id = activeVersion(stdout);
    if (!id) return { ok: false, mensaje: 'producción no tiene una única versión activa al 100 %; no se migra ni se publica' };
    return { ok: true, linea: `anterior=${id}` };
  }
  // Solo el error exacto de Worker inexistente permite un primer despliegue; cualquier otro detiene el flujo.
  if (/\[code: 10007\]/.test(`${stdout}\n${stderr}`)) return { ok: true, linea: 'nuevo' };
  return { ok: false, mensaje: 'no se pudo leer la versión activa de producción; no se migra ni se publica' };
}

/** Replaces string literals and quoted names with placeholders and comments with a space. */
export function sqlWithoutCommentsOrStrings(sql) {
  let out = '';
  for (let i = 0; i < sql.length; i += 1) {
    const char = sql[i];
    if (char === "'" || char === '"' || char === '`') {
      let j = i + 1;
      while (j < sql.length && !(sql[j] === char && sql[j + 1] !== char)) j += sql[j] === char ? 2 : 1;
      out += char === "'" ? "''" : 'x';
      i = j;
    } else if (char === '[') {
      const end = sql.indexOf(']', i + 1);
      out += 'x';
      i = end < 0 ? sql.length : end;
    } else if (char === '-' && sql[i + 1] === '-') {
      const end = sql.indexOf('\n', i);
      out += ' ';
      i = end < 0 ? sql.length : end;
    } else if (char === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      out += ' ';
      i = end < 0 ? sql.length : end + 1;
    } else {
      out += char;
    }
  }
  return out.replace(/\s+/g, ' ');
}

const DESTRUCTIVE = [
  ['DROP', /\bDROP\s+(?:TABLE|VIEW|INDEX|TRIGGER|COLUMN)\b/i],
  ['ALTER TABLE con DROP o RENAME', /\bALTER\s+TABLE\b[^;]*\b(?:DROP|RENAME)\b/i],
  ['DELETE', /\bDELETE\s+FROM\b/i],
  ['UPDATE', /\bUPDATE\s+(?:OR\s+\w+\s+)?[\w.]+\s+SET\b/i],
  ['REPLACE', /\b(?:REPLACE\s+INTO|INSERT\s+OR\s+REPLACE)\b/i],
  ['TRUNCATE', /\bTRUNCATE\b/i],
];

/** Destructive statements in a migration, and whether its first line approves them. */
export function migrationReview(sql) {
  const firstLine = sql.split(/\r?\n/, 1)[0] ?? '';
  const approved = /^--\s+destructiva-aprobada:\s+\S.*$/.test(firstLine);
  const body = sqlWithoutCommentsOrStrings(sql);
  const reasons = DESTRUCTIVE.filter(([, pattern]) => pattern.test(body)).map(([name]) => name);
  return { reasons, approved };
}

/** Pending migration file names from `wrangler d1 migrations list`, or null when the output is unclear. */
export function pendingMigrations(output) {
  const marker = output.indexOf('Migrations to be applied:');
  if (marker < 0) return /No migrations to apply/i.test(output) ? [] : null;
  const names = output.slice(marker).match(/\b[\w.-]+\.sql\b/g) ?? [];
  return names.length ? [...new Set(names)] : null;
}

/** Version id printed by `wrangler deploy`. */
export function deployedVersion(log) {
  return VERSION_LINE.exec(log)?.[1] ?? null;
}

/**
 * Decides whether the backup status needs attention.
 * `read` is { kind: 'valor' | 'no_encontrado' | 'no_legible', text }. Returns { alerta, mensaje } with
 * the state, date and age only.
 */
export function backupAlert(read, now = new Date(), maxHours = 48) {
  if (read.kind === 'no_legible') return { alerta: true, mensaje: 'no se pudo leer respaldo/estado (credenciales, red o configuración); no se sabe si hay respaldo' };
  if (read.kind === 'no_encontrado' || !filled(read.text)) return { alerta: true, mensaje: 'respaldo/estado no existe: el cron no ha corrido nunca o no arrancó' };
  let status;
  try {
    status = JSON.parse(read.text);
  } catch {
    return { alerta: true, mensaje: 'respaldo/estado no se puede interpretar (no es JSON)' };
  }
  const at = Date.parse(status?.en ?? '');
  const minutes = Number.isFinite(at) ? Math.floor((now.getTime() - at) / 60_000) : null;
  const age = minutes === null ? 'sin fecha' : `hace ${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  if (status?.estado === 'sin_llave') return { alerta: true, mensaje: `sin_llave (${age}): el Worker desplegado no tiene BACKUP_PUBLIC_JWK válida; no hay respaldo` };
  if (status?.estado === 'error') return { alerta: true, mensaje: `error en la copia ${status.id ?? '?'} (${age}): revisar el Workflow maca-respaldo` };
  if (status?.estado !== 'ok') return { alerta: true, mensaje: `estado desconocido (${age})` };
  if (minutes === null) return { alerta: true, mensaje: 'ok pero sin fecha legible' };
  if (minutes < -5) return { alerta: true, mensaje: 'ok con fecha en el futuro: reloj o estado inconsistente' };
  if (minutes > maxHours * 60) return { alerta: true, mensaje: `la última copia buena (${status.id ?? '?'}) es de ${age}, más de ${maxHours} h` };
  return { alerta: false, mensaje: `ok: copia ${status.id ?? '?'} de ${age}` };
}

/** Maps a `wrangler kv key get --text` run to a read for backupAlert. */
export function kvRead({ status, stdout = '', stderr = '' }) {
  const text = stdout.trim();
  // Wrangler escribe «Value not found» y sale con 0 si la llave no existe en local; en remoto, el 404 sale con error.
  if (status === 0) return text === 'Value not found' ? { kind: 'no_encontrado' } : { kind: 'valor', text };
  return /- 404:/.test(`${stdout}\n${stderr}`) ? { kind: 'no_encontrado' } : { kind: 'no_legible' };
}

/** SQL for one allowlist account; refuses anything that is not a plain Firebase uid. */
export function allowlistSql(uid) {
  if (!UID.test(uid ?? '')) throw new Error('uid_invalido: solo letras, números, - y _, hasta 128');
  return {
    insert: `INSERT INTO allowlist (uid) VALUES ('${uid}') ON CONFLICT (uid) DO NOTHING`,
    remove: `DELETE FROM allowlist WHERE uid = '${uid}'`,
    check: `SELECT COUNT(*) AS n FROM allowlist WHERE uid = '${uid}'`,
    devices: `SELECT COUNT(*) AS n FROM devices WHERE uid = '${uid}' AND revoked_at IS NULL`,
    // Mismo formato que auth.ts (toISOString). No se borran filas de devices: el código es la autoría (D-014).
    revoke: `UPDATE devices SET revoked_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE uid = '${uid}' AND revoked_at IS NULL`,
  };
}

export const LIST_SQL = 'SELECT a.uid AS uid, COUNT(d.id) AS dispositivos FROM allowlist a LEFT JOIN devices d ON d.uid = a.uid AND d.revoked_at IS NULL GROUP BY a.uid ORDER BY a.uid';

function runWrangler(args) {
  const result = spawnSync(process.execPath, [WRANGLER, ...args], { cwd: SERVER, encoding: 'utf8' });
  return { status: result.status ?? 1, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

function succeed(result, what) {
  if (result.status !== 0) throw new Error(`wrangler_fallo:${what}`);
  return result.stdout;
}

/** Rows of the first statement of `wrangler d1 execute --json`. */
export function rowsFromJson(output) {
  let rows;
  try {
    rows = JSON.parse(output)?.[0]?.results;
  } catch {
    throw new Error('salida_inesperada');
  }
  if (!Array.isArray(rows)) throw new Error('salida_inesperada');
  return rows;
}

export function countFromJson(output) {
  const n = rowsFromJson(output)[0]?.n;
  if (typeof n !== 'number') throw new Error('salida_inesperada');
  return n;
}

/** Worker, database and target of a wrangler config, to show before touching accounts. */
export function describeTarget(configText, local) {
  const config = JSON.parse(configText.replace(/^\s*\/\/.*$/gm, ''));
  const database = config.d1_databases?.[0]?.database_name ?? '?';
  return `Worker ${config.name ?? '?'}, base ${database}, ${local ? 'LOCAL' : 'REMOTA'}`;
}

function required(parsed, name) {
  if (!parsed[name]) throw new Error(`falta_opcion:--${name}`);
  return parsed[name];
}

export async function main(argv, { env = process.env, print = console.log, run = runWrangler, now = new Date(), cwd = process.cwd() } = {}) {
  const [command, ...rest] = argv;
  if (!Object.hasOwn(ALLOWED_OPTIONS, command ?? '')) throw new Error(`comando_desconocido: usa ${Object.keys(ALLOWED_OPTIONS).join(', ')}`);
  const parsed = options(rest, ALLOWED_OPTIONS[command]);
  const resolvePath = (path) => (isAbsolute(path) ? path : join(cwd, path));

  if (command === 'verificar-llave') {
    let text;
    try {
      text = readFileSync(resolvePath(required(parsed, 'archivo')), 'utf8');
    } catch (error) {
      if (String(error.message).startsWith('falta_opcion')) throw error;
      throw new Error('no_se_pudo_leer_el_archivo');
    }
    const { publicJwk, thumbprint } = await checkPublicJwk(text.trim());
    print(`PASS llave pública. Huella: ${thumbprint}`);
    print('Pega esta línea, sin cambios, como valor del secreto PROD_BACKUP_PUBLIC_JWK:');
    print(publicJwk);
    return 0;
  }
  if (command === 'configurar') {
    const output = parsed.salida ? resolvePath(parsed.salida) : join(SERVER, 'wrangler.deploy.jsonc');
    const { config, thumbprint } = await productionConfig(readFileSync(join(SERVER, 'wrangler.app.jsonc'), 'utf8'), env);
    writeFileSync(output, JSON.stringify(config), { mode: 0o600 });
    print(`Configuración de producción lista. Huella de la llave pública de respaldo: ${thumbprint}`);
    return 0;
  }

  const config = required(parsed, 'config');
  if (command === 'version-anterior') {
    const decision = previousVersion(run(['deployments', 'list', '--json', '--config', config]));
    print(decision.ok ? decision.linea : `FAIL ${decision.mensaje}`);
    return decision.ok ? 0 : 1;
  }
  if (command === 'revisar-migraciones') {
    const listed = run(['d1', 'migrations', 'list', 'DB', '--remote', '--config', config]);
    const pending = listed.status === 0 ? pendingMigrations(`${listed.stdout}\n${listed.stderr}`) : null;
    if (pending === null) {
      print('FAIL no se pudieron identificar las migraciones pendientes; no se aplica ninguna');
      return 1;
    }
    let blocked = 0;
    for (const name of pending) {
      let sql;
      try {
        sql = readFileSync(join(SERVER, 'migrations', name), 'utf8');
      } catch {
        print(`FAIL falta el archivo de la migración pendiente ${name}`);
        blocked += 1;
        continue;
      }
      const { reasons, approved } = migrationReview(sql);
      if (!reasons.length) print(`pendiente ${name}`);
      else if (approved) print(`AVISO ${name}: destructiva aprobada (${reasons.join(', ')})`);
      else {
        print(`FAIL ${name}: ${reasons.join(', ')} sin «-- destructiva-aprobada: <motivo>» en la primera línea`);
        blocked += 1;
      }
    }
    if (!pending.length) print('Sin migraciones pendientes.');
    return blocked ? 1 : 0;
  }
  if (command === 'confirmar-version') {
    let log = '';
    try {
      log = readFileSync(resolvePath(required(parsed, 'registro')), 'utf8');
    } catch (error) {
      if (String(error.message).startsWith('falta_opcion')) throw error;
    }
    const expected = deployedVersion(log);
    if (!expected) {
      print('FAIL wrangler deploy no informó la versión publicada');
      return 1;
    }
    const listed = run(['deployments', 'list', '--json', '--config', config]);
    const active = listed.status === 0 ? activeVersion(listed.stdout) : null;
    if (active !== expected) {
      print('FAIL la versión activa no es la que se acaba de publicar');
      return 1;
    }
    print(`PASS versión publicada activa al 100 %: ${expected}`);
    return 0;
  }
  if (command === 'estado-respaldo') {
    const maxHours = parsed['max-horas'] === undefined ? 48 : Number(parsed['max-horas']);
    if (!Number.isInteger(maxHours) || maxHours < 1) throw new Error('max_horas_invalido');
    const read = kvRead(run(['kv', 'key', 'get', 'respaldo/estado', '--binding', 'KV', '--remote', '--text', '--config', config]));
    const { alerta, mensaje } = backupAlert(read, now, maxHours);
    print(`${alerta ? 'ALERTA' : 'PASS'} respaldo: ${mensaje}`);
    return alerta ? 1 : 0;
  }

  // Cuentas del allowlist.
  if (parsed.local !== undefined && parsed.local !== 'si') throw new Error('opcion_invalida:--local solo acepta si');
  if (parsed.ejecutar !== undefined && parsed.ejecutar !== 'si') throw new Error('opcion_invalida:--ejecutar solo acepta si');
  if (parsed['dispositivos-sincronizados'] !== undefined && parsed['dispositivos-sincronizados'] !== 'si') {
    throw new Error('opcion_invalida:--dispositivos-sincronizados solo acepta si');
  }
  const local = parsed.local === 'si';
  const sql = command === 'lista-cuentas' ? null : allowlistSql(parsed.uid);
  const base = ['d1', 'execute', 'DB', local ? '--local' : '--remote', ...(parsed['persistir-en'] ? ['--persist-to', parsed['persistir-en']] : []), '--config', config];
  let target;
  try {
    target = describeTarget(readFileSync(resolvePath(config), 'utf8'), local);
  } catch {
    throw new Error('no_se_pudo_leer_la_configuracion');
  }
  print(`Destino: ${target}`);
  const query = (statement, what) => succeed(run([...base, '--json', '--command', statement]), what);

  if (command === 'lista-cuentas') {
    const rows = rowsFromJson(query(LIST_SQL, 'lista'));
    print(`${rows.length} cuenta(s) en el allowlist.`);
    for (const row of rows) print(`- ${row.uid}: ${row.dispositivos} dispositivo(s) activo(s)`);
    return 0;
  }
  const execute = parsed.ejecutar === 'si';
  const shown = (statement) => `node node_modules/wrangler/bin/wrangler.js ${base.join(' ')} --command "${statement}"`;
  if (command === 'alta-cuenta') {
    if (!execute) {
      print('Comando (no se ejecutó; agrega --ejecutar si):');
      print(shown(sql.insert));
      return 0;
    }
    succeed(run([...base, '--yes', '--command', sql.insert]), 'alta');
    const n = countFromJson(query(sql.check, 'comprobacion'));
    print(n === 1 ? 'PASS alta: la cuenta está en el allowlist (1 fila).' : `FAIL alta: se esperaba 1 fila y hay ${n}.`);
    return n === 1 ? 0 : 1;
  }
  // baja-cuenta: al salir del allowlist, sus dispositivos borran lo local, incluido lo no sincronizado (A18).
  if (countFromJson(query(sql.check, 'comprobacion')) === 0) {
    print('La cuenta no está en el allowlist; no hay nada que dar de baja.');
    return 0;
  }
  const devices = countFromJson(query(sql.devices, 'dispositivos'));
  print(`La cuenta tiene ${devices} dispositivo(s) activo(s). Al darla de baja se revocan, y borran sus datos locales, incluido lo no sincronizado.`);
  if (!execute || parsed['dispositivos-sincronizados'] !== 'si') {
    print('No se ejecutó. Sincroniza antes cada dispositivo de la cuenta y repite con --ejecutar si --dispositivos-sincronizados si.');
    print(`Comandos: ${shown(sql.remove)}`);
    print(`          ${shown(sql.revoke)}`);
    return 0;
  }
  // Guía 07, sección 7: quitarla del allowlist y revocar sus dispositivos, para que no vuelvan a entrar si la
  // cuenta se da de alta otra vez.
  succeed(run([...base, '--yes', '--command', sql.remove]), 'baja');
  succeed(run([...base, '--yes', '--command', sql.revoke]), 'revocacion');
  const n = countFromJson(query(sql.check, 'comprobacion'));
  const active = countFromJson(query(sql.devices, 'dispositivos'));
  if (n !== 0) print(`FAIL baja: la cuenta sigue en el allowlist (${n}).`);
  if (active !== 0) print(`FAIL baja: quedan ${active} dispositivo(s) sin revocar.`);
  if (n !== 0 || active !== 0) return 1;
  print(`PASS baja: la cuenta ya no está en el allowlist y sus ${devices} dispositivo(s) quedaron revocados.`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  }).catch((error) => {
    console.error(String(error.message));
    process.exitCode = 1;
  });
}
