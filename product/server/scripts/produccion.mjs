#!/usr/bin/env node
// Producción de MACA (#65): llave de respaldo, configuración de despliegue, compuertas del flujo, estado del
// respaldo y cuentas autorizadas. Nunca imprime valores de secretos ni filas de datos.
//
//   node scripts/produccion.mjs verificar-llave --archivo <llave-publica.jwk>
//       Antes de subir la llave a GitHub: comprueba que es pública y que el Worker la acepta; imprime la huella
//       y la forma limpia ({kty, n, e, alg}) para pegar. Si trae una parte privada, falla sin mostrarla.
//   node scripts/produccion.mjs llave-taller --config <archivo>
//       «Publicar taller (producción)» (D-063): lee QA_BACKUP_PUBLIC_JWK, la comprueba como verificar-llave y la
//       escribe limpia en vars.BACKUP_PUBLIC_JWK de la copia de despliegue. Imprime solo la huella. Si falta o no es
//       una llave pública que el Worker acepte, sale con 1 sin tocar la copia: el flujo se detiene antes de migrar.
//   node scripts/produccion.mjs configurar [--salida wrangler.deploy.jsonc]
//       Arma la copia de despliegue desde wrangler.app.jsonc con las variables PROD_* del entorno. Exige las
//       huellas QA_SHA256_* de QA y se niega si producción repite un valor de QA. Exige la entrada aislada
//       (src/isolated.ts) y PROD_WORKSHOP_ID, que pasa a la variable WORKSHOP_ID del Worker (A1).
//   node scripts/produccion.mjs revisar-configuracion
//       Valida las variables PROD_* (sin comparar con QA) y no escribe nada. Lo usa el vigilante del respaldo.
//   node scripts/produccion.mjs configurar-lectura --salida <archivo>
//       Copia mínima (nombre, cuenta y KV) para leer respaldo/estado con un token que solo lee KV.
//   node scripts/produccion.mjs huellas-qa --tipo despliegue|apk
//       Imprime «nombre=sha256» de cada valor de QA normalizado; falla si falta alguno. Corre donde QA usa
//       esos valores: despliegue en el entorno «qa» (deploy-qa.yml), apk con los del repositorio (release-apk.yml).
//   node scripts/produccion.mjs huella-firma --archivo <almacen.p12>
//       Imprime «firma=<sha256 del certificado>» con MACA_ALMACEN_CLAVE y MACA_ALMACEN_ALIAS del entorno.
//   node scripts/produccion.mjs revisar-apk
//       Falla si la URL, la llave web de Firebase o el certificado de firma de producción son los de QA, o si
//       falta una referencia de QA.
//   node scripts/produccion.mjs revisar-firebase
//       Falla si PROD_EXPO_PUBLIC_FIREBASE_API_KEY es la de QA o es de otro proyecto que PROD_FIREBASE_PROJECT_ID.
//   node scripts/produccion.mjs revisar-subdominio
//       Con el token de despliegue: la cuenta tiene subdominio workers.dev y el origen es el Worker en él.
//   node scripts/produccion.mjs revisar-exportacion --dist <carpeta>
//       Antes de migrar: index.html con la raíz y el paquete de JavaScript, y ese archivo existe. Imprime la ruta.
//   node scripts/produccion.mjs version-anterior --config <archivo>
//       Imprime «anterior=<id>» (una sola versión activa al 100 %) o «nuevo» solo si Cloudflare responde que el
//       Worker no existe [code: 10007]. Cualquier otro error o reparto de tráfico: sale con 1.
//   node scripts/produccion.mjs revisar-migraciones --config <archivo>
//       Lista las migraciones remotas pendientes y falla si alguna borra, cambia o renombra datos sin
//       «-- destructiva-aprobada: <motivo>» en su primera línea.
//   node scripts/produccion.mjs respaldo-antes-de-migrar --config <archivo> [--max-horas 26] [--primer-despliegue si]
//       Antes de tocar D1: si hay migraciones pendientes, respaldo/estado tiene que estar en ok y tener menos de
//       --max-horas (26 por omisión: el cron corre cada día). Sin pendientes, pasa. Con --primer-despliegue si,
//       pasa solo si están pendientes todas las migraciones del repositorio y la base no tiene
//       ninguna tabla, vista, índice ni disparador propio (esquema real vacío, sin datos que respaldar).
//   node scripts/produccion.mjs punto-de-regreso --config <archivo>
//       Antes de migrar: pide a D1 el bookmark actual de Time Travel e imprime «PASS punto de regreso D1: <bookmark>».
//       Si Wrangler falla o no devuelve exactamente un bookmark, sale con 1: sin punto de regreso no se migra.
//   node scripts/produccion.mjs confirmar-version --config <archivo> --registro <salida-de-wrangler-deploy>
//       Comprueba que la versión que acaba de publicar wrangler deploy es la única activa al 100 %.
//   node scripts/produccion.mjs sembrar-marcas --config <archivo> [--local si]
//       Antes de publicar con la entrada aislada (E-443): toma WORKSHOP_ID y FIREBASE_PROJECT_ID de las vars de
//       <archivo>, siembra en D1 (meta) y KV solo las marcas que faltan y vuelve a leerlas. Si una marca existe con
//       otro valor, falla sin escribir nada: nunca sobrescribe.
//   node scripts/produccion.mjs estado-respaldo --config <archivo> [--max-horas 48]
//       Lee respaldo/estado del KV remoto; sale con 1 si no está bien.
//   node scripts/produccion.mjs lista-cuentas --config <archivo>
//   node scripts/produccion.mjs alta-cuenta --config <archivo> --uid <uid> [--ejecutar si]
//   node scripts/produccion.mjs baja-cuenta --config <archivo> --uid <uid> [--ejecutar si --dispositivos-sincronizados si] [--ultima-admin si]
//       Cuentas del allowlist de D1. Alta y baja solo imprimen el comando si no llevan --ejecutar si.
//       Comunes: --local si y --persistir-en <carpeta> para probar contra una D1 local.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { importPublicKey, isBackupId, keyThumbprint } from '../src/backup-format.ts';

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
  // Taller de la entrada aislada (decisión A1). No es secreto, pero sin él /api/v1 responde server_error.
  'PROD_WORKSHOP_ID',
];

/** Entrada que despliegan QA y producción (A1): marca cada petición, el cron y el respaldo con WORKSHOP_ID. */
export const ISOLATED_ENTRY = 'src/isolated.ts';
/** El mismo patrón que aceptan guardIsolatedWorkshop (src/index.ts) y src/isolated.ts. */
export const WORKSHOP_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;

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
  PROD_FIREBASE_PROJECT_ID: 'QA_SHA256_FIREBASE_PROJECT_ID',
  PROD_EXPO_PUBLIC_API_URL: 'QA_SHA256_EXPO_PUBLIC_API_URL',
  // El mismo taller en QA y producción no mezcla datos (D1 y KV son otros), pero sí confunde el despliegue (#552).
  PROD_WORKSHOP_ID: 'QA_SHA256_WORKSHOP_ID',
};

/**
 * Valores de QA que lee «huellas-qa» en el entorno «qa», con cómo se normalizan antes del SHA-256. Los IDs y
 * nombres de Cloudflare y Firebase no distinguen mayúsculas; el origen se compara como origen; la llave web de
 * Firebase sí distingue mayúsculas y solo se recorta.
 */
export const QA_SOURCES = {
  despliegue: [
    ['cloudflare_account_id', 'QA_CLOUDFLARE_ACCOUNT_ID', 'id'],
    ['worker_name', 'QA_WORKER_NAME', 'id'],
    ['d1_database_name', 'QA_D1_DATABASE_NAME', 'id'],
    ['d1_database_id', 'QA_D1_DATABASE_ID', 'id'],
    ['kv_namespace_id', 'QA_KV_NAMESPACE_ID', 'id'],
    ['firebase_project_id', 'QA_FIREBASE_PROJECT_ID', 'id'],
    ['workshop_id', 'QA_WORKSHOP_ID', 'id'],
    ['expo_public_api_url', 'QA_EXPO_PUBLIC_API_URL', 'url'],
    // La web de QA se exporta con la llave del entorno qa (deploy-qa.yml).
    ['expo_public_firebase_api_key', 'QA_EXPO_PUBLIC_FIREBASE_API_KEY', 'firebase_key'],
  ],
  apk: [
    ['expo_public_api_url', 'QA_EXPO_PUBLIC_API_URL', 'url'],
    ['expo_public_firebase_api_key', 'QA_EXPO_PUBLIC_FIREBASE_API_KEY', 'firebase_key'],
  ],
};
const PROD_KIND = { PROD_EXPO_PUBLIC_API_URL: 'url', PROD_EXPO_PUBLIC_FIREBASE_API_KEY: 'firebase_key' };
const SHA256_HEX = /^[0-9a-f]{64}$/;
/** Valores de wrangler.app.jsonc que el vigilante necesita para leer KV. */
const READ_ONLY_REQUIRED = ['PROD_CLOUDFLARE_ACCOUNT_ID', 'PROD_WORKER_NAME', 'PROD_KV_NAMESPACE_ID'];

const PLACEHOLDERS = new Set(['local-only', 'maca-product-sync', 'maca-producto-ficticio', 'taller-ficticio']);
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
  'llave-taller': ['config'],
  configurar: ['salida'],
  'version-anterior': ['config'],
  'revisar-migraciones': ['config'],
  'revisar-configuracion': [],
  'revisar-configuracion-taller': [],
  'configurar-lectura': ['salida'],
  'huellas-qa': ['tipo'],
  'huella-firma': ['archivo'],
  'revisar-apk': [],
  'revisar-exportacion': ['dist'],
  'revisar-firebase': [],
  'revisar-subdominio': [],
  'confirmar-version': ['config', 'registro'],
  'estado-respaldo': ['config', 'max-horas', 'via-api-kv'],
  'sembrar-marcas': ['config', 'local'],
  'respaldo-antes-de-migrar': ['config', 'max-horas', 'primer-despliegue'],
  'punto-de-regreso': ['config'],
  'lista-cuentas': ACCOUNT_OPTIONS,
  'alta-cuenta': [...ACCOUNT_OPTIONS, 'uid', 'ejecutar'],
  'baja-cuenta': [...ACCOUNT_OPTIONS, 'uid', 'ejecutar', 'dispositivos-sincronizados', 'ultima-admin'],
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

/** Normalizes a value before its SHA-256 is compared with QA's. */
export function normalizeForQa(kind, text) {
  const value = String(text ?? '').trim();
  if (kind === 'firebase_key') return value;
  if (kind === 'url') {
    try {
      return new URL(value).origin.toLowerCase();
    } catch {
      return normalUrl(value).toLowerCase();
    }
  }
  return value.toLowerCase();
}

/** A certificate fingerprint as lowercase hex without separators, or null. */
export function normalFingerprint(text) {
  const hex = String(text ?? '').trim().replace(/:/g, '').toLowerCase();
  return SHA256_HEX.test(hex) ? hex : null;
}

/** SHA-256 certificate fingerprint from `keytool -list -v`, or null. */
export function certificateFingerprint(output) {
  const match = /^\s*SHA256:\s*([0-9A-Fa-f:]+)\s*$/m.exec(String(output ?? ''));
  return match ? normalFingerprint(match[1]) : null;
}

/** Problems that make a production APK look like QA's; every QA reference is required. */
export function apkProblems(env) {
  const problems = [];
  for (const name of ['PROD_EXPO_PUBLIC_FIREBASE_API_KEY', 'PROD_EXPO_PUBLIC_API_URL', 'PROD_FIRMA_SHA256']) {
    if (!filled(env[name])) problems.push(`falta ${name}`);
  }
  const references = ['QA_SHA256_EXPO_PUBLIC_API_URL', 'QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY', 'QA_FIRMA_SHA256'];
  for (const name of references) {
    if (!filled(env[name])) problems.push(`falta la huella de QA ${name}`);
    else if (!normalFingerprint(env[name])) problems.push(`${name} no es una huella SHA-256`);
  }
  if (filled(env.PROD_EXPO_PUBLIC_API_URL) && !/^https:\/\//.test(env.PROD_EXPO_PUBLIC_API_URL.trim())) {
    problems.push('PROD_EXPO_PUBLIC_API_URL debe empezar con https://');
  }
  if (filled(env.PROD_FIRMA_SHA256) && !normalFingerprint(env.PROD_FIRMA_SHA256)) problems.push('PROD_FIRMA_SHA256 no es una huella SHA-256');
  const same = (name, qa) => filled(env[name]) && normalFingerprint(env[qa])
    && sha256(normalizeForQa(PROD_KIND[name], env[name])) === normalFingerprint(env[qa]);
  if (same('PROD_EXPO_PUBLIC_API_URL', 'QA_SHA256_EXPO_PUBLIC_API_URL')) problems.push('PROD_EXPO_PUBLIC_API_URL es el mismo origen que QA');
  if (same('PROD_EXPO_PUBLIC_FIREBASE_API_KEY', 'QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY')) problems.push('PROD_EXPO_PUBLIC_FIREBASE_API_KEY es el mismo valor que QA');
  const prodCert = normalFingerprint(env.PROD_FIRMA_SHA256);
  if (prodCert && prodCert === normalFingerprint(env.QA_FIRMA_SHA256)) problems.push('el certificado de firma de producción es el mismo que el de QA');
  return problems;
}

/** Minimal config to read KV with a read-only token: no D1, no vars, nothing to deploy. */
export function readOnlyConfig(env) {
  const missing = READ_ONLY_REQUIRED.filter((name) => !filled(env[name]));
  if (missing.length) throw new Error(`configuracion_invalida:\n- ${missing.map((name) => `falta ${name}`).join('\n- ')}`);
  const value = (name) => env[name].trim();
  if (!HEX32.test(value('PROD_CLOUDFLARE_ACCOUNT_ID')) || !HEX32.test(value('PROD_KV_NAMESPACE_ID')) || !WORKER_NAME.test(value('PROD_WORKER_NAME'))) {
    throw new Error('configuracion_invalida:\n- la cuenta, el Worker o el KV de producción no tienen la forma esperada');
  }
  return {
    name: value('PROD_WORKER_NAME'),
    account_id: value('PROD_CLOUDFLARE_ACCOUNT_ID'),
    kv_namespaces: [{ binding: 'KV', id: value('PROD_KV_NAMESPACE_ID') }],
  };
}

async function kvApiRead(fetchImpl, kvConfig, token) {
  if (!token) return { kind: 'sin_permiso' };
  const accountId = kvConfig.account_id;
  const namespaceId = kvConfig.kv_namespaces[0].id;
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces/${namespaceId}/values/respaldo%2Festado`;
  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    if (!response || typeof response.status !== 'number') return { kind: 'no_legible' };
    if (response.status === 404) return { kind: 'no_encontrado' };
    if (response.status === 401 || response.status === 403) return { kind: 'sin_permiso' };
    if (response.status !== 200 || typeof response.text !== 'function') return { kind: 'no_legible' };
    const text = await response.text();
    return typeof text === 'string' ? { kind: 'valor', text: text.trim() } : { kind: 'no_legible' };
  } catch {
    return { kind: 'no_legible' };
  }
}

/** Path of the JavaScript bundle of an Expo web export, after checking it exists. Throws exportacion_invalida. */
export function exportBundle(dist) {
  let html;
  try {
    html = readFileSync(join(dist, 'index.html'), 'utf8');
  } catch {
    throw new Error('exportacion_invalida: no hay index.html');
  }
  if (!/id="root"/.test(html)) throw new Error('exportacion_invalida: index.html no tiene la raíz de la app');
  const bundle = /\/_expo\/static\/js\/web\/[A-Za-z0-9._-]+\.js/.exec(html)?.[0];
  if (!bundle) throw new Error('exportacion_invalida: index.html no enlaza el paquete de JavaScript');
  const file = normalize(join(dist, bundle));
  if (!file.startsWith(normalize(dist) + sep) || !existsSync(file)) throw new Error('exportacion_invalida: falta el archivo del paquete de JavaScript');
  const maps = sourceMapLeaks(dist);
  if (maps.length) throw new Error(`exportacion_invalida: la exportación trae mapas de código fuente: ${maps.slice(0, 5).join(', ')}`);
  return bundle;
}

/** Files below a folder, as paths relative to it with «/». */
function filesBelow(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    return entry.isDirectory() ? filesBelow(join(dir, entry.name), path) : [path];
  });
}

/**
 * Source maps in a web export (auditoría de publicación, m5): every «.map» file, and every JavaScript or CSS file
 * whose last line points to one. A string inside the code that only looks like the comment does not count.
 */
export function sourceMapLeaks(dist) {
  return filesBelow(dist).filter((path) => {
    if (/\.map$/i.test(path)) return true;
    if (!/\.(?:c|m)?js$|\.css$/i.test(path)) return false;
    // The whole last non-empty line, whatever its length: an inline map (data:…base64) is usually far over 2 KB.
    const last = readFileSync(join(dist, path), 'utf8').trimEnd().split('\n').pop() ?? '';
    return /^\s*(?:\/\/|\/\*)[#@]\s*sourceMappingURL=\S+(?:\s*\*\/)?\s*$/.test(last);
  });
}

const BOOKMARK = /\b[0-9a-f]{8}-[0-9a-f]{8}-[0-9a-f]{8}-[0-9a-f]{32}\b/gi;

/** The one Time Travel bookmark in `wrangler d1 time-travel info` output (JSON or text), or null. */
export function timeTravelBookmark(output) {
  let text = String(output ?? '');
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed?.bookmark === 'string') text = parsed.bookmark;
  } catch {
    // Text output: the bookmark is in the sentence and in the restore command.
  }
  const found = [...new Set((text.match(BOOKMARK) ?? []).map((value) => value.toLowerCase()))];
  return found.length === 1 ? found[0] : null;
}

/** Reads a JSON answer without trusting it; returns null when it is not JSON. */
async function jsonOrNull(answer) {
  try {
    return JSON.parse(await answer.text());
  } catch {
    return null;
  }
}

/**
 * Problems with the production Firebase web key: missing values, the same key as QA, or a key of another
 * project than the Worker's. Asks Identity Toolkit which project the key belongs to (inferred from Google's
 * reference: GET /v1/projects returns projectId). Never prints the key or Google's text.
 */
export async function firebaseProblems(env, fetchImpl) {
  const problems = [];
  for (const name of ['PROD_EXPO_PUBLIC_FIREBASE_API_KEY', 'PROD_FIREBASE_PROJECT_ID', 'PROD_EXPO_PUBLIC_API_URL']) {
    if (!filled(env[name])) problems.push(`falta ${name}`);
  }
  const qa = env.QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY;
  if (!filled(qa)) problems.push('falta la huella de QA QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY');
  else if (!normalFingerprint(qa)) problems.push('QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY no es una huella SHA-256');
  if (problems.length) return problems;
  const key = normalizeForQa('firebase_key', env.PROD_EXPO_PUBLIC_FIREBASE_API_KEY);
  if (sha256(key) === normalFingerprint(qa)) return ['PROD_EXPO_PUBLIC_FIREBASE_API_KEY es el mismo valor que QA'];
  let origin;
  try {
    origin = new URL(env.PROD_EXPO_PUBLIC_API_URL.trim()).origin;
  } catch {
    return ['PROD_EXPO_PUBLIC_API_URL debe ser un origen HTTPS'];
  }
  let answer;
  try {
    // El Referer es el origen de producción: si la llave tiene restricción por sitio web, se respeta.
    answer = await fetchImpl(`https://identitytoolkit.googleapis.com/v1/projects?key=${encodeURIComponent(key)}`, {
      headers: { Referer: `${origin}/` },
    });
  } catch {
    return ['no se pudo consultar Firebase (red); no se sabe de qué proyecto es la llave'];
  }
  if (answer.status !== 200) {
    return [`Firebase rechazó la llave PROD_EXPO_PUBLIC_FIREBASE_API_KEY (HTTP ${Number(answer.status) || 0}); revisa la llave y sus restricciones (guía 07, 2.4)`];
  }
  const body = await jsonOrNull(answer);
  const project = typeof body?.projectId === 'string' ? body.projectId : '';
  if (!project.trim()) return ['Firebase no dijo a qué proyecto pertenece la llave; compruébalo a mano (guía 07, 2.4)'];
  if (normalizeForQa('id', project) !== normalizeForQa('id', env.PROD_FIREBASE_PROJECT_ID)) {
    return ['PROD_EXPO_PUBLIC_FIREBASE_API_KEY es de otro proyecto de Firebase que PROD_FIREBASE_PROJECT_ID (el del Worker)'];
  }
  return [];
}

/**
 * Problems with the account's workers.dev subdomain: it must exist and the production origin must be the
 * Worker on it. Asks Cloudflare's API (GET /accounts/{id}/workers/subdomain) with the deploy token.
 */
export async function subdomainProblems(env, fetchImpl) {
  const problems = [];
  for (const name of ['CLOUDFLARE_API_TOKEN', 'PROD_CLOUDFLARE_ACCOUNT_ID', 'PROD_WORKER_NAME', 'PROD_EXPO_PUBLIC_API_URL']) {
    if (!filled(env[name])) problems.push(`falta ${name}`);
  }
  if (problems.length) return problems;
  const account = env.PROD_CLOUDFLARE_ACCOUNT_ID.trim();
  if (!HEX32.test(account)) return ['PROD_CLOUDFLARE_ACCOUNT_ID no parece un ID de cuenta (32 hexadecimales)'];
  let host;
  try {
    host = new URL(env.PROD_EXPO_PUBLIC_API_URL.trim()).hostname.toLowerCase();
  } catch {
    return ['PROD_EXPO_PUBLIC_API_URL debe ser un origen HTTPS'];
  }
  let answer;
  try {
    answer = await fetchImpl(`https://api.cloudflare.com/client/v4/accounts/${account}/workers/subdomain`, {
      headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN.trim()}` },
    });
  } catch {
    return ['no se pudo consultar Cloudflare (red); no se sabe si la cuenta tiene subdominio workers.dev'];
  }
  const body = answer.status === 200 ? await jsonOrNull(answer) : null;
  const subdomain = body?.success === true && typeof body.result?.subdomain === 'string' ? body.result.subdomain.trim().toLowerCase() : '';
  if (!subdomain) {
    return [`la cuenta no tiene subdominio workers.dev registrado o el token no puede leerlo (HTTP ${Number(answer.status) || 0}); regístralo en Workers & Pages (guía 07, 2.1)`];
  }
  if (host !== `${env.PROD_WORKER_NAME.trim().toLowerCase()}.${subdomain}.workers.dev`) {
    return ['PROD_EXPO_PUBLIC_API_URL no es el subdominio workers.dev de la cuenta con PROD_WORKER_NAME'];
  }
  return [];
}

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
 * Puts the workshop's public backup key (QA_BACKUP_PUBLIC_JWK, D-063) in a deploy config, cleaned like
 * verificar-llave. Returns { config, thumbprint }. Throws llave_taller_invalida naming the variable, never its value.
 */
export async function workshopKeyConfig(configText, env) {
  if (!filled(env.QA_BACKUP_PUBLIC_JWK)) throw new Error('llave_taller_invalida:falta QA_BACKUP_PUBLIC_JWK');
  let key;
  try {
    key = await checkPublicJwk(env.QA_BACKUP_PUBLIC_JWK.trim());
  } catch (error) {
    const [code, detail] = String(error.message).split(/:(.*)/s);
    throw new Error(code === 'llave_privada'
      ? `llave_taller_invalida:QA_BACKUP_PUBLIC_JWK trae la parte privada (${detail}); usa solo la llave pública`
      : `llave_taller_invalida:QA_BACKUP_PUBLIC_JWK no es válida: ${detail}`);
  }
  let config;
  try {
    config = JSON.parse(configText);
  } catch {
    throw new Error('llave_taller_invalida:la copia de despliegue no es JSON');
  }
  if (config === null || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('llave_taller_invalida:la copia de despliegue no es un objeto');
  }
  // Wrangler pisa en cada deploy las variables puestas en el panel: la llave tiene que ir en la copia, ya limpia.
  config.vars = { ...config.vars, BACKUP_PUBLIC_JWK: key.publicJwk };
  return { config, thumbprint: key.thumbprint };
}

/**
 * Builds the production deploy config from wrangler.app.jsonc. Returns { config, thumbprint }.
 * Collects every problem and throws one error that names variables only, never their values.
 */
export async function productionConfig(baseText, env, { compareWithQa = true, allowReservedFirebaseProjectId = false } = {}) {
  const problems = REQUIRED.filter((name) => !filled(env[name])).map((name) => `falta ${name}`);
  const value = (name) => env[name]?.trim();
  const check = (name, test, message) => {
    if (filled(env[name]) && !test(value(name))) problems.push(`${name} ${message}`);
  };
  check('PROD_CLOUDFLARE_ACCOUNT_ID', (v) => HEX32.test(v), 'no parece un ID de cuenta (32 hexadecimales)');
  check('PROD_D1_DATABASE_ID', (v) => UUID.test(v), 'no parece un ID de D1 (UUID)');
  check('PROD_KV_NAMESPACE_ID', (v) => HEX32.test(v), 'no parece un ID de KV (32 hexadecimales)');
  check('PROD_WORKER_NAME', (v) => WORKER_NAME.test(v), 'no es un nombre de Worker válido (minúsculas, números y guiones)');
  check('PROD_WORKSHOP_ID', (v) => WORKSHOP_ID_PATTERN.test(v), 'no es un ID de taller válido (minúsculas, números y guiones; hasta 64)');
  for (const name of ['PROD_WORKER_NAME', 'PROD_D1_DATABASE_NAME', 'PROD_FIREBASE_PROJECT_ID', 'PROD_WORKSHOP_ID']) {
    check(name, (v) => !PLACEHOLDERS.has(v) || (allowReservedFirebaseProjectId && name === 'PROD_FIREBASE_PROJECT_ID' && v === 'maca-producto-ficticio'), 'tiene el valor de ejemplo de wrangler.app.jsonc');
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
  // Sin la huella de QA no se puede saber si producción apunta a QA: es error, no un salto.
  for (const [name, qaHash] of compareWithQa ? Object.entries(QA_HASHES) : []) {
    if (!filled(env[qaHash])) {
      problems.push(`falta la huella de QA ${qaHash}`);
      continue;
    }
    if (!SHA256_HEX.test(value(qaHash))) {
      problems.push(`${qaHash} no es una huella SHA-256`);
      continue;
    }
    if (!filled(env[name])) continue;
    if (sha256(normalizeForQa(PROD_KIND[name] ?? 'id', value(name))) === value(qaHash)) problems.push(`${name} es el mismo valor que QA`);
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
  // Sin la entrada aislada, v1.17 no guarda cotizaciones, envíos ni reservas (A1); no se arma la copia.
  if (config.main !== ISOLATED_ENTRY) throw new Error(`configuracion_invalida:\n- wrangler.app.jsonc no usa la entrada aislada ${ISOLATED_ENTRY}`);
  config.name = value('PROD_WORKER_NAME');
  config.account_id = value('PROD_CLOUDFLARE_ACCOUNT_ID');
  config.workers_dev = true;
  config.d1_databases[0].database_name = value('PROD_D1_DATABASE_NAME');
  config.d1_databases[0].database_id = value('PROD_D1_DATABASE_ID');
  config.kv_namespaces[0].id = value('PROD_KV_NAMESPACE_ID');
  config.vars = {
    ...config.vars,
    FIREBASE_PROJECT_ID: value('PROD_FIREBASE_PROJECT_ID'),
    WORKSHOP_ID: value('PROD_WORKSHOP_ID'),
    // Wrangler pisa en cada deploy las variables puestas en el panel: la llave tiene que ir aquí, ya limpia.
    BACKUP_PUBLIC_JWK: key.publicJwk,
  };
  // #565 p7: the public page is one explicit gate with a valid workshop, never on by default; no aliases.
  const exposePublicPage = env.PROD_PUBLIC_PAGE_ENABLED === 'true';
  if (exposePublicPage) config.vars.PUBLIC_PAGE_WORKSHOP = value('PROD_WORKSHOP_ID');
  else delete config.vars.PUBLIC_PAGE_WORKSHOP;
  // The candidate page-editor writes obey only the exact literal PAGE_EDITOR117_ENABLED=true, never aliases.
  if (env.PAGE_EDITOR117_ENABLED === 'true') {
    config.vars.PAGE_EDITOR117_ENABLED = 'true';
  } else {
    delete config.vars.PAGE_EDITOR117_ENABLED;
  }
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
  // Tras sqlWithoutCommentsOrStrings, un nombre entre comillas queda como «x»; «main . t» y alias también cuentan.
  // ON UPDATE SET NULL de una llave foránea no es un UPDATE.
  ['UPDATE', /(?<!\bON\s)\bUPDATE\s+(?:OR\s+\w+\s+)?\w+(?:\s*\.\s*\w+)?(?:\s+(?:AS\s+)?\w+)?\s+SET\b/i],
  ['ON CONFLICT DO UPDATE', /\bON\s+CONFLICT\b[^;]*?\bDO\s+UPDATE\b/i],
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

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;

/** Milliseconds of a strict toISOString() instant, or null (no other formats, no impossible dates). */
function isoInstant(text) {
  if (typeof text !== 'string' || !ISO_INSTANT.test(text)) return null;
  const at = Date.parse(text);
  if (!Number.isFinite(at)) return null;
  return new Date(at).toISOString() === (text.length === 20 ? text.replace('Z', '.000Z') : text) ? at : null;
}

/**
 * Decides whether the backup status needs attention.
 * `read` is { kind: 'valor' | 'no_encontrado' | 'no_legible', text }. Returns { alerta, mensaje }. Every message
 * is a fixed template; the only data in it are a backup id that passes isBackupId and an age computed from a
 * strict ISO date, so nothing written in KV reaches the step summary or the issue as free text.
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
  if (!status || typeof status !== 'object' || Array.isArray(status)) return { alerta: true, mensaje: 'respaldo/estado tiene un estado desconocido' };
  const at = isoInstant(status.en);
  const minutes = at === null ? null : Math.floor((now.getTime() - at) / 60_000);
  const age = minutes === null ? null : `hace ${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  const id = typeof status.id === 'string' && isBackupId(status.id) ? status.id : null;
  if (status.estado === 'sin_llave') {
    return { alerta: true, mensaje: `sin_llave (${age ?? 'sin fecha válida'}): el Worker desplegado no tiene BACKUP_PUBLIC_JWK válida; no hay respaldo` };
  }
  if (status.estado === 'error') {
    return id && age && minutes >= 0
      ? { alerta: true, mensaje: `error en la copia ${id} (${age}): revisar el Workflow maca-respaldo` }
      : { alerta: true, mensaje: 'error en una copia sin fecha o identificador válidos: revisar el Workflow maca-respaldo' };
  }
  if (status.estado !== 'ok') return { alerta: true, mensaje: 'respaldo/estado tiene un estado desconocido' };
  if (minutes === null) return { alerta: true, mensaje: 'ok pero sin fecha válida' };
  if (minutes < -5) return { alerta: true, mensaje: 'ok con fecha en el futuro: reloj o estado inconsistente' };
  if (!id) return { alerta: true, mensaje: 'ok pero sin un identificador de copia válido' };
  const shown = `hace ${Math.floor(Math.max(minutes, 0) / 60)} h ${Math.max(minutes, 0) % 60} min`;
  // Límite exclusivo en milisegundos: 26 h exactas ya es vieja (el redondeo a minutos dejaba pasar hasta 26 h 59 s).
  if (now.getTime() - at >= maxHours * 3_600_000) return { alerta: true, mensaje: `la última copia buena (${id}) es de ${shown}, de ${maxHours} h o más` };
  return { alerta: false, mensaje: `ok: copia ${id} de ${shown}` };
}

/** Tables, views, indexes and triggers of the app (not SQLite's, D1's internal ones or d1_migrations). */
export const USER_TABLES_SQL = "SELECT type, name FROM sqlite_master WHERE type IN ('table', 'view', 'index', 'trigger') AND substr(name, 1, 7) <> 'sqlite_' AND substr(name, 1, 4) <> '_cf_' AND name <> 'd1_migrations'";

/** Rows of a `wrangler d1 execute --json` run, only when D1 reports success. */
export function schemaRows(output) {
  let first;
  try {
    first = JSON.parse(output)?.[0];
  } catch {
    throw new Error('salida_inesperada');
  }
  if (!first || first.success !== true || !Array.isArray(first.results)) throw new Error('salida_inesperada');
  return first.results;
}

/** Migration file names in the repository, in order. */
export function localMigrations(folder = join(SERVER, 'migrations')) {
  return readdirSync(folder).filter((name) => /^[\w.-]+\.sql$/.test(name)).sort();
}

/** Maps a `wrangler kv key get --text` run to a read for backupAlert. */
export function kvRead({ status, stdout = '', stderr = '' }) {
  const text = stdout.trim();
  // Wrangler escribe «Value not found» y sale con 0 si la llave no existe en local; en remoto, el 404 sale con error.
  if (status === 0) return text === 'Value not found' ? { kind: 'no_encontrado' } : { kind: 'valor', text };
  return /- 404:/.test(`${stdout}\n${stderr}`) ? { kind: 'no_encontrado' } : { kind: 'no_legible' };
}

/** Firebase project ids: lowercase letters, digits and hyphens (also keeps the meta SQL literal safe). */
const FIREBASE_PROJECT_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,62}$/;
export const MARKS_SQL = "SELECT key, value FROM meta WHERE key IN ('workshop_id', 'firebase_project_id')";

/** Expected E-443 marks, from the vars of the config that is about to be published. */
export function expectedMarks(configText) {
  let vars;
  try {
    vars = JSON.parse(configText.replace(/^\s*\/\/.*$/gm, ''))?.vars ?? {};
  } catch {
    throw new Error('configuracion_ilegible');
  }
  const workshop = vars.WORKSHOP_ID;
  const firebase = vars.FIREBASE_PROJECT_ID;
  if (typeof workshop !== 'string' || !WORKSHOP_ID_PATTERN.test(workshop)) throw new Error('marcas_sin_valor:WORKSHOP_ID');
  if (typeof firebase !== 'string' || !FIREBASE_PROJECT_ID_PATTERN.test(firebase)) throw new Error('marcas_sin_valor:FIREBASE_PROJECT_ID');
  return { workshop_id: workshop, firebase_project_id: firebase };
}

/**
 * Seeds the missing E-443 marks and checks all three. Reads first; any mark present with another value is a FAIL
 * before writing anything. Returns { ok, lineas }. `d1(sql)` returns rows, `kvGet()` a kvRead result, `kvPut(v)`
 * writes; each throws when wrangler fails.
 */
export async function seedMarks(expected, { d1, kvGet, kvPut }) {
  const lineas = [];
  const readAll = async () => {
    const rows = await d1(MARKS_SQL);
    const meta = Object.fromEntries(rows.filter((row) => typeof row?.key === 'string').map((row) => [row.key, row.value]));
    const kv = await kvGet();
    if (kv.kind === 'no_legible') throw new Error('kv_no_legible');
    return { meta, kv: kv.kind === 'valor' ? kv.text : undefined };
  };
  const before = await readAll();
  const conflicts = [];
  for (const key of ['workshop_id', 'firebase_project_id']) {
    if (before.meta[key] !== undefined && before.meta[key] !== expected[key]) conflicts.push(`D1 meta.${key}`);
  }
  if (before.kv !== undefined && before.kv !== expected.workshop_id) conflicts.push('KV workshop_id');
  if (conflicts.length) return { ok: false, lineas: [`FAIL marcas del taller: ${conflicts.join(', ')} ya existe con otro valor; no se escribió nada`] };

  const missing = ['workshop_id', 'firebase_project_id'].filter((key) => before.meta[key] === undefined);
  if (missing.length) {
    await d1(`INSERT OR IGNORE INTO meta (key, value) VALUES ${missing.map((key) => `('${key}', '${expected[key]}')`).join(', ')}`);
    lineas.push(`sembrada D1 meta: ${missing.join(', ')}`);
  }
  if (before.kv === undefined) {
    await kvPut(expected.workshop_id);
    lineas.push('sembrada KV: workshop_id');
  }
  const after = await readAll();
  const wrong = [
    ...['workshop_id', 'firebase_project_id'].filter((key) => after.meta[key] !== expected[key]).map((key) => `D1 meta.${key}`),
    ...(after.kv === expected.workshop_id ? [] : ['KV workshop_id']),
  ];
  if (wrong.length) return { ok: false, lineas: [...lineas, `FAIL marcas del taller: ${wrong.join(', ')} no coincide tras sembrar`] };
  lineas.push(missing.length || before.kv === undefined ? 'PASS marcas del taller sembradas y verificadas' : 'PASS marcas del taller ya presentes y coinciden; no se escribió nada');
  return { ok: true, lineas };
}

/** SQL for one allowlist account; refuses anything that is not a plain Firebase uid. */
export function allowlistSql(uid, allowLastAdmin = false) {
  if (!UID.test(uid ?? '')) throw new Error('uid_invalido: solo letras, números, - y _, hasta 128');
  // Como en accounts.ts, una fundadora en el allowlist sin fila en accounts cuenta como administradora.
  const canRemove = `COALESCE((SELECT CASE WHEN removed_at IS NOT NULL THEN 'colaboradora' ELSE role END FROM accounts WHERE uid = '${uid}'), 'admin') != 'admin'
    OR EXISTS (SELECT 1 FROM allowlist l LEFT JOIN accounts a ON a.uid = l.uid
      WHERE l.uid != '${uid}' AND COALESCE(a.role, 'admin') = 'admin' AND a.removed_at IS NULL)`;
  return {
    insert: `INSERT INTO accounts (uid, role, status, decided_at) VALUES ('${uid}', 'admin', 'activa', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      ON CONFLICT (uid) DO UPDATE SET role = excluded.role, status = excluded.status, removed_at = NULL, removed_by = NULL, decided_at = excluded.decided_at;
      INSERT INTO allowlist (uid) VALUES ('${uid}') ON CONFLICT (uid) DO NOTHING`.replace(/\n\s*/g, ' '),
    remove: `DELETE FROM allowlist WHERE uid = '${uid}'${allowLastAdmin ? '' : ` AND (${canRemove})`};
      DELETE FROM accounts WHERE uid = '${uid}' AND uid NOT IN (SELECT uid FROM allowlist)`.replace(/\n\s*/g, ' '),
    check: `SELECT COUNT(*) AS n FROM allowlist WHERE uid = '${uid}'`,
    profile: `SELECT COUNT(*) AS n FROM accounts WHERE uid = '${uid}'`,
    admin: `SELECT COUNT(*) AS n FROM accounts a JOIN allowlist l ON l.uid = a.uid WHERE a.uid = '${uid}' AND a.role = 'admin' AND a.status = 'activa' AND a.removed_at IS NULL AND a.decided_at IS NOT NULL`,
    devices: `SELECT COUNT(*) AS n FROM devices WHERE uid = '${uid}' AND revoked_at IS NULL`,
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

export async function main(argv, { env = process.env, print = console.log, run = runWrangler, now = new Date(), cwd = process.cwd(), fetch: fetchImpl = globalThis.fetch } = {}) {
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
  if (command === 'revisar-configuracion') {
    const { thumbprint } = await productionConfig(readFileSync(join(SERVER, 'wrangler.app.jsonc'), 'utf8'), env, { compareWithQa: false });
    print(`PASS configuración de producción completa. Huella de la llave pública de respaldo: ${thumbprint}`);
    return 0;
  }
  if (command === 'revisar-configuracion-taller') {
    const { thumbprint } = await productionConfig(readFileSync(join(SERVER, 'wrangler.app.jsonc'), 'utf8'), env, { compareWithQa: false, allowReservedFirebaseProjectId: true });
    print(`PASS configuración de producción completa. Huella de la llave pública de respaldo: ${thumbprint}`);
    return 0;
  }
  if (command === 'configurar-lectura') {
    const output = resolvePath(required(parsed, 'salida'));
    writeFileSync(output, JSON.stringify(readOnlyConfig(env)), { mode: 0o600 });
    print('Configuración de solo lectura de KV lista.');
    return 0;
  }
  if (command === 'huellas-qa') {
    const sources = QA_SOURCES[required(parsed, 'tipo')];
    if (!sources) throw new Error('opcion_invalida:--tipo solo acepta despliegue o apk');
    const missing = sources.filter(([, name]) => !filled(env[name])).map(([, name]) => name);
    if (missing.length) throw new Error(`falta_valor_qa:${missing.join(',')}`);
    for (const [key, name, kind] of sources) print(`${key}=${sha256(normalizeForQa(kind, env[name]))}`);
    return 0;
  }
  if (command === 'huella-firma') {
    const file = resolvePath(required(parsed, 'archivo'));
    if (!filled(env.MACA_ALMACEN_CLAVE) || !filled(env.MACA_ALMACEN_ALIAS)) throw new Error('falta_valor:MACA_ALMACEN_CLAVE o MACA_ALMACEN_ALIAS');
    // La contraseña va por variable de entorno (-storepass:env), nunca en la línea de comandos.
    const listed = spawnSync('keytool', ['-list', '-v', '-keystore', file, '-alias', env.MACA_ALMACEN_ALIAS.trim(), '-storepass:env', 'MACA_ALMACEN_CLAVE'], {
      encoding: 'utf8',
      env: { ...process.env, MACA_ALMACEN_CLAVE: env.MACA_ALMACEN_CLAVE },
    });
    const fingerprint = listed.status === 0 ? certificateFingerprint(listed.stdout) : null;
    if (!fingerprint) throw new Error('almacen_ilegible: revisa el almacén, el alias y la contraseña');
    print(`firma=${fingerprint}`);
    return 0;
  }
  if (command === 'revisar-apk') {
    const problems = apkProblems(env);
    if (problems.length) {
      print(`FAIL APK de producción:\n- ${problems.join('\n- ')}`);
      return 1;
    }
    print('PASS APK de producción: URL, llave web de Firebase y certificado de firma distintos de QA.');
    return 0;
  }
  if (command === 'revisar-firebase') {
    const problems = await firebaseProblems(env, fetchImpl);
    if (problems.length) {
      print(`FAIL llave web de Firebase de producción:\n- ${problems.join('\n- ')}`);
      return 1;
    }
    print('PASS llave web de Firebase: distinta de QA y del mismo proyecto que el Worker (PROD_FIREBASE_PROJECT_ID).');
    return 0;
  }
  if (command === 'revisar-subdominio') {
    const problems = await subdomainProblems(env, fetchImpl);
    if (problems.length) {
      print(`FAIL subdominio workers.dev:\n- ${problems.join('\n- ')}`);
      return 1;
    }
    print('PASS subdominio workers.dev registrado y origen de producción en él.');
    return 0;
  }
  if (command === 'revisar-exportacion') {
    print(`paquete=${exportBundle(resolvePath(required(parsed, 'dist')))}`);
    return 0;
  }

  const config = required(parsed, 'config');
  if (command === 'llave-taller') {
    const path = resolvePath(config);
    let text;
    try {
      text = readFileSync(path, 'utf8');
    } catch {
      print('FAIL llave pública de respaldo del taller: no se pudo leer la copia de despliegue');
      return 1;
    }
    try {
      const { config: updated, thumbprint } = await workshopKeyConfig(text, env);
      writeFileSync(path, JSON.stringify(updated), { mode: 0o600 });
      print(`PASS llave pública de respaldo del taller (QA_BACKUP_PUBLIC_JWK). Huella: ${thumbprint}`);
      return 0;
    } catch (error) {
      if (!String(error.message).startsWith('llave_taller_invalida:')) throw error;
      print(`FAIL llave pública de respaldo del taller: ${String(error.message).replace(/^llave_taller_invalida:/, '')}`);
      return 1;
    }
  }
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
  if (command === 'punto-de-regreso') {
    const read = run(['d1', 'time-travel', 'info', 'DB', '--json', '--config', config]);
    const bookmark = read.status === 0 ? timeTravelBookmark(read.stdout) : null;
    if (!bookmark) {
      print('FAIL punto de regreso D1: Wrangler no devolvió un bookmark de Time Travel; no se migra sin punto de regreso');
      return 1;
    }
    print(`PASS punto de regreso D1 (Time Travel): ${bookmark}`);
    print(`Para volver a este punto: npx wrangler d1 time-travel restore <nombre de la base D1> --bookmark ${bookmark}`);
    return 0;
  }
  if (command === 'respaldo-antes-de-migrar') {
    const maxHours = parsed['max-horas'] === undefined ? 26 : Number(parsed['max-horas']);
    if (!Number.isInteger(maxHours) || maxHours < 1) throw new Error('max_horas_invalido');
    const first = parsed['primer-despliegue'];
    if (first !== undefined && first !== 'si') throw new Error('opcion_invalida:--primer-despliegue solo acepta si');
    const listed = run(['d1', 'migrations', 'list', 'DB', '--remote', '--config', config]);
    const pending = listed.status === 0 ? pendingMigrations(`${listed.stdout}\n${listed.stderr}`) : null;
    if (pending === null) {
      print('FAIL no se pudieron identificar las migraciones pendientes; no se migra sin saber si hace falta respaldo');
      return 1;
    }
    // El primer despliegue se evalúa antes de «sin pendientes»: una base con todas las migraciones aplicadas no es nueva.
    if (first === 'si') {
      const all = localMigrations();
      if (!(all.length && pending.length === all.length && all.every((name) => pending.includes(name)))) {
        print('FAIL primer despliegue, pero la base ya tiene migraciones aplicadas: puede tener datos y no hay respaldo que la cubra');
        return 1;
      }
      // La lista de pendientes sale de d1_migrations. Una base con tablas y sin ese registro (por ejemplo, un SQL de
      // respaldo cargado antes de migrar) también sale «todo pendiente»: se mira el esquema real antes de saltar el respaldo.
      let tables;
      try {
        tables = schemaRows(succeed(run(['d1', 'execute', 'DB', '--remote', '--json', '--command', USER_TABLES_SQL, '--config', config]), 'esquema'));
      } catch {
        print('FAIL primer despliegue: no se pudo leer el esquema real de la base; no se migra sin saber si está vacía');
        return 1;
      }
      if (tables.length) {
        print(`FAIL primer despliegue, pero la base tiene ${tables.length} objeto(s) del esquema (tablas, vistas, índices o disparadores) aunque no registra migraciones: puede tener datos y no hay respaldo que la cubra`);
        return 1;
      }
      print(`PASS respaldo antes de migrar: primer despliegue sobre una base vacía (sin tablas y ${pending.length} migraciones pendientes); no hay datos que respaldar.`);
      return 0;
    }
    if (!pending.length) {
      print('PASS respaldo antes de migrar: sin migraciones pendientes, no se toca D1.');
      return 0;
    }
    const read = kvRead(run(['kv', 'key', 'get', 'respaldo/estado', '--binding', 'KV', '--remote', '--text', '--config', config]));
    const { alerta, mensaje } = backupAlert(read, now, maxHours);
    print(`${alerta ? 'FAIL' : 'PASS'} respaldo antes de migrar (${pending.length} pendiente(s)): ${mensaje}`);
    return alerta ? 1 : 0;
  }
  if (command === 'sembrar-marcas') {
    if (parsed.local !== undefined && parsed.local !== 'si') throw new Error('opcion_invalida:--local solo acepta si');
    const target = parsed.local === 'si' ? '--local' : '--remote';
    let expected;
    try {
      expected = expectedMarks(readFileSync(resolvePath(config), 'utf8'));
    } catch (error) {
      print(`FAIL marcas del taller: ${String(error.message).replace(/^marcas_sin_valor:/, 'falta o no es válido ')}`);
      return 1;
    }
    try {
      const { ok, lineas } = await seedMarks(expected, {
        d1: async (sql) => schemaRows(succeed(run(['d1', 'execute', 'DB', target, '--json', '--command', sql, '--config', config]), 'meta')),
        kvGet: async () => kvRead(run(['kv', 'key', 'get', 'workshop_id', '--binding', 'KV', target, '--text', '--config', config])),
        kvPut: async (value) => succeed(run(['kv', 'key', 'put', 'workshop_id', value, '--binding', 'KV', target, '--config', config]), 'kv'),
      });
      for (const linea of lineas) print(linea);
      return ok ? 0 : 1;
    } catch {
      print('FAIL marcas del taller: no se pudieron leer o escribir D1 o KV; no se publica');
      return 1;
    }
  }
  if (command === 'estado-respaldo') {
    const maxHours = parsed['max-horas'] === undefined ? 48 : Number(parsed['max-horas']);
    if (!Number.isInteger(maxHours) || maxHours < 1) throw new Error('max_horas_invalido');
    const via = parsed['via-api-kv'];
    if (via !== undefined && via !== 'si') throw new Error('via_api_kv_invalido');
    const read = via === 'si'
      ? await kvApiRead(fetchImpl, readOnlyConfig(env), String(env.CLOUDFLARE_API_TOKEN ?? '').trim())
      : kvRead(run(['kv', 'key', 'get', 'respaldo/estado', '--binding', 'KV', '--remote', '--text', '--config', config]));
    const { alerta, mensaje } = read.kind === 'sin_permiso'
      ? { alerta: true, mensaje: 'QA_CLOUDFLARE_API_TOKEN_LECTURA_KV no tiene permiso para leer respaldo/estado' }
      : backupAlert(read, now, maxHours);
    print(`${alerta ? 'ALERTA' : 'PASS'} respaldo: ${mensaje}`);
    return alerta ? 1 : 0;
  }


  // Cuentas del allowlist.
  if (parsed.local !== undefined && parsed.local !== 'si') throw new Error('opcion_invalida:--local solo acepta si');
  if (parsed.ejecutar !== undefined && parsed.ejecutar !== 'si') throw new Error('opcion_invalida:--ejecutar solo acepta si');
  if (parsed['dispositivos-sincronizados'] !== undefined && parsed['dispositivos-sincronizados'] !== 'si') {
    throw new Error('opcion_invalida:--dispositivos-sincronizados solo acepta si');
  }
  if (parsed['ultima-admin'] !== undefined && parsed['ultima-admin'] !== 'si') throw new Error('opcion_invalida:--ultima-admin solo acepta si');
  const allowLastAdmin = parsed['ultima-admin'] === 'si';
  const local = parsed.local === 'si';
  const sql = command === 'lista-cuentas' ? null : allowlistSql(parsed.uid, allowLastAdmin);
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
    const n = countFromJson(query(sql.admin, 'comprobacion'));
    print(n === 1 ? 'PASS alta: la cuenta está en el allowlist como administradora activa.' : 'FAIL alta: la cuenta no quedó en el allowlist como administradora activa.');
    return n === 1 ? 0 : 1;
  }
  // D-054: conservar los dispositivos para que el Worker indique una baja de cuenta.
  const listed = countFromJson(query(sql.check, 'comprobacion'));
  const profile = countFromJson(query(sql.profile, 'cuenta'));
  if (listed === 0 && profile === 0) {
    print('La cuenta ya no está en el allowlist ni en accounts.');
    return 0;
  }
  const devices = countFromJson(query(sql.devices, 'dispositivos'));
  print(`La cuenta tiene ${devices} dispositivo(s) activo(s). Al sincronizar tras la baja, borrarán solo los datos locales de esta cuenta, incluido lo no sincronizado.`);
  if (!execute || parsed['dispositivos-sincronizados'] !== 'si') {
    print('No se ejecutó. Sincroniza antes cada dispositivo de la cuenta y repite con --ejecutar si --dispositivos-sincronizados si.');
    print(`Comando: ${shown(sql.remove)}`);
    return 0;
  }
  succeed(run([...base, '--yes', '--command', sql.remove]), 'baja');
  const n = countFromJson(query(sql.check, 'comprobacion'));
  if (n !== 0) {
    print(allowLastAdmin
      ? 'FAIL baja: la cuenta sigue en el allowlist.'
      : 'FAIL baja: la cuenta sigue en el allowlist. Para quitar a la última administradora, usa --ultima-admin si.');
    return 1;
  }
  if (countFromJson(query(sql.profile, 'cuenta')) !== 0) {
    print('FAIL baja: la fila sigue en accounts.');
    return 1;
  }
  print('PASS baja: la cuenta ya no está en el allowlist ni en accounts.');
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
