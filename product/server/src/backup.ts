// Daily encrypted backup of D1 into KV (D-036, ADR section 5.5). A cron starts one Workflow instance per day; each
// step reads one page of one table through the binding, encrypts it with MACA's public key and writes it to KV.
// Only metadata goes through the Workflow state, which the Cloudflare dashboard shows.
import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from 'cloudflare:workers';
import {
  BACKUP_FORMAT,
  BACKUP_PREFIX,
  BACKUP_TABLES,
  KEEP_BACKUPS,
  PAGE_SIZE,
  STATUS_KEY,
  backupIdOf,
  chunkKey,
  encodePayload,
  encryptChunk,
  importPublicKey,
  keyThumbprint,
  manifestKey,
  sha256Hex,
  type BackupManifest,
  type BackupStatus,
  type BackupTable,
  type ChunkEntry,
  type Row,
  type TableEntry,
} from './backup-format';
import { currentEpoch } from './auth';
import type { Env } from './env';

export interface BackupParams {
  id: string;
}

interface Start {
  cutSeq: number;
  epoch: string;
  keyThumbprint: string;
  createdAt: string;
}

interface Page {
  chunk: ChunkEntry | null;
  lastRowid: number;
}

/** The steps of one backup; the Workflow passes its own step, the tests a direct one. */
export async function runBackup(env: Env, step: WorkflowStep, id: string): Promise<'ok' | 'sin_llave'> {
  const start = await step.do('inicio', async (): Promise<Start | null> => {
    const createdAt = new Date().toISOString();
    const publicJwk = await usablePublicKey(env);
    if (!publicJwk) {
      await writeStatus(env, { estado: 'sin_llave', en: createdAt });
      return null;
    }
    const cut = await env.DB.prepare('SELECT COALESCE(MAX(seq), 0) AS cut FROM change_log').first<{ cut: number }>();
    const { epoch } = await currentEpoch(env);
    return { cutSeq: cut?.cut ?? 0, epoch, keyThumbprint: await keyThumbprint(publicJwk), createdAt };
  });
  if (!start) return 'sin_llave';

  const tables: TableEntry[] = [];
  for (const table of BACKUP_TABLES) {
    const entry: TableEntry = { name: table, rows: 0, chunks: [] };
    for (let index = 0, after = 0; ; index += 1) {
      const page = await step.do(`${table}-${index}`, () => backupPage(env, id, table, index, after));
      if (!page.chunk) break;
      entry.chunks.push(page.chunk);
      entry.rows += page.chunk.rows;
      if (page.chunk.rows < PAGE_SIZE) break;
      after = page.lastRowid;
    }
    tables.push(entry);
  }

  await step.do('manifiesto', async () => {
    const manifest: BackupManifest = {
      format: BACKUP_FORMAT,
      id,
      createdAt: start.createdAt,
      epoch: start.epoch,
      cutSeq: start.cutSeq,
      keyThumbprint: start.keyThumbprint,
      tables,
    };
    await env.KV.put(manifestKey(id), JSON.stringify(manifest));
    await writeStatus(env, { estado: 'ok', id, en: new Date().toISOString(), filas: tables.reduce((sum, table) => sum + table.rows, 0) });
    return true;
  });
  await step.do('limpieza', () => pruneBackups(env, id));
  return 'ok';
}

/** Reads one page of a table by rowid, encrypts it and writes it; returns metadata only. */
export async function backupPage(env: Env, id: string, table: BackupTable, index: number, afterRowid: number): Promise<Page> {
  const publicJwk = await usablePublicKey(env);
  if (!publicJwk) throw new Error('sin_llave');
  const { results } = await env.DB.prepare(`SELECT rowid AS rowid__, * FROM ${table} WHERE rowid > ? ORDER BY rowid LIMIT ?`)
    .bind(afterRowid, PAGE_SIZE)
    .all<Row & { rowid__: number }>();
  if (results.length === 0) return { chunk: null, lastRowid: afterRowid };
  const lastRowid = results[results.length - 1]?.rowid__ ?? afterRowid;
  const rows = results.map(({ rowid__: _rowid, ...row }) => row);
  const key = chunkKey(id, table, index);
  const envelope = await encryptChunk(await importPublicKey(publicJwk), key, encodePayload({ table, rows }));
  await env.KV.put(key, envelope);
  return { chunk: { key, rows: rows.length, sha256: await sha256Hex(envelope) }, lastRowid };
}

/** Keeps the KEEP_BACKUPS most recent complete backups and the current one; deletes the rest, incomplete ones included. */
export async function pruneBackups(env: Env, currentId: string): Promise<number> {
  const keysById = new Map<string, string[]>();
  const complete = new Set<string>();
  let cursor: string | undefined;
  do {
    const page: KVNamespaceListResult<unknown, string> = await env.KV.list({ prefix: BACKUP_PREFIX, ...(cursor && { cursor }) });
    for (const { name } of page.keys) {
      const id = backupIdOf(name);
      if (!id) continue;
      keysById.set(id, [...(keysById.get(id) ?? []), name]);
      if (name === manifestKey(id)) complete.add(id);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  const keep = new Set([currentId, ...[...complete].sort().reverse().slice(0, KEEP_BACKUPS)]);
  let deleted = 0;
  for (const [id, keys] of keysById) {
    if (keep.has(id)) continue;
    for (const key of keys) {
      await env.KV.delete(key);
      deleted += 1;
    }
  }
  return deleted;
}

async function usablePublicKey(env: Env): Promise<string | null> {
  const text = env.BACKUP_PUBLIC_JWK;
  if (!text) return null;
  try {
    await importPublicKey(text);
    return text;
  } catch {
    return null;
  }
}

async function writeStatus(env: Env, status: BackupStatus): Promise<void> {
  await env.KV.put(STATUS_KEY, JSON.stringify(status));
}

export class BackupWorkflow extends WorkflowEntrypoint<Env, BackupParams> {
  async run(event: WorkflowEvent<BackupParams>, step: WorkflowStep): Promise<string> {
    const { id } = event.payload;
    try {
      return await runBackup(this.env, step, id);
    } catch (error) {
      // The dashboard keeps the failure; KV keeps a status without content for the panel and the runbook.
      await step.do('estado-error', async () => {
        await writeStatus(this.env, { estado: 'error', id, en: new Date().toISOString() });
        return true;
      });
      throw error;
    }
  }
}

/** Cron handler: one instance per UTC day; a second start the same day is refused by the instance id. */
export async function startDailyBackup(env: Env, scheduledTime: number): Promise<void> {
  const id = new Date(scheduledTime).toISOString().slice(0, 10);
  try {
    await env.BACKUP_WORKFLOW.create({ id: `respaldo-${id}`, params: { id } });
  } catch (error) {
    // Never log content; the name is enough to tell a duplicate from an outage.
    console.error('respaldo_no_iniciado', error instanceof Error ? error.name : 'unknown');
  }
}
