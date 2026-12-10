#!/usr/bin/env node
// Respaldo cifrado de MACA en una computadora (D-036, runbook «06 RESPALDO Y RESTAURACION»).
//
//   node scripts/respaldo.mjs llaves --privada <archivo>
//   node scripts/respaldo.mjs descargar --config <wrangler.deploy.jsonc> --id <AAAA-MM-DD> --carpeta <carpeta>
//   node scripts/respaldo.mjs restaurar --carpeta <carpeta> --id <AAAA-MM-DD> --llave <archivo> --salida <archivo.sql>
//   (--id también acepta una copia mensual sin datos personales: mensual-AAAA-MM)
//   node scripts/respaldo.mjs descargar --config <wrangler.deploy.jsonc> --carpeta <carpeta>   (solo el registro de borrados)
//   node scripts/respaldo.mjs tras-time-travel --carpeta <carpeta> --salida <archivo.sql>
//
// Nunca imprime filas ni llaves privadas: solo conteos, huellas y la llave pública.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  BACKUP_PREFIX,
  ERASURE_PREFIX,
  decodePayload,
  decryptChunk,
  importPrivateKey,
  isBackupId,
  keyThumbprint,
  manifestKey,
  parseManifest,
  restoreStatements,
  sha256Hex,
  timeTravelStatements,
} from '../src/backup-format.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const WRANGLER = join(HERE, '..', 'node_modules', 'wrangler', 'bin', 'wrangler.js');

/** Parses `--name value` pairs; every option of these commands takes a value. */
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

function required(parsed, name) {
  const value = parsed[name];
  if (!value) throw new Error(`falta_opcion:--${name}`);
  return value;
}

function backupId(parsed) {
  const id = required(parsed, 'id');
  if (!isBackupId(id)) throw new Error('id_invalido');
  return id;
}

/** Each KV key maps to a path inside the folder; characters Windows refuses become «_». */
export function keyPath(folder, key) {
  return join(folder, ...key.split('/').map((segment) => segment.replace(/[<>:"\\|?*]/g, '_')));
}

/** Writes without overwriting: a restore file or a private key is never replaced by accident. */
function writeNew(path, data, mode) {
  writeFileSync(path, data, { flag: 'wx', ...(mode && { mode }) });
}

export async function generateKeys(parsed) {
  const privatePath = resolve(required(parsed, 'privada'));
  const pair = await crypto.subtle.generateKey(
    { name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['wrapKey', 'unwrapKey'],
  );
  const privateJwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const { kty, n, e } = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const publicJwk = JSON.stringify({ kty, n, e, alg: 'RSA-OAEP-256' });
  writeNew(privatePath, `${JSON.stringify(privateJwk)}\n`, 0o600);
  return { publicJwk, thumbprint: await keyThumbprint(publicJwk), privatePath };
}

/**
 * Lists and downloads a backup and the erasure log through wrangler, with the deploy configuration. Without --id
 * only the erasure log is downloaded, for the step after a Time Travel restore.
 */
export function download(parsed, run = runWrangler) {
  const config = resolve(required(parsed, 'config'));
  const id = parsed.id === undefined ? null : backupId(parsed);
  const folder = resolve(required(parsed, 'carpeta'));
  let files = 0;
  for (const prefix of id ? [`${BACKUP_PREFIX}${id}/`, ERASURE_PREFIX] : [ERASURE_PREFIX]) {
    const listed = run(['kv', 'key', 'list', '--binding', 'KV', '--remote', '--prefix', prefix, '--config', config]).toString('utf8');
    // Wrangler may print a banner before the JSON list.
    const keys = JSON.parse(listed.slice(listed.indexOf('[')));
    for (const { name } of keys) {
      const path = keyPath(folder, name);
      mkdirSync(dirname(path), { recursive: true });
      writeNew(path, run(['kv', 'key', 'get', name, '--binding', 'KV', '--remote', '--config', config]));
      files += 1;
    }
  }
  if (id && !statSafe(keyPath(folder, manifestKey(id)))) throw new Error('sin_manifiesto');
  return { folder, files };
}

function runWrangler(args) {
  const command = process.env.RESPALDO_WRANGLER ?? WRANGLER;
  // Without the banner, the bytes of kv key get are exactly the stored value; a stray line would fail the SHA-256 check.
  return execFileSync(process.execPath, [command, ...args], {
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, WRANGLER_HIDE_BANNER: 'true', WRANGLER_SEND_METRICS: 'false' },
  });
}

function statSafe(path) {
  try {
    return statSync(path);
  } catch {
    return null;
  }
}

function filesUnder(folder) {
  if (!statSafe(folder)) return [];
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesUnder(join(folder, entry.name)) : [join(folder, entry.name)]);
}

/** Verifies and decrypts a downloaded backup and writes the restore SQL for a new database. */
export async function restore(parsed) {
  const folder = resolve(required(parsed, 'carpeta'));
  const id = backupId(parsed);
  const output = resolve(required(parsed, 'salida'));
  const privateText = readFileSync(resolve(required(parsed, 'llave')), 'utf8');
  const manifestPath = keyPath(folder, manifestKey(id));
  if (!statSafe(manifestPath)) throw new Error('sin_manifiesto');
  const manifest = parseManifest(readFileSync(manifestPath, 'utf8'));
  if (manifest.id !== id) throw new Error('manifiesto_de_otra_copia');
  if ((await keyThumbprint(privateText)) !== manifest.keyThumbprint) throw new Error('llave_distinta');
  const key = await importPrivateKey(privateText);

  const payloads = [];
  for (const table of manifest.tables) {
    for (const chunk of table.chunks) {
      const path = keyPath(folder, chunk.key);
      if (!statSafe(path)) throw new Error(`falta_trozo:${chunk.key}`);
      const envelope = new Uint8Array(readFileSync(path));
      if ((await sha256Hex(envelope)) !== chunk.sha256) throw new Error(`huella_distinta:${chunk.key}`);
      const payload = decodePayload(await decryptChunk(key, chunk.key, envelope));
      if (payload.table !== table.name || payload.rows.length !== chunk.rows) throw new Error(`trozo_distinto:${chunk.key}`);
      payloads.push(payload);
    }
  }
  const erasures = readErasures(folder);
  const epoch = randomEpoch();
  const statements = restoreStatements(manifest, payloads, erasures, epoch, new Date().toISOString());
  writeNew(output, `${statements.join(';\n')};\n`, 0o600);
  return {
    output,
    cutSeq: manifest.cutSeq,
    epoch,
    erasures: erasures.length,
    rows: Object.fromEntries(manifest.tables.map(({ name, rows }) => [name, rows])),
  };
}

function readErasures(folder) {
  return filesUnder(keyPath(folder, ERASURE_PREFIX.slice(0, -1))).map((path) => JSON.parse(readFileSync(path, 'utf8')));
}

function randomEpoch() {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** SQL to run after a D1 Time Travel restore: re-applies the erasure log and rotates the epoch. */
export function afterTimeTravel(parsed) {
  const folder = resolve(required(parsed, 'carpeta'));
  const output = resolve(required(parsed, 'salida'));
  const erasures = readErasures(folder);
  const epoch = randomEpoch();
  writeNew(output, `${timeTravelStatements(erasures, epoch, new Date().toISOString()).join(';\n')};\n`, 0o600);
  return { output, epoch, erasures: erasures.length };
}

export async function main(argv, print = console.log) {
  const [command, ...rest] = argv;
  const parsed = options(rest);
  if (command === 'llaves') {
    const { publicJwk, thumbprint, privatePath } = await generateKeys(parsed);
    print(`Llave privada guardada en ${privatePath}. Pásala al gestor de contraseñas de MACA y borra el archivo.`);
    print(`Huella: ${thumbprint}`);
    print('Llave pública para BACKUP_PUBLIC_JWK:');
    print(publicJwk);
    return;
  }
  if (command === 'descargar') {
    const { folder, files } = download(parsed);
    print(`Descargados ${files} archivos en ${folder}.`);
    return;
  }
  if (command === 'restaurar') {
    const result = await restore(parsed);
    print(`SQL de restauración en ${result.output}.`);
    print(`Corte: ${result.cutSeq}. Época nueva: ${result.epoch}. Borrados reaplicados: ${result.erasures}.`);
    for (const [table, rows] of Object.entries(result.rows)) print(`  ${table}: ${rows} filas`);
    print('El SQL tiene los datos en claro: bórralo en cuanto termine de cargarse en la base nueva.');
    return;
  }
  if (command === 'tras-time-travel') {
    const result = afterTimeTravel(parsed);
    print(`SQL posterior a Time Travel en ${result.output}. Época nueva: ${result.epoch}. Borrados reaplicados: ${result.erasures}.`);
    return;
  }
  throw new Error('orden_desconocida: usa llaves, descargar, restaurar o tras-time-travel');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    // Only the error code: messages never carry row data.
    console.error(`Error: ${error instanceof Error ? error.message : 'desconocido'}`);
    process.exitCode = 1;
  });
}
