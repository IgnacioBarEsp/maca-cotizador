import {
  PULL_PAGE_LIMIT,
  folioNumber,
  isProtected,
  normalizePhone,
  type EntityName,
  type Fields,
  type OpResult,
  type Operation,
  type PullResponse,
  type RemoteRecord,
} from '../../shared/src/protocol/types';
import { JSON_FIELD_MAX_BYTES, changedImmutableField, isDictionaryEntity, kindAllowed, serverOnlyField, validateRecord } from '../../shared/src/domain/dictionary';
import { FROZEN_AFTER_SEND, QUOTE_STATUSES, localDate, transitionAllowed, type QuoteEntry, type QuoteStatus } from '../../shared/src/domain/quote';
import type { QueryBudget } from './db-budget';
import type { DeviceContext, Env } from './env';
import { HttpError } from './http';

const ENTITIES: readonly EntityName[] = ['setting', 'material', 'model', 'client', 'quote', 'order', 'payment'];
/** A pull page holds at most this many bytes of record fields, besides PULL_PAGE_LIMIT records (10-data-model §8). */
export const PULL_PAGE_MAX_BYTES = 256 * 1024;
const UTF8 = new TextEncoder();
export const ORDER_STATES: readonly string[] = [
  'nuevo',
  'confirmado',
  'en_produccion',
  'listo',
  'en_espera_de_envio',
  'en_camino',
  'entregado',
  'cancelado',
];
const ORDER_IMMUTABLE_FIELDS = ['quoteId', 'folio', 'folioReview'];
const MAX_QUOTE_VALID_DAYS = 60; // Range of setting.quoteValidDays in the shared dictionary.
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
/** Exact shape of a folio a device requests: its code and a number. It also bounds the LIKE pattern (D1 allows 50 bytes). */
const FOLIO_PATTERN = /^D\d{1,9}-\d{4,9}$/;
/**
 * Most D1 statements one attempt of one operation can prepare (measured per kind in budget.test.ts).
 * An attempt starts only when this much budget is left, so a push never crosses the per-invocation limit.
 */
export const RESERVED_PER_ATTEMPT = 12;

export interface PushOutcome {
  /** One result per processed op, in order. Fewer than sent means the budget ran out: a prefix. */
  results: OpResult[];
  /** Batches aborted by a guard, a duplicate or a constraint and retried (spike diagnostics). */
  retries: number;
}

interface RecordRow {
  entity: EntityName;
  id: string;
  revision: number;
  last_op_id: string | null;
  updated_by: string | null;
  seq: number;
  created_seq: number;
  deleted_at: string | null;
  fields: string;
}

interface Plan {
  statements: D1PreparedStatement[];
}

const RETRY = Symbol('retry');

export async function push(env: Env, device: DeviceContext, ops: Operation[], budget: QueryBudget, now = Date.now()): Promise<PushOutcome> {
  const outcome: PushOutcome = { results: [], retries: 0 };
  // Ops are applied one by one in the order the device captured them, while the D1 budget lasts.
  for (const op of ops) {
    const result = await applyOperation(env, device, op, new Date(now).toISOString(), budget, outcome);
    if (!result) break;
    outcome.results.push(result);
  }
  return outcome;
}

export async function pull(env: Env, device: DeviceContext, cursor: number, epoch: string): Promise<PullResponse> {
  return JSON.parse(await pullBody(env, device, cursor, epoch)) as PullResponse;
}

/**
 * Serialized pull page. The stored fields text goes into the body as is, without parsing it again, and the page
 * stops at PULL_PAGE_LIMIT records or PULL_PAGE_MAX_BYTES of fields, whichever comes first (always one record).
 */
export async function pullBody(env: Env, device: DeviceContext, cursor: number, epoch: string): Promise<string> {
  const { results } = await env.DB.prepare(
    'SELECT entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields FROM records WHERE seq > ? ORDER BY seq LIMIT ?',
  )
    .bind(cursor, PULL_PAGE_LIMIT + 1)
    .all<RecordRow>();
  const page: RecordRow[] = [];
  let bytes = 0;
  for (const row of results.slice(0, PULL_PAGE_LIMIT)) {
    // UTF-8 bytes, not characters: accents and emoji take two to four bytes each.
    const size = row.deleted_at ? 2 : UTF8.encode(row.fields).length;
    if (page.length > 0 && bytes + size > PULL_PAGE_MAX_BYTES) break;
    page.push(row);
    bytes += size;
  }
  const deviceRow = await env.DB.prepare('SELECT folio_high FROM devices WHERE id = ?').bind(device.id).first<{ folio_high: number }>();
  const records = page.map((row) => {
    const head = JSON.stringify({
      entity: row.entity,
      id: row.id,
      revision: row.revision,
      lastOpId: row.last_op_id,
      updatedBy: row.updated_by,
      seq: row.seq,
      deleted: row.deleted_at !== null,
    });
    return `${head.slice(0, -1)},"fields":${row.deleted_at ? '{}' : row.fields}}`;
  });
  const tail = JSON.stringify({
    nextCursor: page.at(-1)?.seq ?? cursor,
    hasMore: results.length > page.length,
    folioHighWater: deviceRow?.folio_high ?? 0,
  });
  return `{"epoch":${JSON.stringify(epoch)},"records":[${records.join(',')}],${tail.slice(1)}`;
}

/** Returns null, without touching the op, when the budget cannot cover one more attempt. */
async function applyOperation(
  env: Env,
  device: DeviceContext,
  op: Operation,
  nowIso: string,
  budget: QueryBudget,
  outcome: PushOutcome,
): Promise<OpResult | null> {
  if (!budget.canSpend(RESERVED_PER_ATTEMPT)) return null;
  const problem = validate(op, device);
  if (problem) {
    // The rejection carries the current server state, so the device can restore its view (review A11).
    const readable = ENTITIES.includes(op.entity) && typeof op.entityId === 'string' && ID_PATTERN.test(op.entityId);
    return { opId: op.opId, status: 'invalid', record: readable ? await readRecord(env, op.entity, op.entityId) : null, reason: problem };
  }
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    if (attempt > 0 && !budget.canSpend(RESERVED_PER_ATTEMPT)) return null;
    if (await isApplied(env, op.opId)) {
      return { opId: op.opId, status: 'duplicate', record: await readRecord(env, op.entity, op.entityId) };
    }
    const current = await readRow(env, op.entity, op.entityId);
    const plan = await planOperation(env, device, op, current, nowIso);
    if (!('statements' in plan)) return plan;
    try {
      // One batch per op: it runs as a single transaction, so any failed statement undoes all of them.
      await env.DB.batch(plan.statements);
    } catch (error) {
      if (error instanceof Error && error.message.includes('photo_key_retired')) return invalid(op, 'photo_key_retired', current);
      // A concurrent duplicate, a unique constraint or the guard aborted the batch: re-read and decide again.
      outcome.retries += 1;
      continue;
    }
    return { opId: op.opId, status: 'applied', record: await readRecord(env, op.entity, op.entityId) };
  }
  throw new HttpError('server_error', { message: 'No se pudo aplicar la operación por contención.' });
}

async function planOperation(
  env: Env,
  device: DeviceContext,
  op: Operation,
  current: RecordRow | null,
  nowIso: string,
): Promise<Plan | OpResult> {
  const applied = env.DB.prepare('INSERT INTO applied_ops (op_id, device_id, entity, entity_id, applied_at) VALUES (?, ?, ?, ?, ?)').bind(
    op.opId,
    device.id,
    op.entity,
    op.entityId,
    nowIso,
  );
  const log = (entity: EntityName, id: string, kind: string) =>
    env.DB.prepare('INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, ?, ?, ?)').bind(entity, id, kind, device.code, nowIso);
  // Must directly follow the change_log insert so that last_insert_rowid() is that row's seq.
  const touchSeq = (entity: EntityName, id: string) =>
    env.DB.prepare('UPDATE records SET seq = last_insert_rowid() WHERE entity = ? AND id = ?').bind(entity, id);
  const insertRecord = (fields: Fields) =>
    env.DB.prepare(
      'INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES (?, ?, 1, ?, ?, last_insert_rowid(), last_insert_rowid(), NULL, ?)',
    ).bind(op.entity, op.entityId, op.opId, device.code, JSON.stringify(fields));
  // Must directly follow the conditional UPDATE: aborts the batch when that UPDATE changed no row.
  const guard = () => env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE changes() = 0');

  switch (op.kind) {
    case 'create': {
      if (current) return current.deleted_at ? gone(op, current) : invalid(op, 'id_in_use', current);
      const createProblem = validateRecord(op.entity, op.fields);
      if (createProblem) return invalid(op, createProblem, null);
      if ((op.entity === 'quote' || op.entity === 'client') && op.fields.createdBy !== device.uid) {
        return invalid(op, 'bad_fields:createdBy:autor', null);
      }
      if (op.entity === 'quote') {
        if (op.fields.status !== 'borrador') return invalid(op, 'bad_state_transition', null);
        const snapshotProblem = quoteShareSnapshot(op.fields);
        if (snapshotProblem) return invalid(op, snapshotProblem, null);
        const dateProblem = quoteDates(op.fields, undefined, Date.parse(nowIso));
        if (dateProblem) return invalid(op, dateProblem, null);
      }
      if (op.entity !== 'order') return { statements: [applied, log(op.entity, op.entityId, 'create'), insertRecord(op.fields)] };
      const order = await prepareOrder(env, device, op);
      if (!('fields' in order)) return order;
      return {
        statements: [applied, log('order', op.entityId, 'create'), insertRecord(order.fields), ...order.extra],
      };
    }

    case 'update': {
      if (!current) return invalid(op, 'unknown_record', null);
      if (current.deleted_at) return gone(op, current);
      if (isProtected(op.entity)) {
        // Accepted when the device saw the current revision, or when it chains on its own last accepted op.
        const chained = op.prevOpId != null && current.last_op_id === op.prevOpId && current.updated_by === device.code;
        if (current.revision !== op.baseRevision && !chained) return conflict(op, current, 'stale_revision');
      }
      if (op.entity === 'order') {
        if (ORDER_IMMUTABLE_FIELDS.some((field) => field in op.fields)) return invalid(op, 'immutable_field', current);
        if ('state' in op.fields && !ORDER_STATES.includes(String(op.fields.state))) return invalid(op, 'bad_state', current);
      }
      const before = parseFields(current);
      const immutable = changedImmutableField(op.entity, before, op.fields);
      if (immutable) return invalid(op, `immutable_field:${immutable}`, current);
      const merged = { ...before, ...op.fields };
      // The server validates the resulting record, not only the patch (10-data-model §1).
      const mergedProblem = validateRecord(op.entity, merged);
      if (mergedProblem) return invalid(op, mergedProblem, current);
      if (op.entity === 'quote') {
        const problem = validateQuoteUpdate(before, merged, Date.parse(nowIso));
        if (problem) return invalid(op, problem, current);
      }
      return {
        statements: [
          applied,
          env.DB.prepare(
            'UPDATE records SET fields = ?, revision = revision + 1, last_op_id = ?, updated_by = ? WHERE entity = ? AND id = ? AND revision = ? AND deleted_at IS NULL',
          ).bind(JSON.stringify(merged), op.opId, device.code, op.entity, op.entityId, current.revision),
          guard(),
          log(op.entity, op.entityId, 'update'),
          touchSeq(op.entity, op.entityId),
        ],
      };
    }

    case 'delete': {
      if (!current) return invalid(op, 'unknown_record', null);
      if (current.deleted_at) return { opId: op.opId, status: 'applied', record: toRemote(current) };
      if (op.entity === 'client') {
        // Erasure log outside D1, ids and dates only, so a restore can re-apply the deletion.
        await env.KV.put(
          `erasure/${nowIso.slice(0, 10)}-${op.opId}`,
          JSON.stringify({ entity: op.entity, id: op.entityId, at: nowIso }),
        );
      }
      const statements = [
        applied,
        env.DB.prepare(
          "UPDATE records SET deleted_at = ?, fields = '{}', revision = revision + 1, last_op_id = ?, updated_by = ? WHERE entity = ? AND id = ? AND revision = ? AND deleted_at IS NULL",
        ).bind(nowIso, op.opId, device.code, op.entity, op.entityId, current.revision),
        guard(),
        log(op.entity, op.entityId, 'delete'),
        touchSeq(op.entity, op.entityId),
      ];
      if (op.entity === 'order') statements.push(env.DB.prepare('DELETE FROM order_quote WHERE order_id = ?').bind(op.entityId));
      return { statements };
    }

    case 'append': {
      if (current) return current.deleted_at ? gone(op, current) : invalid(op, 'id_in_use', current);
      const { orderId, amountCents, reverses } = op.fields;
      if (typeof orderId !== 'string' || typeof amountCents !== 'number' || !Number.isInteger(amountCents) || amountCents === 0) {
        return invalid(op, 'bad_payment', null);
      }
      const order = await readRow(env, 'order', orderId);
      if (!order) return invalid(op, 'unknown_order', null);
      // Delete wins: a payment for a deleted order is rejected as gone.
      if (order.deleted_at) return gone(op, null);
      const statements = [applied, log('payment', op.entityId, 'append'), insertRecord(op.fields)];
      if (reverses !== undefined && reverses !== null) {
        if (typeof reverses !== 'string') return invalid(op, 'bad_payment', null);
        const original = await readRow(env, 'payment', reverses);
        if (!original || original.deleted_at) return invalid(op, 'unknown_payment', null);
        const originalFields = parseFields(original);
        if (originalFields.orderId !== orderId || originalFields.amountCents !== -amountCents || originalFields.reverses) {
          return invalid(op, 'reversal_mismatch', null);
        }
        const existing = await env.DB.prepare('SELECT payment_id FROM payment_reversal WHERE reverses = ?').bind(reverses).first();
        if (existing) return conflict(op, original, 'already_reversed');
        statements.push(env.DB.prepare('INSERT INTO payment_reversal (reverses, payment_id) VALUES (?, ?)').bind(reverses, op.entityId));
      }
      return { statements };
    }

    case 'accept_merge': {
      const otherId = op.fields.otherClientId;
      if (typeof otherId !== 'string' || otherId === op.entityId) return invalid(op, 'bad_merge', current ? current : null);
      const other = await readRow(env, 'client', otherId);
      if (!current || !other) return invalid(op, 'unknown_client', current);
      const linked = await env.DB.prepare(
        'SELECT alias_id FROM client_alias WHERE (alias_id = ? AND target_id = ?) OR (alias_id = ? AND target_id = ?)',
      )
        .bind(current.id, other.id, other.id, current.id)
        .first();
      // Merges are idempotent in both directions: the older record is always the one kept.
      if (linked) return { opId: op.opId, status: 'applied', record: toRemote(current) };
      if (current.deleted_at) return gone(op, current);
      if (other.deleted_at) return gone(op, other);
      const phone = normalizePhone(String(parseFields(current).phone ?? ''));
      if (!phone || phone !== normalizePhone(String(parseFields(other).phone ?? ''))) return invalid(op, 'phone_mismatch', current);
      const [keep, drop] = current.created_seq <= other.created_seq ? [current, other] : [other, current];
      return {
        statements: [
          applied,
          env.DB.prepare('INSERT INTO client_alias (alias_id, target_id) VALUES (?, ?)').bind(drop.id, keep.id),
          env.DB.prepare(
            "UPDATE records SET deleted_at = ?, fields = '{}', revision = revision + 1, last_op_id = ?, updated_by = ? WHERE entity = 'client' AND id = ? AND revision = ? AND deleted_at IS NULL",
          ).bind(nowIso, op.opId, device.code, drop.id, drop.revision),
          guard(),
          log('client', drop.id, 'merge'),
          touchSeq('client', drop.id),
        ],
      };
    }
  }
}

async function prepareOrder(
  env: Env,
  device: DeviceContext,
  op: Operation,
): Promise<{ fields: Fields; extra: D1PreparedStatement[] } | OpResult> {
  const { quoteId, folio: requested, state } = op.fields;
  if (typeof quoteId !== 'string') return invalid(op, 'missing_quote', null);
  if (state !== undefined && !ORDER_STATES.includes(String(state))) return invalid(op, 'bad_state', null);
  const quote = await readRow(env, 'quote', quoteId);
  if (!quote) return invalid(op, 'unknown_quote', null);
  if (quote.deleted_at) return gone(op, null);
  // UNIQUE(order.quote_id): the second conversion receives the existing order as a conflict.
  const existing = await env.DB.prepare('SELECT order_id FROM order_quote WHERE quote_id = ?').bind(quoteId).first<{ order_id: string }>();
  if (existing) {
    const existingOrder = await readRow(env, 'order', existing.order_id);
    if (existingOrder) return conflict(op, existingOrder, 'order_exists');
  }
  const n = typeof requested === 'string' ? folioNumber(requested) : null;
  if (typeof requested !== 'string' || !FOLIO_PATTERN.test(requested) || n === null || !requested.startsWith(`${device.code}-`)) {
    return invalid(op, 'bad_folio', null);
  }
  // The folio is for display: a repeated one is accepted with a suffix and flagged for review.
  // One query returns the folio and its suffixed variants already taken (bounded D1 budget).
  const { results: takenRows } = await env.DB.prepare("SELECT folio FROM folios WHERE folio = ?1 OR folio LIKE ?1 || '-_'")
    .bind(requested)
    .all<{ folio: string }>();
  const taken = new Set(takenRows.map((row) => row.folio));
  let folio = requested;
  let review = false;
  if (taken.has(requested)) {
    review = true;
    const suffix = [...'BCDEFGHIJKLMNOPQRSTUVWXYZ'].find((candidate) => !taken.has(`${requested}-${candidate}`));
    if (!suffix) return invalid(op, 'folio_exhausted', null);
    folio = `${requested}-${suffix}`;
  }
  return {
    fields: { ...op.fields, folio, ...(review ? { folioReview: 1 } : {}) },
    extra: [
      env.DB.prepare('INSERT INTO order_quote (quote_id, order_id) VALUES (?, ?)').bind(quoteId, op.entityId),
      env.DB.prepare('INSERT INTO folios (folio, order_id) VALUES (?, ?)').bind(folio, op.entityId),
      env.DB.prepare('UPDATE devices SET folio_high = MAX(folio_high, ?) WHERE id = ?').bind(n, device.id),
    ],
  };
}

function validate(op: Operation, device: DeviceContext): string | null {
  if (op.deviceId !== device.id) return 'device_mismatch';
  if (!ENTITIES.includes(op.entity)) return 'bad_entity';
  if (typeof op.entityId !== 'string' || !ID_PATTERN.test(op.entityId)) return 'bad_id';
  if (!op.fields || typeof op.fields !== 'object' || Array.isArray(op.fields)) return 'bad_fields';
  const entries = Object.entries(op.fields);
  if (entries.length > 50) return 'bad_fields';
  // Dictionary entities carry JSON lists of up to 16 KB per field; the rest keep the spike limit until their change.
  const maxText = isDictionaryEntity(op.entity) ? JSON_FIELD_MAX_BYTES : 2000;
  for (const [key, value] of entries) {
    if (key.length > 64) return 'bad_fields';
    if (typeof value === 'string' && value.length > maxText) {
      return op.entity === 'quote' && key === 'lines' ? 'bad_fields:lines:tamaño' : 'bad_fields';
    }
    if (typeof value === 'number' && !Number.isFinite(value)) return 'bad_fields';
    if (value !== null && !['string', 'number', 'boolean'].includes(typeof value)) return 'bad_fields';
  }
  if (isDictionaryEntity(op.entity) && !kindAllowed(op.entity, op.kind)) return 'kind_not_allowed';
  const allowed: Record<EntityName, readonly string[]> = {
    setting: ['update'],
    material: ['create', 'update', 'delete'],
    model: ['create', 'update', 'delete'],
    client: ['create', 'update', 'delete', 'accept_merge'],
    quote: ['create', 'update', 'delete'],
    order: ['create', 'update', 'delete'],
    payment: ['append'],
  };
  if (!allowed[op.entity].includes(op.kind)) return 'kind_not_allowed';
  if (isProtected(op.entity) && op.kind === 'update' && typeof op.baseRevision !== 'number') return 'missing_revision';
  const serverField = serverOnlyField(op.entity, op.fields);
  if (serverField) return `server_only_field:${serverField}`;
  return null;
}

/** The merged fields have already passed the shared dictionary. Reuse the row read for revision checks. */
function validateQuoteUpdate(before: Fields, merged: Fields, now: number): string | null {
  const previous = QUOTE_STATUSES.find((status) => status === before.status);
  const next = merged.status as QuoteStatus;
  if (!previous || !transitionAllowed(previous, next, merged.entry as QuoteEntry)) return 'bad_state_transition';

  // Only a draft can change its snapshot: a sent, accepted (also at the counter), rejected or cancelled quote is frozen.
  // `sentAt` is also frozen so a closed quote cannot shed the marker that keeps its snapshot frozen.
  if (previous !== 'borrador' || before.sentAt != null) {
    const changed = [...FROZEN_AFTER_SEND, 'sentAt', 'clientId'].find((field) => before[field] !== merged[field]);
    if (changed) return `frozen_quote:${changed}`;
  }
  if (next !== 'enviada' && before.sentAt == null && (merged.sentAt != null || merged.validUntil != null)) {
    return 'bad_fields:sentAt:estado';
  }
  const closedChange = ['acceptedAt', 'closedAt'].find((field) => before[field] != null && before[field] !== merged[field]);
  if (closedChange) return `immutable_field:${closedChange}`;
  return quoteShareSnapshot(merged, previous) ?? quoteDates(merged, previous, now);
}

function quoteShareSnapshot(fields: Fields, previous?: QuoteStatus): string | null {
  const photoKey = fields.sharePhotoKey;
  const snapshotField = ['sharePhotoKey', 'shareDescription', 'shareDepositPercent'].find((field) => fields[field] != null);
  if (snapshotField && (!previous || previous === 'borrador') && fields.status !== 'enviada') {
    return `bad_fields:${snapshotField}:estado`;
  }
  // The dictionary already checked that imageKeys is JSON with an array of keys.
  if (typeof photoKey === 'string' && typeof fields.imageKeys === 'string' && JSON.parse(fields.imageKeys).includes(photoKey)) {
    return 'bad_fields:sharePhotoKey:referencia';
  }
  return null;
}

/**
 * A phone may answer hours late (it quoted without internet), but never from the future. The margin tolerates a clock
 * that is a little off; beyond it, a sent date could stretch how long a quote stays valid (debt-5a3108f48d50).
 */
export const FUTURE_DATE_MARGIN_MS = 6 * 60 * 60 * 1000;

function quoteDates(fields: Fields, previous: QuoteStatus | undefined, now: number): string | null {
  const { status, sentAt, validUntil, acceptedAt, closedAt } = fields;
  for (const [field, value] of [['sentAt', sentAt], ['acceptedAt', acceptedAt], ['closedAt', closedAt]] as const) {
    const instant = quoteInstant(value);
    if (instant && instant.getTime() > now + FUTURE_DATE_MARGIN_MS) return `bad_fields:${field}:futuro`;
  }
  if (status === 'borrador' && (sentAt != null || validUntil != null)) return 'bad_fields:sentAt:estado';
  if (status !== 'aceptada' && acceptedAt != null) return 'bad_fields:acceptedAt:estado';
  if (status !== 'rechazada' && status !== 'cancelada' && closedAt != null) return 'bad_fields:closedAt:estado';

  // Require dates on new transitions. Existing snapshots may lack a historical date.
  if (status === 'enviada' && status !== previous) {
    if (typeof validUntil !== 'string') return 'bad_fields:validUntil:obligatorio';
    const sent = quoteInstant(sentAt);
    if (!sent) return 'bad_fields:sentAt:instante';
    const first = quoteInstant(`${localDate(sent)}T00:00:00Z`);
    const last = quoteInstant(`${validUntil}T00:00:00Z`);
    if (!first || !last) return 'bad_fields:validUntil:fecha';
    const days = (last.getTime() - first.getTime()) / DAY_MS;
    if (days < 1 || days > MAX_QUOTE_VALID_DAYS) return 'bad_fields:validUntil:fecha';
  }
  if (status === 'aceptada' && (status !== previous || acceptedAt != null) && !quoteInstant(acceptedAt)) return 'bad_fields:acceptedAt:instante';
  if ((status === 'rechazada' || status === 'cancelada') && (status !== previous || closedAt != null) && !quoteInstant(closedAt)) {
    return 'bad_fields:closedAt:instante';
  }
  return null;
}

function quoteInstant(value: Fields[string] | undefined): Date | null {
  if (typeof value !== 'string') return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 19) === value.slice(0, 19) ? date : null;
}

async function isApplied(env: Env, opId: string): Promise<boolean> {
  return (await env.DB.prepare('SELECT op_id FROM applied_ops WHERE op_id = ?').bind(opId).first()) !== null;
}

async function readRow(env: Env, entity: EntityName, id: string): Promise<RecordRow | null> {
  return env.DB.prepare(
    'SELECT entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields FROM records WHERE entity = ? AND id = ?',
  )
    .bind(entity, id)
    .first<RecordRow>();
}

async function readRecord(env: Env, entity: EntityName, id: string): Promise<RemoteRecord | null> {
  const row = await readRow(env, entity, id);
  return row ? toRemote(row) : null;
}

function parseFields(row: RecordRow): Fields {
  return JSON.parse(row.fields) as Fields;
}

function toRemote(row: RecordRow): RemoteRecord {
  return {
    entity: row.entity,
    id: row.id,
    revision: row.revision,
    lastOpId: row.last_op_id,
    updatedBy: row.updated_by,
    seq: row.seq,
    deleted: row.deleted_at !== null,
    fields: row.deleted_at ? {} : parseFields(row),
  };
}

function invalid(op: Operation, reason: string, row: RecordRow | null): OpResult {
  return { opId: op.opId, status: 'invalid', record: row ? toRemote(row) : null, reason };
}

function conflict(op: Operation, row: RecordRow, reason: string): OpResult {
  return { opId: op.opId, status: 'conflict', record: toRemote(row), reason };
}

function gone(op: Operation, row: RecordRow | null): OpResult {
  return { opId: op.opId, status: 'gone', record: row ? toRemote(row) : null };
}
