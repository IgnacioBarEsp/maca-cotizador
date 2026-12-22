// Daily encrypted backup of D1 into KV (D-036, ADR section 5.5). A cron starts one Workflow instance per day; each
// step reads one page of one table through the binding, encrypts it with MACA's public key and writes it to KV.
// Only metadata goes through the Workflow state, which the Cloudflare dashboard shows. The daily retention runs first
// (#97), and the first run of each month also writes a monthly backup without personal data.
import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from 'cloudflare:workers';
import {
  BACKUP_FORMAT,
  BACKUP_PREFIX,
  BACKUP_TABLES,
  KEEP_BACKUPS,
  KEEP_MONTHLY_BACKUPS,
  PAGE_SIZE,
  STATUS_KEY,
  backupIdOf,
  chunkKey,
  encodePayload,
  encryptChunk,
  importPublicKey,
  isMonthlyId,
  keyThumbprint,
  manifestKey,
  monthlyIdOf,
  sha256Hex,
  type BackupManifest,
  type BackupStatus,
  type BackupTable,
  type ChunkEntry,
  type Row,
  type TableEntry,
} from './backup-format';
import { anonymizeFields, PERSONAL_FIELDS } from '../../shared/src/domain/dictionary';
import type { EntityName, Fields } from '../../shared/src/protocol/types';
import { forgetRemovedAccounts } from './accounts';
import { currentEpoch } from './auth';
import type { Env } from './env';
import { runWorkshopRetention118 } from './retention-workshop118';
import {
  PENDING_IMAGES_KEY,
  RETENTION_KINDS,
  RETENTION_MAX_PAGES,
  hasTrackingMark,
  readPeriods,
  RETENTION_MAX_IMAGE_DELETES,
  retentionCutoffs,
  retentionPage,
  writeRetentionStatus,
  type RetentionCutoffs,
  type RetentionKind,
} from './retention';

export interface BackupParams {
  id: string;
}

interface Start {
  cutSeq: number;
  /** Migrations applied when the copy started (CX-65R4): a copy that spans a migration is not marked ok. */
  schema?: string;
  epoch: string;
  keyThumbprint: string;
  createdAt: string;
}

interface Page {
  chunk: ChunkEntry | null;
  lastRowid: number;
  /** Rows read from the table; a monthly backup may write fewer (P-21: requests are left out). */
  read?: number;
}

/** The steps of one daily run: retention, the daily backup and, once a month, the monthly one. */
export async function runBackup(env: Env, step: WorkflowStep, id: string): Promise<'ok' | 'sin_llave'> {
  await runRetention(env, step);
  // #651: limpieza del taller (archivo 7d, acciones manuales y purga 30d opt-in) separada de la privacidad.
  await runWorkshopRetention118(env, step);
  if ((await writeBackup(env, step, id, '')) === 'sin_llave') return 'sin_llave';
  await step.do('limpieza', () => pruneBackups(env, id));
  const monthly = monthlyIdOf(id);
  const pending = await step.do('mensual-pendiente', async () => (await env.KV.get(manifestKey(monthly))) === null);
  if (pending) {
    await writeBackup(env, step, monthly, 'mensual-');
    await step.do('mensual-limpieza', () => pruneBackups(env, monthly));
  }
  return 'ok';
}

/**
 * Applies the retention periods before the backup, so the copy of the day no longer holds what expired. A failure
 * leaves a status without content and never stops the backup.
 */
export async function runRetention(env: Env, step: WorkflowStep): Promise<void> {
  try {
    await step.do('retencion-cuentas', () => forgetRemovedAccounts(env, Date.now()));
    const plan = await step.do('retencion-inicio', async (): Promise<{ at: string; cut: RetentionCutoffs } | null> => {
      const at = new Date().toISOString();
      const periods = await readPeriods(env);
      if (!periods) {
        await writeRetentionStatus(env, { estado: 'sin_plazos', en: at });
        return null;
      }
      // #268: without the mark of migration 0004 the retention would read data written by the new code as old and could
      // clear it by the phone's date alone. It pauses and says so; the backup goes on (guide 06).
      if (!(await hasTrackingMark(env))) {
        console.error('retencion: falta received_since_seq; la retención se pausa hasta corregir la migración 0004');
        await writeRetentionStatus(env, { estado: 'sin_marcador', en: at });
        return null;
      }
      return { at, cut: retentionCutoffs(periods, new Date(at)) };
    });
    if (!plan) return;
    const totals: Record<RetentionKind, number> = { order: 0, quote: 0, client: 0 };
    let imageBudget = RETENTION_MAX_IMAGE_DELETES;
    let incomplete = false;
    // Orders first: an accepted quote loses its images once its order is anonymized in this same run.
    for (const kind of RETENTION_KINDS) {
      for (let index = 0, after = 0; ; index += 1) {
        if (index === RETENTION_MAX_PAGES) {
          incomplete = true;
          break;
        }
        const budget = imageBudget;
        const page = await step.do(`retencion-${kind}-${index}`, () => retentionPage(env, kind, plan.cut, after, plan.at, budget));
        totals[kind] += page.anonymized;
        imageBudget -= page.deleted;
        // A record skipped because it changed meanwhile, or its client became busy, is read again by the next run.
        if (page.outOfBudget || page.skipped > 0) incomplete = true;
        if (!page.full) break;
        after = page.lastRowid;
      }
    }
    await step.do('retencion-estado', async () => {
      // «incompleto»: the page limit, the image budget or a skipped record left work for the next run.
      const estado = incomplete ? 'incompleto' : 'ok';
      await writeRetentionStatus(env, { estado, en: new Date().toISOString(), clientas: totals.client, pedidos: totals.order, cotizaciones: totals.quote });
      return true;
    });
  } catch {
    await step.do('retencion-error', async () => {
      await writeRetentionStatus(env, { estado: 'error', en: new Date().toISOString() });
      return true;
    });
  }
}

/** One backup under an id; a monthly one («mensual-») removes the personal fields of every record. */
async function writeBackup(env: Env, step: WorkflowStep, id: string, prefix: '' | 'mensual-'): Promise<'ok' | 'sin_llave'> {
  const start = await step.do(`${prefix}inicio`, async (): Promise<Start | null> => {
    const createdAt = new Date().toISOString();
    const publicJwk = await usablePublicKey(env);
    if (!publicJwk) {
      await writeStatus(env, { estado: 'sin_llave', en: createdAt });
      return null;
    }
    const cut = await env.DB.prepare('SELECT COALESCE(MAX(seq), 0) AS cut FROM change_log').first<{ cut: number }>();
    const { epoch } = await currentEpoch(env);
    return { cutSeq: cut?.cut ?? 0, epoch, keyThumbprint: await keyThumbprint(publicJwk), createdAt, schema: await schemaVersion(env) };
  });
  if (!start) return 'sin_llave';
  const anonymizeAt = isMonthlyId(id) ? start.createdAt : undefined;

  const tables: TableEntry[] = [];
  // meta after records (#268): an anonymization between the two reads then leaves its images either in the copied
  // record or on the copied pending list, never in neither. Restoring does not depend on the order.
  for (const table of [...BACKUP_TABLES.filter((name) => name !== 'meta'), 'meta' as const]) {
    const entry: TableEntry = { name: table, rows: 0, chunks: [] };
    for (let index = 0, after = 0; ; index += 1) {
      const page = await step.do(`${prefix}${table}-${index}`, () => backupPage(env, id, table, index, after, anonymizeAt));
      if (!page.chunk) break;
      entry.chunks.push(page.chunk);
      entry.rows += page.chunk.rows;
      if ((page.read ?? page.chunk.rows) < PAGE_SIZE) break;
      after = page.lastRowid;
    }
    tables.push(entry);
  }

  // CX-65R4: the cron may run while a deploy migrates D1, and its pages could then hold rows from both sides of the
  // migration. Restoring needs the schema of one version, so such a copy gets no manifest and ends in error (guide 06).
  const schemaAtEnd = await step.do(`${prefix}esquema-final`, () => schemaVersion(env));
  if (start.schema !== undefined && schemaAtEnd !== start.schema) throw new Error('esquema_cambio_durante_la_copia');

  await step.do(`${prefix}manifiesto`, async () => {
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
    // The status follows the daily backup; a monthly one only adds its manifest.
    if (!prefix) await writeStatus(env, { estado: 'ok', id, en: new Date().toISOString(), filas: tables.reduce((sum, table) => sum + table.rows, 0) });
    return true;
  });
  return 'ok';
}

/** A records row of a monthly backup: the same row with its personal fields removed and `anonymizedAt` set. */
export function withoutPersonalData(row: Row, at: string): Row {
  const entity = row.entity as EntityName;
  if (row.deleted_at !== null || typeof row.fields !== 'string' || !PERSONAL_FIELDS[entity]) return row;
  return { ...row, fields: JSON.stringify(anonymizeFields(entity, JSON.parse(row.fields) as Fields, at)) };
}

/**
 * A monthly backup of `accounts` drops the new profile columns (bio/photo), also when reading a pre-0007 schema
 * where they are absent. The daily encrypted copy keeps them as recoverable account data.
 */
export function withoutAccountProfile(row: Row): Row {
  if (!Object.prototype.hasOwnProperty.call(row, 'bio') && !Object.prototype.hasOwnProperty.call(row, 'photo')) return row;
  const clean: Record<string, unknown> = { ...row };
  delete clean.bio;
  delete clean.photo;
  return clean as Row;
}

/** Reads one page of a table by rowid, encrypts it and writes it; returns metadata only. */
export async function backupPage(env: Env, id: string, table: BackupTable, index: number, afterRowid: number, anonymizeAt?: string): Promise<Page> {
  const publicJwk = await usablePublicKey(env);
  if (!publicJwk) throw new Error('sin_llave');
  const { results } = await env.DB.prepare(`SELECT rowid AS rowid__, * FROM ${table} WHERE rowid > ? ORDER BY rowid LIMIT ?`)
    .bind(afterRowid, PAGE_SIZE)
    .all<Row & { rowid__: number }>();
  if (results.length === 0) return { chunk: null, lastRowid: afterRowid };
  const lastRowid = results[results.length - 1]?.rowid__ ?? afterRowid;
  const rows = results.map(({ rowid__: _rowid, ...row }) => {
    // Daily encrypted backup keeps bio/photo (and any pre-0007 row simply has no such columns), so the existing
    // restore recovers the full account. Only the monthly anonymized export (anonymizeAt) changes personal data.
    if (!anonymizeAt) return row;
    if (table === 'records') return withoutPersonalData(row, anonymizeAt);
    // A monthly backup keeps who has which role, not names nor e-mails (P-21); requests are not kept at all.
    // The new profile columns are omitted only from this monthly export; a removed account is not a waiting
    // request: its row stays, anonymized, like before #557.
    if (table === 'accounts') {
      if (row.status === 'pendiente' && row.removed_at == null) return null;
      return { ...withoutAccountProfile(row), name: null, email: null };
    }
    if (table === 'meta') return row.key === PENDING_IMAGES_KEY ? null : row;
    return row;
  }).filter((row): row is Row => row !== null);
  const key = chunkKey(id, table, index);
  const envelope = await encryptChunk(await importPublicKey(publicJwk), key, encodePayload({ table, rows }));
  await env.KV.put(key, envelope);
  return { chunk: { key, rows: rows.length, sha256: await sha256Hex(envelope) }, lastRowid, read: results.length };
}

/**
 * Keeps the KEEP_BACKUPS most recent complete daily backups, the KEEP_MONTHLY_BACKUPS most recent complete monthly ones
 * and the current one; deletes the rest, incomplete ones included.
 */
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
  const newest = (ids: string[], count: number) => ids.sort().reverse().slice(0, count);
  const keep = new Set([
    currentId,
    ...newest([...complete].filter((id) => !isMonthlyId(id)), KEEP_BACKUPS),
    ...newest([...complete].filter(isMonthlyId), KEEP_MONTHLY_BACKUPS),
  ]);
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

/** How many migrations D1 has applied and the last one; it only changes when a migration runs. */
export async function schemaVersion(env: Env): Promise<string> {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(MAX(name), \'\') AS last FROM d1_migrations').first<{ n: number; last: string }>();
  return `${row?.n ?? 0}:${row?.last ?? ''}`;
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
