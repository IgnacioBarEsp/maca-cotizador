// Backup format shared by the Worker, which encrypts, and by scripts/respaldo.mjs, which decrypts and builds the
// restore SQL on a computer (D-036, ADR section 5.5). It imports nothing and uses WebCrypto only, so Node 24 can
// load it by stripping the types.

export const BACKUP_FORMAT = 1;
/** Rows per chunk: each Workflow step reads one page, within the 10 ms of CPU of the Free plan (ADR section 4.4). */
export const PAGE_SIZE = 500;
/** Complete daily backups kept in KV (D-036). */
export const KEEP_BACKUPS = 30;
/** Complete monthly backups without personal data kept in KV (ADR 5.5, #97). */
export const KEEP_MONTHLY_BACKUPS = 12;
export const MONTHLY_PREFIX = 'mensual-';
export const BACKUP_PREFIX = 'respaldo/';
export const STATUS_KEY = 'respaldo/estado';
/** Erasure log written by the Worker when a client is deleted: ids and dates only. */
export const ERASURE_PREFIX = 'erasure/';

/** Every D1 table with data; abort_guard is always empty and d1_migrations comes from the migrations. */
export const BACKUP_TABLES = [
  'meta',
  'allowlist',
  'accounts',
  'devices',
  'records',
  'change_log',
  'applied_ops',
  'order_quote',
  'folios',
  'payment_reversal',
  'client_alias',
] as const;
export type BackupTable = (typeof BACKUP_TABLES)[number];

export type CellValue = string | number | null;
export type Row = Record<string, CellValue>;

export interface ChunkEntry {
  key: string;
  rows: number;
  sha256: string;
}

export interface TableEntry {
  name: BackupTable;
  rows: number;
  chunks: ChunkEntry[];
}

/** Written last: a backup without a manifest is incomplete. It holds no row data. */
export interface BackupManifest {
  format: number;
  id: string;
  createdAt: string;
  epoch: string;
  /** MAX(seq) of change_log when the backup started; becomes restored_at_seq on restore. */
  cutSeq: number;
  /** RFC 7638 thumbprint of the public key, to tell which private key opens the backup. */
  keyThumbprint: string;
  tables: TableEntry[];
}

export interface ChunkPayload {
  table: BackupTable;
  rows: Row[];
}

export interface ErasureEntry {
  entity: string;
  id: string;
  at: string;
}

export type BackupStatus =
  | { estado: 'ok'; id: string; en: string; filas: number }
  | { estado: 'sin_llave'; en: string }
  | { estado: 'error'; id: string; en: string };

const MAGIC = [0x4d, 0x52, 0x31]; // "MR1"
const RSA_OAEP = { name: 'RSA-OAEP', hash: 'SHA-256' } as const;
/** 3072-bit modulus, as the key script generates: 384 bytes, 512 base64url characters. */
const MIN_MODULUS_CHARS = 512;
const BACKUP_ID = /^(?:\d{4}-\d{2}-\d{2}|mensual-\d{4}-\d{2})$/;
const IDENTIFIER = /^[a-z_][a-z0-9_]*$/;
const EPOCH = /^[0-9a-f]{32}$/;
const SHA256 = /^[0-9a-f]{64}$/;

/** A daily id «AAAA-MM-DD» or a monthly one «mensual-AAAA-MM». */
export function isBackupId(id: string): boolean {
  return BACKUP_ID.test(id);
}

export function isMonthlyId(id: string): boolean {
  return id.startsWith(MONTHLY_PREFIX);
}

/** The monthly backup of the month of a daily id. */
export function monthlyIdOf(dailyId: string): string {
  return `${MONTHLY_PREFIX}${dailyId.slice(0, 7)}`;
}

export function chunkKey(id: string, table: BackupTable, index: number): string {
  return `${BACKUP_PREFIX}${id}/${table}/${String(index).padStart(4, '0')}`;
}

export function manifestKey(id: string): string {
  return `${BACKUP_PREFIX}${id}/manifiesto`;
}

/** The backup id of a KV key under respaldo/, or null for the status key and foreign keys. */
export function backupIdOf(key: string): string | null {
  if (!key.startsWith(BACKUP_PREFIX)) return null;
  const id = key.slice(BACKUP_PREFIX.length).split('/')[0] ?? '';
  return isBackupId(id) ? id : null;
}

interface RsaJwk {
  kty?: string;
  n?: string;
  e?: string;
  d?: string;
}

function parseRsaJwk(text: string): RsaJwk {
  let jwk: RsaJwk;
  try {
    jwk = JSON.parse(text) as RsaJwk;
  } catch {
    throw new Error('llave_invalida');
  }
  if (jwk?.kty !== 'RSA' || typeof jwk.n !== 'string' || typeof jwk.e !== 'string' || jwk.n.length < MIN_MODULUS_CHARS) {
    throw new Error('llave_invalida');
  }
  return jwk;
}

/** Imports MACA's public key; a private key in its place is refused, so the Worker never holds one. */
export async function importPublicKey(text: string): Promise<CryptoKey> {
  const jwk = parseRsaJwk(text);
  if (jwk.d !== undefined) throw new Error('llave_invalida');
  return crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RSA-OAEP-256', ext: true }, RSA_OAEP, false, ['wrapKey']);
}

export async function importPrivateKey(text: string): Promise<CryptoKey> {
  const jwk = parseRsaJwk(text) as JsonWebKey;
  if (typeof jwk.d !== 'string') throw new Error('llave_invalida');
  const { key_ops: _ops, use: _use, ...clean } = jwk;
  return crypto.subtle.importKey('jwk', { ...clean, alg: 'RSA-OAEP-256' }, RSA_OAEP, false, ['unwrapKey']);
}

/** RFC 7638 thumbprint of the public half, base64url. */
export async function keyThumbprint(text: string): Promise<string> {
  const { e, n } = parseRsaJwk(text);
  const canonical = `{"e":"${e}","kty":"RSA","n":"${n}"}`;
  return base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical))));
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Envelope: "MR1", the wrapped key length (2 bytes), the AES key wrapped with RSA-OAEP-256, a 12-byte IV and the
 * AES-256-GCM ciphertext. Each chunk has its own random key, and its KV key is the associated data, so a chunk
 * cannot be moved to another place of the backup.
 */
export async function encryptChunk(publicKey: CryptoKey, associated: string, plaintext: Uint8Array): Promise<Uint8Array> {
  const key = (await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt'])) as CryptoKey;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(associated) }, key, plaintext),
  );
  const wrapped = new Uint8Array(await crypto.subtle.wrapKey('raw', key, publicKey, RSA_OAEP));
  const envelope = new Uint8Array(MAGIC.length + 2 + wrapped.length + iv.length + data.length);
  envelope.set(MAGIC, 0);
  envelope[3] = wrapped.length >> 8;
  envelope[4] = wrapped.length & 0xff;
  envelope.set(wrapped, 5);
  envelope.set(iv, 5 + wrapped.length);
  envelope.set(data, 5 + wrapped.length + iv.length);
  return envelope;
}

export async function decryptChunk(privateKey: CryptoKey, associated: string, envelope: Uint8Array): Promise<Uint8Array> {
  if (envelope.length < 5 || MAGIC.some((byte, index) => envelope[index] !== byte)) throw new Error('trozo_invalido');
  const wrappedLength = ((envelope[3] ?? 0) << 8) | (envelope[4] ?? 0);
  const ivStart = 5 + wrappedLength;
  if (envelope.length < ivStart + 12 + 16) throw new Error('trozo_invalido');
  try {
    const key = await crypto.subtle.unwrapKey('raw', envelope.slice(5, ivStart), privateKey, RSA_OAEP, { name: 'AES-GCM' }, false, ['decrypt']);
    const iv = envelope.slice(ivStart, ivStart + 12);
    return new Uint8Array(
      await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(associated) },
        key,
        envelope.slice(ivStart + 12),
      ),
    );
  } catch {
    throw new Error('trozo_invalido');
  }
}

export function encodePayload(payload: ChunkPayload): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(payload));
}

export function decodePayload(bytes: Uint8Array): ChunkPayload {
  return JSON.parse(new TextDecoder().decode(bytes)) as ChunkPayload;
}

/**
 * Checks every field the restore relies on. A cut that is not a count would reach the devices as restored_at_seq and
 * none of them would keep what came after it; a chunk key outside this backup would load another day's rows.
 */
export function parseManifest(text: string): BackupManifest {
  let manifest: BackupManifest;
  try {
    manifest = JSON.parse(text) as BackupManifest;
  } catch {
    throw new Error('manifiesto_invalido');
  }
  if (
    manifest?.format !== BACKUP_FORMAT || !isBackupId(manifest.id) || !Array.isArray(manifest.tables)
    || !isCount(manifest.cutSeq) || !EPOCH.test(String(manifest.epoch)) || typeof manifest.keyThumbprint !== 'string'
  ) {
    throw new Error('manifiesto_invalido');
  }
  const seen = new Set<string>();
  for (const table of manifest.tables) {
    if (!BACKUP_TABLES.includes(table?.name) || seen.has(table.name) || !isCount(table.rows) || !Array.isArray(table.chunks)) {
      throw new Error('manifiesto_invalido');
    }
    seen.add(table.name);
    let rows = 0;
    table.chunks.forEach((chunk, index) => {
      if (chunk?.key !== chunkKey(manifest.id, table.name, index) || !isCount(chunk.rows) || !SHA256.test(String(chunk.sha256))) {
        throw new Error('manifiesto_invalido');
      }
      rows += chunk.rows;
    });
    if (rows !== table.rows) throw new Error('manifiesto_invalido');
  }
  return manifest;
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

/**
 * Builds the restore SQL for a new D1 database that already ran the migrations (ADR section 5.5).
 * 1. A guard aborts the whole run if the target has devices or business records, so a live base is never wiped.
 * 2. The tables the migrations seeded are emptied and every backed up row is loaded.
 * 3. Each erasure log entry is applied again as a system deletion, with its own change_log row, so nothing erased
 *    comes back.
 * 4. The epoch rotates and restored_at_seq becomes the backup cut, so devices keep what came after it as recovered.
 */
export function restoreStatements(
  manifest: BackupManifest,
  payloads: readonly ChunkPayload[],
  erasures: readonly ErasureEntry[],
  newEpoch: string,
  nowIso: string,
): string[] {
  if (!EPOCH.test(newEpoch)) throw new Error('epoca_invalida');
  const rowsByTable = new Map<BackupTable, Row[]>();
  for (const payload of payloads) {
    if (!BACKUP_TABLES.includes(payload.table) || !Array.isArray(payload.rows)) throw new Error('trozo_invalido');
    rowsByTable.set(payload.table, [...(rowsByTable.get(payload.table) ?? []), ...payload.rows]);
  }
  for (const table of manifest.tables) {
    if ((rowsByTable.get(table.name)?.length ?? 0) !== table.rows) throw new Error(`filas_distintas:${table.name}`);
  }
  for (const table of rowsByTable.keys()) {
    if (!manifest.tables.some(({ name }) => name === table)) throw new Error(`tabla_sin_manifiesto:${table}`);
  }

  const statements = [
    "INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE EXISTS (SELECT 1 FROM devices) OR EXISTS (SELECT 1 FROM records WHERE NOT (entity = 'setting' AND id = 'global'))",
    ...BACKUP_TABLES.map((table) => `DELETE FROM ${table}`),
  ];
  for (const table of BACKUP_TABLES) {
    for (const row of rowsByTable.get(table) ?? []) {
      const columns = Object.keys(row);
      if (columns.length === 0 || !columns.every((column) => IDENTIFIER.test(column))) throw new Error(`columna_invalida:${table}`);
      statements.push(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map((column) => literal(row[column] ?? null)).join(', ')})`);
    }
  }
  // A backup from before migration 0004 has no tracking mark: what it brings is treated as written before #268.
  statements.push("INSERT OR IGNORE INTO meta (key, value) SELECT 'received_since_seq', CAST(COALESCE(MAX(seq), 0) AS TEXT) FROM change_log");
  statements.push(...erasureStatements(erasures, nowIso), ...epochStatements(newEpoch, literal(String(manifest.cutSeq))));
  return statements;
}

/**
 * After a D1 Time Travel restore, which goes back in place: the cut is the restored MAX(seq), taken before the
 * erasure log adds rows; then the erasures apply again and the epoch rotates, so devices see the restore.
 */
export function timeTravelStatements(erasures: readonly ErasureEntry[], newEpoch: string, nowIso: string): string[] {
  if (!EPOCH.test(newEpoch)) throw new Error('epoca_invalida');
  return [
    "INSERT OR REPLACE INTO meta (key, value) SELECT 'restored_at_seq', CAST(COALESCE(MAX(seq), 0) AS TEXT) FROM change_log",
    ...erasureStatements(erasures, nowIso),
    `INSERT OR REPLACE INTO meta (key, value) VALUES ('epoch', ${literal(newEpoch)})`,
  ];
}

/** Each erasure log entry applied again as a system deletion with its own change_log row; repeats count once. */
function erasureStatements(erasures: readonly ErasureEntry[], nowIso: string): string[] {
  const statements: string[] = [];
  const seen = new Set<string>();
  const ordered = [...erasures].sort((a, b) => String(a?.at).localeCompare(String(b?.at)));
  for (const erasure of ordered) {
    if (typeof erasure?.entity !== 'string' || typeof erasure.id !== 'string' || typeof erasure.at !== 'string') {
      throw new Error('borrado_invalido');
    }
    const key = `${erasure.entity}\u0000${erasure.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const entity = literal(erasure.entity);
    const id = literal(erasure.id);
    const live = `entity = ${entity} AND id = ${id} AND deleted_at IS NULL`;
    statements.push(
      `INSERT INTO change_log (entity, entity_id, kind, actor, at) SELECT ${entity}, ${id}, 'delete', 'sistema', ${literal(nowIso)} WHERE EXISTS (SELECT 1 FROM records WHERE ${live})`,
      // Runs right after its change_log row, so MAX(seq) is that row's seq even if the file runs statement by statement;
      // it matches nothing when no row was logged.
      `UPDATE records SET deleted_at = ${literal(erasure.at)}, fields = '{}', received = NULL, revision = revision + 1, last_op_id = NULL, updated_by = 'sistema', seq = (SELECT MAX(seq) FROM change_log) WHERE ${live}`,
    );
  }
  return statements;
}

function epochStatements(newEpoch: string, cutLiteral: string): string[] {
  return [
    `INSERT OR REPLACE INTO meta (key, value) VALUES ('epoch', ${literal(newEpoch)})`,
    `INSERT OR REPLACE INTO meta (key, value) VALUES ('restored_at_seq', ${cutLiteral})`,
  ];
}

function literal(value: CellValue): string {
  if (value === null) return 'NULL';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('valor_invalido');
    return String(value);
  }
  if (typeof value !== 'string') throw new Error('valor_invalido');
  return `'${value.replaceAll("'", "''")}'`;
}

function base64url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
