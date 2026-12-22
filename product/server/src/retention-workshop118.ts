// #651 · Limpieza del taller v1.18 (archivo 7d, purga 30d opt-in y acciones manuales reversibles).
// Convive con la retención de privacidad de `retention.ts` sin cambiar sus plazos ni su contrato.
import { IMAGE_KEY_FIELDS, validateRecord } from '../../shared/src/domain/dictionary';
import {
  ORDER_ARCHIVED_FIELD118,
  ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118,
  ORDER_BINNED_FIELD117,
  ORDER_CANCELLED_FIELD118,
  ORDER_MARKS_ENTITY118,
  effectiveDeliveryKey118,
  orderAutoArchiveExcluded118,
  parseOrderMarks118,
} from '../../shared/src/domain/order-marks118';
import {
  QUOTE_BINNED_FIELD117,
  QUOTE_MARKS_ENTITY118,
  parseQuoteMarks118,
} from '../../shared/src/domain/quote-marks118';
import {
  RETENTION_ACTION_ENTITY118,
  RETENTION_ACTOR118,
  RETENTION_AUDIT_ENTITY118,
  RETENTION_AUTO_ARCHIVE_DAYS118,
  RETENTION_MANUAL_MAX_ITEMS118,
  RETENTION_MANUAL_UNDO_MS118,
  RETENTION_POLICY_ENTITY118,
  RETENTION_PURGE_DAYS118,
  RETENTION_WORKSHOP_FALLBACK118,
  encodeRetentionItems118,
  defaultRetentionPolicy118,
  isRetentionItemKind118,
  parseRetentionAction118,
  parseRetentionAudit118,
  parseRetentionItemRefs118,
  parseRetentionPolicy118,
  pendingManualActionItems118,
  retentionActionFields118,
  retentionAuditFields118,
  retentionItemKey118,
  retentionPolicyFields118,
  retentionPurgeActive118,
  retentionTombstoneSummary118,
  type RetentionActionRecord118,
  type RetentionActionStatus118,
  type RetentionAuditKind118,
  type RetentionAuditRecord118,
  type RetentionAuditResult118,
  type RetentionItemKind118,
  type RetentionItemRef118,
  type RetentionPolicyData118,
  type RetentionPolicyState118,
} from '../../shared/src/domain/retention118';
import type {
  RetentionActionRequest118,
  RetentionActionView118,
  RetentionAuditView118,
  RetentionMutationResponse118,
  RetentionPolicyRequest118,
  RetentionPolicyView118,
  RetentionProjectionResponse118,
  RetentionUndoRequest118,
} from '../../shared/src/domain/retention-api118';
import type { EntityName, Fields } from '../../shared/src/protocol/types';
import { currentEpoch } from './auth';
import type { QueryBudget } from './db-budget';
import { retention118Paused, type DeviceContext, type Env } from './env';
import { HttpError } from './http';
import {
  drainImages,
  pendingImageStatements,
  pendingImages,
  receivedInstants,
} from './retention';

const DAY_MS = 24 * 60 * 60 * 1000;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const OP_ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;
const IMAGE_KEY_PATTERN = /^[0-9a-f]{32}$/;
const PAGE = 6;
const MAX_PAGES = 30;
const IMAGE_BUDGET = 120;
const RESERVED_ENTITIES = new Set<EntityName>(['retentionPolicy118', 'retentionAction118', 'retentionAudit118']);

interface StoredRow {
  entity?: EntityName;
  id: string;
  revision: number;
  last_op_id?: string | null;
  updated_by?: string | null;
  seq?: number;
  deleted_at: string | null;
  fields: string;
  received?: string | null;
  rowid__?: number;
}

interface SelectedRow extends StoredRow {
  kind: RetentionItemKind118;
  id: string;
  revision: number;
  fields: string;
  mark_id: string | null;
  mark_revision: number | null;
  mark_fields: string | null;
  mark_deleted_at: string | null;
}

function asFields(raw: string | null | undefined): Fields | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as Fields;
  } catch {
    return null;
  }
}

function isIsoInstant(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value) && Number.isFinite(Date.parse(value));
}

function imageKeysOfFields(fields: Fields): string[] {
  const keys = new Set<string>();
  for (const field of IMAGE_KEY_FIELDS.single) {
    const value = fields[field];
    if (typeof value === 'string' && IMAGE_KEY_PATTERN.test(value)) keys.add(value);
  }
  for (const field of IMAGE_KEY_FIELDS.list) {
    const value = fields[field];
    if (typeof value !== 'string') continue;
    try {
      const parsed: unknown = JSON.parse(value);
      if (!Array.isArray(parsed)) continue;
      for (const entry of parsed) if (typeof entry === 'string' && IMAGE_KEY_PATTERN.test(entry)) keys.add(entry);
    } catch {
      // ignore malformed list: dictionary already refuses new malformed values
    }
  }
  return [...keys];
}

function receivedEntryAt(received: string | null | undefined, field: string, expectedValue: unknown): string | null {
  if (typeof received !== 'string' || typeof expectedValue !== 'string' || expectedValue.length === 0) return null;
  try {
    const parsed: unknown = JSON.parse(received);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const entry = (parsed as Record<string, unknown>)[field];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
    const { v, at } = entry as { v?: unknown; at?: unknown };
    if (v !== expectedValue || !isIsoInstant(at)) return null;
    return at;
  } catch {
    return null;
  }
}

export async function readRetentionWorkshopId118(env: Env): Promise<string> {
  const isolated = env.isolatedWorkshop?.id;
  if (typeof isolated === 'string' && isolated.length > 0) return isolated;
  if (env.isolatedWorkshop !== undefined) throw new HttpError('server_error');
  const row = await env.DB.prepare("SELECT value FROM meta WHERE key = 'workshop_id'").first<{ value: unknown }>();
  return typeof row?.value === 'string' && row.value.length > 0 ? row.value : RETENTION_WORKSHOP_FALLBACK118;
}

async function requireEpoch118(env: Env): Promise<{ epoch: string; restoredAtSeq: number }> {
  const current = await currentEpoch(env);
  if (!current.epoch) throw new HttpError('server_error');
  return current;
}

function assertAdmin118(device: DeviceContext): void {
  if (device.role !== 'admin') {
    throw new HttpError('not_allowed', { reason: 'not_admin', message: 'Solo una administradora puede cambiar la limpieza del taller.' } as never);
  }
}

/** Live authorization check inside the mutation transaction (device, account, allowlist, admin role, epoch). */
function adminGuard118(env: Env, device: DeviceContext, epoch: string): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE NOT EXISTS (
       SELECT 1 FROM devices d
       JOIN accounts a ON a.uid = d.uid
       JOIN allowlist l ON l.uid = d.uid
       WHERE d.id = ? AND d.uid = ? AND d.revoked_at IS NULL
         AND a.status = 'activa' AND a.removed_at IS NULL AND a.role = 'admin'
     ) OR NOT EXISTS (SELECT 1 FROM meta WHERE key = 'epoch' AND value = ?)`,
  ).bind(device.id, device.uid, epoch);
}

async function adminSessionValid118(env: Env, device: DeviceContext, epoch: string): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT 1 AS ok FROM devices d
     JOIN accounts a ON a.uid = d.uid
     JOIN allowlist l ON l.uid = d.uid
     WHERE d.id = ? AND d.uid = ? AND d.revoked_at IS NULL
       AND a.status = 'activa' AND a.removed_at IS NULL AND a.role = 'admin'
       AND EXISTS (SELECT 1 FROM meta WHERE key = 'epoch' AND value = ?)`,
  ).bind(device.id, device.uid, epoch).first<{ ok: number }>();
  return row?.ok === 1;
}

function badRequest118(reason: string, message: string, extra: Record<string, unknown> = {}): never {
  throw new HttpError('bad_request', { reason, message, ...extra } as never);
}

function timestamp(date: Date): string {
  return date.toISOString();
}

/**
 * Minimal non-personal representation kept on a tombstoned order/quote for books, folio history and
 * statistics. Pull pages send only this whitelist (no lines, histories, free text or PII); public reads keep
 * excluding every deleted row.
 */
export function retentionTombstoneFields118(entity: EntityName, fields: Fields, _at: string): Fields | null {
  if (entity !== 'order' && entity !== 'quote') return null;
  return retentionTombstoneSummary118(entity, fields);
}

function preservedFieldsMap118(
  rows: readonly { entity: RetentionItemKind118; id: string; fields: Fields }[],
  at: string,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.entity !== 'order' && row.entity !== 'quote') continue;
    map.set(`${row.entity}:${row.id}`, JSON.stringify(retentionTombstoneFields118(row.entity, row.fields, at) ?? {}));
  }
  return map;
}

function dateCompact118(nowIso: string): string {
  return nowIso.slice(0, 10).replaceAll('-', '');
}

/** Small deterministic id helper for audits and daily runs (IDs keep `[A-Za-z0-9_-]` and <= 64). */
function dailyId118(prefix: string, nowIso: string): string {
  return `${prefix}-${dateCompact118(nowIso)}`;
}

async function readPolicyRow118(env: Env, workshopId: string): Promise<StoredRow | null> {
  return env.DB.prepare(
    `SELECT entity, id, revision, last_op_id, updated_by, seq, deleted_at, fields, received
     FROM records WHERE entity = ? AND id = ?`,
  ).bind(RETENTION_POLICY_ENTITY118, workshopId).first<StoredRow>();
}

type PolicySnapshot118 = {
  row: StoredRow | null;
  policy: RetentionPolicyData118 | null;
  state: RetentionPolicyState118;
  revision: number;
  rawFields: Fields | null;
};

async function policySnapshot118(env: Env, workshopId: string, epoch: string): Promise<PolicySnapshot118> {
  const row = await readPolicyRow118(env, workshopId);
  if (!row || row.deleted_at !== null) {
    return {
      row: null,
      policy: defaultRetentionPolicy118(workshopId, epoch),
      state: 'off',
      revision: 0,
      rawFields: null,
    };
  }
  const rawFields = asFields(row.fields);
  const policy = rawFields ? parseRetentionPolicy118(rawFields, workshopId) : null;
  if (!policy) {
    return { row, policy: null, state: 'invalid', revision: row.revision, rawFields };
  }
  let state: RetentionPolicyState118;
  if (!policy.purgeEnabled) state = 'off';
  else if (policy.dataEpoch !== epoch) state = 'requires_confirmation';
  else if (retentionPurgeActive118(policy, epoch)) state = 'active';
  else state = 'invalid';
  return { row, policy, state, revision: row.revision, rawFields };
}

function actionView118(action: RetentionActionRecord118): RetentionActionView118 {
  return {
    actionId: action.actionId,
    actionKind: action.actionKind,
    status: action.status,
    items: action.items,
    undoUntil: action.undoUntil,
    appliedAt: action.appliedAt,
    result: action.result,
    createdBy: action.createdBy,
    createdAt: action.createdAt,
    revision: action.revision,
  };
}

function auditView118(audit: RetentionAuditRecord118): RetentionAuditView118 {
  return {
    auditId: audit.auditId,
    runId: audit.runId,
    kind: audit.kind,
    actor: audit.actor,
    at: audit.at,
    policyEpoch: audit.policyEpoch,
    eligibleFrom: audit.eligibleFrom,
    result: audit.result,
    count: audit.count,
    summary: audit.summary,
  };
}

function policyView118(policy: RetentionPolicyData118 | null, snapshot: PolicySnapshot118, latestAudit?: RetentionAuditRecord118 | null): RetentionPolicyView118 {
  const base = policy ?? defaultRetentionPolicy118(snapshot.row?.id ?? RETENTION_WORKSHOP_FALLBACK118);
  const lastRunAt = base.lastRunAt ?? latestAudit?.at ?? null;
  return {
    state: snapshot.state,
    purgeEnabled: snapshot.state === 'active',
    purgeEligibleFrom: base.purgeEligibleFrom,
    purgeAfterDays: RETENTION_PURGE_DAYS118,
    autoArchiveDeliveredDays: RETENTION_AUTO_ARCHIVE_DAYS118,
    policyEpoch: base.policyEpoch,
    confirmedBy: base.confirmedBy,
    confirmedAt: base.confirmedAt,
    dataEpoch: base.dataEpoch,
    revision: snapshot.revision,
    lastRunAt,
    lastRunResult: base.lastRunResult ?? latestAudit?.result ?? null,
    lastRunSummary: base.lastRunSummary ?? latestAudit?.summary ?? null,
  };
}

async function listActions118(env: Env, workshopId: string, limit = 40): Promise<RetentionActionRecord118[]> {
  const { results } = await env.DB.prepare(
    `SELECT entity, id, revision, deleted_at, fields FROM records
     WHERE entity = ? AND deleted_at IS NULL ORDER BY rowid DESC LIMIT ?`,
  ).bind(RETENTION_ACTION_ENTITY118, limit).all<StoredRow>();
  const out: RetentionActionRecord118[] = [];
  for (const row of results) {
    const fields = asFields(row.fields);
    if (!fields) continue;
    const parsed = parseRetentionAction118(fields, row.id, workshopId);
    if (parsed) out.push({ ...parsed, revision: row.revision });
  }
  return out;
}

async function listAudits118(env: Env, workshopId: string, limit = 30): Promise<RetentionAuditRecord118[]> {
  const { results } = await env.DB.prepare(
    `SELECT entity, id, revision, deleted_at, fields FROM records
     WHERE entity = ? AND deleted_at IS NULL ORDER BY rowid DESC LIMIT ?`,
  ).bind(RETENTION_AUDIT_ENTITY118, limit).all<StoredRow>();
  const out: RetentionAuditRecord118[] = [];
  for (const row of results) {
    const fields = asFields(row.fields);
    if (!fields) continue;
    const parsed = parseRetentionAudit118(fields, row.id, workshopId);
    if (parsed) out.push({ ...parsed, revision: row.revision });
  }
  return out;
}

function createRecordStatements118(
  env: Env,
  entity: EntityName,
  id: string,
  fields: Fields,
  actor: string,
  at: string,
  received: string | null = null,
): D1PreparedStatement[] {
  return [
    env.DB.prepare('INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, \'create\', ?, ?)').bind(entity, id, actor, at),
    env.DB.prepare(
      `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
       VALUES (?, ?, 1, NULL, ?, last_insert_rowid(), last_insert_rowid(), NULL, ?, ?)`,
    ).bind(entity, id, actor, JSON.stringify(fields), received),
  ];
}

function updateRecordStatements118(
  env: Env,
  entity: EntityName,
  id: string,
  revision: number,
  fields: Fields,
  actor: string,
  at: string,
  received: string | null = null,
): D1PreparedStatement[] {
  return [
    env.DB.prepare('INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, \'update\', ?, ?)').bind(entity, id, actor, at),
    env.DB.prepare(
      `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = NULL, updated_by = ?, seq = last_insert_rowid()
       WHERE entity = ? AND id = ? AND revision = ? AND deleted_at IS NULL`,
    ).bind(JSON.stringify(fields), received, actor, entity, id, revision),
    env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE changes() = 0'),
  ];
}

function auditRecord118(
  env: Env,
  workshopId: string,
  input: {
    auditId: string;
    runId: string;
    kind: RetentionAuditKind118;
    actor: string;
    at: string;
    policyEpoch: string | null;
    eligibleFrom: string | null;
    result: RetentionAuditResult118;
    count: number;
    summary: string | null;
  },
): RetentionAuditRecord118 {
  const fields = retentionAuditFields118({
    auditId: input.auditId,
    workshopId,
    runId: input.runId,
    kind: input.kind,
    actor: input.actor,
    at: input.at,
    policyEpoch: input.policyEpoch,
    eligibleFrom: input.eligibleFrom,
    result: input.result,
    count: input.count,
    summary: input.summary,
    revision: 0,
  }, input.actor, input.at);
  const problem = validateRecord(RETENTION_AUDIT_ENTITY118, fields, { create: true });
  if (problem) throw new Error(`auditoria_invalida:${problem}`);
  return {
    auditId: input.auditId,
    workshopId,
    runId: input.runId,
    kind: input.kind,
    actor: input.actor,
    at: input.at,
    policyEpoch: input.policyEpoch,
    eligibleFrom: input.eligibleFrom,
    result: input.result,
    count: input.count,
    summary: input.summary,
    revision: 0,
  };
}

/** Creates or updates a deterministic audit row; repeated runs in the same window do not duplicate the ledger. */
async function writeAudit118(
  env: Env,
  workshopId: string,
  input: Parameters<typeof auditRecord118>[2],
): Promise<RetentionAuditRecord118> {
  const audit = auditRecord118(env, workshopId, input);
  const existing = await env.DB.prepare(
    `SELECT revision, deleted_at FROM records WHERE entity = ? AND id = ?`,
  ).bind(RETENTION_AUDIT_ENTITY118, input.auditId).first<{ revision: number; deleted_at: string | null }>();
  const fields = retentionAuditFields118(audit, input.actor, input.at);
  if (existing && existing.deleted_at === null) {
    await env.DB.batch(updateRecordStatements118(env, RETENTION_AUDIT_ENTITY118, input.auditId, existing.revision, fields, input.actor, input.at));
    return { ...audit, revision: existing.revision + 1 };
  }
  await env.DB.batch(createRecordStatements118(env, RETENTION_AUDIT_ENTITY118, input.auditId, fields, input.actor, input.at));
  return { ...audit, revision: 1 };
}

async function updatePolicyLastRun118(
  env: Env,
  workshopId: string,
  at: string,
  result: RetentionPolicyData118['lastRunResult'],
  summary: string,
): Promise<void> {
  const snapshot = await policySnapshot118(env, workshopId, (await currentEpoch(env)).epoch);
  if (!snapshot.row || !snapshot.policy || snapshot.row.deleted_at !== null) return;
  const nextPolicy: RetentionPolicyData118 = {
    ...snapshot.policy,
    lastRunAt: at,
    lastRunResult: result,
    lastRunSummary: summary.slice(0, 2000),
  };
  const fields = retentionPolicyFields118(nextPolicy, String(snapshot.rawFields?.createdBy ?? RETENTION_ACTOR118), String(snapshot.rawFields?.createdAt ?? at));
  if (validateRecord(RETENTION_POLICY_ENTITY118, fields)) return;
  try {
    await env.DB.batch(updateRecordStatements118(env, RETENTION_POLICY_ENTITY118, workshopId, snapshot.row.revision, fields, RETENTION_ACTOR118, at));
  } catch {
    // A concurrent admin change won the CAS; the next run will refresh the status.
  }
}

/**
 * SQL expression (per `json_each` item row) that returns NULL when the item is a valid live bin selection, or a reason.
 * Durable `folios`/`order_quote` rows are never deleted and do not block tombstoning: the tombstone keeps the
 * non-personal folio/total projection. Only live money or a reversal blocks deleting an order record.
 */
function validityExpression118(mode: 'manual' | 'purge'): string {
  const binAt = (alias: string) => `COALESCE(json_extract(${alias}.fields, '$.binnedAt117'), '') <> ''`;
  const eligibleAt = (alias: string, field = 'binnedAt117') => (
    `json_extract(${alias}.received, '$.${field}.v') = json_extract(${alias}.fields, '$.${field}')
     AND julianday(json_extract(${alias}.received, '$.${field}.at')) IS NOT NULL
     ${mode === 'purge'
    ? `AND julianday(json_extract(${alias}.received, '$.${field}.at')) >= julianday(elig.p0)
       AND julianday(json_extract(${alias}.received, '$.${field}.at')) <= julianday(elig.p1)`
    : ''}`
  );
  const kind = "json_extract(item.value, '$.kind')";
  const markRevision = "json_extract(item.value, '$.markRevision')";
  return `CASE
    WHEN c.id IS NULL OR c.deleted_at IS NOT NULL THEN 'not_found'
    WHEN c.revision <> json_extract(item.value, '$.revision') THEN 'stale_revision'
    WHEN ${kind} = 'client' THEN
      CASE
        WHEN NOT (${binAt('c')} AND COALESCE(json_extract(c.fields, '$.anonymizedAt'), '') = '') THEN 'not_in_bin'
        WHEN ${mode === 'purge' ? `NOT (${eligibleAt('c')})` : '0'} THEN 'not_eligible'
        WHEN EXISTS (SELECT 1 FROM records r WHERE r.deleted_at IS NULL AND r.entity IN ('order', 'quote', 'redemption') AND json_extract(r.fields, '$.clientId') = c.id)
          OR EXISTS (SELECT 1 FROM client_alias a WHERE a.alias_id = c.id OR a.target_id = c.id)
          OR EXISTS (
            SELECT 1 FROM records r WHERE r.deleted_at IS NULL AND r.entity = 'reserved'
              AND json_extract(r.fields, '$.kind') = 'client-profile-group' AND json_extract(r.fields, '$.active') = 1
              AND (json_extract(r.fields, '$.primaryId') = c.id OR EXISTS (
                SELECT 1 FROM json_each(CASE WHEN json_valid(json_extract(r.fields, '$.memberIds')) THEN json_extract(r.fields, '$.memberIds') ELSE '[]' END)
                WHERE value = c.id))
          ) THEN 'client_referenced'
        ELSE NULL
      END
    WHEN ${kind} IN ('model', 'material') THEN
      CASE
        WHEN NOT ${binAt('c')} THEN 'not_in_bin'
        WHEN ${mode === 'purge' ? `NOT (${eligibleAt('c')})` : '0'} THEN 'not_eligible'
        WHEN ${kind} = 'material' AND COALESCE(json_extract(c.fields, '$.mergedInto117'), '') <> '' THEN 'merged_material'
        WHEN ${kind} = 'model' AND EXISTS (
          SELECT 1 FROM records r WHERE r.deleted_at IS NULL AND r.entity IN ('quote', 'order')
            AND json_extract(r.fields, '$.modelId') = c.id
        ) THEN 'model_referenced'
        WHEN ${kind} = 'material' AND EXISTS (
          SELECT 1 FROM records r WHERE r.deleted_at IS NULL AND r.entity IN ('model', 'quote', 'order', 'setting')
            AND NOT (r.entity = c.entity AND r.id = c.id)
            AND instr(r.fields, '"' || c.id || '"') > 0
        ) THEN 'material_referenced'
        ELSE NULL
      END
    WHEN ${kind} = 'quote' THEN
      CASE
        WHEN NOT (
          m.id IS NOT NULL AND m.deleted_at IS NULL AND m.revision = ${markRevision}
          AND ${binAt('m')}
        ) THEN 'not_in_bin'
        WHEN ${mode === 'purge' ? `NOT (${eligibleAt('m')})` : '0'} THEN 'not_eligible'
        WHEN EXISTS (SELECT 1 FROM records r WHERE r.deleted_at IS NULL AND r.entity = 'order' AND json_extract(r.fields, '$.quoteId') = c.id)
          THEN 'quote_has_order'
        ELSE NULL
      END
    WHEN ${kind} = 'order' THEN
      CASE
        WHEN NOT (
          (${markRevision} IS NOT NULL AND m.id IS NOT NULL AND m.deleted_at IS NULL AND m.revision = ${markRevision}
            AND (${binAt('m')} OR (json_extract(c.fields, '$.state') = 'cancelado' AND COALESCE(json_extract(m.fields, '$.cancelledAt118'), '') = '')))
          OR (${markRevision} IS NULL AND m.id IS NULL AND json_extract(c.fields, '$.state') = 'cancelado')
        ) THEN 'not_in_bin'
        WHEN ${mode === 'purge' ? `NOT (${markRevision} IS NOT NULL AND ${eligibleAt('m')})` : '0'} THEN 'not_eligible'
        WHEN EXISTS (SELECT 1 FROM records p WHERE p.entity = 'payment' AND p.deleted_at IS NULL AND json_extract(p.fields, '$.orderId') = c.id)
          OR EXISTS (SELECT 1 FROM payment_reversal pr JOIN records p ON p.entity = 'payment' AND p.id = pr.payment_id WHERE json_extract(p.fields, '$.orderId') = c.id)
          THEN 'order_has_money'
        ELSE NULL
      END
    ELSE 'bad_kind'
  END`;
}

function validityFromSql118(mode: 'manual' | 'purge'): string {
  return `SELECT json_extract(item.value, '$.kind') AS kind,
      json_extract(item.value, '$.id') AS id,
      ${validityExpression118(mode)} AS reason
    FROM json_each(?) AS item
    LEFT JOIN records c
      ON c.entity = json_extract(item.value, '$.kind') AND c.id = json_extract(item.value, '$.id')
    LEFT JOIN records m
      ON m.id = c.id AND m.entity = CASE json_extract(item.value, '$.kind')
        WHEN 'order' THEN 'orderMarks118'
        WHEN 'quote' THEN 'quoteMarks118'
        ELSE ''
      END
    ${mode === 'purge' ? "CROSS JOIN (SELECT MAX(CASE WHEN key = 0 THEN value END) AS p0, MAX(CASE WHEN key = 1 THEN value END) AS p1 FROM json_each(?)) AS elig" : ''}`;
}

interface InvalidItem118 {
  kind: string;
  id: string;
  reason: string;
}

async function invalidSelection118(
  env: Env,
  items: readonly RetentionItemRef118[],
  mode: 'manual' | 'purge',
  purge?: { eligibleFrom: string; cutoff: string },
): Promise<InvalidItem118[]> {
  if (items.length === 0) return [];
  const params: unknown[] = [JSON.stringify(items)];
  if (mode === 'purge') params.push(JSON.stringify([purge!.eligibleFrom, purge!.cutoff]));
  const { results } = await env.DB.prepare(
    `SELECT kind, id, reason FROM (${validityFromSql118(mode)}) WHERE reason IS NOT NULL`,
  ).bind(...params).all<{ kind: string; id: string; reason: string }>();
  return results;
}

function selectionGuardStatement118(
  env: Env,
  items: readonly RetentionItemRef118[],
  mode: 'manual' | 'purge',
  purge?: { eligibleFrom: string; cutoff: string },
): D1PreparedStatement {
  const params: unknown[] = [JSON.stringify(items)];
  if (mode === 'purge') params.push(JSON.stringify([purge!.eligibleFrom, purge!.cutoff]));
  return env.DB.prepare(
    `INSERT INTO abort_guard (must_not_be_null) SELECT NULL
     WHERE EXISTS (SELECT 1 FROM (${validityFromSql118(mode)}) WHERE reason IS NOT NULL)`,
  ).bind(...params);
}

function targetsOfItems118(items: readonly RetentionItemRef118[]): { entity: EntityName; id: string }[] {
  const targets: { entity: EntityName; id: string }[] = [];
  for (const item of items) {
    targets.push({ entity: item.kind as EntityName, id: item.id });
    if ((item.kind === 'order' || item.kind === 'quote') && item.markRevision !== undefined) {
      targets.push({ entity: item.kind === 'order' ? ORDER_MARKS_ENTITY118 : QUOTE_MARKS_ENTITY118, id: item.id });
    }
  }
  return targets;
}

/** Standard tombstone statements for a resolved selection (all inside one D1 batch transaction). */
function tombstoneStatements118(
  env: Env,
  items: readonly RetentionItemRef118[],
  at: string,
  actor: string,
  preservedFields: ReadonlyMap<string, string> = new Map(),
): D1PreparedStatement[] {
  const targets = targetsOfItems118(items).map((target) => ({
    ...target,
    fields: preservedFields.get(`${target.entity}:${target.id}`) ?? '{}',
  }));
  const targetsJson = JSON.stringify(targets);
  return [
    env.DB.prepare(
      `INSERT INTO change_log (entity, entity_id, kind, actor, at)
       SELECT json_extract(value, '$.entity'), json_extract(value, '$.id'), 'delete', ?1, ?2
       FROM json_each(?3)`,
    ).bind(actor, at, targetsJson),
    env.DB.prepare(
      `UPDATE records
       SET deleted_at = ?1,
           fields = COALESCE((
             SELECT json_extract(t.value, '$.fields') FROM json_each(?5) t
             WHERE json_extract(t.value, '$.entity') = records.entity AND json_extract(t.value, '$.id') = records.id
           ), '{}'),
           received = NULL, revision = revision + 1, last_op_id = NULL, updated_by = ?2,
           seq = (SELECT MAX(seq) FROM change_log WHERE entity = records.entity AND entity_id = records.id AND actor = ?3 AND at = ?4)
       WHERE deleted_at IS NULL
         AND EXISTS (
           SELECT 1 FROM json_each(?5) t
           WHERE json_extract(t.value, '$.entity') = records.entity AND json_extract(t.value, '$.id') = records.id
         )`,
    ).bind(at, actor, actor, at, targetsJson),
    env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE changes() <> ?').bind(targets.length),
  ];
}

async function readFieldsForItems118(env: Env, items: readonly RetentionItemRef118[]): Promise<{ entity: RetentionItemKind118; id: string; fields: Fields }[]> {
  if (items.length === 0) return [];
  const { results } = await env.DB.prepare(
    `SELECT c.entity, c.id, c.fields
     FROM json_each(?) item
     JOIN records c ON c.entity = json_extract(item.value, '$.kind') AND c.id = json_extract(item.value, '$.id')
     WHERE c.deleted_at IS NULL`,
  ).bind(JSON.stringify(items)).all<{ entity: RetentionItemKind118; id: string; fields: string }>();
  const out: { entity: RetentionItemKind118; id: string; fields: Fields }[] = [];
  for (const row of results) {
    const fields = asFields(row.fields);
    if (fields) out.push({ entity: row.entity, id: row.id, fields });
  }
  return out;
}

async function drainQueuedImages118(env: Env, entries: readonly string[]): Promise<void> {
  if (entries.length === 0) return;
  try {
    const pending = await pendingImages(env);
    const combined = [...new Set([...pending, ...entries])];
    await drainImages(env, combined, IMAGE_BUDGET);
  } catch {
    // The pending list queued in the deletion transaction keeps failed media for the next retention run.
  }
}

/** Action guard using an explicit server instant (kept deterministic for tests). */
function actionGuard118(
  env: Env,
  action: RetentionActionRecord118,
  nowIso: string,
  allowEarly = false,
): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE NOT EXISTS (
       SELECT 1 FROM records
       WHERE entity = ? AND id = ? AND deleted_at IS NULL AND revision = ?
         AND json_extract(fields, '$.workshopId') = ?
         AND json_extract(fields, '$.status') = 'pending'
         AND json_extract(fields, '$.epoch') = ?
         ${allowEarly ? '' : "AND julianday(json_extract(fields, '$.undoUntil')) <= julianday(?)"}
     ) OR NOT EXISTS (SELECT 1 FROM meta WHERE key = 'epoch' AND value = ?)`,
  ).bind(
    RETENTION_ACTION_ENTITY118, action.actionId, action.revision, action.workshopId, action.epoch,
    ...(allowEarly ? [] : [nowIso]),
    action.epoch,
  );
}

function policyGuard118(
  env: Env,
  workshopId: string,
  policy: RetentionPolicyData118,
  policyRevision: number,
  epoch: string,
): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE NOT EXISTS (
       SELECT 1 FROM records
       WHERE entity = ? AND id = ? AND deleted_at IS NULL AND revision = ?
         AND json_extract(fields, '$.version') = 1
         AND json_extract(fields, '$.purgeEnabled') = 1
         AND json_extract(fields, '$.purgeEligibleFrom') = ?
         AND json_extract(fields, '$.policyEpoch') = ?
         AND json_extract(fields, '$.dataEpoch') = ?
         AND json_extract(fields, '$.confirmedBy') IS NOT NULL
         AND json_extract(fields, '$.confirmedAt') IS NOT NULL
     ) OR NOT EXISTS (SELECT 1 FROM meta WHERE key = 'epoch' AND value = ?)`,
  ).bind(
    RETENTION_POLICY_ENTITY118, workshopId, policyRevision,
    policy.purgeEligibleFrom, policy.policyEpoch, policy.dataEpoch, epoch,
  );
}

async function readSelectedRows118(
  env: Env,
  refs: readonly RetentionItemRef118[],
): Promise<SelectedRow[]> {
  const { results } = await env.DB.prepare(
    `SELECT c.entity AS kind, c.id AS id, c.revision AS revision, c.fields AS fields,
            c.deleted_at AS deleted_at, c.received AS received,
            m.id AS mark_id, m.revision AS mark_revision, m.fields AS mark_fields, m.deleted_at AS mark_deleted_at
     FROM json_each(?) item
     JOIN records c ON c.entity = json_extract(item.value, '$.kind') AND c.id = json_extract(item.value, '$.id')
     LEFT JOIN records m ON m.id = c.id AND m.entity = CASE json_extract(item.value, '$.kind')
       WHEN 'order' THEN 'orderMarks118'
       WHEN 'quote' THEN 'quoteMarks118'
       ELSE ''
     END`,
  ).bind(JSON.stringify(refs)).all<SelectedRow>();
  return results;
}

function effectiveRef118(row: SelectedRow): RetentionItemRef118 | null {
  if (row.deleted_at !== null) return null;
  const fields = asFields(row.fields);
  if (!fields) return null;
  const markLive = row.mark_id !== null && row.mark_deleted_at === null && row.mark_revision !== null;
  const markFields = asFields(row.mark_fields);
  if (row.kind === 'client' || row.kind === 'model' || row.kind === 'material') {
    if (typeof fields.binnedAt117 !== 'string' || fields.binnedAt117.length === 0) return null;
    if (row.kind === 'client' && typeof fields.anonymizedAt === 'string' && fields.anonymizedAt.length > 0) return null;
    return { kind: row.kind, id: row.id, revision: row.revision };
  }
  if (row.kind === 'quote') {
    if (!markLive || !markFields) return null;
    const marks = parseQuoteMarks118(markFields, row.id);
    if (!marks?.binnedAt) return null;
    return { kind: 'quote', id: row.id, revision: row.revision, markRevision: row.mark_revision as number };
  }
  if (row.kind === 'order') {
    const marks = markLive && markFields ? parseOrderMarks118(markFields, row.id) : null;
    if (marks?.binnedAt) {
      if (!markLive || row.mark_revision === null) return null;
      return { kind: 'order', id: row.id, revision: row.revision, markRevision: row.mark_revision };
    }
    if (String(fields.state ?? '') === 'cancelado' && (!marks || !marks.cancelledAt)) {
      if (markLive && row.mark_revision !== null) {
        return { kind: 'order', id: row.id, revision: row.revision, markRevision: row.mark_revision };
      }
      if (!markLive) return { kind: 'order', id: row.id, revision: row.revision };
    }
    return null;
  }
  return null;
}

async function buildProjection118(
  env: Env,
  device: DeviceContext,
  nowMs: number,
): Promise<RetentionProjectionResponse118> {
  const { epoch } = await requireEpoch118(env);
  const workshopId = await readRetentionWorkshopId118(env);
  const snapshot = await policySnapshot118(env, workshopId, epoch);
  const actions = await listActions118(env, workshopId);
  const audits = await listAudits118(env, workshopId, 20);
  const latestAudit = audits[0] ?? null;
  return {
    workshopId,
    epoch,
    admin: device.role === 'admin',
    paused: retention118Paused(env),
    policy: policyView118(snapshot.policy, snapshot, latestAudit),
    actions: actions.map(actionView118),
    audit: audits.map(auditView118),
  };
}

export async function getRetentionProjection118(
  env: Env,
  device: DeviceContext,
): Promise<RetentionProjectionResponse118> {
  // Pure read: due actions are closed by the explicit endpoint or by the scheduled Workflow, never by GET.
  const { epoch } = await requireEpoch118(env);
  const workshopId = await readRetentionWorkshopId118(env);
  const snapshot = await policySnapshot118(env, workshopId, epoch);
  const actions = await listActions118(env, workshopId);
  const audits = await listAudits118(env, workshopId, 20);
  const latestAudit = audits[0] ?? null;
  return {
    workshopId,
    epoch,
    admin: device.role === 'admin',
    paused: retention118Paused(env),
    policy: policyView118(snapshot.policy, snapshot, latestAudit),
    actions: actions.map(actionView118),
    audit: audits.map(auditView118),
  };
}

async function finalizeManualAction118(
  env: Env,
  action: RetentionActionRecord118,
  nowMs: number,
  extraGuards: readonly D1PreparedStatement[] = [],
): Promise<{ applied: number; failed: boolean }> {
  const nowIso = timestamp(new Date(nowMs));
  const rows = await readFieldsForItems118(env, action.items);
  const preserved = preservedFieldsMap118(rows, nowIso);
  const imageKeys = [...new Set(rows.flatMap((row) => imageKeysOfFields(row.fields)))];
  const entries = imageKeys.map((key) => `${key}.${crypto.randomUUID().replaceAll('-', '')}`);
  const appliedFields = retentionActionFields118({
    ...action,
    status: 'applied',
    appliedAt: nowIso,
    result: `elementos: ${action.items.length}`,
  }, action.createdBy, action.createdAt);
  const appliedProblem = validateRecord(RETENTION_ACTION_ENTITY118, appliedFields);
  if (appliedProblem) return { applied: 0, failed: true };
  const audit = auditRecord118(env, action.workshopId, {
    auditId: `man-${action.actionId}-applied`,
    runId: action.actionId,
    kind: action.actionKind === 'empty' ? 'manual-empty' : 'manual-delete',
    actor: action.createdBy,
    at: nowIso,
    policyEpoch: null,
    eligibleFrom: null,
    result: 'ok',
    count: action.items.length,
    summary: `elementos: ${action.items.length}`,
  });
  const auditFields = retentionAuditFields118(audit, audit.actor, audit.at);
  try {
    // One D1 transaction: action CAS + guards + tombstones + applied status + audit + media queue.
    await env.DB.batch([
      actionGuard118(env, action, nowIso),
      ...extraGuards,
      selectionGuardStatement118(env, action.items, 'manual'),
      ...tombstoneStatements118(env, action.items, nowIso, RETENTION_ACTOR118, preserved),
      ...updateRecordStatements118(env, RETENTION_ACTION_ENTITY118, action.actionId, action.revision, appliedFields, action.createdBy, nowIso),
      ...createRecordStatements118(env, RETENTION_AUDIT_ENTITY118, audit.auditId, auditFields, audit.actor, audit.at),
      ...(entries.length > 0 ? pendingImageStatements(env, entries) : []),
    ]);
  } catch (error) {
    if (!String(error).includes('abort_guard')) throw error;
    // No tombstone was committed. Mark the pending action failed with CAS so it cannot stay pending after a stale selection.
    const failedFields = retentionActionFields118({
      ...action,
      status: 'failed',
      appliedAt: nowIso,
      result: 'sin cambios: selección obsoleta o restaurada',
    }, action.createdBy, action.createdAt);
    if (validateRecord(RETENTION_ACTION_ENTITY118, failedFields)) return { applied: 0, failed: true };
    const failedAudit = auditRecord118(env, action.workshopId, {
      auditId: `man-${action.actionId}-failed`,
      runId: action.actionId,
      kind: action.actionKind === 'empty' ? 'manual-empty' : 'manual-delete',
      actor: action.createdBy,
      at: nowIso,
      policyEpoch: null,
      eligibleFrom: null,
      result: 'skipped',
      count: 0,
      summary: 'sin cambios: selección obsoleta o restaurada',
    });
    try {
      await env.DB.batch([
        actionGuard118(env, action, nowIso),
        ...extraGuards,
        ...updateRecordStatements118(env, RETENTION_ACTION_ENTITY118, action.actionId, action.revision, failedFields, action.createdBy, nowIso),
        ...createRecordStatements118(env, RETENTION_AUDIT_ENTITY118, failedAudit.auditId, retentionAuditFields118(failedAudit, failedAudit.actor, failedAudit.at), failedAudit.actor, failedAudit.at),
      ]);
    } catch {
      // A concurrent resolution won the CAS; nothing was deleted.
    }
    return { applied: 0, failed: true };
  }
  // Only KV draining is retried later; the D1 transaction already committed tombstones, status, audit and media queue.
  await drainQueuedImages118(env, entries);
  return { applied: action.items.length, failed: false };
}

export async function processDueManualActions118(
  env: Env,
  nowMs = Date.now(),
  maxActions = 10,
): Promise<{ processed: number; applied: number; failed: number }> {
  if (retention118Paused(env)) return { processed: 0, applied: 0, failed: 0 };
  const nowIso = timestamp(new Date(nowMs));
  const { results } = await env.DB.prepare(
    `SELECT entity, id, revision, deleted_at, fields FROM records
     WHERE entity = ? AND deleted_at IS NULL
       AND json_extract(fields, '$.status') = 'pending'
       AND julianday(json_extract(fields, '$.undoUntil')) <= julianday(?)
     ORDER BY rowid LIMIT ?`,
  ).bind(RETENTION_ACTION_ENTITY118, nowIso, maxActions).all<StoredRow>();
  let processed = 0;
  let applied = 0;
  let failed = 0;
  for (const row of results) {
    const fields = asFields(row.fields);
    if (!fields) continue;
    const parsed = parseRetentionAction118(fields, row.id);
    if (!parsed) continue;
    const action = { ...parsed, revision: row.revision };
    const outcome = await finalizeManualAction118(env, action, nowMs);
    processed += 1;
    if (outcome.failed) failed += 1;
    applied += outcome.applied;
  }
  return { processed, applied, failed };
}

export async function updateRetentionPolicy118(
  env: Env,
  device: DeviceContext,
  raw: unknown,
  nowMs = Date.now(),
): Promise<RetentionMutationResponse118> {
  assertAdmin118(device);
  const body = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null) as Partial<RetentionPolicyRequest118> | null;
  if (!body || (body.action !== 'enable' && body.action !== 'disable') || body.confirmed !== true
    || !Number.isSafeInteger(body.baseRevision) || (body.baseRevision as number) < 0 || typeof body.epoch !== 'string') {
    badRequest118('invalid_request', 'Confirma la acción de limpieza desde administración.');
  }
  if (body.action === 'enable' && retention118Paused(env)) {
    throw new HttpError('not_allowed', { reason: 'paused', message: 'La limpieza del taller está en pausa.' } as never);
  }
  const { epoch, restoredAtSeq } = await requireEpoch118(env);
  if (body.epoch !== epoch) throw new HttpError('epoch_changed', { epoch, restoredAtSeq } as never);
  const workshopId = await readRetentionWorkshopId118(env);
  const snapshot = await policySnapshot118(env, workshopId, epoch);
  if ((body.baseRevision as number) !== snapshot.revision) badRequest118('stale_revision', 'La limpieza cambió en otra pantalla. Vuelve a leerla.');
  const nowIso = timestamp(new Date(nowMs));
  const base = snapshot.policy ?? defaultRetentionPolicy118(workshopId, epoch);
  const next: RetentionPolicyData118 = body.action === 'enable'
    ? {
        ...base,
        workshopId,
        purgeEnabled: true,
        purgeEligibleFrom: nowIso,
        policyEpoch: crypto.randomUUID(),
        confirmedBy: device.uid,
        confirmedAt: nowIso,
        dataEpoch: epoch,
      }
    : {
        ...base,
        workshopId,
        purgeEnabled: false,
        purgeEligibleFrom: null,
        policyEpoch: '',
        confirmedBy: device.uid,
        confirmedAt: nowIso,
        dataEpoch: epoch,
      };
  const existingCreatedBy = typeof snapshot.rawFields?.createdBy === 'string' ? snapshot.rawFields.createdBy : device.uid;
  const existingCreatedAt = typeof snapshot.rawFields?.createdAt === 'string' ? snapshot.rawFields.createdAt : nowIso;
  const fields = retentionPolicyFields118(next, existingCreatedBy, existingCreatedAt);
  const problem = validateRecord(RETENTION_POLICY_ENTITY118, fields, snapshot.row ? undefined : { create: true });
  if (problem) throw new HttpError('server_error');
  const auditId = `pol-${body.action}-${crypto.randomUUID().replaceAll('-', '').slice(0, 20)}`;
  const audit = auditRecord118(env, workshopId, {
    auditId,
    runId: auditId,
    kind: body.action === 'enable' ? 'policy-enable' : 'policy-disable',
    actor: device.uid,
    at: nowIso,
    policyEpoch: next.policyEpoch || null,
    eligibleFrom: next.purgeEligibleFrom,
    result: 'ok',
    count: 1,
    summary: body.action === 'enable' ? 'purga a 30 días activada' : 'purga automática desactivada',
  });
  const auditFields = retentionAuditFields118(audit, audit.actor, audit.at);
  try {
    if (snapshot.row && snapshot.row.deleted_at === null) {
      await env.DB.batch([
        adminGuard118(env, device, epoch),
        ...updateRecordStatements118(env, RETENTION_POLICY_ENTITY118, workshopId, snapshot.row.revision, fields, device.uid, nowIso),
        ...createRecordStatements118(env, RETENTION_AUDIT_ENTITY118, audit.auditId, auditFields, audit.actor, audit.at),
      ]);
    } else {
      await env.DB.batch([
        adminGuard118(env, device, epoch),
        ...createRecordStatements118(env, RETENTION_POLICY_ENTITY118, workshopId, fields, device.uid, nowIso),
        ...createRecordStatements118(env, RETENTION_AUDIT_ENTITY118, audit.auditId, auditFields, audit.actor, audit.at),
      ]);
    }
  } catch (error) {
    if (String(error).includes('abort_guard')) {
      if (!(await adminSessionValid118(env, device, epoch))) {
        throw new HttpError('not_allowed', { reason: 'not_admin', message: 'Solo una administradora puede cambiar la limpieza del taller.' } as never);
      }
      badRequest118('stale_revision', 'La limpieza cambió en otra pantalla. Vuelve a leerla.');
    }
    throw error;
  }
  const projection = await buildProjection118(env, device, nowMs);
  return { ...projection, status: 'applied' };
}

async function enumerateBinCandidates118(env: Env): Promise<RetentionItemRef118[]> {
  const refs: RetentionItemRef118[] = [];
  const { results: canonical } = await env.DB.prepare(
    `SELECT entity AS kind, id, revision, fields, received, deleted_at
     FROM records
     WHERE entity IN ('client', 'model', 'material') AND deleted_at IS NULL
       AND COALESCE(json_extract(fields, '$.binnedAt117'), '') <> ''
     ORDER BY rowid LIMIT ?`,
  ).bind(RETENTION_MANUAL_MAX_ITEMS118 + 20).all<SelectedRow>();
  for (const row of canonical) {
    if (!isRetentionItemKind118(row.kind)) continue;
    const fields = asFields(row.fields);
    if (!fields) continue;
    if (row.kind === 'client' && typeof fields.anonymizedAt === 'string' && fields.anonymizedAt.length > 0) continue;
    refs.push({ kind: row.kind, id: row.id, revision: row.revision });
  }
  const { results: sides } = await env.DB.prepare(
    `SELECT c.entity AS kind, c.id AS id, c.revision AS revision, c.fields AS fields,
            m.revision AS mark_revision, m.fields AS mark_fields, m.deleted_at AS mark_deleted_at
     FROM records c
     JOIN records m ON m.id = c.id AND m.entity = CASE c.entity
       WHEN 'order' THEN 'orderMarks118'
       WHEN 'quote' THEN 'quoteMarks118'
       ELSE ''
     END
     WHERE c.deleted_at IS NULL AND c.entity IN ('order', 'quote')
       AND m.deleted_at IS NULL
       AND COALESCE(json_extract(m.fields, '$.binnedAt117'), '') <> ''
     ORDER BY c.rowid LIMIT ?`,
  ).bind(RETENTION_MANUAL_MAX_ITEMS118 + 20).all<SelectedRow>();
  for (const row of sides) {
    if (!isRetentionItemKind118(row.kind)) continue;
    const fields = asFields(row.fields);
    const markFields = asFields(row.mark_fields);
    if (!fields || !markFields || row.mark_revision === null) continue;
    if (row.kind === 'order') {
      const marks = parseOrderMarks118(markFields, row.id);
      if (!marks?.binnedAt) continue;
      refs.push({ kind: 'order', id: row.id, revision: row.revision, markRevision: row.mark_revision });
    } else if (row.kind === 'quote') {
      const marks = parseQuoteMarks118(markFields, row.id);
      if (!marks?.binnedAt) continue;
      refs.push({ kind: 'quote', id: row.id, revision: row.revision, markRevision: row.mark_revision });
    }
  }
  // Legacy cancelled orders without a sidecar remain in the v1.17-compatible single bin.
  const { results: legacy } = await env.DB.prepare(
    `SELECT o.id AS id, o.revision AS revision, m.revision AS mark_revision
     FROM records o
     LEFT JOIN records m ON m.id = o.id AND m.entity = 'orderMarks118' AND m.deleted_at IS NULL
     WHERE o.entity = 'order' AND o.deleted_at IS NULL
       AND json_extract(o.fields, '$.state') = 'cancelado'
       AND (m.id IS NULL OR (COALESCE(json_extract(m.fields, '$.binnedAt117'), '') = '' AND COALESCE(json_extract(m.fields, '$.cancelledAt118'), '') = ''))
       AND COALESCE(json_extract(o.fields, '$.anonymizedAt'), '') = ''
     ORDER BY o.rowid LIMIT ?`,
  ).bind(RETENTION_MANUAL_MAX_ITEMS118 + 20).all<{ id: string; revision: number; mark_revision: number | null }>();
  for (const row of legacy) {
    refs.push({
      kind: 'order', id: row.id, revision: row.revision,
      ...(row.mark_revision === null ? {} : { markRevision: row.mark_revision }),
    });
  }
  return refs;
}

export async function createRetentionAction118(
  env: Env,
  device: DeviceContext,
  raw: unknown,
  nowMs = Date.now(),
): Promise<RetentionMutationResponse118> {
  assertAdmin118(device);
  const body = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null) as Partial<RetentionActionRequest118> | null;
  if (!body || typeof body.opId !== 'string' || !OP_ID_PATTERN.test(body.opId)
    || (body.actionKind !== 'empty' && body.actionKind !== 'delete')
    || body.confirmed !== true || typeof body.epoch !== 'string') {
    badRequest118('invalid_request', 'Confirma la acción manual desde administración.');
  }
  if (body.actionKind === 'empty' && body.confirmText !== 'VACIAR') {
    badRequest118('confirmation_required', 'Para vaciar la Papelera escribe VACIAR.');
  }
  if (retention118Paused(env)) {
    throw new HttpError('not_allowed', { reason: 'paused', message: 'La limpieza del taller está en pausa.' } as never);
  }
  const { epoch, restoredAtSeq } = await requireEpoch118(env);
  if (body.epoch !== epoch) throw new HttpError('epoch_changed', { epoch, restoredAtSeq } as never);
  const workshopId = await readRetentionWorkshopId118(env);
  const existing = await env.DB.prepare(
    `SELECT revision, deleted_at, fields FROM records WHERE entity = ? AND id = ?`,
  ).bind(RETENTION_ACTION_ENTITY118, body.opId).first<StoredRow>();
  if (existing && existing.deleted_at === null) {
    const fields = asFields(existing.fields);
    const parsed = fields ? parseRetentionAction118(fields, body.opId, workshopId) : null;
    if (parsed && parsed.actionKind === body.actionKind) {
      const projection = await buildProjection118(env, device, nowMs);
      return { ...projection, status: 'duplicate', action: actionView118({ ...parsed, revision: existing.revision }) };
    }
    badRequest118('op_id_in_use', 'Ese identificador ya pertenece a otra acción.');
  }
  const pending = await listActions118(env, workshopId, 200);
  const reserved = pendingManualActionItems118(pending.filter((action) => action.status === 'pending'));
  let effective: RetentionItemRef118[] = [];
  let skipped = 0;
  if (body.actionKind === 'delete') {
    const requested = parseRetentionItemRefs118(body.items);
    if (!requested || requested.length === 0) badRequest118('bad_selection', 'Selecciona al menos un elemento de la Papelera.');
    const rows = await readSelectedRows118(env, requested);
    const byKey = new Map<string, SelectedRow>();
    for (const row of rows) byKey.set(`${row.kind}:${row.id}`, row);
    for (const ref of requested) {
      const key = retentionItemKey118(ref);
      if (reserved.has(key)) badRequest118('pending_action', 'Ese elemento ya está en una acción pendiente.', { blocked: [{ ...ref, reason: 'pending_action' }] });
      const row = byKey.get(key);
      if (!row || row.deleted_at !== null || row.revision !== ref.revision) {
        badRequest118('stale_selection', 'La selección cambió. Vuelve a leer la Papelera.', { blocked: [{ ...ref, reason: 'stale_selection' }] });
      }
      const computed = effectiveRef118(row);
      if (!computed) badRequest118('not_in_bin', 'Uno de los elementos ya no está en la Papelera.', { blocked: [{ ...ref, reason: 'not_in_bin' }] });
      if (ref.markRevision !== undefined && computed.markRevision !== ref.markRevision) {
        badRequest118('stale_selection', 'La selección cambió. Vuelve a leer la Papelera.', { blocked: [{ ...ref, reason: 'stale_selection' }] });
      }
      effective.push(computed);
    }
    const invalid = await invalidSelection118(env, effective, 'manual');
    if (invalid.length > 0) {
      badRequest118(invalid[0]!.reason, 'Uno de los elementos elegidos no se puede borrar todavía.', { blocked: invalid });
    }
  } else {
    const candidates = await enumerateBinCandidates118(env);
    const available = candidates.filter((item) => !reserved.has(retentionItemKey118(item)));
    if (available.length === 0) badRequest118('nothing_safe', 'No hay elementos en la Papelera que se puedan borrar.');
    if (available.length > RETENTION_MANUAL_MAX_ITEMS118) {
      badRequest118('too_many', 'Hay demasiados elementos para una sola acción; elige una selección más pequeña.');
    }
    const invalid = await invalidSelection118(env, available, 'manual');
    const invalidByKey = new Map(invalid.map((item) => [`${item.kind}:${item.id}`, item.reason]));
    for (const item of available) {
      const reason = invalidByKey.get(retentionItemKey118(item));
      if (reason) {
        skipped += 1;
        continue;
      }
      effective.push(item);
    }
    if (effective.length === 0) badRequest118('nothing_safe', 'No hay elementos seguros para borrar.', { skipped });
  }
  const nowIso = timestamp(new Date(nowMs));
  const action: RetentionActionRecord118 = {
    actionId: body.opId,
    workshopId,
    actionKind: body.actionKind,
    status: 'pending',
    items: effective,
    undoUntil: timestamp(new Date(nowMs + RETENTION_MANUAL_UNDO_MS118)),
    appliedAt: null,
    result: skipped > 0 ? `omitidos: ${skipped}` : null,
    epoch,
    createdBy: device.uid,
    createdAt: nowIso,
    revision: 0,
  };
  const fields = retentionActionFields118(action, device.uid, nowIso);
  const problem = validateRecord(RETENTION_ACTION_ENTITY118, fields, { create: true });
  if (problem) badRequest118('bad_selection', 'La selección no es válida.');
  const auditId = `man-${body.opId}-create`;
  const audit = auditRecord118(env, workshopId, {
    auditId,
    runId: body.opId,
    kind: body.actionKind === 'empty' ? 'manual-empty' : 'manual-delete',
    actor: device.uid,
    at: nowIso,
    policyEpoch: null,
    eligibleFrom: null,
    result: 'ok',
    count: effective.length,
    summary: skipped > 0 ? `seleccionados: ${effective.length}; omitidos: ${skipped}` : `seleccionados: ${effective.length}`,
  });
  const auditFields = retentionAuditFields118(audit, audit.actor, audit.at);
  try {
    await env.DB.batch([
      adminGuard118(env, device, epoch),
      ...createRecordStatements118(env, RETENTION_ACTION_ENTITY118, action.actionId, fields, device.uid, nowIso),
      ...createRecordStatements118(env, RETENTION_AUDIT_ENTITY118, audit.auditId, auditFields, audit.actor, audit.at),
    ]);
  } catch (error) {
    if (String(error).includes('abort_guard')) {
      if (!(await adminSessionValid118(env, device, epoch))) {
        throw new HttpError('not_allowed', { reason: 'not_admin', message: 'Solo una administradora puede cambiar la limpieza del taller.' } as never);
      }
      badRequest118('stale_revision', 'La sesión o el taller cambiaron. Vuelve a leer la limpieza.');
    }
    if (String(error).includes('UNIQUE') || String(error).includes('constraint')) {
      const again = await env.DB.prepare(
        `SELECT revision, deleted_at, fields FROM records WHERE entity = ? AND id = ?`,
      ).bind(RETENTION_ACTION_ENTITY118, body.opId).first<StoredRow>();
      const againFields = again && again.deleted_at === null ? asFields(again.fields) : null;
      const parsed = againFields ? parseRetentionAction118(againFields, body.opId, workshopId) : null;
      if (parsed) {
        const projection = await buildProjection118(env, device, nowMs);
        return { ...projection, status: 'duplicate', action: actionView118({ ...parsed, revision: again!.revision }) };
      }
    }
    throw error;
  }
  const projection = await buildProjection118(env, device, nowMs);
  return { ...projection, status: 'applied', action: actionView118({ ...action, revision: 1 }) };
}

export async function undoRetentionAction118(
  env: Env,
  device: DeviceContext,
  actionId: string,
  raw: unknown,
  nowMs = Date.now(),
): Promise<RetentionMutationResponse118> {
  assertAdmin118(device);
  if (!ID_PATTERN.test(actionId)) throw new HttpError('not_found');
  const body = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null) as Partial<RetentionUndoRequest118> | null;
  if (!body || typeof body.epoch !== 'string' || !Number.isSafeInteger(body.expectedRevision) || (body.expectedRevision as number) < 0) {
    badRequest118('invalid_request', 'No se pudo deshacer la acción.');
  }
  const { epoch, restoredAtSeq } = await requireEpoch118(env);
  if (body.epoch !== epoch) throw new HttpError('epoch_changed', { epoch, restoredAtSeq } as never);
  const workshopId = await readRetentionWorkshopId118(env);
  const row = await env.DB.prepare(
    `SELECT entity, id, revision, deleted_at, fields FROM records WHERE entity = ? AND id = ?`,
  ).bind(RETENTION_ACTION_ENTITY118, actionId).first<StoredRow>();
  const fields = row && row.deleted_at === null ? asFields(row.fields) : null;
  const parsed = fields ? parseRetentionAction118(fields, actionId, workshopId) : null;
  if (!row || !parsed) throw new HttpError('not_found');
  const action = { ...parsed, revision: row.revision };
  if (action.workshopId !== workshopId) throw new HttpError('not_found');
  if (action.status !== 'pending') badRequest118('already_resolved', 'Esta acción ya terminó; no hay nada que deshacer.');
  if (row.revision !== body.expectedRevision) badRequest118('stale_revision', 'La acción cambió en otra pantalla.');
  const nowIso = timestamp(new Date(nowMs));
  if (Date.parse(action.undoUntil) <= nowMs) {
    badRequest118('window_expired', 'La ventana para deshacer venció.');
  }
  if (action.epoch !== epoch) badRequest118('epoch_changed', 'El taller cambió de época; la acción ya no está pendiente.');
  const next: RetentionActionRecord118 = { ...action, status: 'undone', result: 'Devuelta a la Papelera' };
  const nextFields = retentionActionFields118(next, action.createdBy, action.createdAt);
  const problem = validateRecord(RETENTION_ACTION_ENTITY118, nextFields);
  if (problem) throw new HttpError('server_error');
  const audit = auditRecord118(env, workshopId, {
    auditId: `man-${actionId}-undo`,
    runId: actionId,
    kind: 'manual-undo',
    actor: device.uid,
    at: nowIso,
    policyEpoch: null,
    eligibleFrom: null,
    result: 'ok',
    count: action.items.length,
    summary: 'operación cancelada; elementos devueltos',
  });
  const auditFields = retentionAuditFields118(audit, audit.actor, audit.at);
  try {
    await env.DB.batch([
      adminGuard118(env, device, epoch),
      env.DB.prepare(
        `INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE NOT EXISTS (
           SELECT 1 FROM records WHERE entity = ? AND id = ? AND deleted_at IS NULL AND revision = ?
             AND json_extract(fields, '$.status') = 'pending' AND json_extract(fields, '$.workshopId') = ?
             AND julianday(json_extract(fields, '$.undoUntil')) > julianday(?)
         ) OR NOT EXISTS (SELECT 1 FROM meta WHERE key = 'epoch' AND value = ?)`,
      ).bind(RETENTION_ACTION_ENTITY118, actionId, row.revision, workshopId, nowIso, epoch),
      ...updateRecordStatements118(env, RETENTION_ACTION_ENTITY118, actionId, row.revision, nextFields, device.uid, nowIso),
      ...createRecordStatements118(env, RETENTION_AUDIT_ENTITY118, audit.auditId, auditFields, audit.actor, audit.at),
    ]);
  } catch (error) {
    if (String(error).includes('abort_guard')) {
      if (!(await adminSessionValid118(env, device, epoch))) {
        throw new HttpError('not_allowed', { reason: 'not_admin', message: 'Solo una administradora puede cambiar la limpieza del taller.' } as never);
      }
      if (Date.parse(action.undoUntil) <= nowMs) badRequest118('window_expired', 'La ventana para deshacer venció.');
      if (Date.parse(action.undoUntil) > nowMs) {
        // The action CAS only fails here when the revision or status changed meanwhile.
        badRequest118('stale_revision', 'La acción cambió en otra pantalla.');
      }
    }
    throw error;
  }
  const projection = await buildProjection118(env, device, nowMs);
  return { ...projection, status: 'applied', action: actionView118({ ...next, revision: row.revision + 1 }) };
}

/** Explicit close of a pending action by an administrator once the undo window has expired. */
export async function closeRetentionAction118(
  env: Env,
  device: DeviceContext,
  actionId: string,
  raw: unknown,
  nowMs = Date.now(),
): Promise<RetentionMutationResponse118> {
  assertAdmin118(device);
  if (retention118Paused(env)) {
    throw new HttpError('not_allowed', { reason: 'paused', message: 'La limpieza del taller está en pausa.' } as never);
  }
  if (!ID_PATTERN.test(actionId)) throw new HttpError('not_found');
  const body = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null) as (Partial<RetentionUndoRequest118> & { confirmed?: boolean }) | null;
  if (!body || body.confirmed !== true || typeof body.epoch !== 'string' || !Number.isSafeInteger(body.expectedRevision)) {
    badRequest118('invalid_request', 'Confirma el cierre de la acción.');
  }
  const { epoch, restoredAtSeq } = await requireEpoch118(env);
  if (body.epoch !== epoch) throw new HttpError('epoch_changed', { epoch, restoredAtSeq } as never);
  const workshopId = await readRetentionWorkshopId118(env);
  const row = await env.DB.prepare(
    `SELECT entity, id, revision, deleted_at, fields FROM records WHERE entity = ? AND id = ?`,
  ).bind(RETENTION_ACTION_ENTITY118, actionId).first<StoredRow>();
  const fields = row && row.deleted_at === null ? asFields(row.fields) : null;
  const parsed = fields ? parseRetentionAction118(fields, actionId, workshopId) : null;
  if (!row || !parsed || parsed.workshopId !== workshopId) throw new HttpError('not_found');
  if (parsed.status !== 'pending') badRequest118('already_resolved', 'Esta acción ya terminó.');
  if (row.revision !== body.expectedRevision) badRequest118('stale_revision', 'La acción cambió en otra pantalla.');
  const action = { ...parsed, revision: row.revision };
  if (action.epoch !== epoch) badRequest118('epoch_changed', 'El taller cambió de época; la acción ya no está pendiente.');
  if (Date.parse(action.undoUntil) > nowMs) badRequest118('window_not_expired', 'La ventana para deshacer sigue abierta.');
  const outcome = await finalizeManualAction118(env, action, nowMs, [adminGuard118(env, device, epoch)]);
  if (outcome.failed) {
    if (!(await adminSessionValid118(env, device, epoch))) {
      throw new HttpError('not_allowed', { reason: 'not_admin', message: 'Solo una administradora puede cambiar la limpieza del taller.' } as never);
    }
    badRequest118('blocked', 'No se pudo aplicar: la selección cambió o tiene dependencias.');
  }
  const projection = await buildProjection118(env, device, nowMs);
  const refreshed = projection.actions.find((item) => item.actionId === actionId);
  return { ...projection, status: 'applied', ...(refreshed ? { action: refreshed } : {}) };
}

interface AutoArchiveResult118 {
  archived: number;
  skipped: number;
  error?: boolean;
}

/** Automatic reversible archive of delivered orders after 7 days using #648's orderMarks118 contract. */
export async function runAutoArchive118(
  env: Env,
  nowMs = Date.now(),
): Promise<AutoArchiveResult118> {
  if (retention118Paused(env)) return { archived: 0, skipped: 0 };
  const nowIso = timestamp(new Date(nowMs));
  const workshopId = await readRetentionWorkshopId118(env);
  const cutoff = new Date(nowMs - RETENTION_AUTO_ARCHIVE_DAYS118 * DAY_MS).toISOString();
  let archived = 0;
  let skipped = 0;
  let after = 0;
  let pages = 0;
  let incomplete = false;
  for (;;) {
    if (pages >= MAX_PAGES) {
      incomplete = true;
      break;
    }
    const { results } = await env.DB.prepare(
      `SELECT o.rowid AS rowid__, o.id AS id, o.revision AS revision, o.fields AS order_fields,
              m.id AS mark_id, m.revision AS mark_revision, m.fields AS mark_fields, m.received AS mark_received,
              m.deleted_at AS mark_deleted_at
       FROM records o
       LEFT JOIN records m ON m.entity = 'orderMarks118' AND m.id = o.id
       WHERE o.entity = 'order' AND o.deleted_at IS NULL AND o.rowid > ?
         AND json_extract(o.fields, '$.state') = 'entregado'
         AND (m.id IS NULL OR (
           m.deleted_at IS NULL
           AND COALESCE(json_extract(m.fields, '$.binnedAt117'), '') = ''
           AND COALESCE(json_extract(m.fields, '$.archivedAt118'), '') = ''
           AND COALESCE(json_extract(m.fields, '$.cancelledAt118'), '') = ''
         ))
       ORDER BY o.rowid LIMIT ?`,
    ).bind(after, PAGE).all<{
      rowid__: number;
      id: string;
      revision: number;
      order_fields: string;
      mark_id: string | null;
      mark_revision: number | null;
      mark_fields: string | null;
      mark_received: string | null;
      mark_deleted_at: string | null;
    }>();
    if (results.length === 0) break;
    pages += 1;
    after = results[results.length - 1]!.rowid__;
    for (const candidate of results) {
      const orderFields = asFields(candidate.order_fields);
      if (!orderFields) {
        skipped += 1;
        continue;
      }
      const effective = effectiveDeliveryKey118(orderFields);
      if (!effective || Date.parse(effective) > Date.parse(cutoff)) {
        skipped += 1;
        continue;
      }
      const liveMark = candidate.mark_id !== null && candidate.mark_deleted_at === null;
      const markFields = liveMark ? asFields(candidate.mark_fields) : null;
      if (candidate.mark_id !== null && candidate.mark_deleted_at !== null) {
        skipped += 1;
        continue;
      }
      if (liveMark && !markFields) {
        skipped += 1;
        continue;
      }
      const marks = liveMark && markFields ? parseOrderMarks118(markFields, candidate.id) : null;
      if (liveMark && !marks) {
        skipped += 1;
        continue;
      }
      if (marks && (marks.archivedAt || marks.binnedAt || marks.cancelledAt || orderAutoArchiveExcluded118(marks, orderFields))) {
        skipped += 1;
        continue;
      }
      try {
        if (!liveMark) {
          const fields: Fields = {
            createdBy: RETENTION_ACTOR118,
            createdAt: nowIso,
            orderId: candidate.id,
            [ORDER_ARCHIVED_FIELD118]: nowIso,
          };
          if (validateRecord(ORDER_MARKS_ENTITY118, fields, { create: true })) {
            skipped += 1;
            continue;
          }
          await env.DB.batch([
            env.DB.prepare(
              `INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE NOT EXISTS (
                 SELECT 1 FROM records WHERE entity = 'order' AND id = ? AND revision = ? AND deleted_at IS NULL
                   AND json_extract(fields, '$.state') = 'entregado'
               ) OR EXISTS (SELECT 1 FROM records WHERE entity = 'orderMarks118' AND id = ?)`,
            ).bind(candidate.id, candidate.revision, candidate.id),
            ...createRecordStatements118(env, ORDER_MARKS_ENTITY118, candidate.id, fields, RETENTION_ACTOR118, nowIso, receivedInstants(ORDER_MARKS_ENTITY118, null, fields, null, nowIso)),
          ]);
        } else {
          const currentFields = markFields!;
          const nextFields: Fields = { ...currentFields, [ORDER_ARCHIVED_FIELD118]: nowIso };
          if (validateRecord(ORDER_MARKS_ENTITY118, nextFields)) {
            skipped += 1;
            continue;
          }
          const received = receivedInstants(ORDER_MARKS_ENTITY118, currentFields, nextFields, candidate.mark_received, nowIso);
          await env.DB.batch([
            env.DB.prepare(
              `INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE NOT EXISTS (
                 SELECT 1 FROM records WHERE entity = 'order' AND id = ? AND revision = ? AND deleted_at IS NULL
                   AND json_extract(fields, '$.state') = 'entregado'
               ) OR NOT EXISTS (SELECT 1 FROM records WHERE entity = 'orderMarks118' AND id = ? AND revision = ? AND deleted_at IS NULL)`,
            ).bind(candidate.id, candidate.revision, candidate.id, candidate.mark_revision),
            ...updateRecordStatements118(env, ORDER_MARKS_ENTITY118, candidate.id, candidate.mark_revision as number, nextFields, RETENTION_ACTOR118, nowIso, received),
          ]);
        }
        archived += 1;
      } catch (error) {
        if (!String(error).includes('abort_guard') && !String(error).includes('UNIQUE')) throw error;
        skipped += 1;
      }
    }
    if (results.length < PAGE) break;
  }
  // No cleaning work means no ledger write: the daily backup stays side-effect free when nothing was archived.
  if (archived > 0 || skipped > 0) {
    const auditId = dailyId118('arc', nowIso);
    await writeAudit118(env, workshopId, {
      auditId,
      runId: auditId,
      kind: 'auto-archive',
      actor: RETENTION_ACTOR118,
      at: nowIso,
      policyEpoch: null,
      eligibleFrom: null,
      result: incomplete || skipped > 0 ? 'partial' : 'ok',
      count: archived,
      summary: `archivados: ${archived}${skipped > 0 ? `; omitidos: ${skipped}` : ''}`,
    });
  }
  return { archived, skipped, ...(incomplete || skipped > 0 ? { error: false } : {}) };
}

interface AutoPurgeResult118 {
  purged: number;
  skipped: number;
  active: boolean;
  error?: boolean;
}

async function purgeSingleItem118(
  env: Env,
  item: RetentionItemRef118,
  policy: RetentionPolicyData118,
  policyRevision: number,
  epoch: string,
  nowIso: string,
  eligibleFrom: string,
  cutoff: string,
  pendingEntries: string[],
): Promise<boolean> {
  const rows = await readFieldsForItems118(env, [item]);
  const preserved = preservedFieldsMap118(rows, nowIso);
  try {
    await env.DB.batch([
      policyGuard118(env, policy.workshopId, policy, policyRevision, epoch),
      selectionGuardStatement118(env, [item], 'purge', { eligibleFrom, cutoff }),
      ...tombstoneStatements118(env, [item], nowIso, RETENTION_ACTOR118, preserved),
      ...(pendingEntries.length > 0 ? pendingImageStatements(env, pendingEntries) : []),
    ]);
    return true;
  } catch (error) {
    if (String(error).includes('abort_guard')) return false;
    throw error;
  }
}
/** Opt-in 30-day purge with transactional revalidation, no retroactivity and reliable server entry instants only. */
export async function runAutoPurge118(
  env: Env,
  nowMs = Date.now(),
): Promise<AutoPurgeResult118> {
  if (retention118Paused(env)) return { purged: 0, skipped: 0, active: false };
  const nowIso = timestamp(new Date(nowMs));
  const { epoch } = await requireEpoch118(env);
  const workshopId = await readRetentionWorkshopId118(env);
  const snapshot = await policySnapshot118(env, workshopId, epoch);
  if (!snapshot.policy || snapshot.state !== 'active' || !snapshot.row || snapshot.row.deleted_at !== null) {
    return { purged: 0, skipped: 0, active: false };
  }
  const policy = snapshot.policy;
  const policyRevision = snapshot.revision;
  const eligibleFrom = policy.purgeEligibleFrom;
  if (!eligibleFrom) return { purged: 0, skipped: 0, active: false };
  const cutoff = new Date(nowMs - RETENTION_PURGE_DAYS118 * DAY_MS).toISOString();
  const pendingActions = await listActions118(env, workshopId, 200);
  const reserved = pendingManualActionItems118(pendingActions.filter((action) => action.status === 'pending'));
  let purged = 0;
  let skipped = 0;
  let incomplete = false;
  const kinds: { kind: RetentionItemKind118; sidecar?: EntityName }[] = [
    { kind: 'order', sidecar: ORDER_MARKS_ENTITY118 },
    { kind: 'quote', sidecar: QUOTE_MARKS_ENTITY118 },
    { kind: 'client' },
    { kind: 'model' },
    { kind: 'material' },
  ];
  for (const entry of kinds) {
    let after = 0;
    let pages = 0;
    for (;;) {
      if (pages >= MAX_PAGES) {
        incomplete = true;
        break;
      }
      let candidates: { rowid__: number; id: string; revision: number; mark_revision: number | null }[] = [];
      if (entry.sidecar) {
        const { results } = await env.DB.prepare(
          `SELECT c.rowid AS rowid__, c.id AS id, c.revision AS revision, m.revision AS mark_revision
           FROM records c
           JOIN records m ON m.entity = ? AND m.id = c.id
           WHERE c.entity = ? AND c.deleted_at IS NULL AND m.deleted_at IS NULL AND c.rowid > ?
             AND COALESCE(json_extract(m.fields, '$.binnedAt117'), '') <> ''
             AND json_extract(m.received, '$.binnedAt117.v') = json_extract(m.fields, '$.binnedAt117')
             AND julianday(json_extract(m.received, '$.binnedAt117.at')) >= julianday(?)
             AND julianday(json_extract(m.received, '$.binnedAt117.at')) <= julianday(?)
           ORDER BY c.rowid LIMIT ?`,
        ).bind(entry.sidecar, entry.kind, after, eligibleFrom, cutoff, PAGE).all<{ rowid__: number; id: string; revision: number; mark_revision: number }>();
        candidates = results;
      } else {
        const { results } = await env.DB.prepare(
          `SELECT rowid AS rowid__, id, revision FROM records
           WHERE entity = ? AND deleted_at IS NULL AND rowid > ?
             AND COALESCE(json_extract(fields, '$.binnedAt117'), '') <> ''
             AND json_extract(received, '$.binnedAt117.v') = json_extract(fields, '$.binnedAt117')
             AND julianday(json_extract(received, '$.binnedAt117.at')) >= julianday(?)
             AND julianday(json_extract(received, '$.binnedAt117.at')) <= julianday(?)
           ORDER BY rowid LIMIT ?`,
        ).bind(entry.kind, after, eligibleFrom, cutoff, PAGE).all<{ rowid__: number; id: string; revision: number }>();
        candidates = results.map((row) => ({ ...row, mark_revision: null }));
      }
      if (candidates.length === 0) break;
      pages += 1;
      after = candidates[candidates.length - 1]!.rowid__;
      for (const candidate of candidates) {
        const item: RetentionItemRef118 = {
          kind: entry.kind,
          id: candidate.id,
          revision: candidate.revision,
          ...(candidate.mark_revision === null ? {} : { markRevision: candidate.mark_revision }),
        };
        if (reserved.has(retentionItemKey118(item))) {
          skipped += 1;
          continue;
        }
        const invalid = await invalidSelection118(env, [item], 'purge', { eligibleFrom, cutoff });
        if (invalid.length > 0) {
          skipped += 1;
          continue;
        }
        const rows = await readFieldsForItems118(env, [item]);
        const imageKeys = [...new Set(rows.flatMap((row) => imageKeysOfFields(row.fields)))];
        const entries = imageKeys.map((key) => `${key}.${crypto.randomUUID().replaceAll('-', '')}`);
        const ok = await purgeSingleItem118(env, item, policy, policyRevision, epoch, nowIso, eligibleFrom, cutoff, entries);
        if (ok) purged += 1;
        else skipped += 1;
      }
      if (candidates.length < PAGE) break;
    }
  }
  if (purged > 0) {
    await queuePurgedImages118(env);
  }
  const auditId = dailyId118('pur', nowIso);
  await writeAudit118(env, workshopId, {
    auditId,
    runId: auditId,
    kind: 'auto-purge',
    actor: RETENTION_ACTOR118,
    at: nowIso,
    policyEpoch: policy.policyEpoch,
    eligibleFrom,
    result: incomplete || skipped > 0 ? 'partial' : 'ok',
    count: purged,
    summary: `purgados: ${purged}${skipped > 0 ? `; omitidos: ${skipped}` : ''}`,
  });
  return { purged, skipped, active: true };
}

async function queuePurgedImages118(env: Env): Promise<void> {
  try {
    const pending = await pendingImages(env);
    if (pending.length > 0) await drainImages(env, pending, IMAGE_BUDGET);
  } catch {
    // Pending entries stay for the next retention run.
  }
}

/** Workflow entry: bounded steps sharing the existing backup Workflow, isolated from privacy retention. */
export async function runWorkshopRetention118(
  env: Env,
  step: { do: <T>(name: string, callback: () => Promise<T>) => Promise<T> },
): Promise<void> {
  let at = new Date().toISOString();
  try {
    at = await step.do('limpieza-inicio', async () => new Date().toISOString());
    const nowMs = Date.parse(at);
    let error = false;
    let archived = 0;
    let purged = 0;
    let actionsApplied = 0;
    let actionsFailed = 0;
    try {
      const result = await step.do('limpieza-archivo', () => runAutoArchive118(env, nowMs));
      archived = result.archived;
    } catch {
      error = true;
    }
    try {
      const result = await step.do('limpieza-acciones', () => processDueManualActions118(env, nowMs, 10));
      actionsApplied = result.applied;
      actionsFailed = result.failed;
    } catch {
      error = true;
    }
    try {
      const result = await step.do('limpieza-purga', () => runAutoPurge118(env, nowMs));
      purged = result.purged;
    } catch {
      error = true;
    }
    const summary = `archivados: ${archived}; purgados: ${purged}; acciones: ${actionsApplied}${actionsFailed > 0 ? `; fallidas: ${actionsFailed}` : ''}`;
    await step.do('limpieza-estado', async () => {
      const workshopId = await readRetentionWorkshopId118(env);
      await updatePolicyLastRun118(env, workshopId, at, error ? 'error' : 'ok', summary);
      return true;
    });
  } catch {
    // Never break the privacy retention or the backup because the workshop cleaning failed.
    try {
      const workshopId = await readRetentionWorkshopId118(env);
      await updatePolicyLastRun118(env, workshopId, at, 'error', 'error en la limpieza del taller');
    } catch {
      // ignore
    }
  }
}

export function isReservedRetentionEntity118(entity: EntityName): boolean {
  return RESERVED_ENTITIES.has(entity);
}
