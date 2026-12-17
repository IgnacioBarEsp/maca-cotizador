import type { WorkflowStep } from 'cloudflare:workers';
import type { Env } from './env';
import { SEED_SETTINGS } from '../../shared/src/domain/seed';
import { runBackup } from './backup';
import {
  BACKUP_FORMAT,
  BACKUP_TABLES,
  ERASURE_PREFIX,
  decodePayload,
  decryptChunk,
  importPrivateKey,
  importPublicKey,
  isBackupId,
  keyThumbprint,
  manifestKey,
  parseManifest,
  restoreStatements,
  sha256Hex,
  type BackupManifest,
  type ChunkPayload,
  type ErasureEntry,
} from './backup-format';

export interface WorkshopReceipt {
  workshop: string;
  project: string;
  thumbprint: string;
  id: string;
  manifestHash: string;
}

const WORKSHOP_MARKER = 'workshop_id';
const WORKSHOP_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
const SHA256_PATTERN = /^[0-9a-f]{64}$/;

const INITIAL_SETTING_FIELDS = JSON.stringify(SEED_SETTINGS);

const TARGET_GUARD_SQL = `
INSERT INTO abort_guard (must_not_be_null)
SELECT NULL WHERE
  (SELECT COUNT(*) FROM meta WHERE key = 'workshop_id' AND value = ?) <> 1
  OR (SELECT COUNT(*) FROM meta WHERE key = 'firebase_project_id' AND value = ?) <> 1
  OR (SELECT COUNT(*) FROM meta WHERE key = 'backup_key_thumbprint' AND value = ?) <> 1
  OR (SELECT COUNT(*) FROM meta WHERE key = 'restore_ready' AND value = '1') <> 1
  OR EXISTS (SELECT 1 FROM meta WHERE key NOT IN ('workshop_id', 'firebase_project_id', 'backup_key_thumbprint', 'restore_ready', 'epoch', 'received_since_seq', 'restored_at_seq'))
  OR (
    (SELECT COUNT(*) FROM meta WHERE key IN ('restored_at_seq', 'received_since_seq', 'epoch')) <> 3 OR EXISTS (SELECT 1 FROM meta WHERE key IN ('restored_at_seq', 'received_since_seq', 'epoch'))
    AND (
      NOT EXISTS (SELECT 1 FROM meta WHERE key = 'restored_at_seq' AND value = '0')
      OR NOT EXISTS (SELECT 1 FROM meta WHERE key = 'received_since_seq' AND value = '1')
      OR NOT EXISTS (
        SELECT 1 FROM meta
        WHERE key = 'epoch'
          AND length(value) = 32
          AND value NOT GLOB '*[^0-9a-f]*'
      )
    )
  )
  OR EXISTS (SELECT 1 FROM allowlist)
  OR EXISTS (SELECT 1 FROM accounts)
  OR EXISTS (SELECT 1 FROM devices)
  OR EXISTS (SELECT 1 FROM applied_ops)
  OR EXISTS (SELECT 1 FROM order_quote)
  OR EXISTS (SELECT 1 FROM folios)
  OR EXISTS (SELECT 1 FROM payment_reversal)
  OR EXISTS (SELECT 1 FROM client_alias)
  OR (SELECT COUNT(*) FROM records) <> 1
  OR NOT EXISTS (SELECT 1 FROM records WHERE entity = 'setting' AND id = 'global' AND revision = 1 AND last_op_id IS NULL AND updated_by = 'sistema' AND seq = 1 AND created_seq = 1 AND deleted_at IS NULL AND received IS NULL AND fields = ?)
  OR (SELECT COUNT(*) FROM change_log) <> 1
  OR NOT EXISTS (SELECT 1 FROM change_log WHERE seq = 1 AND entity = 'setting' AND entity_id = 'global' AND kind = 'create' AND actor = 'sistema' AND at = '2026-11-13T00:00:00Z')
`;

function isDailyBackupId(value: string): boolean {
  if (!isBackupId(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isWorkshop(value: string): boolean {
  return WORKSHOP_PATTERN.test(value);
}

async function readKvBytes(kv: KVNamespace, key: string): Promise<Uint8Array | null> {
  const value = await kv.get(key, 'arrayBuffer');
  return value === null ? null : new Uint8Array(value);
}

async function readScopeMeta(db: D1Database): Promise<Map<string, string>> {
  const result = await db
    .prepare(`SELECT key, value FROM meta WHERE key IN ('workshop_id', 'firebase_project_id', 'backup_key_thumbprint', 'restore_ready')`)
    .all<{ key: string; value: string }>();
  const values = new Map<string, string>();
  for (const row of result.results ?? []) {
    if (typeof row.key === 'string' && typeof row.value === 'string') values.set(row.key, row.value);
  }
  return values;
}

function assertManifest(manifest: BackupManifest, id: string, thumbprint: string): void {
  if (manifest.format !== BACKUP_FORMAT || manifest.id !== id || manifest.keyThumbprint !== thumbprint) {
    throw new Error('manifiesto_invalido');
  }
  if (!Array.isArray(manifest.tables) || manifest.tables.length !== BACKUP_TABLES.length) {
    throw new Error('manifiesto_invalido');
  }
  const names = new Set<string>();
  for (const table of manifest.tables) {
    if (typeof table?.name !== 'string' || !BACKUP_TABLES.includes(table.name) || names.has(table.name)) {
      throw new Error('manifiesto_invalido');
    }
    names.add(table.name);
  }
  for (const name of BACKUP_TABLES) {
    if (!names.has(name)) throw new Error('manifiesto_invalido');
  }
}

function metaFromPayloads(payloads: readonly ChunkPayload[]): Map<string, string> {
  const meta = new Map<string, string>();
  for (const payload of payloads) {
    if (payload.table !== 'meta') continue;
    for (const row of payload.rows) {
      const key = row['key'];
      const value = row['value'];
      if (typeof key !== 'string' || typeof value !== 'string' || meta.has(key)) {
        throw new Error('meta_invalida');
      }
      meta.set(key, value);
    }
  }
  return meta;
}

function assertReceipt(receipt: WorkshopReceipt): void {
  if (typeof receipt !== 'object' || receipt === null) throw new Error('recibo_invalido');
  if (typeof receipt.workshop !== 'string' || !isWorkshop(receipt.workshop)) throw new Error('recibo_invalido');
  if (typeof receipt.project !== 'string' || receipt.project.trim() === '' || receipt.project !== receipt.project.trim()) throw new Error('recibo_invalido');
  if (typeof receipt.thumbprint !== 'string' || receipt.thumbprint.trim() === '') throw new Error('recibo_invalido');
  if (typeof receipt.id !== 'string' || !isDailyBackupId(receipt.id)) throw new Error('recibo_invalido');
  if (typeof receipt.manifestHash !== 'string' || !SHA256_PATTERN.test(receipt.manifestHash)) {
    throw new Error('recibo_invalido');
  }
}

function randomEpoch(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function parseErasure(raw: string): ErasureEntry {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error('borrado_invalido');
  }
  if (typeof value !== 'object' || value === null) throw new Error('borrado_invalido');
  const entry = value as Record<string, unknown>;
  const entity = entry['entity'];
  const id = entry['id'];
  const at = entry['at'];
  if (
    typeof entity !== 'string' || entity !== 'client' ||
    typeof id !== 'string' || id.trim() === '' ||
    typeof at !== 'string' || at.trim() === '' || Number.isNaN(Date.parse(at))
  ) {
    throw new Error('borrado_invalido');
  }
  return { entity, id, at };
}

async function readErasures(kv: KVNamespace): Promise<ErasureEntry[]> {
  const entries: ErasureEntry[] = [];
  let cursor: string | undefined;
  for (;;) {
    const page = await kv.list(cursor === undefined ? { prefix: ERASURE_PREFIX } : { prefix: ERASURE_PREFIX, cursor });
    for (const key of page.keys) {
      const raw = await kv.get(key.name);
      if (raw === null) throw new Error('borrado_invalido');
      entries.push(parseErasure(raw));
    }
    if (page.list_complete) break;
    const next = page.cursor;
    if (typeof next !== 'string' || next === '') throw new Error('borrado_invalido');
    cursor = next;
  }
  return entries;
}

export async function backupWorkshop(
  env: Env,
  step: WorkflowStep,
  id: string,
  workshop: string,
): Promise<WorkshopReceipt> {
  if (typeof id !== 'string' || !isDailyBackupId(id)) throw new Error('id_invalido');
  if (typeof workshop !== 'string' || !isWorkshop(workshop)) throw new Error('taller_invalido');
  const publicJwk = env.BACKUP_PUBLIC_JWK;
  if (typeof publicJwk !== 'string' || publicJwk.trim() === '') throw new Error('llave_invalida');
  const project = env.FIREBASE_PROJECT_ID;
  if (typeof project !== 'string' || project.trim() === '' || project !== project.trim()) throw new Error('proyecto_invalido');
  if ((await env.KV.get(manifestKey(id))) !== null) throw new Error('respaldo_existente');

  const meta = await readScopeMeta(env.DB);
  if (typeof workshop !== 'string' || !isWorkshop(workshop) || meta.get('workshop_id') !== workshop || meta.has('restore_ready')) throw new Error('taller_invalido');
  if ((await env.KV.get(WORKSHOP_MARKER)) !== workshop) throw new Error('taller_invalido');
  if (meta.get('firebase_project_id') !== project) throw new Error('proyecto_invalido');
  await importPublicKey(publicJwk);
  const thumbprint = await keyThumbprint(publicJwk);
  if (meta.get('backup_key_thumbprint') !== thumbprint) throw new Error('llave_invalida');

  const outcome = await runBackup(env, step, id);
  if (outcome !== 'ok') throw new Error('respaldo_sin_llave');

  const bytes = await readKvBytes(env.KV, manifestKey(id));
  if (bytes === null) throw new Error('manifiesto_invalido');
  const manifestHash = await sha256Hex(bytes);
  const manifest = parseManifest(new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes));
  assertManifest(manifest, id, thumbprint);
  return { workshop, project, thumbprint, id, manifestHash };
}

export async function restoreWorkshop(
  kv: KVNamespace,
  target: D1Database,
  receipt: WorkshopReceipt,
  privateJwk: string,
): Promise<void> {
  assertReceipt(receipt);
  if ((await kv.get(WORKSHOP_MARKER)) !== receipt.workshop) throw new Error('taller_invalido');

  const manifestBytes = await readKvBytes(kv, manifestKey(receipt.id));
  if (manifestBytes === null) throw new Error('manifiesto_invalido');
  if ((await sha256Hex(manifestBytes)) !== receipt.manifestHash) throw new Error('manifiesto_invalido');
  const manifest = parseManifest(new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(manifestBytes));
  assertManifest(manifest, receipt.id, receipt.thumbprint);

  if (typeof privateJwk !== 'string' || privateJwk.trim() === '') throw new Error('llave_invalida');
  const privateKey = await importPrivateKey(privateJwk);
  if ((await keyThumbprint(privateJwk)) !== receipt.thumbprint) throw new Error('llave_invalida');

  const payloads: ChunkPayload[] = [];
  const seenChunks = new Set<string>();
  for (const table of manifest.tables) {
    if (!Number.isInteger(table.rows) || table.rows < 0 || !Array.isArray(table.chunks)) {
      throw new Error('manifiesto_invalido');
    }
    let rowCount = 0;
    for (const chunk of table.chunks) {
      if (
        typeof chunk?.key !== 'string' || chunk.key === '' || seenChunks.has(chunk.key) ||
        !Number.isInteger(chunk.rows) || chunk.rows < 0 ||
        typeof chunk.sha256 !== 'string' || !SHA256_PATTERN.test(chunk.sha256)
      ) {
        throw new Error('manifiesto_invalido');
      }
      seenChunks.add(chunk.key);
      const envelope = await readKvBytes(kv, chunk.key);
      if (envelope === null) throw new Error('trozo_invalido');
      if ((await sha256Hex(envelope)) !== chunk.sha256) throw new Error('trozo_invalido');
      const payload = decodePayload(await decryptChunk(privateKey, chunk.key, envelope));
      if (payload.table !== table.name || !Array.isArray(payload.rows) || payload.rows.length !== chunk.rows) {
        throw new Error('trozo_invalido');
      }
      rowCount += payload.rows.length;
      payloads.push(payload);
    }
    if (rowCount !== table.rows) throw new Error('filas_distintas');
  }

  const sourceMeta = metaFromPayloads(payloads);
  if (
    sourceMeta.get('workshop_id') !== receipt.workshop ||
    sourceMeta.get('firebase_project_id') !== receipt.project ||
    sourceMeta.get('backup_key_thumbprint') !== receipt.thumbprint ||
    sourceMeta.get('epoch') !== manifest.epoch ||
    sourceMeta.has('restore_ready')
  ) {
    throw new Error('meta_invalida');
  }

  const erasures = await readErasures(kv);
  const epoch = randomEpoch();
  const nowIso = new Date().toISOString();
  const sql = restoreStatements(manifest, payloads, erasures, epoch, nowIso);
  const guard = target
    .prepare(TARGET_GUARD_SQL)
    .bind(receipt.workshop, receipt.project, receipt.thumbprint, INITIAL_SETTING_FIELDS);
  await target.batch([guard, ...sql.map((statement) => target.prepare(statement))]);
}
