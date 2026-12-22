import type { EntityName, Fields } from '../protocol/types';

/**
 * #651 · Contrato de limpieza del taller v1.18 (P-134).
 *
 * Tres filas laterales toleradas por lectores v1.17, sin campos nuevos en `order`, `quote`, `client`,
 * `model`, `material` ni `setting/global`:
 * - `retentionPolicy118` (id = taller): política y último estado de la limpieza.
 * - `retentionAction118` (id = acción): operaciones manuales pendientes/reversibles (Vaciar/Borrar definitivo).
 * - `retentionAudit118` (id = auditoría): ledger sin datos personales por corrida/acción.
 */
export const RETENTION_POLICY_ENTITY118 = 'retentionPolicy118' as const;
export const RETENTION_ACTION_ENTITY118 = 'retentionAction118' as const;
export const RETENTION_AUDIT_ENTITY118 = 'retentionAudit118' as const;
export const RETENTION_ENTITIES118 = [
  RETENTION_POLICY_ENTITY118,
  RETENTION_ACTION_ENTITY118,
  RETENTION_AUDIT_ENTITY118,
] as const;

export const RETENTION_POLICY_VERSION118 = 1 as const;
export const RETENTION_AUTO_ARCHIVE_DAYS118 = 7 as const;
export const RETENTION_PURGE_DAYS118 = 30 as const;
/** Ventana real de «Deshacer» de una acción manual antes de aplicar tombstones irreversibles. */
export const RETENTION_MANUAL_UNDO_MS118 = 5 * 60_000;
export const RETENTION_MANUAL_MAX_ITEMS118 = 60;
export const RETENTION_ACTOR118 = 'limpieza';
export const RETENTION_WORKSHOP_FALLBACK118 = 'global';

export type RetentionItemKind118 = 'order' | 'quote' | 'client' | 'model' | 'material';
export const RETENTION_ITEM_KINDS118: readonly RetentionItemKind118[] = ['order', 'quote', 'client', 'model', 'material'];

export type RetentionItemRef118 = {
  kind: RetentionItemKind118;
  id: string;
  revision: number;
  /** Revision of the sidecar mark (`quoteMarks118` / `orderMarks118`) when the item lives there. */
  markRevision?: number;
};

export type RetentionPolicyData118 = {
  workshopId: string;
  version: 1;
  autoArchiveDeliveredDays: 7;
  purgeEnabled: boolean;
  purgeAfterDays: 30;
  purgeEligibleFrom: string | null;
  policyEpoch: string;
  confirmedBy: string | null;
  confirmedAt: string | null;
  /** Epoch of D1 when the policy was last written; a restore changes it and disables purge until reconfirmed. */
  dataEpoch: string;
  lastRunAt: string | null;
  lastRunResult: 'ok' | 'partial' | 'skipped' | 'error' | null;
  lastRunSummary: string | null;
};

export type RetentionPolicyRecord118 = RetentionPolicyData118 & {
  createdBy: string;
  createdAt: string;
  revision: number;
};

export type RetentionActionStatus118 = 'pending' | 'undone' | 'applied' | 'partial' | 'failed';

export type RetentionPolicyState118 = 'off' | 'active' | 'requires_confirmation' | 'invalid';

export type RetentionActionRecord118 = {
  actionId: string;
  workshopId: string;
  actionKind: 'empty' | 'delete';
  status: RetentionActionStatus118;
  items: RetentionItemRef118[];
  undoUntil: string;
  appliedAt: string | null;
  result: string | null;
  /** D1 epoch of the action; a restore rotates it and pending actions from the old epoch cannot apply. */
  epoch: string;
  createdBy: string;
  createdAt: string;
  revision: number;
};

export type RetentionAuditKind118 =
  | 'auto-archive'
  | 'auto-purge'
  | 'manual-delete'
  | 'manual-empty'
  | 'manual-undo'
  | 'policy-enable'
  | 'policy-disable';

export type RetentionAuditResult118 = 'ok' | 'partial' | 'skipped' | 'error';

export type RetentionAuditRecord118 = {
  auditId: string;
  workshopId: string;
  runId: string;
  kind: RetentionAuditKind118;
  actor: string;
  at: string;
  policyEpoch: string | null;
  eligibleFrom: string | null;
  result: RetentionAuditResult118;
  count: number;
  summary: string | null;
  revision: number;
};

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;
const FOLIO = /^(?:L0-\d{4,9}|D\d{1,9}-\d{4,9}(?:-[B-Z])?)$/;
const FACTOR = /^-?\d+\.\d{4}$/;
const ORDER_STATE_SET = new Set(['pendiente_anticipo', 'confirmado', 'en_produccion', 'listo', 'en_camino', 'entregado', 'cancelado']);
const ORDER_ORIGIN_SET = new Set(['propio', 'mostrador', 'plataforma']);
const DELIVERY_MODE_SET = new Set(['recoleccion', 'envio']);
const CANCEL_OUTCOME_SET = new Set(['credito', 'reembolso', 'ninguno']);
const QUOTE_STATUS_SET = new Set(['borrador', 'enviada', 'aceptada', 'rechazada', 'cancelada']);
const QUOTE_ENTRY_SET = new Set(['modelo', 'cero', 'presupuesto', 'mostrador']);

/** Minimal non-personal tombstone projection kept for books/sales after a #651 delete. */
export const RETENTION_TOMBSTONE_FIELDS118: Readonly<Partial<Record<EntityName, readonly string[]>>> = {
  order: [
    'folio', 'createdAt', 'state', 'deliveryDate', 'deliveredAt', 'cancelledAt', 'cancelOutcome',
    'modality', 'origin', 'quoteId', 'itemsCents', 'shippingCents', 'totalCents', 'paymentChecks117',
  ],
  quote: [
    'createdAt', 'entry', 'status', 'sentAt', 'acceptedAt', 'closedAt',
    'costCents', 'finalPriceCents', 'effectiveFactor', 'useSeasonPrices',
  ],
};

const TOMBSTONE_TEXT_RULES: Readonly<Partial<Record<EntityName, Readonly<Record<string, (value: string) => boolean>>>>> = {
  order: {
    folio: (value) => FOLIO.test(value),
    createdAt: (value) => ISO.test(value) && Number.isFinite(Date.parse(value)),
    state: (value) => ORDER_STATE_SET.has(value),
    deliveryDate: (value) => LOCAL_DATE.test(value),
    deliveredAt: (value) => ISO.test(value) && Number.isFinite(Date.parse(value)),
    cancelledAt: (value) => ISO.test(value) && Number.isFinite(Date.parse(value)),
    cancelOutcome: (value) => CANCEL_OUTCOME_SET.has(value),
    modality: (value) => DELIVERY_MODE_SET.has(value),
    origin: (value) => ORDER_ORIGIN_SET.has(value),
    quoteId: (value) => ID.test(value),
  },
  quote: {
    createdAt: (value) => ISO.test(value) && Number.isFinite(Date.parse(value)),
    entry: (value) => QUOTE_ENTRY_SET.has(value),
    status: (value) => QUOTE_STATUS_SET.has(value),
    sentAt: (value) => ISO.test(value) && Number.isFinite(Date.parse(value)),
    acceptedAt: (value) => ISO.test(value) && Number.isFinite(Date.parse(value)),
    closedAt: (value) => ISO.test(value) && Number.isFinite(Date.parse(value)),
    effectiveFactor: (value) => FACTOR.test(value),
  },
};

const TOMBSTONE_NUMBER_FIELDS: Readonly<Partial<Record<EntityName, readonly string[]>>> = {
  order: ['itemsCents', 'shippingCents', 'totalCents'],
  quote: ['costCents', 'finalPriceCents'],
};

const TOMBSTONE_BOOLEAN_FIELDS: Readonly<Partial<Record<EntityName, readonly string[]>>> = {
  quote: ['useSeasonPrices'],
};

const PAYMENT_ISSUES = new Set(['rechazado', 'duplicado', 'fecha_incorrecta']);

/**
 * Only open payment-review marks survive: enum reason, account id and instant. Resolved marks, notes, names and
 * free text are dropped; invalid shapes fail closed instead of shortening the pull.
 */
function retentionPaymentChecks118(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 8192) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const out: Record<string, { issue: string; by: string; at: string }> = {};
  for (const [paymentId, raw] of Object.entries(parsed as Record<string, unknown>)) {
    if (!ID.test(paymentId) || !raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const check = raw as Record<string, unknown>;
    if (typeof check.issue !== 'string' || !PAYMENT_ISSUES.has(check.issue)) continue;
    if (check.result !== undefined) continue;
    if (typeof check.by !== 'string' || !ID.test(check.by)) continue;
    if (typeof check.at !== 'string' || !ISO.test(check.at) || !Number.isFinite(Date.parse(check.at))) continue;
    out[paymentId] = { issue: check.issue, by: check.by, at: check.at };
    if (Object.keys(out).length >= 100) break;
  }
  if (Object.keys(out).length === 0) return null;
  const text = JSON.stringify(out);
  return text.length <= 8192 ? text : null;
}

/** Whitelisted, shape-checked projection: no lines, histories, notes, media keys, free text or contact data. */
export function retentionTombstoneSummary118(entity: EntityName, fields: Fields | null | undefined): Fields {
  const allowed = RETENTION_TOMBSTONE_FIELDS118[entity];
  if (!allowed || !fields || typeof fields !== 'object' || Array.isArray(fields)) return {};
  const out: Fields = {};
  for (const key of allowed) {
    if (!Object.hasOwn(fields, key)) continue;
    const value = fields[key];
    if (value === null || value === undefined) continue;
    if (entity === 'order' && key === 'paymentChecks117') {
      const checks = retentionPaymentChecks118(value);
      if (checks !== null) out[key] = checks;
      continue;
    }
    if (typeof value === 'string') {
      const rule = TOMBSTONE_TEXT_RULES[entity]?.[key];
      if (rule && rule(value)) out[key] = value;
    } else if (typeof value === 'number') {
      if (TOMBSTONE_NUMBER_FIELDS[entity]?.includes(key) && Number.isSafeInteger(value) && value >= 0) out[key] = value;
    } else if (typeof value === 'boolean') {
      if (TOMBSTONE_BOOLEAN_FIELDS[entity]?.includes(key)) out[key] = value;
    }
  }
  return out;
}
const AUDIT_KINDS: readonly RetentionAuditKind118[] = [
  'auto-archive', 'auto-purge', 'manual-delete', 'manual-empty', 'manual-undo', 'policy-enable', 'policy-disable',
];
const AUDIT_RESULTS: readonly RetentionAuditResult118[] = ['ok', 'partial', 'skipped', 'error'];
const ACTION_STATUSES: readonly RetentionActionStatus118[] = ['pending', 'undone', 'applied', 'partial', 'failed'];

const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;

function idText(value: unknown): string | null {
  return typeof value === 'string' && ID.test(value) ? value : null;
}

function instantText(value: unknown): string | null {
  return typeof value === 'string' && ISO.test(value) && Number.isFinite(Date.parse(value)) ? value : null;
}

function textOrNull(value: unknown, max = 256): string | null {
  return typeof value === 'string' && value.length <= max ? value : null;
}

export function isRetentionEntity118(entity: string): boolean {
  return (RETENTION_ENTITIES118 as readonly string[]).includes(entity);
}

export function isRetentionItemKind118(value: unknown): value is RetentionItemKind118 {
  return typeof value === 'string' && (RETENTION_ITEM_KINDS118 as readonly string[]).includes(value);
}

export function retentionItemKey118(item: Pick<RetentionItemRef118, 'kind' | 'id'>): string {
  return `${item.kind}:${item.id}`;
}

export function parseRetentionItemRefs118(value: unknown): RetentionItemRef118[] | null {
  let parsed: unknown = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed) || parsed.length > RETENTION_MANUAL_MAX_ITEMS118) return null;
  const out: RetentionItemRef118[] = [];
  const seen = new Set<string>();
  for (const entry of parsed) {
    const raw = asRecord(entry);
    if (!raw || !isRetentionItemKind118(raw.kind)) return null;
    const id = idText(raw.id);
    if (!id || !Number.isSafeInteger(raw.revision) || (raw.revision as number) < 1) return null;
    if (raw.markRevision !== undefined && (!Number.isSafeInteger(raw.markRevision) || (raw.markRevision as number) < 1)) return null;
    const ref: RetentionItemRef118 = {
      kind: raw.kind, id, revision: raw.revision as number,
      ...(raw.markRevision === undefined ? {} : { markRevision: raw.markRevision as number }),
    };
    const key = retentionItemKey118(ref);
    if (seen.has(key)) return null;
    seen.add(key);
    out.push(ref);
  }
  return out;
}

export function encodeRetentionItems118(items: readonly RetentionItemRef118[]): string {
  return JSON.stringify(items.map((item) => ({
    kind: item.kind, id: item.id, revision: item.revision,
    ...(item.markRevision === undefined ? {} : { markRevision: item.markRevision }),
  })));
}

export function defaultRetentionPolicy118(workshopId: string, dataEpoch = ''): RetentionPolicyData118 {
  return {
    workshopId,
    version: RETENTION_POLICY_VERSION118,
    autoArchiveDeliveredDays: RETENTION_AUTO_ARCHIVE_DAYS118,
    purgeEnabled: false,
    purgeAfterDays: RETENTION_PURGE_DAYS118,
    purgeEligibleFrom: null,
    policyEpoch: '',
    confirmedBy: null,
    confirmedAt: null,
    dataEpoch,
    lastRunAt: null,
    lastRunResult: null,
    lastRunSummary: null,
  };
}

export function parseRetentionPolicy118(fields: Fields | null | undefined, expectedWorkshopId?: string): RetentionPolicyData118 | null {
  const raw = asRecord(fields);
  if (!raw) return null;
  const workshopId = idText(raw.workshopId);
  if (!workshopId || (expectedWorkshopId !== undefined && workshopId !== expectedWorkshopId)) return null;
  if (raw.version !== RETENTION_POLICY_VERSION118) return null;
  if (raw.autoArchiveDeliveredDays !== RETENTION_AUTO_ARCHIVE_DAYS118) return null;
  if (raw.purgeAfterDays !== RETENTION_PURGE_DAYS118) return null;
  if (typeof raw.purgeEnabled !== 'boolean') return null;
  const purgeEligibleFrom = raw.purgeEligibleFrom == null ? null : instantText(raw.purgeEligibleFrom);
  if (raw.purgeEligibleFrom != null && purgeEligibleFrom === null) return null;
  const confirmedAt = raw.confirmedAt == null ? null : instantText(raw.confirmedAt);
  if (raw.confirmedAt != null && confirmedAt === null) return null;
  const policyEpoch = textOrNull(raw.policyEpoch, 64);
  const confirmedBy = raw.confirmedBy == null ? null : idText(raw.confirmedBy);
  const dataEpoch = textOrNull(raw.dataEpoch, 64) ?? '';
  const lastRunAt = raw.lastRunAt == null ? null : instantText(raw.lastRunAt);
  if (raw.lastRunAt != null && lastRunAt === null) return null;
  const lastRunResult = raw.lastRunResult == null ? null : raw.lastRunResult;
  if (lastRunResult !== null && !['ok', 'partial', 'skipped', 'error'].includes(String(lastRunResult))) return null;
  const lastRunSummary = raw.lastRunSummary == null ? null : textOrNull(raw.lastRunSummary, 2000);
  if (raw.lastRunSummary != null && lastRunSummary === null) return null;
  return {
    workshopId,
    version: RETENTION_POLICY_VERSION118,
    autoArchiveDeliveredDays: RETENTION_AUTO_ARCHIVE_DAYS118,
    purgeEnabled: raw.purgeEnabled,
    purgeAfterDays: RETENTION_PURGE_DAYS118,
    purgeEligibleFrom,
    policyEpoch: policyEpoch ?? '',
    confirmedBy,
    confirmedAt,
    dataEpoch,
    lastRunAt,
    lastRunResult: lastRunResult as RetentionPolicyData118['lastRunResult'],
    lastRunSummary,
  };
}

export function retentionPolicyFields118(policy: RetentionPolicyData118, createdBy: string, createdAt: string): Fields {
  return {
    createdBy,
    createdAt,
    workshopId: policy.workshopId,
    version: policy.version,
    autoArchiveDeliveredDays: policy.autoArchiveDeliveredDays,
    purgeEnabled: policy.purgeEnabled,
    purgeAfterDays: policy.purgeAfterDays,
    purgeEligibleFrom: policy.purgeEligibleFrom,
    policyEpoch: policy.policyEpoch,
    confirmedBy: policy.confirmedBy,
    confirmedAt: policy.confirmedAt,
    dataEpoch: policy.dataEpoch,
    lastRunAt: policy.lastRunAt,
    lastRunResult: policy.lastRunResult,
    lastRunSummary: policy.lastRunSummary,
  };
}

/** The purge is active only with a valid opt-in that belongs to the current D1 epoch (a restore invalidates it). */
export function retentionPurgeActive118(
  policy: RetentionPolicyData118 | null | undefined,
  currentEpoch: string,
): boolean {
  return Boolean(
    policy
    && policy.version === RETENTION_POLICY_VERSION118
    && policy.purgeEnabled
    && policy.purgeEligibleFrom !== null
    && policy.policyEpoch.length > 0
    && policy.confirmedBy !== null
    && policy.confirmedAt !== null
    && policy.dataEpoch === currentEpoch
    && currentEpoch.length > 0,
  );
}

export function parseRetentionAction118(
  fields: Fields | null | undefined,
  actionId: string,
  expectedWorkshopId?: string,
): RetentionActionRecord118 | null {
  if (!ID.test(actionId)) return null;
  const raw = asRecord(fields);
  if (!raw) return null;
  const workshopId = idText(raw.workshopId);
  if (!workshopId || (expectedWorkshopId !== undefined && workshopId !== expectedWorkshopId)) return null;
  if (raw.actionKind !== 'empty' && raw.actionKind !== 'delete') return null;
  if (typeof raw.status !== 'string' || !(ACTION_STATUSES as readonly string[]).includes(raw.status)) return null;
  const items = parseRetentionItemRefs118(raw.items);
  if (!items) return null;
  const undoUntil = instantText(raw.undoUntil);
  if (!undoUntil) return null;
  const appliedAt = raw.appliedAt == null ? null : instantText(raw.appliedAt);
  if (raw.appliedAt != null && !appliedAt) return null;
  const createdBy = idText(raw.createdBy);
  const createdAt = instantText(raw.createdAt);
  if (!createdBy || !createdAt) return null;
  const result = raw.result == null ? null : textOrNull(raw.result, 500);
  if (raw.result != null && result === null) return null;
  const epoch = textOrNull(raw.epoch, 64);
  if (epoch === null) return null;
  return {
    actionId,
    workshopId,
    actionKind: raw.actionKind,
    status: raw.status as RetentionActionStatus118,
    items,
    undoUntil,
    appliedAt,
    result,
    epoch,
    createdBy,
    createdAt,
    revision: typeof raw.revision === 'number' ? raw.revision : 0,
  };
}

export function retentionActionFields118(action: RetentionActionRecord118, createdBy: string, createdAt: string): Fields {
  return {
    createdBy,
    createdAt,
    workshopId: action.workshopId,
    actionKind: action.actionKind,
    status: action.status,
    items: encodeRetentionItems118(action.items),
    undoUntil: action.undoUntil,
    appliedAt: action.appliedAt,
    result: action.result,
    epoch: action.epoch,
  };
}

export function parseRetentionAudit118(fields: Fields | null | undefined, auditId: string, expectedWorkshopId?: string): RetentionAuditRecord118 | null {
  if (!ID.test(auditId)) return null;
  const raw = asRecord(fields);
  if (!raw) return null;
  const workshopId = idText(raw.workshopId);
  if (!workshopId || (expectedWorkshopId !== undefined && workshopId !== expectedWorkshopId)) return null;
  const runId = idText(raw.runId);
  if (!runId) return null;
  if (typeof raw.kind !== 'string' || !(AUDIT_KINDS as readonly string[]).includes(raw.kind)) return null;
  const actor = textOrNull(raw.actor, 128);
  const at = instantText(raw.at);
  if (actor === null || !at) return null;
  if (raw.policyEpoch != null && textOrNull(raw.policyEpoch, 64) === null) return null;
  if (raw.eligibleFrom != null && instantText(raw.eligibleFrom) === null) return null;
  if (typeof raw.result !== 'string' || !(AUDIT_RESULTS as readonly string[]).includes(raw.result)) return null;
  if (!Number.isSafeInteger(raw.count) || (raw.count as number) < 0) return null;
  if (raw.summary != null && textOrNull(raw.summary, 2000) === null) return null;
  return {
    auditId,
    workshopId,
    runId,
    kind: raw.kind as RetentionAuditKind118,
    actor,
    at,
    policyEpoch: raw.policyEpoch == null ? null : textOrNull(raw.policyEpoch, 64),
    eligibleFrom: raw.eligibleFrom == null ? null : instantText(raw.eligibleFrom),
    result: raw.result as RetentionAuditResult118,
    count: raw.count as number,
    summary: raw.summary == null ? null : textOrNull(raw.summary, 2000),
    revision: typeof raw.revision === 'number' ? raw.revision : 0,
  };
}

export function retentionAuditFields118(audit: RetentionAuditRecord118, createdBy: string, createdAt: string): Fields {
  return {
    createdBy,
    createdAt,
    workshopId: audit.workshopId,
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

/** True when a pending action already reserves this item or the action can still be undone. */
export function pendingManualActionItems118(actions: readonly RetentionActionRecord118[]): Set<string> {
  const keys = new Set<string>();
  for (const action of actions) {
    if (action.status !== 'pending') continue;
    for (const item of action.items) keys.add(retentionItemKey118(item));
  }
  return keys;
}

export function isActionUndoable118(action: RetentionActionRecord118, nowMs: number): boolean {
  if (action.status !== 'pending') return false;
  const until = Date.parse(action.undoUntil);
  return Number.isFinite(until) && nowMs <= until;
}
