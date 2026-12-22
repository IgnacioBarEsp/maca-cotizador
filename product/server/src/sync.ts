import { readBooking117 } from '../../shared/src/domain/booking-fields117';
import { readDeliveryRules } from '../../shared/src/domain/delivery';
import {
  PLATFORM_EXCEPTION_RULE_117,
  PLATFORM_ORIGIN_117,
  PLATFORM_REFERENCE_MAX_117,
  normalizePlatformReference117,
  platformDeliveryWarnings117,
  platformOrderReference117,
} from '../../shared/src/domain/platform-order117';
import { validExtrasCatalog545 } from '../../shared/src/domain/addition-catalog117';
import { agreedOrder117, matchesAgreed117 } from '../../shared/src/domain/booking117';
import { extrasCents545 } from '../../shared/src/domain/additions117';
import {
  CLUB_REDEMPTION_HOLD_REASON,
  ORDERS_CAPABILITY,
  PRESENTATIONS_HOLD_REASON,
  PROTOCOL_VERSION,
  PULL_PAGE_LIMIT,
  changesPaymentChecks117,
  changesPricing,
  changesShelf541,
  changesDates547,
  changesPage117,
  changesBin555,
  BIN_ENTITIES555,
  changesDeliveryRules,
  folioNumber,
  isProtected,
  normalizePhone,
  type CounterReversal117Operation,
  type CounterSale117Operation,
  type EntityName,
  type Fields,
  type OpResult,
  type Operation,
  type PullResponse,
  type RemoteRecord,
} from '../../shared/src/protocol/types';
import {
  COUNTER_REVERSAL_117_FIELD,
  counterReversalMarker117,
  counterReversalMarkerFields117,
  counterSaleEligibilityProblem117,
  counterSaleOrderPatch117,
  counterSaleQuoteUpdateProblem117,
  counterSaleRestoredQuoteFields117,
  counterSaleReversalProblem117,
  readCounterReversalMarker117,
  readCounterSaleMarker117,
  sameFields117,
} from '../../shared/src/domain/counter-quote117';
import {
  DISCARD_117_FIELD,
  JSON_FIELD_MAX_BYTES,
  RECORD_MAX_BYTES,
  changedImmutableField,
  changesTrackNew117,
  discard117Problem,
  encodeDiscard117,
  hasDiscard117,
  kindAllowed,
  newImpossibleInstant,
  parseDiscard117,
  readDiscard117,
  serverOnlyField,
  validateRecord,
  writesPersonalField,
  type Discard117,
} from '../../shared/src/domain/dictionary';
import { recoverSizes118Fields } from '../../shared/src/domain/sizes118';
import { readPaymentChecks117, type PaymentCheck117 } from '../../shared/src/domain/payment-review';
import { parseStockKey541, readStock541 } from '../../shared/src/domain/shelf117';
import { readPaired117, markDiscardDraft117, readOwnCurrentPairedDraft117, withdrawDiscard117 } from '../../shared/src/domain/paired-quote117';
import { checkPagePosts117, modelPageDecidesVisibility117, readModelPage117, readPagePosts117, readSettingPage117, settingPageImageKeys117 } from '../../shared/src/domain/page117';
import { explicitlyPublishedBouquets118, readPageMeta118 } from '../../shared/src/domain/sidecars118';
import { referencePhotoKeys } from './public-page';
import { transition117 } from '../../shared/src/domain/quote-details117';
import { readSentFields117, matchesDraft117 } from '../../shared/src/domain/sent-fields117';
import { answerTransition117 } from '../../shared/src/domain/answer117';
import { foldText555, isBinned555, reactivationState555, refundablePayments555, REFUND_NOTE555, UNDO_WINDOW_555_MS, type RefundPayment555 } from '../../shared/src/domain/bin555';
import {
  ORDER_ARCHIVED_FIELD118,
  ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118,
  ORDER_BINNED_FIELD117,
  ORDER_CANCELLED_FIELD118,
  ORDER_MARKS_ENTITY118,
  effectiveDeliveryKey118,
  isOrderBinned118,
  orderMarksPatchProblem118,
  parseOrderMarks118,
} from '../../shared/src/domain/order-marks118';
import { deliveriesOf, deliveryEvent, orderQuoteSnapshot, orderTransition, reversalMatches, type DeliveryMode, type OrderState, type StateChange } from '../../shared/src/domain/order';
import { deliveryEditProblem117, isDeliveryEditFields117 } from '../../shared/src/domain/delivery-edit117';
import { ACCEPTED_VERSION, FROZEN_AFTER_SEND, QUOTE_STATUSES, WRITTEN_BY_SEND, localDate, transitionAllowed, type QuoteEntry, type QuoteStatus } from '../../shared/src/domain/quote';
import { SEED_SETTINGS, SETTING_ID } from '../../shared/src/domain/seed';
import {
  QUOTE_ARCHIVED_FIELD118,
  QUOTE_BINNED_FIELD117,
  QUOTE_MARKS_ENTITY118,
  isQuoteBinned118,
  quoteMarksPatchProblem118,
} from '../../shared/src/domain/quote-marks118';
import {
  QUOTE_DISCOUNT_ENTITY118,
  quoteDiscountPartFingerprint118,
  readQuoteDiscount118,
  type QuoteDiscountBase118,
} from '../../shared/src/domain/discount-sidecar118';
import { editorPrice117 } from '../../shared/src/domain/editor-price117';
import type { Pair117, Part117 } from '../../shared/src/domain/quote-options117';
import { newOrderTrack117, TRACK_PERMISSION117, type TrackWrite117 } from '../../shared/src/domain/tracking117';
import { can, permissionFor } from '../../shared/src/domain/accounts';
import { isRetentionEntity118, retentionTombstoneSummary118 } from '../../shared/src/domain/retention118';
import { isPricingMode } from '../../shared/src/domain/workshop-pricing';
import { referenceImages } from '../../shared/src/protocol/retention';
import { currentEpoch } from './auth';
import type { QueryBudget } from './db-budget';
import {
  clientProfileExtensions117Enabled,
  clientProfileExtensionsEnabled117,
  clubHistoricalCutoff117,
  clubRedemption117Enabled,
  orderExtensions117Enabled,
  orderExtensionsEnabled117,
  presentationWriterHeld,
  quoteDraftDiscard117Enabled,
  quoteDraftDiscardEnabled117,
  type DeviceContext,
  type Env,
} from './env';
import { HttpError } from './http';
import { lastWrite, lastWriteAfterTracking, pendingImageStatements, receivedInstants } from './retention';
import { activeClientProfileGroupSql117, CLIENT_GROUP_CTE117, clientProfileGroupHistorySql117, readClubGroup, readGiftCalendar } from './club';
import { CLUB_FLORECE_WINDOW, checkRedemptionCreate, checkRedemptionUndo, clubGiftStateProblem117, normalizeRedemption117, redemptionOfGift, type ClubGroup117, type GiftOrder117 } from '../../shared/src/domain/club-redemption117';
import { giftCalendar117 } from '../../shared/src/domain/club-gift-day117';
import type { ClubRedemption } from '../../shared/src/domain/club-florece';
import { prepareTrackWrite } from './tracking';

export {
  CLUB_REDEMPTION_HOLD_REASON,
  clientProfileExtensions117Enabled,
  clientProfileExtensionsEnabled117,
  orderExtensions117Enabled,
  orderExtensionsEnabled117,
  presentationWriterHeld,
  quoteDraftDiscard117Enabled,
  quoteDraftDiscardEnabled117,
};

const ENTITIES: readonly EntityName[] = [
  'setting',
  'material',
  'model',
  'client',
  'quote',
  'quoteMarks118',
  QUOTE_DISCOUNT_ENTITY118,
  'orderMarks118',
  'order',
  'payment',
  'redemption',
  'calendarMeta118',
  'pageMeta118',
];/** A pull page holds at most this many bytes of record fields, besides PULL_PAGE_LIMIT records (10-data-model §8). */
export const PULL_PAGE_MAX_BYTES = 256 * 1024;
const UTF8 = new TextEncoder();
const MAX_QUOTE_VALID_DAYS = 60; // Range of setting.quoteValidDays in the shared dictionary.
const DAY_MS = 24 * 60 * 60 * 1000;
const isBinEntity117 = (entity: EntityName): boolean => entity === 'client' || entity === 'model' || entity === 'material';
const MAX_ATTEMPTS = 5;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
/** Internal change_log kind for a material update that writes its presentation list (#611). */
const PRESENTATIONS_LOG_KIND = 'update_presentations';
/** Exact shape of a folio a device requests: its code and a number. It also bounds the LIKE pattern (D1 allows 50 bytes). */
const FOLIO_PATTERN = /^D\d{1,9}-\d{4,9}$/;
/**
 * Most D1 statements one attempt of one operation can prepare (measured per kind in budget.test.ts).
 * The #555 refund lane is constant too: up to 60 reversals prepare three set-based writes and stay at 12.
 * An attempt starts only when this much budget is left, so a push never crosses the per-invocation limit.
 */
export const RESERVED_PER_ATTEMPT = 12;
/**
 * #624: a counter reversal prepares at least 19 statements in its plan/batch; classification, replay and
 * withCounterRelated reads add their own queries. Counter sale/reversal reserve the whole lane so a push
 * never crosses the per-invocation D1 limit, while other lanes keep RESERVED_PER_ATTEMPT.
 */
export const COUNTER_RESERVED_PER_ATTEMPT_624 = 24;
/**
 * #635: discard/restore reserves its live guard, epoch pin, replay checks and write lane so a push never crosses
 * the per-invocation D1 limit. It is a compact update over one quote record.
 */
export const QUOTE_DRAFT_DISCARD_RESERVED_PER_ATTEMPT_117 = 14;

export interface PushOutcome {
  /** One result per processed op, in order. Fewer than sent means the budget ran out or a revoked session stopped the prefix. */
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
  /** Server instants of the retention dates (#268); never sent to devices. Absent in pull pages. */
  received?: string | null;
  /** Server instant of the last write when it came after migration 0004 (#268); only rows read by readRow. */
  received_fallback?: string | null;
  /** Server instant of the last write, whatever code made it (#268); only rows read by readRow. */
  last_write?: string | null;
}

interface DeliveryEditSettingSnapshot622 {
  /** Absence is recorded explicitly: an absent setting row is not the same precondition as any existing row. */
  present: boolean;
  revision?: number;
  deletedAt?: string | null;
  fields?: string;
}

interface DeliveryEditGuard622 {
  setting: DeliveryEditSettingSnapshot622;
  /** Module permission the current session must still hold; null means any active collaborator qualifies. */
  permission: string | null;
}

/** #566: one scalar SQL check captured while planning and compared again inside the D1 batch. */
interface ClubDependencyCheck117 {
  sql: string;
  params: unknown[];
  expected: string;
}

/**
 * #566 (revisión Worker): the Club rewrite counts stamps/calendar/group state read before the batch. The snapshot
 * stores the exact scalar checks re-evaluated in the same transaction as the write, plus the live auth permission.
 */
interface ClubGuard117 {
  permission: string | null;
  checks: ClubDependencyCheck117[];
}

interface ClubGuardDraft117 {
  /** Client id used to resolve the group through `client_alias` both ways. */
  seedClientId?: string;
  /** Group decision dependencies; absent for a gift order cancelled/deleted without an active redemption decision. */
  group?: ClubGroup117;
  /** #566: the gift calendar depends on the canonical `setting/global` row. */
  setting?: boolean;
  /** Exact rows the decision read, including the current/gift row and the stored redemption. */
  rows?: readonly { entity: EntityName; id: string }[];
}

interface Plan {
  statements: D1PreparedStatement[];
  returnedRecord?: number;
  returnedRecords?: number[];
  /** Statements whose RETURNING rows go back in `related` (#566: the redemption written with its gift, and back). */
  relatedRows?: number[];
  /**
   * #622 (local, combinable with the #555 live guard): «Editar entrega» rechecks inside its D1 batch that
   * the account/device/permission still holds the current session and that the setting row read for rule
   * validation is exactly the same, including absence versus row.
   */
  deliveryEditGuard622?: DeliveryEditGuard622;
  /** #555: the batch rechecks current device/account permission; a guard abort answers forbidden if it no longer holds. */
  permissionGuard555?: PapeleraPermission555;
  /** #94: platform order creates recheck current device/account/workshop/epoch permission inside the batch. */
  platformGuard117?: PlatformOrderGuard117;
  /** #624/#636: counter sale/reversal and client-profile writes recheck current session/account/workshop/entity permission inside the batch. */
  counterGuard624?: CounterGuard624;
  /** #566: every Club redemption write rechecks its dependency snapshot and live permission in D1. */
  clubGuard117?: ClubGuard117;
  /** #560: a new tracking write batch must carry the exact request epoch and abort stale. */
  epochGuarded117?: boolean;
  /** #565 p7: the model + setting first-visibility batch rechecks the live session/account/scope/permission. */
  pageVisibilityGuard117?: CounterGuard624;
  /** #635: discard/restore batches always pin and recheck the request epoch and live quote authorization. */
  quoteDraftDiscard117?: boolean;
  /** #648: booking order create also updated the quote's clientId in the same batch. */
  bookingClientLink?: boolean;
  /** #629: unión reversible de fichas; el lote revalida que siga vigente o ausente antes de escribir. */
  clientProfileGuard117?: D1PreparedStatement;
}

interface SqlCondition117 {
  sql: string;
  params: unknown[];
}

interface PlatformOrderGuard117 {
  /** Optional: reactivation keeps its existing #555 permission guard. */
  permissionInvalid?: SqlCondition117;
  /** Kept apart from permissionInvalid so a lost epoch answers epoch_changed, not forbidden. */
  epochInvalid: SqlCondition117;
}

interface CounterGuard624 {
  /** Current session/account/workshop/order permission; a true condition aborts the #624 batch. */
  invalid: SqlCondition117;
  /** True when the device is no longer the same active session, to classify device_revoked before sin_permiso. */
  revoked: SqlCondition117;
}

interface PapeleraPermission555 {
  /** Deshacer propio also admits a collaborator while the move is still hers and inside the window. */
  allowOwnUndo: boolean;
  /** null is the client contract: an active collaborator needs no module permission for it. */
  permission: string | null;
  /** #560: ordinary permission writes (tracking) admit a collaborator with the permission, without own-undo semantics. */
  allowCollaborator?: boolean;
}

const counterSaleOf = (op: Operation): CounterSale117Operation | undefined => op.counterSale117;
const counterReversalOf = (op: Operation): CounterReversal117Operation | undefined => op.counterReversal117;

const RETRY = Symbol('retry');
/** #566: a minimal rejection that also cuts the rest of the push suffix (revoked Club session). */
interface StopAfterResult {
  result: OpResult;
  stop: true;
}
const LIVE_CLIENT_LINK = `EXISTS (SELECT 1 FROM records
  WHERE entity IN ('quote', 'order') AND deleted_at IS NULL AND json_extract(fields, '$.clientId') = ?)`;
const CLIENT_NOT_DELETED = "NOT EXISTS (SELECT 1 FROM records WHERE entity = 'client' AND id = ? AND deleted_at IS NOT NULL)";
const ACTIVE_RECORD_555 = `d.deleted_at IS NULL
  AND json_extract(d.fields, '$.binnedAt117') IS NULL AND json_extract(d.fields, '$.mergedInto') IS NULL
  AND json_extract(d.fields, '$.anonymizedAt') IS NULL AND COALESCE(json_extract(d.fields, '$.active'), 1) <> 0`;
const activeSameValue555 = (field: 'phone' | 'name') => `EXISTS (SELECT 1 FROM records AS d
  WHERE d.entity = records.entity AND d.id <> records.id AND ${ACTIVE_RECORD_555}
  AND json_extract(d.fields, '$.${field}') IN (SELECT value FROM json_each(?)))`;
const CLIENT_ACTIVE_117 = "EXISTS (SELECT 1 FROM records AS c WHERE c.entity = 'client' AND c.id = ? AND c.deleted_at IS NULL AND json_extract(c.fields, '$.anonymizedAt') IS NULL AND json_extract(c.fields, '$.mergedInto') IS NULL AND json_extract(c.fields, '$.binnedAt117') IS NULL)";

export type SeedGuard = { workshop: string; epoch: string; dependencies: { id: string; revision: number }[] };

/**
 * #560/#622: reusable opt-in D1 guard for tracking and «Editar entrega» batches. It aborts the batch unless
 * `meta.epoch` is still the exact epoch the request started on, in the same transaction as the write.
 */
export function epochGuard117(env: Pick<Env, 'DB'>, epoch: string): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO abort_guard (must_not_be_null)
     SELECT NULL WHERE NOT EXISTS (SELECT 1 FROM meta WHERE key = 'epoch' AND value = ?)`,
  ).bind(epoch);
}

/** Fresh metadata for an epoch_changed answer; also serves as the preflight and post-abort check. */
async function requireEpoch117(env: Env, expected: string): Promise<void> {
  const { epoch, restoredAtSeq } = await currentEpoch(env);
  if (epoch !== expected) throw new HttpError('epoch_changed', { epoch, restoredAtSeq });
}

/**
 * #566: real worst-case D1 statements prepared by one attempt of each Club lane, measured with `countingDb`
 * (create 20, redo 21, undo 19, gift cancel 20, gift delete 19). An armed HTTP epoch guard adds the preflight
 * `requireEpoch` and the batch epoch guard, and a failed batch also asks `requireEpoch` again in the catch:
 * +3 so a just budget never crosses the 50-statement limit. The budget is checked before planning, so an
 * insufficient request answers a prefix and executes no half write.
 */
const CLUB_ATTEMPT_STATEMENTS117 = { redeemCreate: 20, redeemRedo: 21, undo: 19, giftUpdate: 20, giftDelete: 19 } as const;

function attemptReservation117(op: Operation, hasEpoch: boolean): number {
  let club: number | null = null;
  if (op.entity === 'order' && op.kind === 'create' && op.redemption) {
    club = op.redemption.kind === 'update' ? CLUB_ATTEMPT_STATEMENTS117.redeemRedo : CLUB_ATTEMPT_STATEMENTS117.redeemCreate;
  } else if (op.entity === 'redemption' && op.kind === 'update') {
    club = CLUB_ATTEMPT_STATEMENTS117.undo;
  } else if (
    op.entity === 'order' && op.kind === 'update' && redemptionOfGift(op.entityId) !== null
    && (op.fields as Fields | null | undefined)?.state === 'cancelado'
  ) {
    club = CLUB_ATTEMPT_STATEMENTS117.giftUpdate;
  } else if (op.entity === 'order' && op.kind === 'delete' && redemptionOfGift(op.entityId) !== null) {
    club = CLUB_ATTEMPT_STATEMENTS117.giftDelete;
  }
  if (club === null) return RESERVED_PER_ATTEMPT;
  return club + (hasEpoch ? 3 : 0);
}

/** #566: only the Club redemption/gift lanes carry the dependency snapshot and live permission guard. */
function isClubGuardedOp117(op: Operation): boolean {
  return attemptReservation117(op, false) > RESERVED_PER_ATTEMPT;
}

/** #566: global change sequence used as the stable-read frame around dependency reads. */
async function readChangeSeq117(env: Env): Promise<number> {
  const row = await env.DB.prepare('SELECT COALESCE(MAX(seq), 0) AS seq FROM change_log').first<{ seq: number }>();
  return Number(row?.seq ?? 0);
}

interface AppliedOpReceipt117 {
  op_id: string;
  device_id: string;
  entity: string;
  entity_id: string;
  applied_at: string;
}

async function readAppliedOp117(env: Env, opId: string): Promise<AppliedOpReceipt117 | null> {
  return env.DB.prepare('SELECT op_id, device_id, entity, entity_id, applied_at FROM applied_ops WHERE op_id = ?')
    .bind(opId)
    .first<AppliedOpReceipt117>();
}

function recordSnapshotCheck117(entity: EntityName, id: string): { sql: string; params: unknown[] } {
  return {
    sql: `SELECT COALESCE(json_group_array(snap), '[]') FROM (
      SELECT json_array(id, revision, deleted_at, fields) AS snap
      FROM records WHERE entity = ? AND id = ? ORDER BY id
    ) AS s`,
    params: [entity, id],
  };
}

/**
 * #566: capture the exact dependency snapshot the Club decision used. The batch re-evaluates every expression in
 * the same D1 transaction: alias group (both directions), group orders, live payments, live redemptions (later
 * card), gift calendar setting row, and the exact current/gift/redemption rows. A changed snapshot aborts and the
 * operation is replanned from fresh data, never recounted from stale rows.
 */
async function captureClubGuard117(env: Env, draft: ClubGuardDraft117): Promise<ClubGuard117 | typeof RETRY> {
  const checks: { sql: string; params: unknown[] }[] = [];
  if (draft.group) {
    const clients = JSON.stringify([...new Set(draft.group.clientIds)].sort());
    const orderIds = JSON.stringify(draft.group.orders.map((order) => order.id));
    checks.push(
      {
        sql: `${CLIENT_GROUP_CTE117},
            current_group(id) AS (SELECT DISTINCT id FROM grp)
            SELECT CASE WHEN
              NOT EXISTS (
                SELECT 1 FROM current_group g
                WHERE g.id NOT IN (SELECT value FROM json_each(?))
              )
              AND NOT EXISTS (
                SELECT 1 FROM json_each(?) e
                WHERE NOT EXISTS (SELECT 1 FROM current_group g WHERE g.id = e.value)
              )
            THEN 'ok' ELSE 'changed' END`,
        params: [draft.seedClientId ?? '', clients, clients],
      },
      {
        sql: `SELECT COALESCE(json_group_array(snap), '[]') FROM (
          SELECT json_array(id, revision, deleted_at, fields) AS snap
          FROM records
          WHERE entity = 'order' AND json_extract(fields, '$.clientId') IN (SELECT value FROM json_each(?))
          ORDER BY id
        ) AS s`,
        params: [clients],
      },
      {
        sql: `SELECT COALESCE(json_group_array(snap), '[]') FROM (
          SELECT json_array(id, revision, deleted_at, fields) AS snap
          FROM records
          WHERE entity = 'payment' AND deleted_at IS NULL
            AND json_extract(fields, '$.orderId') IN (SELECT value FROM json_each(?))
          ORDER BY id
        ) AS s`,
        params: [orderIds],
      },
      {
        sql: `SELECT COALESCE(json_group_array(snap), '[]') FROM (
          SELECT json_array(id, revision, deleted_at, fields) AS snap
          FROM records
          WHERE entity = 'redemption' AND deleted_at IS NULL
            AND json_extract(fields, '$.clientId') IN (SELECT value FROM json_each(?))
          ORDER BY id
        ) AS s`,
        params: [clients],
      },
      {
        sql: `SELECT COALESCE(json_group_array(snap), '[]') FROM (
          SELECT json_array(r.id, r.revision, r.deleted_at, r.fields) AS snap
          FROM records AS r
          WHERE r.entity = 'reserved' AND r.deleted_at IS NULL
            AND json_extract(r.fields, '$.kind') = 'client-profile-group'
            AND (
              json_extract(r.fields, '$.active') = 1
              OR EXISTS (
                SELECT 1 FROM json_each(json_extract(r.fields, '$.memberIds')) AS member
                WHERE member.value IN (SELECT value FROM json_each(?))
              )
            )
          ORDER BY r.id
        ) AS s`,
        params: [clients],
      },
    );
  }
  if (draft.setting) checks.push(recordSnapshotCheck117('setting', SETTING_ID));
  for (const row of draft.rows ?? []) checks.push(recordSnapshotCheck117(row.entity, row.id));
  const select = checks.map((_, index) => `(${checks[index]!.sql}) AS c${index}`).join(', ');
  const row = await env.DB.prepare(`SELECT ${select}`)
    .bind(...checks.flatMap((check) => check.params))
    .first<Record<string, unknown>>();
  if (!row) return RETRY;
  const expected = checks.map((_, index) => String(row[`c${index}`] ?? ''));
  // The alias graph must still resolve to exactly the group the plan used; otherwise replan from fresh aliases.
  if (draft.group && expected[0] !== 'ok') return RETRY;
  return {
    permission: permissionFor('redemption'),
    checks: checks.map((check, index) => ({ ...check, expected: expected[index]! })),
  };
}

/** #566: one D1 abort guard for the snapshot, the global sequence frame and the live session/permission check. */
function clubGuardStatement117(env: Env, device: DeviceContext, guard: ClubGuard117, sequence: number): D1PreparedStatement {
  const session = sessionInvalid622(env, device, guard.permission);
  const conditions: string[] = ['(SELECT COALESCE(MAX(seq), 0) FROM change_log) <> ?'];
  const params: unknown[] = [sequence];
  conditions.push(`(${session.sql})`);
  params.push(...session.params);
  for (const check of guard.checks) {
    conditions.push(`(${check.sql}) <> ?`);
    params.push(...check.params, check.expected);
  }
  return env.DB.prepare(`INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE ${conditions.join(' OR ')}`).bind(...params);
}

/**
 * #566: canonical ids stored in the durable receipt, limited to the temporary keys this operation used. The ids are
 * derived from the same-device receipt (and its deterministic gift/redemption relation), so replay still reconciles
 * the phone's temporary key after the record changed or lost the original `lastOpId`.
 */
function canonicalIdentity117(op: Operation, receipt: AppliedOpReceipt117): { entity: EntityName; id: string }[] | undefined {
  if (receipt.entity !== op.entity || !ID_PATTERN.test(receipt.entity_id)) return undefined;
  const identities: { entity: EntityName; id: string }[] = [];
  const addWhenDifferent = (entity: EntityName, id: string, temporaryId: string | undefined) => {
    if (temporaryId !== undefined && temporaryId !== id && ID_PATTERN.test(id)) identities.push({ entity, id });
  };
  const temporaryRedemption = op.redemption?.id ?? (op.entity === 'redemption' ? op.entityId : undefined);
  if (receipt.entity === 'order') {
    const temporaryOrder = op.entity === 'order' ? op.entityId : op.giftCancel?.orderId;
    addWhenDifferent('order', receipt.entity_id, temporaryOrder);
    const canonicalRedemption = redemptionOfGift(receipt.entity_id);
    if (canonicalRedemption !== null) addWhenDifferent('redemption', canonicalRedemption, temporaryRedemption);
  } else if (receipt.entity === 'redemption') {
    addWhenDifferent('redemption', receipt.entity_id, temporaryRedemption);
  }
  return identities.length ? identities : undefined;
}

/**
 * #566: replay of a Club write uses the durable `applied_ops` receipt (canonical gift/redemption of the first ACK),
 * never a fresh alias normalization. Other entity replays keep their previous answer untouched. A canonical identity
 * only reconciles temporary keys; current record state still travels only when the first operation is still the
 * record's `lastOpId`, so replay never re-injects stale `related` data.
 */
async function duplicateResult117(
  env: Env,
  device: DeviceContext,
  op: Operation,
  receipt: AppliedOpReceipt117,
): Promise<OpResult | StopAfterResult> {
  const clubReplay = op.redemption !== undefined || op.entity === 'redemption' || op.giftCancel !== undefined
    || redemptionOfGift(receipt.entity_id) !== null;
  if (!clubReplay) {
    const row = await readRow(env, op.entity, op.entityId);
    if (op.entity === 'client' && op.kind === 'delete' && row?.deleted_at && row.last_op_id === op.opId) {
      await recordClientErasure(env, op, row.deleted_at, true);
    }
    const record = row ? toRemote(row) : null;
    let related: RemoteRecord[] | undefined;
    if (op.reactivateRefund117) {
      const { results } = await env.DB.prepare(
        `SELECT * FROM records
         WHERE entity = 'payment' AND last_op_id = ? AND deleted_at IS NULL
           AND json_extract(fields, '$.orderId') = ?
         ORDER BY seq`,
      ).bind(op.opId, op.entityId).all<RecordRow>();
      related = results.map(toRemote);
    } else {
      const relatedRecords: RemoteRecord[] = [];
      const addRelated = (entry: RemoteRecord | null): void => {
        if (!entry || entry.lastOpId !== op.opId
          || relatedRecords.some((existing) => existing.entity === entry.entity && existing.id === entry.id)) return;
        relatedRecords.push(entry);
      };
      if (op.initialPayment) addRelated(await readRecord(env, 'payment', op.initialPayment.id));
      if (op.redemption) addRelated(await readRecord(env, 'redemption', op.redemption.id));
      const counterSale = counterSaleOf(op);
      if (counterSale) addRelated(await readRecord(env, 'quote', String(op.fields.quoteId)));
      if (op.bookingClient117) addRelated(await readRecord(env, 'quote', String(op.fields.quoteId)));
      if (op.orderCancel118) addRelated(await readRecord(env, ORDER_MARKS_ENTITY118, op.entityId));
      if (quoteDiscountCompanion118(op)) addRelated(await readRecord(env, QUOTE_DISCOUNT_ENTITY118, op.entityId));
      const counterReversal = counterReversalOf(op);
      if (counterReversal) {
        addRelated(await readRecord(env, 'payment', counterReversal.payment.id));
        addRelated(await readRecord(env, 'quote', counterReversal.quote.id));
      }
      if (op.pageVisibility117) {
        addRelated(await readRecord(env, 'setting', op.pageVisibility117.settingId));
        if (op.pageVisibility117.pageMeta) addRelated(await readRecord(env, 'pageMeta118', 'global'));
      }
      related = relatedRecords.length ? relatedRecords : undefined;
    }
    return { opId: op.opId, status: 'duplicate', record, ...(related?.length && { related }) };
  }
  // #566: recheck the live session/permission before replaying any stored Club data. A revoked session gets the
  // minimal forbidden rejection (no record, related or canonical identity) and cuts the push suffix; a still-active
  // collaborator without the right gets sin_permiso.
  const session = await currentClubSessionState117(env, device, permissionFor(op.entity));
  if (session === 'forbidden') return { result: invalid(op, 'forbidden', null), stop: true };
  if (session === 'sin_permiso') return invalid(op, 'sin_permiso', null);
  // Club replay: the stored receipt names the canonical gift order (or redemption for an undo). Never resolve the
  // current alias graph here: when an alias changes later, the first ACK ids and rows still answer the replay.
  const canonical = canonicalIdentity117(op, receipt);
  const row = await readRow(env, receipt.entity as EntityName, receipt.entity_id);
  const record = row ? toRemote(row) : null;
  const related: RemoteRecord[] = [];
  if (op.initialPayment) {
    const payment = await readRecord(env, 'payment', op.initialPayment.id);
    if (payment?.lastOpId === op.opId) related.push(payment);
  }
  if (op.redemption !== undefined) {
    const canonicalRedemptionId = redemptionOfGift(receipt.entity_id) ?? op.redemption.id;
    const redemption = await readRecord(env, 'redemption', canonicalRedemptionId);
    if (redemption?.lastOpId === op.opId) related.push(redemption);
  } else if (op.entity === 'redemption') {
    if (row && !row.deleted_at) {
      const fields = parseFields(row);
      if (typeof fields.giftOrderId === 'string') {
        const gift = await readRecord(env, 'order', fields.giftOrderId);
        if (gift?.lastOpId === op.opId) related.push(gift);
      }
    }
  } else {
    const canonicalRedemptionId = redemptionOfGift(receipt.entity_id);
    if (canonicalRedemptionId !== null) {
      const redemption = await readRecord(env, 'redemption', canonicalRedemptionId);
      if (redemption?.lastOpId === op.opId) related.push(redemption);
    }
  }
  return {
    opId: op.opId,
    status: 'duplicate',
    record,
    ...(related.length && { related }),
    ...(canonical?.length && { canonical }),
  };
}

/** #615: the material presentation list is held; legacy material edits without it stay allowed. */
export function writesPresentationList(fields: Fields, before?: Fields | null): boolean {
  if (!Object.hasOwn(fields, 'presentations')) return false;
  return (fields.presentations ?? null) !== (before?.presentations ?? null);
}

function presentationStockRows117(raw: unknown): [number, string, number][] | null {
  const stock = readStock541(raw);
  if (stock === null) return null;
  return stock.counts.filter(([, key]) => parseStockKey541(key)?.presentationId !== null);
}

/** Exact comparison of the new 3-part stock rows; legacy 2-part rows are out of this comparison. */
export function samePresentationStockRows117(beforeRaw: unknown, afterRaw: unknown): boolean {
  const before = presentationStockRows117(beforeRaw);
  const after = presentationStockRows117(afterRaw);
  return before !== null && after !== null && JSON.stringify(before) === JSON.stringify(after);
}

function changesPresentationStock117(beforeRaw: unknown, afterRaw: unknown): boolean {
  const before = presentationStockRows117(beforeRaw);
  const after = presentationStockRows117(afterRaw);
  // Invalid stock is left to the dictionary so it keeps reporting its own bad_fields reason.
  if (before === null || after === null) return false;
  // An absent shelf is the empty stock list: the first write may add legacy rows, never presentation rows.
  return JSON.stringify(before) !== JSON.stringify(after);
}

function heldSettingShelf117(env: Env, op: Operation, before: Fields | null): boolean {
  if (!presentationWriterHeld(env) || op.entity !== 'setting' || !Object.hasOwn(op.fields, 'shelf117')) return false;
  return changesPresentationStock117(before?.shelf117, op.fields.shelf117);
}

/**
 * #615: while the reader phase holds the presentation writers, reject material list writes/deletes and
 * presentation stock rows. Legacy material and stock edits stay allowed, as does an ordinary patch that
 * carries the saved list unchanged.
 */
export function heldPresentationWrite(env: Env, op: Operation, before?: Fields | null): boolean {
  if (!presentationWriterHeld(env)) return false;
  if (op.entity === 'material') {
    if (op.kind === 'create' && writesPresentationList(op.fields)) return true;
    if (op.kind === 'update' && writesPresentationList(op.fields, before)) return true;
    if (op.kind === 'delete' && before != null && before.presentations != null) return true;
  }
  return heldSettingShelf117(env, op, before ?? null);
}

/** #555 deployment barrier: separate reason while the presentation hold pauses the Papelera writers. */
export const PAPELERA_HOLD_REASON = 'papelera_en_pausa';
/** #609: a merged source material is only changed by applying or reverting its merge receipt. */
export const MERGED_MATERIAL_REASON_117 = 'unido_recibo';
/** #624: new counter sale/reversal routes stay off until the Worker flag is exactly `true`. */
export const ORDER_EXTENSIONS_DISABLED_REASON117 = 'order_extensions_disabled';
/** #565 p7: page editor writes stay off until PAGE_EDITOR117_ENABLED is exactly `true`. */
export const PAGE_EDITOR117_DISABLED_REASON117 = 'page_editor_disabled';
/** #565 p7: the first explicit bouquet visibility decision must carry its typed setting companion. */
export const PAGE_VISIBILITY_COMPANION_REQUIRED117 = 'page_visibility_requires_companion';
/** #636: client-profile extension writes stay paused until the Worker flag is exactly `true`. */
export const CLIENT_PROFILE_EXTENSIONS_DISABLED_REASON117 = 'client_profile_extensions_disabled';
const CLIENT_PROFILE_FIELDS117 = ['portrait117', 'instagramHandle117'] as const;
/** #635: new discard/restore routes stay off until QUOTE_DRAFT_DISCARD117_ENABLED is exactly `true`. */
export const QUOTE_DRAFT_DISCARD_DISABLED_REASON117 = 'quote_draft_discard_disabled';

function touchesQuoteDraftDiscard117(op: Operation): boolean {
  if (op.entity !== 'quote') return false;
  const hasField = typeof op.fields === 'object' && op.fields !== null
    && Object.prototype.hasOwnProperty.call(op.fields, DISCARD_117_FIELD);
  return hasField || op.discardId !== undefined;
}

function isQuoteDraftDiscard117(op: Operation): boolean {
  return op.entity === 'quote' && op.kind === 'update' && touchesQuoteDraftDiscard117(op);
}

function isOrderExtension117(op: Operation): boolean {
  return op.counterSale117 !== undefined || op.counterReversal117 !== undefined;
}

/** #636: any explicit portrait or Instagram handle in a client create/update enters the extension lane, even unchanged. */
function touchesClientProfile117(op: Operation): boolean {
  if (op.entity !== 'client' || (op.kind !== 'create' && op.kind !== 'update')) return false;
  return CLIENT_PROFILE_FIELDS117.some((field) => Object.hasOwn(op.fields, field));
}

/** #624/#635: extension lanes reserve their measured lane; every other op keeps the generic reservation. */
function perAttemptReservation(op: Operation): number {
  if (isQuoteDraftDiscard117(op)) return QUOTE_DRAFT_DISCARD_RESERVED_PER_ATTEMPT_117;
  return isOrderExtension117(op) || op.pageVisibility117 !== undefined || op.bookingClient117 !== undefined ? COUNTER_RESERVED_PER_ATTEMPT_624 : RESERVED_PER_ATTEMPT;
}

/**
 * #609: ordinary sync writes never mutate a material that carries a current `mergedInto117` marker, not even
 * for an administrator: recovering it from the bin, editing it or deleting it stay reserved to the receipt endpoint.
 */
function mergedMaterialWrite117(op: Operation, before?: Fields | null): boolean {
  if (op.entity !== 'material' || (op.kind !== 'update' && op.kind !== 'delete')) return false;
  const target = before?.mergedInto117;
  return typeof target === 'string' && target.length > 0;
}

/**
 * #555: while the presentation hold is active, refuse only the bin field writes (`binnedAt117`/`binBatch117`) and
 * reactivating a cancelled order. Readers, ordinary cancellation, other order transitions and unrelated ops stay free.
 */
export function heldPapeleraWrite117(env: Env, op: Operation, before?: Fields | null): boolean {
  if (!presentationWriterHeld(env)) return false;
  if (
    (op.kind === 'create' || op.kind === 'update') && isBinEntity117(op.entity)
    && (Object.hasOwn(op.fields, 'binnedAt117') || Object.hasOwn(op.fields, 'binBatch117'))
  ) return true;
  if (op.entity !== 'order' || op.kind !== 'update' || before?.state !== 'cancelado') return false;
  return op.reactivateRefund117 !== undefined || (typeof op.fields.state === 'string' && op.fields.state !== 'cancelado');
}

/**
 * #560/#628: while the explicit order-extensions flag is off (the default), refuse the new-order tracking
 * switch and order tracking changes. Existing tracking, ordinary sales and its public read stay untouched;
 * a new order with tracking metadata discards only it. HOLD_MATERIAL_PRESENTATIONS117 is not involved.
 */
export function heldTrackWrite117(env: Env, op: Operation, before?: Fields | null): boolean {
  if (orderExtensions117Enabled(env)) return false;
  if (
    op.entity === 'setting' && (op.kind === 'create' || op.kind === 'update')
    && Object.hasOwn(op.fields, 'trackNew117')
  ) return true;
  if (op.entity !== 'order' || op.kind !== 'update') return false;
  return (['track117', 'trackCode117', 'trackSince117'] as const).some((key) =>
    Object.hasOwn(op.fields, key) && (op.fields[key] ?? null) !== (before?.[key] ?? null));
}

/**
 * #565 p7: every candidate page-editor write (page117, pagePosts117 and the first-visibility companion) stays off
 * unless PAGE_EDITOR117_ENABLED is exactly `true`; no p6 compatibility path or alias enables it. Replays of already
 * applied ops are answered before this check.
 */
export function heldPageEditorWrite117(env: Env, op: Operation): boolean {
  if (env.PAGE_EDITOR117_ENABLED === 'true') return false;
  return changesPage117(op.entity, op.fields) || op.entity === 'pageMeta118' || op.pageVisibility117 !== undefined;
}
/** #566 (D-063 p7): identifiers of a Club write: redemption create/update, its gift create/cancel/delete/edit. */
export function isClubWrite117(op: Operation): boolean {
  return op.entity === 'redemption'
    || op.redemption !== undefined
    || op.giftCancel !== undefined
    || (op.entity === 'order' && redemptionOfGift(op.entityId) !== null);
}

/**
 * #566 (D-063 p7): while CLUB_REDEMPTION117_ENABLED is not the literal "true" (and outside DIAGNOSTICS fixtures),
 * hold new Club writes before planning. Reads, existing rows and already-applied receipt replays stay untouched.
 */
export function heldClubWrite117(env: Env, op: Operation): boolean {
  return !clubRedemption117Enabled(env) && isClubWrite117(op);
}

type QuoteDraftDiscardRequest117 =
  | { action: 'discard'; marker: Discard117 }
  | { action: 'restore'; discardId: string }
  | { error: string };

/**
 * #635: reads an exclusive `discard117` patch. A marker string discards an unmarked own paired draft; null restores
 * the mark named by `op.discardId`. Any other field in the patch is refused so record data stays intact.
 */
function quoteDraftDiscardRequest117(op: Operation): QuoteDraftDiscardRequest117 | null {
  if (op.entity !== 'quote' || op.kind !== 'update') return null;
  const hasField = Object.prototype.hasOwnProperty.call(op.fields, DISCARD_117_FIELD);
  if (!hasField) return op.discardId !== undefined ? { error: 'bad_conversion' } : null;
  if (Object.keys(op.fields).length !== 1) return { error: 'bad_fields:discard117:solo' };
  if (op.discardId !== undefined && (typeof op.discardId !== 'string' || !ID_PATTERN.test(op.discardId))) {
    return { error: 'bad_fields:discard117:discardId' };
  }
  const value = op.fields[DISCARD_117_FIELD];
  if (value === null) {
    if (typeof op.discardId !== 'string') return { error: 'bad_fields:discard117:discardId' };
    return { action: 'restore', discardId: op.discardId };
  }
  if (typeof value !== 'string') return { error: 'bad_fields:discard117:json' };
  const problem = discard117Problem(value);
  if (problem) return { error: `bad_fields:discard117:${problem}` };
  const marker = parseDiscard117(value);
  if (marker === null) return { error: 'bad_fields:discard117:json' };
  const canonical = encodeDiscard117({ discardId: marker.discardId, discardedAt: marker.discardedAt });
  if (canonical !== value) return { error: 'bad_fields:discard117:json' };
  if (op.discardId !== undefined && op.discardId !== marker.discardId) {
    return { error: 'bad_fields:discard117:discardId' };
  }
  return { action: 'discard', marker };
}

function isExclusiveDiscardRestore117(op: Operation): boolean {
  return Object.keys(op.fields).length === 1 && Object.hasOwn(op.fields, DISCARD_117_FIELD)
    && op.fields[DISCARD_117_FIELD] === null;
}

export async function push(
  env: Env,
  device: DeviceContext,
  ops: Operation[],
  budget: QueryBudget,
  now = Date.now(),
  seed?: SeedGuard,
  requestEpoch?: string,
): Promise<PushOutcome> {
  const outcome: PushOutcome = { results: [], retries: 0 };
  // Ops are applied one by one in the order the device captured them, while the D1 budget lasts.
  for (const op of ops) {
    const applied = await applyOperation(env, device, op, new Date(now).toISOString(), budget, outcome, seed, requestEpoch);
    if (!applied) break;
    if ('result' in applied) {
      outcome.results.push(applied.result);
      if (applied.stop) break;
      continue;
    }
    outcome.results.push(applied);
    // #624: a revoked session stops the prefix: the suffix is neither applied nor read.
    if (applied.status === 'invalid' && applied.reason === 'device_revoked') break;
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
export async function pullBody(env: Env, device: DeviceContext, cursor: number, epoch: string, pricingReceipts: string[] = []): Promise<string> {
  const { results } = await env.DB.prepare(
    `SELECT entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields
     FROM records WHERE seq > ? AND entity NOT IN ('reserved', 'retentionPolicy118', 'retentionAction118', 'retentionAudit118')
     ORDER BY seq LIMIT ?`,
  )
    .bind(cursor, PULL_PAGE_LIMIT + 1)
    .all<RecordRow>();
  const page: { row: RecordRow; fieldsJson: string }[] = [];
  let bytes = 0;
  for (const row of results.slice(0, PULL_PAGE_LIMIT)) {
    // A deleted row serializes the same minimal non-personal tombstone projection sent to clients.
    const fieldsJson = row.deleted_at
      ? JSON.stringify(retentionTombstoneSummary118(row.entity, parseFields(row)))
      : row.fields;
    // UTF-8 bytes, not characters: accents and emoji take two to four bytes each.
    const size = UTF8.encode(fieldsJson).length;
    if (page.length > 0 && bytes + size > PULL_PAGE_MAX_BYTES) break;
    page.push({ row, fieldsJson });
    bytes += size;
  }
  const deviceRow = await env.DB.prepare('SELECT folio_high FROM devices WHERE id = ?').bind(device.id).first<{ folio_high: number }>();
  const records = page.map(({ row, fieldsJson }) => {
    const head = JSON.stringify({
      entity: row.entity,
      id: row.id,
      revision: row.revision,
      lastOpId: row.last_op_id,
      updatedBy: row.updated_by,
      seq: row.seq,
      deleted: row.deleted_at !== null,
    });
    return `${head.slice(0, -1)},"fields":${fieldsJson}}`;
  });
  const received = pricingReceipts.length ? await env.DB.prepare(
    `SELECT op_id FROM applied_ops WHERE device_id = ? AND entity = 'setting' AND entity_id = ? AND op_id IN (${pricingReceipts.map(() => '?').join(',')})`,
  ).bind(device.id, SETTING_ID, ...pricingReceipts).all<{ op_id: string }>() : null;
  const tail = JSON.stringify({
    ...(received && { acknowledgedPricingOps: received.results.map(({ op_id }) => op_id) }),
    capabilities: [ORDERS_CAPABILITY],
    nextCursor: page.at(-1)?.row.seq ?? cursor,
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
  seed?: SeedGuard,
  requestEpoch?: string,
): Promise<OpResult | StopAfterResult | null> {
  const rawOp = op;
  const clubOp = isClubGuardedOp117(rawOp);
  const reservation = Math.max(perAttemptReservation(rawOp), attemptReservation117(rawOp, requestEpoch !== undefined));
  if (!budget.canSpend(reservation)) return null;
  const problem = validate(rawOp, device);
  if (!problem) {
    const digest = rawOp.fields.seedDigest;
    const hasSeedDigest = Object.prototype.hasOwnProperty.call(rawOp.fields, 'seedDigest');
    if (!seed && hasSeedDigest) return { opId: rawOp.opId, status: 'invalid', record: null, reason: 'reserved_seed' };
    if (
      seed &&
      (device.role !== 'admin' ||
        rawOp.deviceId !== device.id ||
        rawOp.kind !== 'create' ||
        (rawOp.entity !== 'material' && rawOp.entity !== 'model') ||
        seed.epoch.length === 0 ||
        typeof digest !== 'string' ||
        digest.length === 0 ||
        env.isolatedWorkshop?.id !== seed.workshop)
    ) return { opId: rawOp.opId, status: 'invalid', record: null, reason: 'reserved_seed' };
  }
  if (problem) {
    // The rejection carries the current server state, so the device can restore its view (review A11).
    const readable = ENTITIES.includes(rawOp.entity) && typeof rawOp.entityId === 'string' && ID_PATTERN.test(rawOp.entityId);
    return withCounterRelated117(env, rawOp, { opId: rawOp.opId, status: 'invalid', record: readable ? await readRecord(env, rawOp.entity, rawOp.entityId) : null, reason: problem });
  }
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    if (attempt > 0 && !budget.canSpend(reservation)) return null;
    // #566: the idempotency receipt is answered before any group normalization, so a later alias change never
    // rewrites the canonical ids of the first ACK. Other replays keep their previous path in `duplicateResult117`.
    const receipt = await readAppliedOp117(env, rawOp.opId);
    if (receipt) {
      // The receipt belongs to one device scope. Never answer another device's opId with its records or identity.
      if (receipt.device_id !== device.id) return { opId: rawOp.opId, status: 'invalid', record: null, reason: 'device_mismatch' };
      return duplicateResult117(env, device, rawOp, receipt);
    }
    // #566 (D-063 p7): holds new Club writes without applying or ACK-ing them; the valid replay of a previous receipt
    // was answered above and reads/pull continue untouched.
    if (heldClubWrite117(env, rawOp)) {
      const heldCurrent = await readRow(env, rawOp.entity, rawOp.entityId);
      return invalid(rawOp, CLUB_REDEMPTION_HOLD_REASON, heldCurrent);
    }
    let op = rawOp;
    let preloadedGroup: ClubGroup117 | undefined;
    let preloadedSeed: string | undefined;
    let clubSeqBefore: number | undefined;
    if (clubOp) clubSeqBefore = await readChangeSeq117(env);
    // #566 M1(a): a gift with its redemption may arrive from a merged-away card. Normalize the titular and both ids to
    // the group's canonical holder before reading or validating, so the stored records always use the canonical ids.
    if (op.entity === 'order' && op.kind === 'create' && op.redemption) {
      const normalized = await normalizeOrderRedemptionOp(env, op);
      op = normalized.op;
      preloadedGroup = normalized.group;
      preloadedSeed = normalized.seedClientId;
    }
    let current: RecordRow | null;
    if (op.initialPayment) {
      const { results } = await env.DB.prepare(
        "SELECT * FROM records WHERE (entity = 'order' AND id = ?) OR (entity = 'payment' AND id = ?)",
      ).bind(op.entityId, op.initialPayment.id).all<RecordRow>();
      current = results.find(({ entity }) => entity === 'order') ?? null;
      const existingPayment = results.find(({ entity }) => entity === 'payment') ?? null;
      if (existingPayment) return { ...invalid(op, 'payment_id_in_use', current), related: [toRemote(existingPayment)] };
    } else {
      current = await readRow(env, op.entity, op.entityId);
    }
    // #624: the deployment flag gates only new extension writes; replays above and native storeSale stay available.
    if (isOrderExtension117(op) && !orderExtensions117Enabled(env)) {
      return withCounterRelated117(env, op, invalid(op, ORDER_EXTENSIONS_DISABLED_REASON117, current));
    }
    const beforeHold = current ? parseFields(current) : null;
    // #636: a missing profile capability pauses only new portrait/Instagram writes; ordinary client writes stay untouched.
    if (touchesClientProfile117(op) && !clientProfileExtensions117Enabled(env)) {
      return invalid(op, CLIENT_PROFILE_EXTENSIONS_DISABLED_REASON117, current);
    }
    // #635: a marked draft is inert for old clients; only an exclusive restore patch may touch it.
    if (
      op.entity === 'quote' && op.kind === 'update' && beforeHold && hasDiscard117(beforeHold)
      && !isExclusiveDiscardRestore117(op)
    ) return invalid(op, 'bad_fields:discard117:estado', current);
    // #635: new discard/restore writes stay off unless the flag is the exact literal "true"; replays stay available.
    if (touchesQuoteDraftDiscard117(op) && !quoteDraftDiscard117Enabled(env)) {
      return withCounterRelated117(env, op, invalid(op, QUOTE_DRAFT_DISCARD_DISABLED_REASON117, current));
    }
    // #622/#628: an already-applied op was answered above (idempotent replay); refuse only the new editDelivery
    // contract unless the exact release flag enables it. A simple legacy patch stays an ordinary order update,
    // and an anonymized record keeps precedence over the feature gate.
    if (
      op.entity === 'order' && op.kind === 'update' && isDeliveryEditFields117(op.fields)
      && !orderExtensions117Enabled(env)
      && !(beforeHold?.anonymizedAt && writesPersonalField('order', op.fields))
    ) return invalid(op, 'order_extensions_disabled', current);
    // #615: an already-applied op above is still replayed as duplicate; only new writes are held before planning.
    if (mergedMaterialWrite117(op, beforeHold)) return invalid(op, MERGED_MATERIAL_REASON_117, current);
    if (heldPresentationWrite(env, op, beforeHold)) return invalid(op, PRESENTATIONS_HOLD_REASON, current);
    // #555: the deployment barrier reuses the same hold marker for the Papelera writers only.
    if (heldPapeleraWrite117(env, op, beforeHold)) return invalid(op, PAPELERA_HOLD_REASON, current);
    // #560/#628: the explicit order-extensions flag freezes new tracking writes without touching existing reads.
    if (heldTrackWrite117(env, op, beforeHold)) return invalid(op, PRESENTATIONS_HOLD_REASON, current);
    // #565 p7: Mi página stays off unless PAGE_EDITOR117_ENABLED is exactly `true`; queues and replays stay intact.
    if (heldPageEditorWrite117(env, op)) {
      return withCounterRelated117(env, op, invalid(op, PAGE_EDITOR117_DISABLED_REASON117, current));
    }
    const plan = await planOperation(env, device, op, current, nowIso, requestEpoch, preloadedGroup, preloadedSeed);
    if (plan === RETRY) {
      outcome.retries += 1;
      continue;
    }
    // #566: a stable snapshot read is not used if anything changed while its dependencies were being read.
    if (clubSeqBefore !== undefined) {
      const clubSeqAfter = await readChangeSeq117(env);
      if (clubSeqAfter !== clubSeqBefore) {
        outcome.retries += 1;
        continue;
      }
    }
    if (!('statements' in plan)) return withCounterRelated117(env, op, plan);
    const checksEpoch = requestEpoch !== undefined && isOrderExtension117(op);
    const guardedEpoch = plan.epochGuarded117 ? requestEpoch : undefined;
    if (guardedEpoch !== undefined) await requireEpoch117(env, guardedEpoch);
    // #635: pin the epoch even when a direct lab push omits requestEpoch; the batch guard rechecks it atomically.
    const discardEpoch = plan.quoteDraftDiscard117
      ? (requestEpoch ?? (await currentEpoch(env)).epoch)
      : undefined;
    if (discardEpoch !== undefined) await requireEpoch117(env, discardEpoch);
    const epochForBatch = discardEpoch ?? guardedEpoch ?? (checksEpoch ? requestEpoch : undefined)
      ?? (plan.deliveryEditGuard622 || plan.pageVisibilityGuard117 ? requestEpoch : undefined);
    let extraRelated: RemoteRecord[] = [];
    try {
      // One batch per op: it runs as a single transaction, so any failed statement undoes all of them.
      const guards: D1PreparedStatement[] = [];
      if (seed) guards.push(
        env.DB.prepare(`
          INSERT INTO abort_guard (must_not_be_null)
          SELECT NULL
          WHERE NOT EXISTS (
            SELECT 1
            FROM devices d
            JOIN accounts a ON a.uid=d.uid
            JOIN allowlist l ON l.uid=d.uid
            WHERE d.id=? AND d.uid=? AND d.revoked_at IS NULL AND a.status='activa' AND a.removed_at IS NULL AND a.role='admin'
          )
          OR NOT EXISTS (SELECT 1 FROM meta WHERE key='epoch' AND value=?)
          OR NOT EXISTS (SELECT 1 FROM meta WHERE key='workshop_id' AND value=?)
          OR EXISTS (
            SELECT 1
            FROM json_each(?) dep
            WHERE NOT EXISTS (
              SELECT 1
              FROM records r
              WHERE r.entity='material'
                AND r.id=json_extract(dep.value,'$.id')
                AND r.revision=json_extract(dep.value,'$.revision')
                AND r.deleted_at IS NULL
            )
          )
        `).bind(
          device.id,
          device.uid,
          seed.epoch,
          seed.workshop,
          JSON.stringify(seed.dependencies),
        ),
      );
      // #560/#622/#624: one shared epoch guard covers tracking, «Editar entrega» and sale/reversal batches.
      // #624: sale/reversal fold the live session/account/workshop/permission guard into that same statement,
      // keeping both guards inside the per-attempt D1 budget instead of adding another batch statement.
      if (plan.counterGuard624) {
        guards.push(counterBatchGuard624(env, plan.counterGuard624, epochForBatch));
      } else if (plan.pageVisibilityGuard117) {
        guards.push(counterBatchGuard624(env, plan.pageVisibilityGuard117, epochForBatch));
      } else if (epochForBatch !== undefined) {
        guards.push(epochGuard117(env, epochForBatch));
      }
      if (plan.deliveryEditGuard622) {
        guards.push(...deliveryEditGuardStatements622(env, device, plan.deliveryEditGuard622));
      }
      if (plan.clubGuard117 && clubSeqBefore !== undefined) {
        guards.push(clubGuardStatement117(env, device, plan.clubGuard117, clubSeqBefore));
      }
      if (plan.clientProfileGuard117) guards.push(plan.clientProfileGuard117);
      const returnedRecord = plan.returnedRecord === undefined ? undefined : plan.returnedRecord + guards.length;
      const returnedRecords = plan.returnedRecords?.map((index) => index + guards.length);
      const results = await env.DB.batch<RecordRow>([...guards, ...plan.statements]);
      if (returnedRecord !== undefined || returnedRecords) {
        const rows = [
          ...(returnedRecord !== undefined ? results[returnedRecord]?.results ?? [] : []),
          ...(returnedRecords ?? []).flatMap((index) => results[index]?.results ?? []),
          ...((plan.relatedRows ?? []).flatMap((index) => results[index + guards.length]?.results ?? [])),
        ];
        const row = rows.find(({ entity }) => entity === op.entity);
        const seen = new Set<string>(row ? [`${row.entity}:${row.id}`] : []);
        const related = rows.filter(({ entity, id }) => {
          const key = `${entity}:${id}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        }).map(toRemote);
        return { opId: op.opId, status: 'applied', record: row ? toRemote(row) : null, ...(related.length && { related }) };
      }
      extraRelated = (plan.relatedRows ?? []).flatMap((index) => results[index + guards.length]?.results ?? []).map(toRemote);
    } catch {
      // #560/#622/#624: an epoch restoration aborts the batch; answer with fresh epoch metadata instead of retrying.
      if (epochForBatch !== undefined) await requireEpoch117(env, epochForBatch);
      // #624: a counter sale/reversal guard aborted because the session lost its right: classify before any ACK.
      if (plan.counterGuard624) {
        const refused = await counterGuardFailure624(env, op, plan.counterGuard624);
        if (refused) return refused;
      }
      if (plan.pageVisibilityGuard117) {
        const refused = await counterGuardFailure624(env, op, plan.pageVisibilityGuard117);
        if (refused) return refused;
      }
      // #622: a live delivery-edit guard aborted because the current session lost its right: answer like a fresh
      // validation. Any other abort (setting rule change, stale order, duplicate) re-reads and revalidates the op.
      if (
        plan.deliveryEditGuard622
        && await currentSessionInvalid622Now(env, device, plan.deliveryEditGuard622.permission)
      ) {
        return invalid(op, 'sin_permiso', current);
      }
      // #555: if the batch's permission guard aborted because the account lost its right meanwhile, answer forbidden.
      if (plan.permissionGuard555 && !(await papeleraPermissionGranted555(env, device, plan.permissionGuard555))) {
        return invalid(op, 'forbidden', current);
      }
      // #94: platform creates and reactivations answer epoch_changed when the request epoch lost,
      // forbidden when permission did.
      if (plan.platformGuard117) {
        if (await sqlConditionHolds117(env, plan.platformGuard117.epochInvalid)) {
          const { epoch, restoredAtSeq } = await currentEpoch(env);
          throw new HttpError('epoch_changed', { epoch, restoredAtSeq });
        }
        if (plan.platformGuard117.permissionInvalid && await sqlConditionHolds117(env, plan.platformGuard117.permissionInvalid)) {
          return invalid(op, 'forbidden', current);
        }
      }
      // #566: the Club snapshot guard also covers the live session/account/workshop/`pedidos` right. A revoked
      // session gets the minimal rejection (`current` stays undisclosed) and cuts the remaining push suffix;
      // a still-active session that only lost `pedidos` keeps the ordinary `sin_permiso` rejection.
      if (plan.clubGuard117 && budget.canSpend(1)) {
        const state = await currentClubSessionState117(env, device, plan.clubGuard117.permission);
        if (state === 'forbidden') {
          return { result: invalid(op, 'forbidden', null), stop: true };
        }
        if (state === 'sin_permiso') return invalid(op, 'sin_permiso', current);
      }
      // A concurrent duplicate, a unique constraint or the guard aborted the batch: re-read and decide again.
      outcome.retries += 1;
      continue;
    }
    if (op.entity === 'client' && op.kind === 'delete') await recordClientErasure(env, op, nowIso);
    return { opId: op.opId, status: 'applied', record: await readRecord(env, op.entity, op.entityId), ...(extraRelated.length && { related: extraRelated }) };
  }
  throw new HttpError('server_error', { message: 'No se pudo aplicar la operación por contención.' });
}

async function normalizeOrderRedemptionOp(
  env: Env,
  op: Operation,
): Promise<{ op: Operation; group?: ClubGroup117; seedClientId?: string }> {
  const redemption = op.redemption;
  if (redemption === undefined) return { op };
  const rawClient = String(op.fields.clientId ?? redemption.fields.clientId ?? '');
  if (!rawClient) return { op };
  const group = await readClubGroup(env.DB, rawClient);
  const incoming = { id: redemption.id, ...redemption.fields } as unknown as ClubRedemption;
  const normalized = normalizeRedemption117({ group, redemption: incoming });
  if (!normalized.ok) return { op, group, seedClientId: rawClient };
  const canonical = normalized.redemption;
  const giftId = op.entityId === incoming.giftOrderId ? canonical.giftOrderId : op.entityId;
  const fields = { ...op.fields };
  if (typeof fields.clientId === 'string' && group.clientIds.includes(fields.clientId)) fields.clientId = canonical.clientId;
  const redemptionFields = { ...redemption.fields, clientId: canonical.clientId, giftOrderId: canonical.giftOrderId };
  return {
    op: {
      ...op,
      entityId: giftId,
      fields,
      redemption: { ...redemption, id: canonical.id, fields: redemptionFields },
    },
    group,
    seedClientId: rawClient,
  };
}

async function planOperation(
  env: Env,
  device: DeviceContext,
  op: Operation,
  current: RecordRow | null,
  nowIso: string,
  requestEpoch?: string,
  preloadedGroup?: ClubGroup117,
  preloadedSeed?: string,
): Promise<Plan | OpResult | typeof RETRY> {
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
  const insertRecord = (fields: Fields, dependency?: { entity: EntityName; id: string; revision?: number }) => {
    const received = receivedInstants(op.entity, null, fields, null, nowIso);
    const clientId = op.entity === 'quote' ? fields.clientId : null;
    const activeClient117 = op.entity === 'quote' && fields.draft117 != null && typeof clientId === 'string';
    const dependencyCondition = 'EXISTS (SELECT 1 FROM records WHERE entity = ? AND id = ? AND deleted_at IS NULL AND (? IS NULL OR revision = ?))';
    const activeClientClause = activeClient117 ? ` AND ${CLIENT_ACTIVE_117}` : '';
    const value = dependency
      ? `CASE WHEN ${dependencyCondition}${activeClientClause} THEN ? END`
      : typeof clientId === 'string' ? `CASE WHEN ${activeClient117 ? CLIENT_ACTIVE_117 : CLIENT_NOT_DELETED} THEN ? END` : '?';
    const parameters = dependency
      ? activeClient117
        ? [dependency.entity, dependency.id, dependency.revision ?? null, dependency.revision ?? null, clientId]
        : [dependency.entity, dependency.id, dependency.revision ?? null, dependency.revision ?? null]
      : typeof clientId === 'string' ? [clientId] : [];
    // A missing prerequisite inserts NULL into the NOT NULL fields column, aborting the entire batch.
    return env.DB.prepare(
      `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
       VALUES (?, ?, 1, ?, ?, last_insert_rowid(), last_insert_rowid(), NULL, ${value}, ?) RETURNING *`,
    ).bind(op.entity, op.entityId, op.opId, device.code, ...parameters, JSON.stringify(fields), received);
  };
  // Must directly follow the conditional UPDATE: aborts the batch when that UPDATE changed no row.
  const guard = () => env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE changes() = 0');

  switch (op.kind) {
    case 'create': {
      if (current && (!op.redemption || current.deleted_at)) {
        return current.deleted_at ? gone(op, current) : invalid(op, 'id_in_use', current);
      }
      // #628: creating platform orders stays disabled for a previous reader unless the deployment enables it.
      if (op.entity === 'order' && op.fields.origin === PLATFORM_ORIGIN_117 && !orderExtensions117Enabled(env)) {
        return invalid(op, 'origin_not_enabled', null);
      }
      // A new pickup order starts without shipping fee; an existing order may keep the agreed fee when edited.
      if (op.entity === 'order' && op.fields.modality === 'recoleccion' && Number(op.fields.shippingCents) !== 0) {
        return invalid(op, 'bad_fields:shippingCents:recoleccion', null);
      }
      // #557: crear un registro ya archivado o por lote sigue reservado a administración.
      if (
        isBinEntity117(op.entity) &&
        (Object.hasOwn(op.fields, 'binnedAt117') || Object.hasOwn(op.fields, 'binBatch117')) &&
        device.role !== 'admin'
      ) {
        return invalid(op, 'forbidden', null);
      }
      // #609: direct creation never writes presentation bin metadata, not even for an administrator.
      if (op.entity === 'material') {
        const createdPresentations = parsePresentationList117(op.fields);
        if (createdPresentations?.some(hasPresentationBinField117)) {
          return invalid(op, 'forbidden', null);
        }
      }
      // #635: a marked draft is only created by discarding an existing own paired draft, never already marked.
      if (op.entity === 'quote' && Object.hasOwn(op.fields, DISCARD_117_FIELD)) {
        return invalid(op, 'bad_fields:discard117:estado', null);
      }
      // #560: el alta de un pedido descarta la metadata implícita de seguimiento antes de validar; decide el Worker.
      const recordFields = op.entity === 'order' ? { ...op.fields } : op.fields;
      if (op.entity === 'order') delete recordFields.track117;
      const createProblem = validateRecord(op.entity, recordFields, { create: true }) ?? newImpossibleInstant(op.entity, null, recordFields);
      if (createProblem) return invalid(op, op.entity === 'order' && createProblem === 'bad_fields:folio:folio' ? 'bad_folio' : createProblem, null);
      if (op.entity === 'pageMeta118' && explicitlyPublishedBouquets118(readPageMeta118(op.fields))) {
        return invalid(op, PAGE_VISIBILITY_COMPANION_REQUIRED117, null);
      }
      if (op.entity === 'pageMeta118') {
        const metaKeys = pageMetaKeys118(op.fields);
        if ((await referencePhotoKeys(env, metaKeys)).size > 0) return invalid(op, 'bad_fields:pageMeta118:referencia', null);
      }
      if ((op.entity === 'quote' || op.entity === 'quoteMarks118' || op.entity === 'client' || op.entity === 'order' || op.entity === 'orderMarks118' || op.entity === 'redemption') && op.fields.createdBy !== device.uid) {
        return invalid(op, 'bad_fields:createdBy:autor', null);
      }
      if (op.entity === QUOTE_MARKS_ENTITY118) {
        const markProblem = await quoteMarksWriteProblem118(env, device, op, current, null, nowIso);
        if (markProblem) return invalid(op, markProblem, null);
      }
      if (op.entity === ORDER_MARKS_ENTITY118) {
        const markProblem = await orderMarksWriteProblem118(env, device, op, current, null, nowIso);
        if (markProblem) return invalid(op, markProblem, null);
      }
      if (op.entity === 'quote') {
        if (op.fields.status !== 'borrador') return invalid(op, 'bad_state_transition', null);
        if (op.fields.finalPriceCents === null && !quoteDiscountCompanion118(op)) {
          return invalid(op, 'bad_fields:quoteDiscount118:estado', null);
        }
        const snapshotProblem = quoteShareSnapshot(op.fields);
        if (snapshotProblem) return invalid(op, snapshotProblem, null);
        if (op.fields.draft117 != null) {
          const workshop = env.isolatedWorkshop?.id;
          if (typeof workshop !== 'string') return invalid(op, 'bad_fields:draft117:datos', null);
          const decoded = readPaired117(op.fields, { workshop, proposal: op.entityId, session: 'server' });
          if (decoded == null || !transition117(null, decoded, decoded.details)) return invalid(op, 'bad_fields:draft117:datos', null);
        }
        if (op.fields.draft117 != null && typeof op.fields.clientId === 'string') {
          const liveProblem = await liveClientProblem(env, op.fields.clientId);
          if (liveProblem) return invalid(op, liveProblem, null);
        }
        const dateProblem = quoteDates(op.fields, undefined, Date.parse(nowIso));
        if (dateProblem) return invalid(op, dateProblem, null);
        const clientProblem = await deletedClientProblem(env, op.fields.clientId);
        if (clientProblem) return invalid(op, clientProblem, null);
      }
      let createdQuoteDiscountPlan118: QuoteDiscountPlan118 | null = null;
      if (op.entity === 'quote' && quoteDiscountCompanion118(op)) {
        const planned = await planQuoteDiscount118(env, device, op, null, op.fields, nowIso, log);
        if (planned && 'problem' in planned) {
          return planned.conflict ? conflict(op, null, 'stale_revision') : invalid(op, planned.problem, null);
        }
        createdQuoteDiscountPlan118 = planned;
      }
      if (op.entity === 'redemption') {
        // A redemption is stored only with its gift order, in the `create` of that order (M1). Alone it would spend
        // stamps with no gift, so it runs the same check and is always refused: a wrong id or holder with
        // `bad_fields:id:titular`, a card already redeemed with `id_in_use` and the stored record, and a right one
        // with `bad_gift`, because its gift order is missing.
        const today = localDate(new Date(nowIso));
        const check = checkRedemptionCreate({
          group: await readClubGroup(env.DB, String(op.fields.clientId ?? '')),
          redemption: { id: op.entityId, ...op.fields } as unknown as ClubRedemption,
          gift: null, by: device.uid, today, now: nowIso, window: CLUB_FLORECE_WINDOW, calendar: giftCalendar117({}, today),
          cutoff: clubHistoricalCutoff117(env),
        });
        const existing = !check.ok && check.existing ? await readRow(env, 'redemption', check.existing.id) : null;
        return invalid(op, check.ok ? 'bad_gift' : check.reason, existing);
      }
      if (op.entity === 'order' && op.fields.paymentChecks117 != null) {
        const checks = readPaymentChecks117(op.fields.paymentChecks117);
        if (!checks || Object.keys(checks).length > 0) return invalid(op, 'bad_fields:paymentChecks117:pago', null);
      }
      if (op.entity !== 'order') {
        const clientProfileGuard = touchesClientProfile117(op) ? await liveEntityGuard117(env, device, permissionFor('client')) : undefined;
        const markGuard = op.entity === ORDER_MARKS_ENTITY118
          ? [orderMarksLiveGuard118(env, op.entityId)]
          : op.entity === QUOTE_MARKS_ENTITY118
            ? [quoteMarksLiveGuard118(env, op.entityId)]
            : [];
        const markDependency = op.entity === ORDER_MARKS_ENTITY118
          ? { entity: 'order' as const, id: op.entityId }
          : op.entity === QUOTE_MARKS_ENTITY118
            ? { entity: 'quote' as const, id: op.entityId }
            : undefined;
        const createStatements = [applied, ...markGuard, log(op.entity, op.entityId, 'create'), insertRecord(op.fields, markDependency)];
        const createRelatedRows: number[] = [];
        if (createdQuoteDiscountPlan118) {
          createStatements.push(createdQuoteDiscountPlan118.log);
          createRelatedRows.push(createStatements.length);
          createStatements.push(createdQuoteDiscountPlan118.record);
        }
        return {
          statements: createStatements,
          ...(createRelatedRows.length > 0 && { relatedRows: createRelatedRows }),
          ...(orderExtensions117Enabled(env) && changesTrackNew117(op.entity, op.fields) && { epochGuarded117: true }),
          ...(clientProfileGuard ? { counterGuard624: clientProfileGuard, epochGuarded117: true } : {}),
        };
      }
      const order = await prepareOrder(env, device, op, nowIso, log, requestEpoch);
      if (!('fields' in order)) return order;
      // #624: the sale's live authorization does not depend on #560 auto-tracking; it always guards its batch.
      const counterSignature = order.counterSale ? await counterGuard624(env, device) : undefined;
      // #560: en el alta no hay elección por pedido. Se descarta la metadata de seguimiento que envíe el
      // teléfono (aunque venga de un ajuste local viejo) y solo decide el ajuste canónico de D1.
      delete order.fields.track117;
      delete order.fields.trackCode117;
      delete order.fields.trackSince117;
      // #566 × #560: el pedido regalo del canje del Club no toma el seguimiento automático del alta; conserva su lote probado.
      if (op.redemption) {
        const r = op.redemption;
        const clientId = String(op.fields.clientId ?? '');
        const seedClientId = preloadedSeed ?? clientId;
        const group = preloadedGroup ?? await readClubGroup(env.DB, clientId);
        const { today, calendar } = await readGiftCalendar(env.DB, Date.parse(nowIso));
        const incoming = { id: r.id, ...r.fields } as unknown as ClubRedemption;
        const check = checkRedemptionCreate({
          group, redemption: incoming, gift: { id: op.entityId, ...order.fields } as unknown as GiftOrder117,
          by: device.uid, today, now: nowIso, window: CLUB_FLORECE_WINDOW, calendar,
          cutoff: clubHistoricalCutoff117(env),
          ...(r.baseRevision === undefined ? {} : { baseRevision: r.baseRevision }),
        });
        if (!check.ok) {
          // The stored redemption, and its gift when it is another order, go back with any refusal: the phone adopts
          // them or puts its own copy back instead of keeping a redemption the server never stored (m9).
          const stored = await readRecord(env, 'redemption', check.existing?.id ?? r.id);
          const storedGift = check.existing && check.existing.giftOrderId !== op.entityId
            ? await readRecord(env, 'order', check.existing.giftOrderId)
            : null;
          const related = [stored, storedGift].filter((record): record is RemoteRecord => record !== null);
          const reason = check.reason === 'bad_pickup_date' ? `bad_pickup_date:${check.pickup}` : check.reason;
          return { ...invalid(op, reason, current), ...(related.length && { related }) };
        }
        if (current) return invalid(op, 'id_in_use', current);
        const existingRed = await readRow(env, 'redemption', r.id);
        // A row with this id outside the group (another group's holder, or a record that does not read) would make the
        // INSERT fail on its primary key and every retry end in server_error: it is refused as a wrong id (M1).
        if (check.kind === 'crear' && existingRed) return { ...invalid(op, 'bad_fields:id:titular', current), related: [toRemote(existingRed)] };
        const existingRedFields = check.kind === 'rehacer' && existingRed ? parseFields(existingRed) : null;
        const fullFields: Fields = existingRedFields
          ? {
              ...existingRedFields,
              ...r.fields,
              ...(existingRedFields.createdBy === undefined ? {} : { createdBy: existingRedFields.createdBy }),
              ...(existingRedFields.createdAt === undefined ? {} : { createdAt: existingRedFields.createdAt }),
            }
          : { ...r.fields, ...(r.fields.createdBy === undefined ? { createdBy: device.uid } : {}), ...(r.fields.createdAt === undefined ? { createdAt: nowIso } : {}) };
        // The author is checked when the redemption is created. A redo keeps the first author and, like any update, is
        // written by whoever has «pedidos»; `redeemedBy` already names who redid it (M2).
        if (check.kind === 'crear' && fullFields.createdBy !== device.uid) return invalid(op, 'bad_fields:createdBy:autor', current);
        const recordProblem = validateRecord('redemption', fullFields);
        if (recordProblem) return invalid(op, recordProblem, current);
        const redemptionFields = JSON.stringify(fullFields);
        // The redemption row comes back in `related`, so the phone keeps its new revision: an undo right after a redo
        // sends the revision the server has (m8).
        const redemptionWrite: D1PreparedStatement[] = check.kind === 'rehacer'
          ? [
              env.DB.prepare(
                `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid()
                 WHERE entity = 'redemption' AND id = ? AND revision = ? AND deleted_at IS NULL RETURNING *`,
              ).bind(
                redemptionFields,
                receivedInstants('redemption', existingRedFields, fullFields, existingRed?.received ?? null, nowIso, existingRed?.received_fallback ?? null, existingRed?.last_write ?? null),
                op.opId, device.code, r.id, r.baseRevision ?? -1,
              ),
              guard(),
            ]
          : [
              env.DB.prepare(
                `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
                 VALUES ('redemption', ?, 1, ?, ?, last_insert_rowid(), last_insert_rowid(), NULL, ?, ?) RETURNING *`,
              ).bind(r.id, op.opId, device.code, redemptionFields, receivedInstants('redemption', null, fullFields, null, nowIso)),
            ];
        const statements = [applied, log('redemption', r.id, check.kind === 'crear' ? 'create' : 'update'), ...redemptionWrite, log('order', op.entityId, 'create')];
        const returnedRecord = statements.length;
        statements.push(insertRecord(order.fields), ...order.extra);
        const clubGuard117 = await captureClubGuard117(env, {
          seedClientId,
          group,
          setting: true,
          rows: [{ entity: 'order', id: op.entityId }, { entity: 'redemption', id: r.id }],
        });
        if (clubGuard117 === RETRY) return RETRY;
        return { statements, returnedRecord, relatedRows: [2], clubGuard117, epochGuarded117: true };
      }
      let trackingPermission555: PapeleraPermission555 | null = null;
      let trackingSettingGuard: D1PreparedStatement | null = null;
      let epochGuarded117 = false;
      if (orderExtensions117Enabled(env)) {
        // #560/#628: con la bandera explícita, el alta toma el ajuste canónico de D1 y su guard de carrera.
        const canonical = await canonicalTrackNew117(env);
        trackingSettingGuard = canonical.guard;
        if (canonical.track !== undefined) {
          order.fields.track117 = canonical.track;
          let track: TrackWrite117 | null = null;
          try {
            track = await prepareTrackWrite(env.DB, {
              before: null,
              patch: { ...order.fields, track117: canonical.track },
              rights: device,
              now: nowIso,
            });
          } catch {
            track = null;
          }
          if (track?.ok) {
            Object.assign(order.fields, track.extra);
            trackingPermission555 = { allowOwnUndo: false, permission: TRACK_PERMISSION117.order, allowCollaborator: true };
            epochGuarded117 = true;
          } else {
            // El seguimiento nunca tumba el alta normal del pedido.
            delete order.fields.track117;
            delete order.fields.trackCode117;
            delete order.fields.trackSince117;
          }
        }
      }
      if (op.initialPayment) {
        const payment = op.initialPayment;
        // #635: a counter sale only confirms order/payment when this batch's quote update won. A lost update leaves
        // the CASE NULL and aborts the batch; Apartar keeps the un-incremented revision in this same check.
        const quoteCheckoutGuard = order.quoteCheckoutMarker === undefined
          ? ''
          : ` AND last_op_id = ?2 AND json_extract(fields, '$.counterSale117') = ?10
             AND NOT EXISTS (
               SELECT 1 FROM records m WHERE m.entity = 'quoteMarks118' AND m.id = ?4 AND m.deleted_at IS NULL
                 AND json_extract(m.fields, '$.binnedAt117') IS NOT NULL
             )`;
        // One log statement and one record statement keep checkout within the same budget as conversion alone.
        const checkoutLog = env.DB.prepare(
          `INSERT INTO change_log (entity, entity_id, kind, actor, at)
           VALUES ('order', ?3, 'create', ?1, ?2), ('payment', ?4, 'append', ?1, ?2)`,
        ).bind(device.code, nowIso, op.entityId, payment.id);
        const checkout = env.DB.prepare(
          `WITH marker(seq) AS MATERIALIZED (SELECT last_insert_rowid())
           INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
           SELECT 'order', ?1, 1, ?2, ?3, seq - 1, seq - 1, NULL,
             CASE WHEN EXISTS (SELECT 1 FROM records WHERE entity = 'quote' AND id = ?4 AND revision = ?5 AND deleted_at IS NULL${quoteCheckoutGuard}) THEN ?6 END, ?9
           FROM marker
           UNION ALL SELECT 'payment', ?7, 1, ?2, ?3, seq, seq, NULL, ?8, NULL FROM marker
           RETURNING *`,
        ).bind(
          op.entityId, op.opId, device.code, op.fields.quoteId, order.quoteRevision, JSON.stringify(order.fields), payment.id, JSON.stringify(payment.fields),
          receivedInstants('order', null, order.fields, null, nowIso),
          ...(order.quoteCheckoutMarker === undefined ? [] : [order.quoteCheckoutMarker]),
        );
        const prefix = [applied, ...order.quoteWrites, checkoutLog];
        const checkoutIndex = prefix.length;
        const checkoutStatements = [...prefix, checkout, ...order.extra];
        if (trackingSettingGuard) checkoutStatements.push(trackingSettingGuard);
        if (trackingPermission555) checkoutStatements.push(papeleraPermissionGuard555(env, device, trackingPermission555));
        return {
          statements: checkoutStatements,
          ...(order.counterSale
            ? { returnedRecords: [checkoutIndex, order.quoteWrites.length] }
            : order.bookingClientLink
              ? { returnedRecord: checkoutIndex, returnedRecords: [order.quoteWrites.length] }
              : { returnedRecord: checkoutIndex }),
          ...(order.platformGuard117 ? { platformGuard117: order.platformGuard117 } : {}),
          ...(trackingPermission555 && { permissionGuard555: trackingPermission555 }),
          ...(counterSignature && { counterGuard624: counterSignature }),
          ...(epochGuarded117 && { epochGuarded117: true }),
        };
      }
      const prefix = [applied, ...order.quoteWrites, log('order', op.entityId, 'create'), ...(order.beforeInsert ?? [])];
      const dependency = order.dependency ?? (op.fields.origin === PLATFORM_ORIGIN_117
        ? undefined
        : { entity: 'quote' as const, id: String(op.fields.quoteId), revision: order.quoteRevision });
      const createStatements = [
        ...prefix,
        insertRecord(order.fields, dependency),
        ...order.extra,
      ];
      if (trackingSettingGuard) createStatements.push(trackingSettingGuard);
      if (trackingPermission555) createStatements.push(papeleraPermissionGuard555(env, device, trackingPermission555));
      return {
        statements: createStatements,
        returnedRecord: prefix.length,
        ...(order.bookingClientLink ? { returnedRecords: [order.quoteWrites.length] } : {}),
        ...(order.platformGuard117 ? { platformGuard117: order.platformGuard117 } : {}),
        ...(trackingPermission555 && { permissionGuard555: trackingPermission555 }),
        ...(counterSignature && { counterGuard624: counterSignature }),
        ...(epochGuarded117 && { epochGuarded117: true }),
      };
    }

    case 'update': {
      if (!current) return invalid(op, 'unknown_record', null);
      if (current.deleted_at) return gone(op, current);
      if (op.entity === 'quote' && await quoteBinned118(env, op.entityId)) return invalid(op, 'en_papelera', current);
      if (op.entity === 'order' && await orderBinned118(env, op.entityId)) return invalid(op, 'en_papelera', current);
      const quoteMarksProblem = op.entity === QUOTE_MARKS_ENTITY118
        ? await quoteMarksWriteProblem118(env, device, op, current, parseFields(current), nowIso)
        : null;
      if (quoteMarksProblem) return invalid(op, quoteMarksProblem, current);
      const orderMarksProblem = op.entity === ORDER_MARKS_ENTITY118
        ? await orderMarksWriteProblem118(env, device, op, current, parseFields(current), nowIso)
        : null;
      if (orderMarksProblem) return invalid(op, orderMarksProblem, current);
      const discardRequest = op.entity === 'quote' ? quoteDraftDiscardRequest117(op) : null;
      if (discardRequest && 'error' in discardRequest) return invalid(op, discardRequest.error, current);
      const discardIntent = discardRequest && !('error' in discardRequest) ? discardRequest : null;
      const discardRequested = discardIntent !== null;
      let discardFields117: Fields | null = null;
      if (discardIntent !== null) {
        // #635: exact revision and no predecessor; only an own current paired draft can be marked or restored.
        if (!Number.isSafeInteger(op.baseRevision) || (op.baseRevision ?? -1) < 0) return invalid(op, 'missing_revision', current);
        if (current.revision !== op.baseRevision || op.prevOpId != null) return conflict(op, current, 'stale_revision');
        const beforeDraft = parseFields(current);
        const workshop = env.isolatedWorkshop?.id;
        if (typeof workshop !== 'string') return invalid(op, 'bad_fields:draft117:datos', current);
        const owner = { workshop, proposal: op.entityId, session: 'server', actor: device.uid };
        const linkedOrder = await env.DB.prepare('SELECT 1 AS ok FROM order_quote WHERE quote_id = ?').bind(op.entityId).first();
        if (linkedOrder) return invalid(op, 'bad_fields:discard117:estado', current);
        if (discardIntent.action === 'discard') {
          if (readOwnCurrentPairedDraft117(beforeDraft, owner) === null) return invalid(op, 'bad_fields:discard117:estado', current);
          const marked = markDiscardDraft117(beforeDraft, owner, {
            discardId: discardIntent.marker.discardId,
            discardedAt: discardIntent.marker.discardedAt,
          });
          if (marked === null) return invalid(op, 'bad_fields:discard117:estado', current);
          discardFields117 = marked;
        } else {
          const marker = readDiscard117(beforeDraft);
          if (!marker) return invalid(op, 'bad_fields:discard117:estado', current);
          if (marker.discardId !== discardIntent.discardId) {
            return invalid(op, 'bad_fields:discard117:discardId', current);
          }
          const stripped = withdrawDiscard117(beforeDraft, owner);
          if (stripped === null) return invalid(op, 'bad_fields:discard117:estado', current);
          discardFields117 = stripped;
        }
      }
      const pricing = changesPricing(op.entity, op.fields);
      const deliveryEdit = op.entity === 'order' && isDeliveryEditFields117(op.fields);
      const counterReversalFlow = counterReversalOf(op) !== undefined;
      // #624: la reversión v1.17 exige la revisión exacta del pedido y nunca encadena.
      if (counterReversalFlow) {
        if (!Number.isSafeInteger(op.baseRevision) || (op.baseRevision ?? -1) < 0) return invalid(op, 'missing_revision', current);
        if (current.revision !== op.baseRevision || op.prevOpId != null) return conflict(op, current, 'stale_revision');
      }
      let before = parseFields(current);
      const clientProfile = touchesClientProfile117(op);
      // Applied IDs have already been reconciled. An unapplied old edit is offered for review.
      if (pricing && (op.protocolVersion === 1 || op.protocolVersion === 2)) return conflict(op, current, 'legacy_pricing');
      if (pricing && (![PROTOCOL_VERSION, 6, 5, 4, 3].includes(op.protocolVersion) || typeof op.fields.factors !== 'string' || !isPricingMode(op.fields.pricingMode))) {
        return invalid(op, 'bad_fields:factors:par', current);
      }
      // Shifts, zones and dates without delivery (P-11, #95) follow the same path as prices: a stale write is a conflict,
      // and the device applies its row operations again on the newer list.
      const delivery = changesDeliveryRules(op.entity, op.fields);
      const shelf = changesShelf541(op.entity, op.fields);
      const checks = changesPaymentChecks117(op.entity, op.fields);
      const dates = changesDates547(op.entity, op.fields);
      // #560: the new-order tracking switch lands only on the revision the phone read.
      const trackNew = changesTrackNew117(op.entity, op.fields);
      // #555: moving to the bin and out of it lands only on the revision the phone read.
      const bin = changesBin555(op.entity, op.fields);
      const refundAtomic = op.entity === 'order' && op.reactivateRefund117 !== undefined;
      const touchesBinBatch = isBinEntity117(op.entity) && Object.hasOwn(op.fields, 'binBatch117');
      const binPair557 = isBinEntity117(op.entity)
        && Object.hasOwn(op.fields, 'binnedAt117')
        && touchesBinBatch
        && Object.keys(op.fields).length === 2;
      // #557: los lotes siguen reservados a administración, también al limpiarlos. La negativa va antes de
      // revisión y de estado para que una colaboradora reciba forbidden, no missing_revision/stale_revision.
      if (touchesBinBatch && device.role !== 'admin') return invalid(op, 'forbidden', current);
      // #555: una colaboradora no limpia binnedAt117 de un registro de lote aunque su op solo traiga binnedAt117.
      if (
        isBinEntity117(op.entity) && Object.hasOwn(op.fields, 'binnedAt117') && !touchesBinBatch
        && device.role !== 'admin' && isBinned555(before)
        && typeof before.binBatch117 === 'string' && before.binBatch117.length > 0
      ) return invalid(op, 'forbidden', current);
      const binRevision = bin && (!binPair557 || op.baseRevision != null);
      const page = changesPage117(op.entity, op.fields);
      const pageVisibility = op.entity === 'model' && op.pageVisibility117 !== undefined;
      const presentations = op.entity === 'material' && writesPresentationList(op.fields, before);
      if (isProtected(op.entity) || pricing || delivery || shelf || checks || dates || trackNew || binRevision || page || pageVisibility || presentations) {
        if ((pricing || delivery || shelf || checks || dates || trackNew || binRevision || refundAtomic || page || pageVisibility || presentations) && (!Number.isSafeInteger(op.baseRevision) || (op.baseRevision ?? -1) < 0)) {
          return invalid(op, 'missing_revision', current);
        }
        // «Editar entrega» is one exact write from the revision the form opened; never chain it.
        if (deliveryEdit) {
          if (!Number.isSafeInteger(op.baseRevision) || (op.baseRevision ?? -1) < 0) return invalid(op, 'missing_revision', current);
          if (current.revision !== op.baseRevision || op.prevOpId != null) return conflict(op, current, 'stale_revision');
        }
        // #565 p7: the first-visibility companion names the exact model revision it read; never chain.
        if (pageVisibility) {
          if (!Number.isSafeInteger(op.baseRevision) || (op.baseRevision ?? -1) < 0) return invalid(op, 'missing_revision', current);
          if (current.revision !== op.baseRevision || op.prevOpId != null) return conflict(op, current, 'stale_revision');
        }
        // Accepted when the device saw the current revision, or when it chains on its own last accepted op. An atomic
        // refund reactivation always names the exact revision it read: its payment set was checked against that state.
        // A presentation list that declares a predecessor must prove it even when baseRevision matches current.
        const predecessor = presentations && op.prevOpId != null
          ? await presentationPredecessor(env, op, current, device)
          : true;
        if (!predecessor) return conflict(op, current, 'stale_revision');
        const chained = !refundAtomic && op.prevOpId != null && current.last_op_id === op.prevOpId && current.updated_by === device.code
          && predecessor;
        if (current.revision !== op.baseRevision && !chained) {
          const answered = acceptedBeforeUnsend(op, current, before, Date.parse(nowIso));
          if (!answered) return conflict(op, current, 'stale_revision');
          before = answered;
        }
      }
      const immutable = changedImmutableField(op.entity, before, op.fields);
      if (immutable) return invalid(op, `immutable_field:${immutable}`, current);
      // The retention cleared it: no device may write a personal datum back (D-019, #97).
      if (before.anonymizedAt && writesPersonalField(op.entity, op.fields)) return invalid(op, 'anonymized', current);
      // #636: an explicit portrait or Instagram write lands only on the exact revision the device read, never chained.
      if (clientProfile) {
        if (!Number.isSafeInteger(op.baseRevision) || (op.baseRevision ?? -1) < 0) {
          return invalid(op, 'missing_revision', current);
        }
        if (current.revision !== op.baseRevision || op.prevOpId != null) {
          return conflict(op, current, 'stale_revision');
        }
      }
      let merged = { ...before, ...op.fields };
      if (discardFields117 !== null) merged = discardFields117;
      if (Object.hasOwn(op.fields, 'imageKeys') && !Object.hasOwn(op.fields, 'imageNotes')) {
        preserveImageNotes(before, merged);
      }
      // #609: changing nested bin metadata is admin-only, and a retired presentation id may never be erased.
      let presentationBinChanged = false;
      if (op.entity === 'material') {
        const binCheck = presentationBinCheck117(before, merged, device.role === 'admin');
        if (binCheck.problem) return invalid(op, binCheck.problem, current);
        presentationBinChanged = binCheck.metadataChanged;
      }
      if (op.entity === 'order' && before.state !== 'entregado' && merged.state === 'entregado' && !('deliveryHistory' in op.fields)) {
        // Preview v0.3.0 sent the delivery as scalar fields. Preserve it with the same append rule.
        const event = deliveryEvent(merged);
        if (event) merged.deliveryHistory = JSON.stringify([...deliveriesOf(before), event]);
      }
      if (op.entity === 'model' && Object.hasOwn(op.fields, 'variants')) {
        // #649: un escritor v1.17 reconstruye variants y omite sizes118; se recupera el contrato previo.
        const recovered = recoverSizes118Fields(before, merged);
        if (recovered !== merged) merged = recovered as Fields;
      }
      // The server validates the resulting record, not only the patch (10-data-model §1).
      const mergedProblem = validateRecord(op.entity, merged, op.entity === 'client' ? { before } : undefined) ?? newImpossibleInstant(op.entity, before, op.fields);
      if (mergedProblem) return invalid(op, mergedProblem, current);
      // Mi página (#565): una foto de referencia de una cotización o un pedido nunca se publica.
      if (op.entity === 'setting' && (Object.hasOwn(op.fields, 'page117') || Object.hasOwn(op.fields, 'pagePosts117'))) {
        const pageKeys = settingPageImageKeys117(readSettingPage117(merged.page117), readPagePosts117(merged.pagePosts117));
        if ((await referencePhotoKeys(env, pageKeys)).size > 0) return invalid(op, 'bad_fields:page117:referencia', current);
      }
      if (op.entity === 'pageMeta118') {
        const beforePublished = explicitlyPublishedBouquets118(readPageMeta118(before));
        const afterPublished = explicitlyPublishedBouquets118(readPageMeta118(merged));
        if (beforePublished !== afterPublished) return invalid(op, PAGE_VISIBILITY_COMPANION_REQUIRED117, current);
        const metaKeys = pageMetaKeys118(merged);
        if ((await referencePhotoKeys(env, metaKeys)).size > 0) return invalid(op, 'bad_fields:pageMeta118:referencia', current);
      }
      let pageVisibilityPlan: {
        settingRow: RecordRow; mergedSetting: Fields; beforeSetting: Fields;
        meta: { row: RecordRow; merged: Fields; create: boolean } | null;
      } | null = null;
      if (op.entity === 'model' && op.pageVisibility117) {
        const companion = op.pageVisibility117;
        const settingRow = await readRow(env, 'setting', companion.settingId);
        if (!settingRow || settingRow.deleted_at || settingRow.revision !== companion.settingBaseRevision) {
          return conflict(op, current, 'stale_revision');
        }
        const beforeSetting = parseFields(settingRow);
        const mergedSetting = { ...beforeSetting, ...companion.fields };
        const settingProblem = validateRecord('setting', mergedSetting)
          ?? newImpossibleInstant('setting', beforeSetting, companion.fields);
        if (settingProblem) return invalid(op, settingProblem, current);
        const beforeSettingPage = readSettingPage117(beforeSetting.page117);
        const afterSettingPage = readSettingPage117(mergedSetting.page117);
        // Legacy v1.17 may already carry published.bouquets=true: the v1.18 lateral marker is what makes it explicit.
        if (afterSettingPage.published?.bouquets !== true) {
          return invalid(op, 'bad_fields:page117:publicado', current);
        }
        let metaPlan: { row: RecordRow; merged: Fields; create: boolean } | null = null;
        let metaKeysForRefs: string[] = [];
        if (companion.pageMeta === undefined) {
          // v1.17 legacy companion: only model + setting in the original batch, never a lateral marker.
          if (beforeSettingPage.published?.bouquets === true) {
            return invalid(op, 'page_visibility_already_published', current);
          }
        } else {
          const metaSpec = companion.pageMeta;
          const metaRow = await readRow(env, 'pageMeta118', 'global');
          if (metaSpec.create) {
            // Normal app/Worker code never deletes pageMeta118 (no delete kind); a leftover tombstone still refuses
            // create cleanly with a conflict instead of hitting the records primary key inside the batch.
            if (metaRow) return conflict(op, current, 'stale_revision');
          } else if (!metaRow || metaRow.deleted_at || metaRow.revision !== metaSpec.baseRevision) {
            return conflict(op, current, 'stale_revision');
          }
          const beforeMeta = metaRow && !metaRow.deleted_at ? readPageMeta118(parseFields(metaRow)) : null;
          if (metaRow && !metaRow.deleted_at && beforeMeta === null) {
            return invalid(op, 'bad_fields:pageMeta118:estado', current);
          }
          const expectedMeta = readPageMeta118(metaSpec.fields);
          if (expectedMeta === null || !explicitlyPublishedBouquets118(expectedMeta)) {
            return invalid(op, 'bad_fields:pageVisibility117:pageMeta', current);
          }
          if (beforeMeta?.publishedBouquets === true) {
            return invalid(op, 'page_visibility_already_published', current);
          }
          if (beforeMeta !== null) {
            const sameContent = beforeMeta.featuredReviewId === expectedMeta.featuredReviewId
              && JSON.stringify(beforeMeta.reviews) === JSON.stringify(expectedMeta.reviews);
            if (!sameContent) return conflict(op, current, 'stale_revision');
          }
          metaKeysForRefs = expectedMeta.reviews.map((entry) => entry.key);
          metaPlan = { row: metaRow!, merged: metaSpec.fields, create: metaSpec.create };
        }
        const effectiveOtherPublished = (fields: Fields) => {
          const page = readSettingPage117(fields.page117);
          // p5 legacy fallback: an absent mark is effective through the saved lists, not automatically false.
          const savedPosts = typeof fields.pagePosts117 === 'string' && checkPagePosts117(fields.pagePosts117) === null;
          return {
            reviews: page.published?.reviews ?? Object.hasOwn(page, 'reviews'),
            blog: page.published?.blog ?? savedPosts,
            redes: page.published?.redes ?? savedPosts,
          };
        };
        const comparableSettingPage = (fields: Fields) => {
          const page = readSettingPage117(fields.page117);
          return JSON.stringify({
            prices: page.prices,
            ...(page.priceDecision === undefined ? {} : { priceDecision: page.priceDecision }),
            ...(page.featuredModelId === undefined ? {} : { featuredModelId: page.featuredModelId }),
            ...(page.nosotras === undefined ? {} : {
              nosotras: Object.fromEntries(Object.entries(page.nosotras).sort(([a], [b]) => a.localeCompare(b))),
            }),
            ...(page.reviews === undefined ? {} : { reviews: page.reviews }),
            // Only bouquets changes: other groups keep their durable mark or their effective p5 legacy reading.
            published: effectiveOtherPublished(fields),
          });
        };
        if (comparableSettingPage(beforeSetting) !== comparableSettingPage(mergedSetting)) {
          return invalid(op, 'bad_fields:page117:publicado', current);
        }
        const afterModelPage = readModelPage117(merged.page117) ?? { visible: false };
        if (afterModelPage.draft === true) return invalid(op, 'bad_fields:page117:borrador', current);
        if (afterModelPage.visible !== companion.visible) return invalid(op, 'bad_fields:page117:visible', current);
        const pageKeys = settingPageImageKeys117(afterSettingPage, readPagePosts117(mergedSetting.pagePosts117));
        const keys = typeof merged.photoKey === 'string'
          ? [...new Set([...pageKeys, ...metaKeysForRefs, merged.photoKey])]
          : [...new Set([...pageKeys, ...metaKeysForRefs])];
        if ((await referencePhotoKeys(env, keys)).size > 0) return invalid(op, 'bad_fields:page117:referencia', current);
        pageVisibilityPlan = { settingRow, mergedSetting, beforeSetting, meta: metaPlan };
      } else if (op.entity === 'model' && op.fields.page117 !== undefined) {
        const beforeModelPage = readModelPage117(before.page117) ?? { visible: false };
        const afterModelPage = readModelPage117(merged.page117) ?? { visible: false };
        if (afterModelPage.draft === true && afterModelPage.visible !== false) {
          return invalid(op, 'bad_fields:page117:borrador', current);
        }
        const visibilityChanged = afterModelPage.visible !== beforeModelPage.visible;
        const beforeDecision = modelPageDecidesVisibility117(before.page117);
        const afterDecision = modelPageDecidesVisibility117(merged.page117);
        if (visibilityChanged || beforeDecision !== afterDecision) {
          const settingRow = await readRow(env, 'setting', SETTING_ID);
          const marker = settingRow && !settingRow.deleted_at
            ? readSettingPage117(parseFields(settingRow).page117).published?.bouquets
            : undefined;
          if (visibilityChanged && marker !== true) {
            return invalid(op, PAGE_VISIBILITY_COMPANION_REQUIRED117, current);
          }
          // Without an existing durable decision, an ordinary patch never fabricates or promotes legacy authority
          // (creating a non-draft page or removing `draft` from one). Legacy rows without the field keep it.
          if (!visibilityChanged && marker === undefined && beforeDecision !== afterDecision) {
            return invalid(op, PAGE_VISIBILITY_COMPANION_REQUIRED117, current);
          }
        }
      } else if (op.entity === 'setting' && op.fields.page117 !== undefined) {
        const beforeSettingPage = readSettingPage117(before.page117);
        const afterSettingPage = readSettingPage117(merged.page117);
        // An ordinary setting write never makes bouquets authoritative (false/absent -> true) nor erases durable
        // authority (true -> false/absent), even together with prices, posts or reviews; only the typed companion
        // may make bouquets authoritative. Writes that keep that authority state equal stay valid.
        const beforeAuthoritative = beforeSettingPage.published?.bouquets === true;
        const afterAuthoritative = afterSettingPage.published?.bouquets === true;
        if (beforeAuthoritative !== afterAuthoritative) {
          return invalid(op, PAGE_VISIBILITY_COMPANION_REQUIRED117, current);
        }
      }
      if (checks) {
        const checksProblem = await paymentChecksProblem(env, op.entityId, before.paymentChecks117, merged.paymentChecks117, device.uid, Date.parse(nowIso));
        if (checksProblem) return invalid(op, checksProblem, current);
      }
      const binProblem = binChangeProblem555(op, before, current, device, Date.parse(nowIso));
      if (binProblem) return invalid(op, binProblem, current);
      let clientProfileGuard117: D1PreparedStatement | null = null;
      if (op.entity === 'client' && !isBinned555(before) && isBinned555(merged)) {
        const activeSql = activeClientProfileGroupSql117('SELECT value FROM json_each(json_array(?))');
        const grouped = await env.DB.prepare(`SELECT 1 WHERE ${activeSql}`).bind(op.entityId).first();
        if (grouped) return invalid(op, 'client_profile_grouped', current);
        clientProfileGuard117 = env.DB.prepare(
          `INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE ${activeSql}`,
        ).bind(op.entityId);
      }
      // #555 singular: recovering never leaves two active records with the same key, also when two phones recover
      // copies at once. The #557 batch pair keeps its own administrative recovery path.
      let restoreKey: RestoreKey555 | null = null;
      if (
        isBinEntity117(op.entity) && !Object.hasOwn(op.fields, 'binBatch117')
        && isBinned555(before) && !isBinned555(merged)
      ) {
        const restoreCheck = await restoreKey555(env, op.entity, op.entityId, before);
        if (restoreCheck === 'duplicate') return invalid(op, 'duplicate_active', current);
        restoreKey = restoreCheck;
      }
      const newQuoteClient = op.entity === 'quote' && merged.clientId !== before.clientId ? merged.clientId : null;
      const reservation117: D1PreparedStatement[] = [];
      if (op.entity === 'quote') {
        const beforeDraft117 = before.draft117;
        const mergedDraft117 = merged.draft117;
        if (!discardRequested && (beforeDraft117 != null || mergedDraft117 != null)) {
          const workshop = env.isolatedWorkshop?.id;
          const seasonChanged = merged.useSeasonPrices !== before.useSeasonPrices;
          if (seasonChanged) {
            // Web opt-in: only a draft paired -> draft paired edit may flip the season mode.
            // Sent versions, linked orders, discard, owner/entry changes and non-paired rows stay frozen.
            const seasonValid = typeof workshop === 'string'
              && beforeDraft117 != null
              && mergedDraft117 != null
              && before.status === 'borrador'
              && merged.status === 'borrador'
              && before.sent117 == null
              && merged.sent117 == null
              && before.sentAt == null
              && merged.sentAt == null
              && before.validUntil == null
              && merged.validUntil == null
              && before.answer117 == null
              && merged.answer117 == null
              && before.discard117 == null
              && merged.discard117 == null
              && typeof before.useSeasonPrices === 'boolean'
              && typeof merged.useSeasonPrices === 'boolean'
              && before.entry === merged.entry
              && before.createdBy === merged.createdBy
              && before.createdAt === merged.createdAt;
            if (!seasonValid) return invalid(op, 'bad_fields:draft117:datos', current);
            const linkedOrder = await env.DB.prepare('SELECT 1 AS ok FROM order_quote WHERE quote_id = ?').bind(op.entityId).first();
            if (linkedOrder) return invalid(op, 'bad_fields:draft117:datos', current);
          }
          if (
            typeof workshop !== 'string'
            || merged.entry !== before.entry
          ) {
            return invalid(op, 'bad_fields:draft117:datos', current);
          }
          const clientChanged = merged.clientId !== before.clientId;
          if (clientChanged && (before.sent117 != null || merged.sent117 != null)) {
            return invalid(op, 'bad_fields:sent117:datos', current);
          }
          if (
            mergedDraft117 != null
            && typeof merged.clientId === 'string'
            && (beforeDraft117 == null || clientChanged)
          ) {
            const liveProblem = await liveClientProblem(env, merged.clientId);
            if (liveProblem) return invalid(op, liveProblem, current);
          }
          if (before.sent117 != null || merged.sent117 != null) {
            const linkedOrder = await env.DB.prepare('SELECT 1 AS ok FROM order_quote WHERE quote_id = ?').bind(op.entityId).first();
            if (linkedOrder) return invalid(op, 'bad_fields:sent117:datos', current);
            const opKeys = Object.keys(op.fields);
            const mergedKeys = Object.keys(merged);
            if (
              opKeys.length !== mergedKeys.length
              || opKeys.some((key) => !Object.hasOwn(merged, key) || JSON.stringify(op.fields[key]) !== JSON.stringify(merged[key]))
            ) {
              return invalid(op, 'bad_fields:sent117:datos', current);
            }
            const owner = { workshop, proposal: op.entityId, session: 'server' } as const;
            if (before.sent117 == null && merged.sent117 != null) {
              if (beforeDraft117 == null) {
                return invalid(op, 'bad_fields:sent117:datos', current);
              }
              const unsent117 = readPaired117(before, owner);
              const sent117 = readSentFields117(merged, owner);
              if (unsent117 == null || sent117 == null || sent117.answer !== null || !matchesDraft117(before, sent117.draft)) {
                return invalid(op, 'bad_fields:sent117:datos', current);
              }
              const folio = sent117.confirmation.folio;
              if (folio != null) {
                const n = folioNumber(folio);
                if (!FOLIO_PATTERN.test(folio) || n === null || n <= 0 || !folio.startsWith(`${device.code}-`)) {
                  return invalid(op, 'bad_fields:sent117:datos', current);
                }
                const reservationId = 'quote117:' + JSON.stringify([op.entityId, sent117.confirmation.version]);
                if (await env.DB.prepare('SELECT folio FROM folios WHERE folio = ? OR order_id = ?').bind(folio, reservationId).first()) {
                  return invalid(op, 'bad_fields:sent117:datos', current);
                }
                reservation117.push(
                  env.DB.prepare('INSERT INTO folios (folio, order_id) VALUES (?, ?)').bind(folio, reservationId),
                  env.DB.prepare('UPDATE devices SET folio_high = MAX(folio_high, ?) WHERE id = ?').bind(n, device.id),
                );
              }
            } else if (before.sent117 != null && merged.sent117 == null) {
              if (mergedDraft117 == null) {
                return invalid(op, 'bad_fields:sent117:datos', current);
              }
              if (
                !Object.hasOwn(op.fields, 'sent117') || op.fields.sent117 !== null
                || !Object.hasOwn(op.fields, 'sentAt') || op.fields.sentAt !== null
                || !Object.hasOwn(op.fields, 'validUntil') || op.fields.validUntil !== null
              ) {
                return invalid(op, 'bad_fields:sent117:datos', current);
              }
              const unsent117 = readPaired117(merged, owner);
              const sent117 = readSentFields117(before, owner);
              if (unsent117 == null || sent117 == null || sent117.answer !== null || (merged.answer117 !== undefined && merged.answer117 !== null) || !matchesDraft117(merged, sent117.draft)) {
                return invalid(op, 'bad_fields:sent117:datos', current);
              }
            } else {
              const beforeSent117 = readSentFields117(before, owner);
              const afterSent117 = readSentFields117(merged, owner);
              const beforeOtherKeys = Object.keys(before).filter((key) => key !== 'answer117');
              const mergedOtherKeys = Object.keys(merged).filter((key) => key !== 'answer117');
              if (
                beforeSent117 == null
                || afterSent117 == null
                || (afterSent117.answer != null && Date.parse(afterSent117.answer.at) > Date.parse(nowIso) + FUTURE_DATE_MARGIN_MS)
                || !Object.hasOwn(op.fields, 'answer117')
                || !answerTransition117(beforeSent117.answer, afterSent117.answer)
                || beforeOtherKeys.length !== mergedOtherKeys.length
                || beforeOtherKeys.some((key) => !Object.hasOwn(merged, key) || JSON.stringify(before[key]) !== JSON.stringify(merged[key]))
              ) {
                return invalid(op, 'bad_fields:sent117:datos', current);
              }
            }
          } else {
          const owner = { workshop, proposal: op.entityId, session: 'server' } as const;
          const decodedBefore117 = readPaired117(before, owner);
          const decodedMerged117 = readPaired117(merged, owner);
          const decodedFields117 = readPaired117(op.fields, owner);
          if (
            decodedBefore117 == null
            || decodedMerged117 == null
            || decodedFields117 == null
            || !Object.hasOwn(op.fields, 'draft117')
            || (Object.hasOwn(before, 'imageKeys') && (!Object.hasOwn(op.fields, 'imageKeys') || !Object.hasOwn(op.fields, 'imageNotes')))
            || (typeof before.clientId === 'string' && !Object.hasOwn(op.fields, 'clientId'))
            || (decodedBefore117.details !== undefined && (decodedMerged117.details === undefined || decodedFields117.details === undefined))
            || !transition117(decodedBefore117, decodedMerged117, decodedMerged117.details)
          ) {
            return invalid(op, 'bad_fields:draft117:datos', current);
          }
          }
        }
        if (merged.finalPriceCents === null && !quoteDiscountCompanion118(op)) {
          return invalid(op, 'bad_fields:quoteDiscount118:estado', current);
        }
        const problem = validateQuoteUpdate(before, merged, Date.parse(nowIso))
          ?? await deletedClientProblem(env, newQuoteClient);
        if (problem) return invalid(op, problem, current);
      }
      let updatedQuoteDiscountPlan118: QuoteDiscountPlan118 | null = null;
      if (op.entity === 'quote' && quoteDiscountCompanion118(op)) {
        const planned = await planQuoteDiscount118(env, device, op, before, merged, nowIso, log);
        if (planned && 'problem' in planned) {
          return planned.conflict ? conflict(op, current, 'stale_revision') : invalid(op, planned.problem, current);
        }
        updatedQuoteDiscountPlan118 = planned;
      }
      let giftUndo: GiftUndo | null = null;
      let clubGuard117: ClubGuard117 | null = null;
      let deliverySettingRow: RecordRow | null = null;
      if (op.entity === 'order') {
        if (before.gift === true && before.state !== 'cancelado' && merged.state === 'cancelado') {
          const historical = await historicalGiftRedemption(env, op.entityId);
          if (historical) return invalid(op, 'regalo_historico', current);
        }
        // «Editar entrega» reads the rule source once and carries its exact precondition into the D1 batch (#622).
        if (deliveryEdit) deliverySettingRow = await readRow(env, 'setting', SETTING_ID);
        const problem = await validateOrderChange(
          env, op.entityId, before, merged, device.uid, Date.parse(nowIso), device.role,
          deliveryEdit, deliverySettingRow, refundAtomic, counterReversalOf(op) !== undefined,
        );
        if (problem) return invalid(op, problem, current);
        if (before.state !== 'cancelado' && merged.state === 'cancelado') {
          const outcome = await giftRedemptionUndo(env, device, op.entityId, before, current.revision, op.opId, nowIso, log, guard);
          if (outcome && 'reason' in outcome) return invalid(op, outcome.reason, current);
          if (outcome) {
            if (outcome.clubGuard117 === RETRY) return RETRY;
            clubGuard117 = outcome.clubGuard117;
            giftUndo = outcome.undo;
          }
        }
        // #560: encender genera el código en esta misma escritura; la foto no puede ser de referencia.
        if (orderExtensions117Enabled(env)) {
          const track = await prepareTrackWrite(env.DB, { before, patch: op.fields, rights: device, now: nowIso });
          if (!track.ok) return invalid(op, track.refusal === 'sin_permiso' ? 'sin_permiso' : `bad_fields:track117:${track.refusal}`, current);
          Object.assign(merged, track.extra);
        }
      }
      let cancelMarkPlan118: OrderCancelPlan118 | null = null;
      if (op.entity === 'order' && op.orderCancel118) {
        cancelMarkPlan118 = await planOrderCancelMark118(env, device, op, before, merged, nowIso, log);
        if (cancelMarkPlan118 && 'problem' in cancelMarkPlan118) {
          return cancelMarkPlan118.conflict
            ? conflict(op, current, 'stale_revision')
            : invalid(op, cancelMarkPlan118.problem, current);
        }
      }
      // #94/#555: reactivating a cancelled platform order never brings back a duplicate active external folio,
      // comparing normalized equivalents against raw legacy rows too. The batch repeats the same snapshot check and
      // keeps the request epoch, including the atomic refund lane and its reversals.
      let platformReactivationGuard: D1PreparedStatement[] = [];
      let platformReactivationGuard117: PlatformOrderGuard117 | undefined;
      if (
        op.entity === 'order'
        && before.origin === PLATFORM_ORIGIN_117
        && before.state === 'cancelado'
        && merged.state !== 'cancelado'
      ) {
        const conditions: SqlCondition117[] = [];
        const reference = platformOrderReference117(before);
        if (reference) {
          const activeRows = await activePlatformOrders117(env);
          const collision = activeRows.find((row) => row.id !== op.entityId && platformRowReference117(row) === reference);
          if (collision) return invalid(op, 'duplicate_active', current);
          conditions.push(platformActiveSnapshotCondition117(activeRows));
        }
        const expectedEpoch = requestEpoch !== undefined
          ? requestEpoch
          : (await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>())?.value ?? null;
        const epochInvalid = platformEpochInvalid117(expectedEpoch);
        conditions.push(epochInvalid);
        platformReactivationGuard = [platformAbortGuard117(env, conditions)];
        platformReactivationGuard117 = { epochInvalid };
      }
      // #566: a gift cancellation with no active redemption decision still carries the live auth/epoch/row guard.
      if (
        clubGuard117 === null && op.entity === 'order' && op.kind === 'update'
        && redemptionOfGift(op.entityId) !== null
        && before.state !== 'cancelado' && merged.state === 'cancelado'
      ) {
        const guard = await captureClubGuard117(env, {
          rows: [
            { entity: 'order', id: op.entityId },
            { entity: 'redemption', id: redemptionOfGift(op.entityId)! },
          ],
        });
        if (guard === RETRY) return RETRY;
        clubGuard117 = guard;
      }
      if (op.entity === 'redemption' && op.kind === 'update') {
        const clientId = typeof merged.clientId === 'string' ? merged.clientId : String(before.clientId ?? '');
        const group = await readClubGroup(env.DB, clientId);
        const giftRow = op.giftCancel ? await readRow(env, 'order', op.giftCancel.orderId) : null;
        const liveGift = giftRow && !giftRow.deleted_at ? giftRow : null;
        const check = checkRedemptionUndo({
          group, redemption: { id: op.entityId, ...merged } as unknown as ClubRedemption, baseRevision: op.baseRevision!,
          gift: liveGift ? { id: liveGift.id, state: String(JSON.parse(liveGift.fields).state), revision: liveGift.revision } : null,
          cancel: op.giftCancel ? { orderId: op.giftCancel.orderId, state: String(op.giftCancel.fields.state), baseRevision: op.giftCancel.baseRevision } : null,
        });
        if (!check.ok) return invalid(op, check.reason === 'conflicto' ? 'conflict' : check.reason, current);
        const undoStatements: D1PreparedStatement[] = [
          applied,
          env.DB.prepare(
            `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?
             WHERE entity = 'redemption' AND id = ? AND revision = ? AND deleted_at IS NULL`,
          ).bind(
            JSON.stringify(merged),
            receivedInstants('redemption', before, merged, current.received, nowIso, current.received_fallback ?? null, current.last_write ?? null),
            op.opId, device.code, op.entityId, op.baseRevision,
          ),
          guard(),
          log('redemption', op.entityId, 'update'),
          touchSeq('redemption', op.entityId),
        ];
        const relatedRows: number[] = [];
        if (check.cancelGiftOrderId !== null) {
          if (!liveGift || !op.giftCancel) return invalid(op, 'bad_gift', current);
          const giftBefore = parseFields(liveGift);
          const giftMerged = { ...giftBefore, ...op.giftCancel.fields };
          const immutableGift = changedImmutableField('order', giftBefore, op.giftCancel.fields);
          if (immutableGift) return invalid(op, `immutable_field:${immutableGift}`, current);
          const giftProblem = validateRecord('order', giftMerged)
            ?? newImpossibleInstant('order', giftBefore, op.giftCancel.fields)
            ?? await validateOrderChange(env, liveGift.id, giftBefore, giftMerged, device.uid, Date.parse(nowIso), device.role, false);
          if (giftProblem) return invalid(op, giftProblem, current);
          // The cancelled gift comes back in `related`, so the phone holds the server's copy and revision (m8).
          undoStatements.push(log('order', liveGift.id, 'update'));
          relatedRows.push(undoStatements.length);
          undoStatements.push(
            env.DB.prepare(
              `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid()
               WHERE entity = 'order' AND id = ? AND revision = ? AND deleted_at IS NULL AND json_extract(fields, '$.state') <> 'entregado' RETURNING *`,
            ).bind(
              JSON.stringify(giftMerged),
              receivedInstants('order', giftBefore, giftMerged, liveGift.received, nowIso, liveGift.received_fallback ?? null, liveGift.last_write ?? null),
              op.opId, device.code, liveGift.id, op.giftCancel.baseRevision,
            ),
            guard(),
          );
        }
        const clubGuard117 = await captureClubGuard117(env, {
          seedClientId: clientId,
          group,
          rows: [
            { entity: 'redemption', id: op.entityId },
            ...(op.giftCancel ? [{ entity: 'order' as EntityName, id: op.giftCancel.orderId }] : []),
          ],
        });
        if (clubGuard117 === RETRY) return RETRY;
        return { statements: undoStatements, relatedRows, clubGuard117, epochGuarded117: true };
      }
      const trackPermission117 = trackingPermission117(op);
      const permission555 = papeleraPermission555(op, before, merged, current, device, Date.parse(nowIso), presentationBinChanged) ?? trackPermission117;
      const refundPermission555 = permission555 ?? { allowOwnUndo: false, permission: permissionFor(op.entity) };
      const refundPlan = op.entity === 'order' && op.reactivateRefund117
        ? await prepareRefundReactivation117(env, device, op, op.reactivateRefund117, current, nowIso, refundPermission555)
        : null;
      const permissionGuard555 = refundPlan ? refundPermission555 : permission555;
      if (refundPlan && 'status' in refundPlan) return refundPlan;
      const counterReversal = op.entity === 'order' ? counterReversalOf(op) : undefined;
      if (counterReversal) {
        if (Object.hasOwn(before, COUNTER_REVERSAL_117_FIELD)) return invalid(op, 'bad_fields:counterReversal117:estado', current);
        if (merged.state !== 'cancelado'
          || Object.keys(op.fields).some((key) => !['state', 'stateHistory', 'cancelledAt', 'cancelOutcome', 'cancelNote'].includes(key))) {
          return invalid(op, 'bad_conversion', current);
        }
        const quoteId = typeof before.quoteId === 'string' ? before.quoteId : '';
        if (!quoteId || counterReversal.quote.id !== quoteId) return invalid(op, 'bad_conversion', current);
        const quoteRow = await readRow(env, 'quote', quoteId);
        if (!quoteRow || quoteRow.deleted_at) return invalid(op, 'unknown_quote', current);
        const quoteFields = parseFields(quoteRow);
        const marker = readCounterSaleMarker117(quoteFields);
        if (!marker || marker.orderId !== op.entityId) return invalid(op, 'venta_no_encontrada', current);
        if (counterReversal.quote.prevOpId != null
          || quoteRow.revision !== counterReversal.quote.baseRevision) {
          return invalid(op, 'stale_quote_revision', current);
        }
        if (Object.hasOwn(counterReversal.quote.fields, 'counterSale117')
          || !sameFields117(counterReversal.quote.fields, counterSaleRestoredQuoteFields117(quoteFields))) {
          return invalid(op, 'bad_fields:counterSale117:datos', current);
        }
        const quoteProblem = validateRecord('quote', counterReversal.quote.fields)
          ?? newImpossibleInstant('quote', quoteFields, counterReversal.quote.fields);
        if (quoteProblem) return invalid(op, quoteProblem, current);
        const originalRow = await readRow(env, 'payment', marker.paymentId);
        if (!originalRow || originalRow.deleted_at) return invalid(op, 'unknown_payment', current);
        const originalFields = parseFields(originalRow);
        const { results: paymentRows } = await env.DB.prepare(
          "SELECT id, fields FROM records WHERE entity = 'payment' AND deleted_at IS NULL AND json_extract(fields, '$.orderId') = ?",
        ).bind(op.entityId).all<{ id: string; fields: string }>();
        const existingReversal = paymentRows.some((row) => {
          const fields = JSON.parse(row.fields) as Fields;
          return fields.reverses === marker.paymentId;
        });
        const registeredReversal = await env.DB.prepare('SELECT payment_id FROM payment_reversal WHERE reverses = ?')
          .bind(marker.paymentId).first();
        if (existingReversal || registeredReversal) return conflict(op, current, 'already_reversed');
        if (paymentRows.length !== 1 || paymentRows[0]!.id !== marker.paymentId) return invalid(op, 'pago_invalido', current);
        if (await readRow(env, 'payment', counterReversal.payment.id)) return invalid(op, 'payment_id_in_use', current);
        const reversalFields = counterReversal.payment.fields;
        const paymentFieldsProblem = paymentProblem(reversalFields, device.uid, nowIso);
        if (paymentFieldsProblem) return invalid(op, paymentFieldsProblem, current);
        if (reversalFields.orderId !== op.entityId || reversalFields.reverses !== marker.paymentId
          || reversalFields.replaces != null || Number(reversalFields.amountCents) >= 0
          || Number(reversalFields.amountCents) !== -Number(originalFields.amountCents)
          || reversalFields.method !== originalFields.method
          || !reversalMatches(reversalFields, originalFields)) {
          return invalid(op, 'reversal_mismatch', current);
        }
        const reversalProblem = counterSaleReversalProblem117({
          orderId: op.entityId, quoteId, orderFields: before, quoteFields,
          payments: [{ id: marker.paymentId, fields: originalFields }],
          actor: device.uid, canSell: can(device, permissionFor('order')),
        });
        if (reversalProblem) return invalid(op, reversalProblem, current);
        // #624: the order carries the server-authorized reversal mark written in this same batch, so it cannot be
        // reactivated later and duplicate the restored draft's sale.
        const reversalMarker = counterReversalMarker117({
          orderId: op.entityId,
          quoteId,
          reversalPaymentId: counterReversal.payment.id,
          originalPaymentId: marker.paymentId,
          cancelledAt: String(merged.cancelledAt ?? ''),
        });
        const markerFields = counterReversalMarkerFields117(reversalMarker);
        Object.assign(merged, markerFields);
        const markedOrderProblem = validateRecord('order', merged)
          ?? newImpossibleInstant('order', before, markerFields);
        if (markedOrderProblem) return invalid(op, markedOrderProblem, current);
        const statements: D1PreparedStatement[] = [applied];
        statements.push(log('payment', counterReversal.payment.id, 'append'));
        statements.push(env.DB.prepare(
          `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
           VALUES ('payment', ?, 1, ?, ?, last_insert_rowid(), last_insert_rowid(), NULL, ?, ?) RETURNING *`,
        ).bind(
          counterReversal.payment.id, op.opId, device.code, JSON.stringify(reversalFields),
          receivedInstants('payment', null, reversalFields, null, nowIso),
        ));
        const paymentIndex = statements.length - 1;
        statements.push(env.DB.prepare('INSERT INTO payment_reversal (reverses, payment_id) VALUES (?, ?)')
          .bind(marker.paymentId, counterReversal.payment.id));
        statements.push(log('quote', quoteId, 'update'));
        statements.push(env.DB.prepare(
          `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid()
           WHERE entity = 'quote' AND id = ? AND revision = ? AND deleted_at IS NULL RETURNING *`,
        ).bind(
          JSON.stringify(counterReversal.quote.fields),
          receivedInstants('quote', quoteFields, counterReversal.quote.fields, quoteRow.received, nowIso, quoteRow.received_fallback ?? null, quoteRow.last_write ?? null),
          op.opId, device.code, quoteId, quoteRow.revision,
        ));
        const quoteIndex = statements.length - 1;
        statements.push(guard());
        statements.push(env.DB.prepare('DELETE FROM order_quote WHERE quote_id = ? AND order_id = ?').bind(quoteId, op.entityId));
        statements.push(log('order', op.entityId, 'update'));
        statements.push(env.DB.prepare(
          `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid()
           WHERE entity = 'order' AND id = ? AND revision = ? AND deleted_at IS NULL RETURNING *`,
        ).bind(
          JSON.stringify(merged),
          receivedInstants('order', before, merged, current.received, nowIso, current.received_fallback ?? null, current.last_write ?? null),
          op.opId, device.code, op.entityId, current.revision,
        ));
        const orderIndex = statements.length - 1;
        statements.push(guard());
        return {
          statements,
          returnedRecords: [paymentIndex, quoteIndex, orderIndex],
          ...(permissionGuard555 && { permissionGuard555 }),
          counterGuard624: await counterGuard624(env, device),
        };
      }
      const removedImageStatements = (() => {
        if (op.entity !== 'quote' || before.draft117 == null) return [];
        const kept = new Set(referenceImages(merged));
        const removed = [...new Set(referenceImages(before))].filter((key) => !kept.has(key));
        if (removed.length === 0) return [];
        const annotation = crypto.randomUUID().replaceAll('-', '');
        return pendingImageStatements(env, removed.map((key) => `${key}.${annotation}`));
      })();
      if (pageVisibilityPlan) {
        const { settingRow, mergedSetting, beforeSetting, meta } = pageVisibilityPlan;
        const pageGuard = await liveEntityGuard117(env, device, permissionFor('setting'));
        const modelUpdate = env.DB.prepare(
          `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid()
           WHERE entity = 'model' AND id = ? AND revision = ? AND deleted_at IS NULL RETURNING *`,
        ).bind(
          JSON.stringify(merged),
          receivedInstants('model', before, merged, current.received, nowIso, current.received_fallback ?? null, current.last_write ?? null),
          op.opId, device.code, op.entityId, current.revision,
        );
        const settingUpdate = env.DB.prepare(
          `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid()
           WHERE entity = 'setting' AND id = ? AND revision = ? AND deleted_at IS NULL RETURNING *`,
        ).bind(
          JSON.stringify(mergedSetting),
          receivedInstants('setting', beforeSetting, mergedSetting, settingRow.received, nowIso, settingRow.received_fallback ?? null, settingRow.last_write ?? null),
          op.opId, device.code, settingRow.id, settingRow.revision,
        );
        const statements: D1PreparedStatement[] = [
          applied,
          log('model', op.entityId, 'update'),
          modelUpdate,
          guard(),
          log('setting', settingRow.id, 'update'),
          settingUpdate,
          guard(),
        ];
        if (meta === null) {
          return {
            statements,
            returnedRecords: [2, 5],
            pageVisibilityGuard117: pageGuard,
          };
        }
        const metaIndex = statements.length + 1;
        const metaLog = log('pageMeta118', 'global', meta.create ? 'create' : 'update');
        const metaWrite = meta.create
          ? env.DB.prepare(
              `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
               VALUES ('pageMeta118', 'global', 1, ?, ?, last_insert_rowid(), last_insert_rowid(), NULL, ?, NULL) RETURNING *`,
            ).bind(op.opId, device.code, JSON.stringify(meta.merged))
          : env.DB.prepare(
              `UPDATE records SET fields = ?, revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid()
               WHERE entity = 'pageMeta118' AND id = 'global' AND revision = ? AND deleted_at IS NULL RETURNING *`,
            ).bind(JSON.stringify(meta.merged), op.opId, device.code, meta.row.revision);
        statements.push(metaLog, metaWrite, guard());
        return {
          statements,
          returnedRecords: [2, 5, metaIndex],
          pageVisibilityGuard117: pageGuard,
        };
      }
      const updateOrder = env.DB.prepare(
        `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?${refundPlan ? ', seq = last_insert_rowid()' : ''}
         WHERE entity = ? AND id = ? AND revision = ? AND deleted_at IS NULL
           ${op.entity === 'material' ? `AND json_extract(fields, '$.mergedInto117') IS NULL ` : ''}AND ${op.entity === 'quote' && merged.draft117 != null && typeof newQuoteClient === 'string' ? CLIENT_ACTIVE_117 : CLIENT_NOT_DELETED}${op.entity === 'quote' && (before.sent117 != null || discardRequested) ? ' AND NOT EXISTS (SELECT 1 FROM order_quote WHERE quote_id = records.id)' : ''}${restoreKey ? ` AND NOT ${activeSameValue555(restoreKey.field)} AND (SELECT COALESCE(MAX(seq), 0) FROM records WHERE entity = ?) = ?` : ''}`,
      ).bind(
        JSON.stringify(merged),
        // Against the stored fields, not the quote rebuilt by acceptedBeforeUnsend: a repeated send date is new here.
        receivedInstants(op.entity, parseFields(current), merged, current.received, nowIso, current.received_fallback ?? null, current.last_write ?? null),
        op.opId, device.code, op.entity, op.entityId, current.revision, newQuoteClient ?? null,
        ...(restoreKey ? [JSON.stringify(restoreKey.values), op.entity, restoreKey.marker] : []),
      );
      const updateLog = log(op.entity, op.entityId, presentations ? PRESENTATIONS_LOG_KIND : 'update');
      const orderWriteGuards = op.entity === 'order'
        ? [orderBinGuard118(env, op.entityId)]
        : op.entity === ORDER_MARKS_ENTITY118
          ? [orderMarksLiveGuard118(env, op.entityId)]
          : op.entity === 'quote'
            ? [quoteBinGuard118(env, op.entityId)]
            : op.entity === QUOTE_MARKS_ENTITY118
              ? [quoteMarksLiveGuard118(env, op.entityId)]
              : [];
      const statements: D1PreparedStatement[] = refundPlan
        ? [
            ...platformReactivationGuard,
            refundPlan.guard,
            ...orderWriteGuards,
            applied,
            // The update takes its new seq from this change_log row as it lands, all inside the same batch.
            updateLog,
            updateOrder,
            guard(),
            ...reservation117,
            ...removedImageStatements,
          ]
        : [
            ...platformReactivationGuard,
            ...(permission555 ? [papeleraPermissionGuard555(env, device, permission555)] : []),
            ...orderWriteGuards,
            applied,
            updateOrder,
            guard(),
            ...reservation117,
            updateLog,
            touchSeq(op.entity, op.entityId),
            ...removedImageStatements,
          ];
      let returnedRecord: number | undefined;
      if (refundPlan) {
        // Same batch as the order and the revision guard: each reversal is written once, with its payment_reversal row.
        // #555: three set-based statements keep the refund lane constant (up to 60 reversals) inside the D1 budget.
        if (refundPlan.reversals.length > 0) {
          const bundle = JSON.stringify(refundPlan.reversals.map(({ paymentId, reversalId, fields }) => ({
            paymentId, reversalId, fields: JSON.stringify(fields),
            received: receivedInstants('payment', null, fields, null, nowIso),
          })));
          statements.push(
            env.DB.prepare(
              `INSERT INTO change_log (entity, entity_id, kind, actor, at)
               SELECT 'payment', json_extract(j.value, '$.reversalId'), 'append', ?, ?
               FROM json_each(?) AS j ORDER BY j.key`,
            ).bind(device.code, nowIso, bundle),
            env.DB.prepare(
              `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
               SELECT 'payment', json_extract(j.value, '$.reversalId'), 1, ?, ?, c.seq, c.seq, NULL,
                 json_extract(j.value, '$.fields'), json_extract(j.value, '$.received')
               FROM json_each(?) AS j
               JOIN change_log c ON c.entity = 'payment' AND c.entity_id = json_extract(j.value, '$.reversalId')
                 AND c.seq > (SELECT seq FROM records WHERE entity = 'order' AND id = ?)
               ORDER BY j.key`,
            ).bind(op.opId, device.code, bundle, op.entityId),
            env.DB.prepare(
              `INSERT INTO payment_reversal (reverses, payment_id)
               SELECT json_extract(j.value, '$.paymentId'), json_extract(j.value, '$.reversalId')
               FROM json_each(?) AS j ORDER BY j.key`,
            ).bind(bundle),
          );
        }
        returnedRecord = statements.length;
        statements.push(env.DB.prepare(
          `SELECT * FROM records
           WHERE (entity = 'order' AND id = ?)
              OR (entity = 'payment' AND last_op_id = ? AND json_extract(fields, '$.orderId') = ? AND deleted_at IS NULL)
           ORDER BY CASE entity WHEN 'order' THEN 0 ELSE 1 END, seq`,
        ).bind(op.entityId, op.opId, op.entityId));
      }
      // #566: cancelling a gift order undoes its redemption in the same batch; its RETURNING row goes back in `related`.
      const relatedRows: number[] = [];
      if (updatedQuoteDiscountPlan118) {
        statements.push(updatedQuoteDiscountPlan118.log);
        relatedRows.push(statements.length);
        statements.push(updatedQuoteDiscountPlan118.record, guard());
      }
      if (cancelMarkPlan118 && !('problem' in cancelMarkPlan118)) {
        statements.push(cancelMarkPlan118.log);
        relatedRows.push(statements.length);
        statements.push(cancelMarkPlan118.record);
      }
      if (giftUndo) {
        relatedRows.push(statements.length + giftUndo.returning);
        statements.push(...giftUndo.statements);
      }
      return {
        statements: clientProfileGuard117 ? [clientProfileGuard117, ...statements] : statements,
        ...(deliveryEdit ? { deliveryEditGuard622: deliveryEditGuard622(deliverySettingRow) } : {}),
        ...(permissionGuard555 && { permissionGuard555 }),
        ...(platformReactivationGuard117 && { platformGuard117: platformReactivationGuard117 }),
        ...(returnedRecord !== undefined && { returnedRecord }),
        ...(relatedRows.length > 0 && { relatedRows }),
        ...(clubGuard117 && { clubGuard117, epochGuarded117: true }),
        ...(orderExtensions117Enabled(env) && trackPermission117 !== null && { epochGuarded117: true }),
        ...(clientProfile ? {
          counterGuard624: await liveEntityGuard117(env, device, permissionFor('client')),
          epochGuarded117: true,
        } : {}),
        ...(discardRequested && {
          quoteDraftDiscard117: true,
          counterGuard624: await quoteDraftDiscardGuard117(env, device),
        }),
      };
    }

    case 'delete': {
      if (!current) return invalid(op, 'unknown_record', null);
      if (op.entity === 'quote' && await quoteBinned118(env, op.entityId)) return invalid(op, 'en_papelera', current);
      if (op.entity === 'order' && await orderBinned118(env, op.entityId)) return invalid(op, 'en_papelera', current);
      if (op.entity === 'quote' && Object.hasOwn(op.fields, DISCARD_117_FIELD)) {
        return invalid(op, 'bad_fields:discard117:estado', current);
      }
      if (op.entity === 'quote' && parseFields(current).draft117 != null) {
        return invalid(op, 'bad_fields:draft117:datos', current);
      }
      if (current.deleted_at) return { opId: op.opId, status: 'applied', record: toRemote(current) };
      // #555: un registro ya archivado no se borra definitivamente desde una cuenta ordinaria. En ramos e insumos
      // tampoco lo borra una administradora por el delete ordinario; en clientes conserva el camino de privacidad
      // administrativa y la retención interna.
      if (isBinEntity117(op.entity) && isBinned555(parseFields(current)) && (op.entity !== 'client' || device.role !== 'admin')) {
        return invalid(op, 'en_papelera', current);
      }
      const giftOutcome = op.entity === 'order'
        ? await giftRedemptionUndo(env, device, op.entityId, parseFields(current), current.revision, op.opId, nowIso, log, guard)
        : null;
      if (giftOutcome && 'reason' in giftOutcome) return invalid(op, giftOutcome.reason, current);
      let giftUndo: GiftUndo | null = null;
      let clubGuard117: ClubGuard117 | null = null;
      if (giftOutcome) {
        if (giftOutcome.clubGuard117 === RETRY) return RETRY;
        clubGuard117 = giftOutcome.clubGuard117;
        giftUndo = giftOutcome.undo;
      }
      // #566: deleting a Club gift (even a delivered one with no undo) still carries the live auth/epoch/row guard.
      if (clubGuard117 === null && op.entity === 'order' && redemptionOfGift(op.entityId) !== null) {
        const guard = await captureClubGuard117(env, {
          rows: [
            { entity: 'order', id: op.entityId },
            { entity: 'redemption', id: redemptionOfGift(op.entityId)! },
          ],
        });
        if (guard === RETRY) return RETRY;
        clubGuard117 = guard;
      }
      const clientDelete = op.entity === 'client';
      if (clientDelete) {
        const activeSql = activeClientProfileGroupSql117('SELECT value FROM json_each(json_array(?))');
        const checked = await env.DB.prepare(
          `SELECT CASE
             WHEN EXISTS (SELECT 1 WHERE ${LIVE_CLIENT_LINK}) THEN 'link'
             WHEN EXISTS (SELECT 1 WHERE ${activeSql}) THEN 'group'
             ELSE 'ok' END AS problem`,
        ).bind(op.entityId, op.entityId).first<{ problem: string }>();
        if (checked?.problem === 'link') return invalid(op, 'bad_fields:clientId:en_uso', current);
        if (checked?.problem === 'group') return invalid(op, 'client_profile_grouped', current);
      }
      // Recheck within the write batch in case another device created a link or a profile group after the read.
      const statements = [
        ...(op.entity === 'quote' ? [quoteBinGuard118(env, op.entityId)] : []),
        ...(op.entity === 'order' ? [orderBinGuard118(env, op.entityId)] : []),
        applied,
        env.DB.prepare(
          `UPDATE records SET deleted_at = ?, fields = '{}', received = NULL, revision = revision + 1, last_op_id = ?, updated_by = ?
           WHERE entity = ? AND id = ? AND revision = ? AND deleted_at IS NULL
             ${op.entity === 'material' ? `AND json_extract(fields, '$.mergedInto117') IS NULL ` : ''}${clientDelete ? `AND NOT ${LIVE_CLIENT_LINK} AND NOT (${activeClientProfileGroupSql117('SELECT value FROM json_each(json_array(?))')})` : ''}`,
        ).bind(
          nowIso, op.opId, device.code, op.entity, op.entityId, current.revision,
          ...(clientDelete ? [op.entityId, op.entityId] : []),
        ),
        guard(),
        log(op.entity, op.entityId, 'delete'),
        touchSeq(op.entity, op.entityId),
      ];
      const clubFields = clubGuard117 ? { clubGuard117, epochGuarded117: true as const } : {};
      if (!giftUndo) return { statements, ...clubFields };
      return { statements: [...statements, ...giftUndo.statements], relatedRows: [statements.length + giftUndo.returning], ...clubFields };
    }

    case 'append': {
      if (current) return current.deleted_at ? gone(op, current) : invalid(op, 'id_in_use', current);
      const { orderId, reverses, replaces } = op.fields;
      const problem = paymentProblem(op.fields, device.uid, nowIso);
      if (problem) return invalid(op, problem, null);
      if (typeof orderId !== 'string') return invalid(op, 'bad_payment', null);
      const order = await readRow(env, 'order', orderId);
      if (!order) return invalid(op, 'unknown_order', null);
      // Delete wins: a payment for a deleted order is rejected as gone.
      if (order.deleted_at) return gone(op, null);
      if (await orderBinned118(env, orderId)) return invalid(op, 'en_papelera', null);
      const statements = [applied, log('payment', op.entityId, 'append'), insertRecord(op.fields, { entity: 'order', id: orderId })];
      if (typeof reverses === 'string') {
        const original = await readRow(env, 'payment', reverses);
        if (!original || original.deleted_at) return invalid(op, 'unknown_payment', null);
        const originalFields = parseFields(original);
        if (!reversalMatches(op.fields, originalFields)) {
          return invalid(op, 'reversal_mismatch', null);
        }
        const existing = await env.DB.prepare('SELECT payment_id FROM payment_reversal WHERE reverses = ?').bind(reverses).first();
        if (existing) return conflict(op, original, 'already_reversed');
        statements.push(env.DB.prepare('INSERT INTO payment_reversal (reverses, payment_id) VALUES (?, ?)').bind(reverses, op.entityId));
      }
      if (typeof replaces === 'string') {
        const original = await readRow(env, 'payment', replaces);
        if (!original || original.deleted_at) return invalid(op, 'unknown_payment', null);
        const originalFields = parseFields(original);
        // #550: a replacement is recorded now; the corrected day travels in effectiveDate. Its createdAt may not claim it
        // was captured before the payment it replaces (beyond the same clock margin), nor in the future beyond the
        // server's clock tolerance, so it cannot backdate or postdate the audit.
        const createdAtProblem = paymentCreatedAtProblem(op.fields, Date.parse(nowIso), originalFields);
        if (createdAtProblem) return invalid(op, createdAtProblem, null);
        if (
          replaces === op.entityId
          || originalFields.orderId !== orderId
          || originalFields.reverses
          || Number(originalFields.amountCents) <= 0
          || Number(originalFields.amountCents) !== Number(op.fields.amountCents)
          || Number(op.fields.amountCents) <= 0
          || originalFields.method !== op.fields.method
          || String(originalFields.effectiveDate) === String(op.fields.effectiveDate)
        ) {
          return invalid(op, 'replacement_mismatch', null);
        }
        const existing = await env.DB.prepare('SELECT payment_id FROM payment_reversal WHERE reverses = ?')
          .bind(replaces).first<{ payment_id: string }>();
        if (existing) {
          const prior = await readRow(env, 'payment', existing.payment_id);
          const priorFields = prior ? parseFields(prior) : {};
          return conflict(op, null, typeof priorFields.replaces === 'string' ? 'already_replaced' : 'already_reversed');
        }
        const already = await env.DB.prepare(
          "SELECT 1 AS ok FROM records WHERE entity = 'payment' AND deleted_at IS NULL AND json_extract(fields, '$.replaces') = ?",
        ).bind(replaces).first();
        if (already) return conflict(op, null, 'already_replaced');
        statements.push(env.DB.prepare('INSERT INTO payment_reversal (reverses, payment_id) VALUES (?, ?)').bind(replaces, op.entityId));
      }
      return { statements, returnedRecord: 2 };
    }

    case 'accept_merge': {
      const otherId = op.fields.otherClientId;
      if (typeof otherId !== 'string' || otherId === op.entityId) return invalid(op, 'bad_merge', current ? current : null);
      const other = await readRow(env, 'client', otherId);
      if (!current || !other) return invalid(op, 'unknown_client', current);
      const profileHistorySql = clientProfileGroupHistorySql117('SELECT value FROM json_each(json_array(?, ?))');
      const profileAndLink = await env.DB.prepare(
        `SELECT (${profileHistorySql}) AS profile_grouped,
                (SELECT alias_id FROM client_alias
                 WHERE (alias_id = ? AND target_id = ?) OR (alias_id = ? AND target_id = ?)
                 LIMIT 1) AS alias_id`,
      )
        .bind(current.id, other.id, current.id, other.id, other.id, current.id)
        .first<{ profile_grouped: number; alias_id: string | null }>();
      if (profileAndLink?.profile_grouped) return invalid(op, 'client_profile_grouped', current);
      // Merges are idempotent in both directions: the older record is always the one kept.
      if (profileAndLink?.alias_id) return { opId: op.opId, status: 'applied', record: toRemote(current) };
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
            `UPDATE records SET deleted_at = ?, fields = '{}', received = NULL, revision = revision + 1, last_op_id = ?, updated_by = ?
             WHERE entity = 'client' AND id = ? AND revision = ? AND deleted_at IS NULL
               AND NOT (${profileHistorySql})`,
          ).bind(nowIso, op.opId, device.code, drop.id, drop.revision, current.id, other.id),
          guard(),
          log('client', drop.id, 'merge'),
          touchSeq('client', drop.id),
        ],
      };
    }
  }
}

type GiftUndo = { statements: D1PreparedStatement[]; returning: number };
type GiftUndoOutcome117 = { undo: GiftUndo | null; clubGuard117: ClubGuard117 | typeof RETRY };

/**
 * #566 M4: Pedidos cancels or deletes a gift order of the Club. Its active redemption is undone in the same write, so
 * the stamps come back and the phone, which already reads a cancelled gift as an undone redemption, agrees with the
 * server; a new redemption of that card is then a redo, never `id_in_use`. The undo follows the rules of «Deshacer
 * canje»: a later active card refuses it (`no_es_la_ultima`), and a revision that changed is a conflict. A delivered
 * gift keeps its redemption: deleting it never gives the stamps back. Returns the statements to append (the log, the
 * conditional UPDATE whose RETURNING row goes back in `related`, its guard), the snapshot guard for the group
 * decision (also when a later card keeps the redemption), the reason to refuse, or null when the order is not the
 * gift of an active redemption.
 */
async function historicalGiftRedemption(env: Env, orderId: string): Promise<boolean> {
  const id = redemptionOfGift(orderId);
  if (id === null) return false;
  const row = await readRow(env, 'redemption', id);
  if (!row || row.deleted_at) return false;
  return parseFields(row).historical === true;
}

async function giftRedemptionUndo(
  env: Env,
  device: DeviceContext,
  orderId: string,
  gift: Fields,
  giftRevision: number,
  opId: string,
  nowIso: string,
  log: (entity: EntityName, id: string, kind: string) => D1PreparedStatement,
  guard: () => D1PreparedStatement,
): Promise<GiftUndoOutcome117 | { reason: string } | null> {
  const id = redemptionOfGift(orderId);
  const state = String(gift.state ?? '');
  if (id === null || gift.gift !== true) return null;
  const row = await readRow(env, 'redemption', id);
  if (row && !row.deleted_at && parseFields(row).historical === true) return { reason: 'regalo_historico' };
  if (state === 'entregado' || state === 'cancelado') return null;
  if (!row || row.deleted_at) return null;
  const before = parseFields(row);
  if (before.giftOrderId !== orderId || before.undoneAt != null) return null;
  const merged: Fields = { ...before, undoneAt: nowIso };
  const seedClientId = String(before.clientId ?? '');
  const group = await readClubGroup(env.DB, seedClientId);
  const check = checkRedemptionUndo({
    group,
    redemption: { id, ...merged } as unknown as ClubRedemption,
    baseRevision: row.revision,
    gift: { id: orderId, state, revision: giftRevision },
    cancel: { orderId, state: 'cancelado', baseRevision: giftRevision },
  });
  const captureGuard = () => captureClubGuard117(env, {
    seedClientId,
    group,
    rows: [{ entity: 'order', id: orderId }, { entity: 'redemption', id }],
  });
  if (!check.ok) {
    // m-a: cancelling the gift of an earlier card while a later one is active keeps the redemption and the newer card;
    // the gift is cancelled like a delivered one, without undoing stamps. The app says the redemption is kept.
    if (check.reason === 'no_es_la_ultima') return { undo: null, clubGuard117: await captureGuard() };
    return { reason: check.reason === 'conflicto' ? 'conflict' : check.reason };
  }
  const undo: GiftUndo = {
    statements: [
      log('redemption', id, 'update'),
      env.DB.prepare(
        `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid()
         WHERE entity = 'redemption' AND id = ? AND revision = ? AND deleted_at IS NULL RETURNING *`,
      ).bind(
        JSON.stringify(merged),
        receivedInstants('redemption', before, merged, row.received, nowIso, row.received_fallback ?? null, row.last_write ?? null),
        opId, device.code, id, row.revision,
      ),
      guard(),
    ],
    returning: 1,
  };
  return { undo, clubGuard117: await captureGuard() };
}

type PresentationEntry117 = Record<string, unknown>;

function hasPresentationBinField117(entry: unknown): boolean {
  return entry !== null
    && typeof entry === 'object'
    && !Array.isArray(entry)
    && (Object.hasOwn(entry, 'binnedAt117') || Object.hasOwn(entry, 'previousActive117'));
}

function parsePresentationList117(fields: Fields): PresentationEntry117[] | null {
  const raw = fields.presentations;
  if (raw == null) return [];
  if (typeof raw !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as PresentationEntry117[] : null;
  } catch {
    return null;
  }
}

interface PresentationBinCheck117 {
  /** True when the valid update changes bin metadata of an existing or added presentation. */
  metadataChanged: boolean;
  problem: string | null;
}

/**
 * #609: nested presentation bin metadata belongs to an explicit admin action. Ordinary edits keep the mark
 * untouched and remain valid for the catalog permission. A retired presentation id cannot be physically removed.
 */
function presentationBinCheck117(before: Fields, after: Fields, isAdmin: boolean): PresentationBinCheck117 {
  const previous = parsePresentationList117(before);
  const next = parsePresentationList117(after);
  // Malformed lists are left to the shared dictionary, which rejects the whole record.
  if (previous === null || next === null) return { metadataChanged: false, problem: null };

  const previousById = new Map<string, PresentationEntry117>();
  for (const entry of previous) {
    if (entry !== null && typeof entry === 'object' && !Array.isArray(entry) && typeof entry.id === 'string') {
      previousById.set(entry.id, entry);
    }
  }
  const nextById = new Map<string, PresentationEntry117>();
  for (const entry of next) {
    if (entry !== null && typeof entry === 'object' && !Array.isArray(entry) && typeof entry.id === 'string') {
      nextById.set(entry.id, entry);
    }
  }

  let metadataChanged = false;
  for (const [id, entry] of previousById) {
    const current = nextById.get(id);
    if (!current) {
      // A binned row stays in the list so recipes and quotes keep their identity and price.
      if (Object.hasOwn(entry, 'binnedAt117')) return { metadataChanged: false, problem: 'bad_fields:presentations:retirada' };
      continue;
    }
    const fieldsChanged = (['binnedAt117', 'previousActive117'] as const).some((field) =>
      Object.hasOwn(entry, field) !== Object.hasOwn(current, field) || entry[field] !== current[field]);
    if (fieldsChanged) metadataChanged = true;
  }
  for (const [id, entry] of nextById) {
    if (!previousById.has(id) && hasPresentationBinField117(entry)) metadataChanged = true;
  }
  return { metadataChanged, problem: metadataChanged && !isAdmin ? 'forbidden' : null };
}

/**
 * #622 local live guard in the style of #555: SQL boolean that is true when the session no longer has the current
 * right (revoked device, inactive/removed account, missing permission or workshop mismatch). It shares the exact
 * account/session/permission/workshop criterion of #555, where a collaborator qualifies when she holds the permission.
 */
function sessionInvalid622(
  env: Env,
  device: DeviceContext,
  permission: string | null,
  placeholder: (position: number) => string = () => '?',
): { sql: string; params: unknown[] } {
  return papeleraPermissionInvalid555(env, device, { allowOwnUndo: true, permission }, placeholder);
}

async function currentSessionInvalid622Now(env: Env, device: DeviceContext, permission: string | null): Promise<boolean> {
  const invalid = sessionInvalid622(env, device, permission);
  const row = await env.DB.prepare(`SELECT ${invalid.sql} AS invalid`).bind(...invalid.params)
    .first<{ invalid: number | boolean }>();
  return Boolean(row?.invalid);
}

type ClubSessionState117 = 'ok' | 'sin_permiso' | 'forbidden';

/**
 * #566: one query that separates a revoked/inactive session (minimal forbidden rejection) from a still-active
 * collaborator who only lost the Club permission (`sin_permiso`). Mirrors `papeleraPermissionInvalid555`.
 */
function clubSessionStateQuery117(
  env: Env,
  device: DeviceContext,
  permission: string | null,
): { sql: string; params: unknown[] } {
  const params: unknown[] = [device.id, device.uid];
  const workshop = env.isolatedWorkshop?.id;
  const workshopClause = typeof workshop === 'string'
    ? ` OR NOT EXISTS (SELECT 1 FROM meta WHERE key = 'workshop_id' AND value = ?)`
    : '';
  if (typeof workshop === 'string') params.push(workshop);
  const permissionClause = permission === null
    ? '1'
    : `EXISTS (
        SELECT 1 FROM session s, json_each(CASE WHEN json_valid(s.permissions) THEN s.permissions ELSE '[]' END)
        WHERE value = ?
      )`;
  if (permission !== null) params.push(permission);
  const sql = `WITH session AS (
      SELECT a.role AS role, a.permissions AS permissions
      FROM devices d
      JOIN accounts a ON a.uid = d.uid
      JOIN allowlist l ON l.uid = d.uid
      WHERE d.id = ? AND d.uid = ? AND d.revoked_at IS NULL
        AND a.status = 'activa' AND a.removed_at IS NULL
        AND a.role IN ('admin', 'colaboradora')
    )
    SELECT CASE
      WHEN NOT EXISTS (SELECT 1 FROM session)${workshopClause} THEN 'forbidden'
      WHEN EXISTS (SELECT 1 FROM session WHERE role = 'admin') THEN 'ok'
      WHEN ${permissionClause} THEN 'ok'
      ELSE 'sin_permiso'
    END AS state`;
  return { sql, params };
}

async function currentClubSessionState117(
  env: Env,
  device: DeviceContext,
  permission: string | null,
): Promise<ClubSessionState117> {
  const query = clubSessionStateQuery117(env, device, permission);
  const row = await env.DB.prepare(query.sql).bind(...query.params).first<{ state: string }>();
  return row?.state === 'forbidden' ? 'forbidden' : row?.state === 'sin_permiso' ? 'sin_permiso' : 'ok';
}

/** Exact rule-source precondition: same present row (revision, deletion and fields) or still absent. */
function deliverySettingChanged622(setting: DeliveryEditSettingSnapshot622): { sql: string; params: unknown[] } {
  if (!setting.present) {
    return {
      sql: "EXISTS (SELECT 1 FROM records WHERE entity = 'setting' AND id = ?)",
      params: [SETTING_ID],
    };
  }
  return {
    sql: `NOT EXISTS (
      SELECT 1
      FROM records
      WHERE entity = 'setting' AND id = ? AND revision = ? AND deleted_at IS ? AND fields = ?
    )`,
    params: [SETTING_ID, setting.revision, setting.deletedAt, setting.fields],
  };
}

function deliveryEditGuardStatements622(
  env: Env,
  device: DeviceContext,
  guard: DeliveryEditGuard622,
): D1PreparedStatement[] {
  const session = sessionInvalid622(env, device, guard.permission);
  const setting = deliverySettingChanged622(guard.setting);
  return [
    env.DB.prepare(`INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE ${session.sql}`).bind(...session.params),
    env.DB.prepare(`INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE ${setting.sql}`).bind(...setting.params),
  ];
}

function deliveryEditGuard622(row: RecordRow | null): DeliveryEditGuard622 {
  return {
    setting: row === null
      ? { present: false }
      : { present: true, revision: row.revision, deletedAt: row.deleted_at, fields: row.fields },
    permission: permissionFor('order') ?? null,
  };
}

/**
 * Presentation chains may only follow a predecessor whose own presentation write (or material creation) is proven
 * by the server, never an ordinary update such as a rename that happens to share the device and last_op_id (#611).
 * The proof lives in the change_log row that records.seq already points to: no extra row per material.
 */
async function presentationPredecessor(env: Env, op: Operation, current: RecordRow, device: DeviceContext): Promise<boolean> {
  if (op.entity !== 'material' || op.prevOpId == null) return false;
  if (current.last_op_id !== op.prevOpId || current.updated_by !== device.code) return false;
  const proof = await env.DB.prepare('SELECT seq, entity, entity_id, actor, kind FROM change_log WHERE seq = ?')
    .bind(current.seq)
    .first<{ seq: number; entity: string; entity_id: string; actor: string | null; kind: string }>();
  return proof !== null
    && proof.seq === current.seq
    && proof.entity === 'material'
    && proof.entity_id === current.id
    && proof.actor === device.code
    && proof.actor === current.updated_by
    && (proof.kind === PRESENTATIONS_LOG_KIND || proof.kind === 'create');
}

type PreparedOrder = {
  fields: Fields;
  extra: D1PreparedStatement[];
  quoteWrites: D1PreparedStatement[];
  quoteRevision: number;
  /** #624: counter sale writes the paired draft in the same batch and returns it with the order/payment. */
  counterSale?: boolean;
  /** #648: booking order create also updated the quote's clientId in the same batch. */
  bookingClientLink?: boolean;
  /** #635: exact sale marker checkout must find on the quote this batch updated. */
  quoteCheckoutMarker?: string;
  dependency?: { entity: EntityName; id: string; revision?: number };
  /** Statements that must run before inserting the order, such as the atomic platform reference guard. */
  beforeInsert?: D1PreparedStatement[];
  /** #94: platform order create permission guard, inspected after a batch abort. */
  platformGuard117?: PlatformOrderGuard117;
};

async function prepareOrder(
  env: Env,
  device: DeviceContext,
  op: Operation,
  nowIso: string,
  log: (entity: EntityName, id: string, kind: string) => D1PreparedStatement,
  requestEpoch?: string,
): Promise<PreparedOrder | OpResult> {
  const { quoteId, folio: requested, state, origin } = op.fields;
  const incomingBookingRaw: unknown = (op.fields as Record<string, unknown>).booking117;
  const counterSale = counterSaleOf(op);
  const counterFlow = counterSale !== undefined;
  if (origin === PLATFORM_ORIGIN_117) return preparePlatformOrder117(env, device, op, nowIso, requestEpoch);
  if (op.redemption) {
    if (op.fields.quoteId !== undefined && op.fields.quoteId !== null) return invalid(op, 'bad_gift', null);
    if (op.fields.gift !== true) return invalid(op, 'bad_gift', null);
    // A delivered gift is only the one of a historical redemption. Whether that redemption really is the legacy upload
    // (made before the cutoff, inside the club dates, not after the server's clock, delivered when redeemed) is decided
    // by `checkRedemptionCreate` before anything is written, after `id_in_use`, so the op is refused with
    // `historico_invalido` and this order never stored (re-revisión v3).
    const historical = op.redemption?.fields.historical === true;
    const allowedStates = historical ? ['entregado'] : ['pendiente_anticipo', 'confirmado'];
    if (!allowedStates.includes(String(state)) || JSON.parse(String(op.fields.stateHistory)).length) {
      return invalid(op, 'bad_state_transition', null);
    }
    const now = Date.parse(nowIso);
    const problem = auditDateProblem(op.fields, now, 'createdAt') ?? orderAuditProblem({}, op.fields, device.uid, now);
    if (problem) return invalid(op, problem, null);
    if (op.initialPayment || op.fields.booking117 != null) return invalid(op, 'bad_gift', null);
    const { imageNotes: _imageNotes, ...orderFields } = op.fields;
    const n = typeof requested === 'string' ? folioNumber(requested) : null;
    if (typeof requested !== 'string' || !FOLIO_PATTERN.test(requested) || n === null || !requested.startsWith(`${device.code}-`)) {
      return invalid(op, 'bad_folio', null);
    }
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
      fields: { ...orderFields, folio, folioReview: review },
      quoteRevision: 0,
      quoteWrites: [],
      extra: [
        env.DB.prepare('INSERT INTO folios (folio, order_id) VALUES (?, ?)').bind(folio, op.entityId),
        env.DB.prepare('UPDATE devices SET folio_high = MAX(folio_high, ?) WHERE id = ?').bind(n, device.id),
      ],
    };
  }
  if (typeof quoteId !== 'string') return invalid(op, 'missing_quote', null);
  if (!['pendiente_anticipo', 'confirmado'].includes(String(state)) || JSON.parse(String(op.fields.stateHistory)).length) {
    return invalid(op, 'bad_state_transition', null);
  }
  const now = Date.parse(nowIso);
  const problem = auditDateProblem(op.fields, now, 'createdAt') ?? orderAuditProblem({}, op.fields, device.uid, now);
  if (problem) return invalid(op, problem, null);
  if (op.initialPayment) {
    const fields = op.initialPayment.fields;
    const initialProblem = paymentProblem(fields, device.uid, nowIso);
    if (initialProblem) return invalid(op, initialProblem, null);
    if (fields.orderId !== op.entityId || fields.reverses || fields.replaces || state !== 'confirmado') return invalid(op, 'bad_initial_payment', null);
  } else if (state === 'confirmado' && !hasAdvanceOverride([], overridesOf(op.fields))) {
    return invalid(op, 'advance_reason_required', null);
  }
  const { quote, marks: quoteMarks } = await readQuoteAndMarks118(env, quoteId);
  const before = quote && !quote.deleted_at ? parseFields(quote) : null;
  // R1: a paired draft in "Revisar precio" (base <= descuento, finalPriceCents:null) never books, sells or charges.
  if (before?.draft117 != null && before.finalPriceCents === null) {
    return invalid(op, 'bad_fields:quoteDiscount118:estado', null);
  }
  // #647: a quote in Papelera is inert for Apartar, Mostrador or any conversion. The combined read keeps the D1
  // budget unchanged and the batch guard repeats the check atomically if the sidecar lands while planning.
  if (quoteMarks !== null && !quoteMarks.deleted_at && isQuoteBinned118(parseFields(quoteMarks))) {
    return invalid(op, 'en_papelera', null);
  }
  // #635: a marked draft is inert for Apartar or Mostrador; no order or payment may originate from it.
  if (hasDiscard117(before)) return invalid(op, 'bad_fields:discard117:estado', null);
  if (op.fields.booking117 != null && (before == null || quote?.deleted_at)) {
    return invalid(op, 'bad_fields:booking117:datos', null);
  }
  if (before?.draft117 != null && !counterFlow) {
    const workshop = env.isolatedWorkshop?.id;
    if (typeof workshop !== 'string' || !readSentFields117(before, { workshop, proposal: quoteId, session: 'server' })) {
      return invalid(op, 'bad_fields:booking117:datos', null);
    }
  }
  if (quote?.deleted_at || before?.status === 'aceptada' || before?.draft117 != null || incomingBookingRaw != null) {
    // The reservation is never released, even when one of the two records was deleted.
    const winner = await env.DB.prepare(
      "SELECT r.* FROM order_quote q JOIN records r ON r.entity = 'order' AND r.id = q.order_id WHERE q.quote_id = ?",
    ).bind(quoteId).first<RecordRow>();
    if (winner) return conflict(op, winner, 'order_exists');
  }
  if (quote?.deleted_at) return gone(op, null);
  const bookingFlow = !counterFlow && (before?.draft117 != null || incomingBookingRaw != null);
  const incomingBooking = incomingBookingRaw != null ? readBooking117(incomingBookingRaw) : null;
  if (bookingFlow && (before?.draft117 == null || incomingBookingRaw == null || incomingBooking == null)) {
    return invalid(op, 'bad_fields:booking117:datos', null);
  }
  if (bookingFlow && op.counterQuote) return invalid(op, 'bad_fields:draft117:datos', null);
  let accepted = before;
  let quoteRevision = quote?.revision ?? 0;
  const quoteWrites: D1PreparedStatement[] = [];
  let bookingClientLink = false;
  if (op.bookingClient117) {
    if (!bookingFlow || !before || !quote || before.draft117 == null || before.answer117 == null
      || op.fields.booking117 == null || op.counterQuote) {
      return invalid(op, 'bad_fields:bookingClient117:datos', null);
    }
    const link = op.bookingClient117;
    if (op.fields.clientId !== link.clientId) return invalid(op, 'bad_fields:bookingClient117:datos', null);
    const chained = link.prevOpId != null && quote.last_op_id === link.prevOpId && quote.updated_by === device.code;
    if (link.baseRevision !== quoteRevision && !chained) return invalid(op, 'stale_quote_revision', null);
    const clientProblem = await liveClientProblem(env, link.clientId);
    if (clientProblem) return invalid(op, clientProblem, null);
    const nextAccepted: Fields = { ...before, clientId: link.clientId };
    if (validateRecord('quote', nextAccepted)) return invalid(op, 'bad_fields:bookingClient117:datos', null);
    accepted = nextAccepted;
    quoteWrites.push(log('quote', quoteId, 'update'));
    quoteWrites.push(env.DB.prepare(
      `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid()
       WHERE entity = 'quote' AND id = ? AND revision = ? AND deleted_at IS NULL RETURNING *`,
    ).bind(
      JSON.stringify(accepted),
      receivedInstants('quote', before, accepted, quote.received, nowIso, quote.received_fallback ?? null, quote.last_write ?? null),
      op.opId, device.code, quoteId, quoteRevision,
    ));
    quoteRevision += 1;
    bookingClientLink = true;
  }
  if (counterFlow) {
    if (!counterSale || !before || !quote || before.draft117 == null) return invalid(op, 'bad_fields:draft117:datos', null);
    if (op.counterQuote || incomingBookingRaw != null || op.fields.booking117 != null) return invalid(op, 'bad_fields:booking117:datos', null);
    if (origin !== 'propio' || before.entry === 'mostrador') return invalid(op, 'bad_quote_origin', null);
    if (before.status !== 'borrador') return invalid(op, 'bad_state_transition', null);
    if (before.createdBy !== device.uid) return invalid(op, 'bad_fields:createdBy:autor', null);
    if (before.anonymizedAt) return invalid(op, 'anonymized', null);
    if (before.sent117 != null || before.answer117 != null || before.sentAt != null || before.validUntil != null) {
      return invalid(op, 'bad_fields:draft117:estado', null);
    }
    if (before.counterSale117 != null) return invalid(op, 'already_sold', null);
    const chained = counterSale.prevOpId != null && quote.last_op_id === counterSale.prevOpId && quote.updated_by === device.code;
    if (counterSale.baseRevision !== quoteRevision && !chained) return invalid(op, 'stale_quote_revision', null);
    accepted = { ...counterSale.fields };
    if (counterSaleQuoteUpdateProblem117(before, accepted)) return invalid(op, 'bad_fields:counterSale117:datos', null);
    const marker = readCounterSaleMarker117(accepted);
    if (!marker || marker.createdAt !== op.fields.createdAt
      || marker.orderId !== op.entityId || marker.deliverNow !== counterSale.deliverNow
      || marker.paymentId !== op.initialPayment?.id || marker.amountCents !== Number(accepted.finalPriceCents)
      || marker.method !== op.initialPayment?.fields.method || marker.folio !== requested) {
      return invalid(op, 'bad_fields:counterSale117:datos', null);
    }
    const saleProblem = validateRecord('quote', accepted)
      ?? newImpossibleInstant('quote', before, accepted)
      ?? validateQuoteUpdate(before, accepted, now);
    if (saleProblem) return invalid(op, saleProblem, null);
    const eligibility = counterSaleEligibilityProblem117({
      quoteId, fields: before, actor: device.uid, canSell: can(device, permissionFor('order')),
    });
    if (eligibility) return invalid(op, eligibility === 'borrador_ya_vendido' ? 'already_sold' : 'bad_fields:counterSale117:datos', null);
  }
  if (op.counterQuote) {
    if (origin !== 'mostrador') return invalid(op, 'bad_quote_origin', null);
    const counter = op.counterQuote;
    if (before?.draft117 != null || op.counterQuote?.fields.draft117 != null) return invalid(op, 'bad_fields:draft117:datos', null);
    if (quote && before?.status !== 'borrador') return invalid(op, 'bad_state_transition', null);
    // The retention cleared the draft: a counter sale would write its personal fields back (D-019, #97).
    if (before?.anonymizedAt) return invalid(op, 'anonymized', null);
    const chained = quote && counter.prevOpId != null && quote.last_op_id === counter.prevOpId && quote.updated_by === device.code;
    if (counter.baseRevision !== quoteRevision && !chained) return invalid(op, 'stale_quote_revision', null);
    accepted = { ...counter.fields };
    if (before && !Object.hasOwn(accepted, 'imageNotes')) preserveImageNotes(before, accepted);
    if (accepted.entry !== 'mostrador' || accepted.status !== 'aceptada' || accepted.createdBy !== device.uid) {
      return invalid(op, 'bad_quote_origin', null);
    }
    const counterProblem = validateRecord('quote', accepted)
      ?? newImpossibleInstant('quote', before, accepted)
      ?? auditDateProblem(accepted, now, 'createdAt')
      ?? (before
        ? (changedImmutableField('quote', before, accepted) ? 'immutable_quote' : validateQuoteUpdate(before, accepted, now))
        : quoteShareSnapshot(accepted) ?? quoteDates(accepted, undefined, now));
    // A counter sale creates or changes a quote too: it never points at an erased client (sync-perdidas, m5). An order of
    // a quote accepted before its client was erased is not refused: the sale already happened.
    const newCounterClient = accepted.clientId !== before?.clientId ? accepted.clientId ?? null : null;
    const counterClient = counterProblem ?? await deletedClientProblem(env, newCounterClient);
    if (counterClient) return invalid(op, counterClient, null);
    quoteWrites.push(log('quote', quoteId, quote ? 'update' : 'create'));
    if (quote) {
      // A stale revision or a quote moved to Papelera must abort, even if another writer changed the draft meanwhile.
      quoteWrites.push(env.DB.prepare(
        `UPDATE records SET fields = CASE WHEN revision = ? AND deleted_at IS NULL AND ${CLIENT_NOT_DELETED}
           AND NOT EXISTS (
             SELECT 1 FROM records m WHERE m.entity = 'quoteMarks118' AND m.id = ? AND m.deleted_at IS NULL
               AND json_extract(m.fields, '$.binnedAt117') IS NOT NULL
           ) THEN ? END, received = ?,
         revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid() WHERE entity = 'quote' AND id = ?`,
      ).bind(quoteRevision, quoteId, newCounterClient, JSON.stringify(accepted), receivedInstants('quote', before, accepted, quote.received, nowIso, quote.received_fallback ?? null, quote.last_write ?? null), op.opId, device.code, quoteId));
    } else {
      quoteWrites.push(env.DB.prepare(
        `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
         VALUES ('quote', ?, 1, ?, ?, last_insert_rowid(), last_insert_rowid(), NULL, CASE WHEN ${CLIENT_NOT_DELETED} THEN ? END, ?)`,
      ).bind(quoteId, op.opId, device.code, newCounterClient, JSON.stringify(accepted), receivedInstants('quote', null, accepted, null, nowIso)));
    }
    quoteRevision += 1;
  }
  if (!accepted) return invalid(op, 'unknown_quote', null);
  if (!bookingFlow && !counterFlow && accepted.status !== 'aceptada') return invalid(op, 'quote_not_accepted', null);
  if ((accepted.entry === 'mostrador') !== (origin === 'mostrador')) return invalid(op, 'bad_quote_origin', null);
  let agreed: ReturnType<typeof agreedOrder117> = null;
  if (bookingFlow) {
    if (incomingBooking == null || before?.draft117 == null) return invalid(op, 'bad_fields:booking117:datos', null);
    if (state !== 'confirmado') return invalid(op, 'bad_state_transition', null);
    const workshop = env.isolatedWorkshop?.id;
    if (typeof workshop !== 'string') return invalid(op, 'bad_fields:booking117:datos', null);
    agreed = agreedOrder117(accepted, { workshop, proposal: quoteId, session: 'server' });
    if (agreed == null || !matchesAgreed117(op.fields, agreed)) return invalid(op, 'bad_fields:booking117:datos', null);
    if (incomingBooking.extras && !(await validExtrasCatalog545(incomingBooking.extras, (entity, id) => readRecord(env, entity, id), localDate(new Date(String(op.fields.createdAt)))))) return invalid(op, 'bad_fields:booking117:datos', null);
    const orderRaw = op.fields as Record<string, unknown>;
    const total = Number(orderRaw.itemsCents ?? 0) + Number(orderRaw.shippingCents ?? 0);
    let receivedCents = 0;
    if (incomingBooking.paidAt != null) {
      if (op.initialPayment == null) return invalid(op, 'bad_initial_payment', null);
      const paidMs = Date.parse(incomingBooking.paidAt);
      // A phone clock running ahead must not reject a payment marked "now" (same margin as answer117).
      if (!Number.isFinite(paidMs) || paidMs > now + FUTURE_DATE_MARGIN_MS) return invalid(op, 'bad_initial_payment', null);
      const paymentFields = op.initialPayment.fields as Record<string, unknown>;
      if (paymentFields.effectiveDate !== localDate(new Date(paidMs))) return invalid(op, 'bad_initial_payment', null);
      receivedCents = Number(paymentFields.amountCents);
      if (!Number.isFinite(total) || !Number.isFinite(receivedCents) || receivedCents <= 0 || receivedCents > total) {
        return invalid(op, 'bad_initial_payment', null);
      }
    } else if (op.initialPayment != null) {
      return invalid(op, 'bad_initial_payment', null);
    }
    if (Number.isFinite(total)) {
      const suggested = (BigInt(total) * BigInt(agreed.percent) + BigInt(50)) / BigInt(100);
      if (BigInt(receivedCents) < suggested && !hasAdvanceOverride([], overridesOf(op.fields))) {
        return invalid(op, 'advance_reason_required', null);
      }
    }
    const shipping = orderRaw.modality;
    if (shipping === 'envio') {
      const recipient = orderRaw.recipientName;
      if (!incomingBooking.zone || typeof recipient !== 'string' || recipient.trim().length === 0) {
        return invalid(op, 'bad_fields:booking117:datos', null);
      }
    } else if (shipping === 'recoleccion') {
      const pickup = orderRaw.deliveryTime;
      if ((pickup !== null && (typeof pickup !== 'string' || pickup.trim().length === 0))
        || Number(orderRaw.shippingCents) !== 0) {
        return invalid(op, 'bad_fields:booking117:datos', null);
      }
    } else {
      return invalid(op, 'bad_fields:booking117:datos', null);
    }
  } else if (counterFlow) {
    if (state !== 'confirmado') return invalid(op, 'bad_state_transition', null);
    if (!op.initialPayment) return invalid(op, 'bad_initial_payment', null);
    const total = Number(accepted.finalPriceCents);
    if (Number(op.fields.totalCents) !== total || Number(op.fields.itemsCents) !== total || Number(op.fields.shippingCents) !== 0
      || op.fields.modality !== 'recoleccion' || origin !== 'propio') {
      return invalid(op, 'quote_snapshot:totalCents', null);
    }
    if (Number(op.initialPayment.fields.amountCents) !== total || total <= 0 || !Number.isSafeInteger(total)) {
      return invalid(op, 'bad_initial_payment', null);
    }
  }
  const snapshot: Fields = agreed ? { ...agreed.snapshot } : orderQuoteSnapshot(accepted);
  if (agreed && incomingBooking?.extras) {
    const base = Number(agreed.snapshot.itemsCents);
    snapshot.itemsCents = base + extrasCents545(incomingBooking.extras, base);
  }
  const { imageNotes, ...orderFields } = op.fields;
  const mismatch = Object.keys(snapshot).find((key) => key !== 'imageNotes' && (orderFields[key] ?? null) !== snapshot[key]);
  if (mismatch) return invalid(op, `quote_snapshot:${mismatch}`, null);
  if (imageNotes !== undefined && imageNotes !== (snapshot.imageNotes ?? null)) {
    return invalid(op, 'quote_snapshot:imageNotes', null);
  }
  if (agreed?.folio != null) {
    const reservedFolio = agreed.folio;
    if (typeof requested !== 'string' || requested !== reservedFolio || !FOLIO_PATTERN.test(reservedFolio)) {
      return invalid(op, 'bad_folio', null);
    }
    const reservationId = `quote117:${JSON.stringify([quoteId, agreed.version])}`;
    const reservation = await env.DB.prepare('SELECT 1 AS ok FROM folios WHERE folio = ? AND order_id = ?')
      .bind(reservedFolio, reservationId)
      .first();
    if (!reservation) return invalid(op, 'bad_folio', null);
    return {
      fields: { ...orderFields, ...snapshot, folio: reservedFolio, folioReview: false },
      quoteRevision,
      quoteWrites,
      ...(bookingClientLink ? { bookingClientLink: true } : {}),
      extra: [
        ...(counterFlow || op.counterQuote !== undefined ? [] : [quoteBinGuard118(env, quoteId)]),
        env.DB.prepare('INSERT INTO order_quote (quote_id, order_id) VALUES (?, ?)').bind(quoteId, op.entityId),
        env.DB.prepare('UPDATE folios SET order_id = ? WHERE folio = ? AND order_id = ?').bind(op.entityId, reservedFolio, reservationId),
        env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE changes() = 0'),
      ],
    };
  }
  const n = typeof requested === 'string' ? folioNumber(requested) : null;
  if (typeof requested !== 'string' || !FOLIO_PATTERN.test(requested) || n === null || (bookingFlow && n <= 0) || !requested.startsWith(`${device.code}-`)) {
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
  if (counterFlow) {
    const marker = readCounterSaleMarker117(accepted);
    if (!marker || marker.orderId !== op.entityId || marker.paymentId !== op.initialPayment?.id
      || marker.deliverNow !== counterSale!.deliverNow || marker.method !== op.initialPayment!.fields.method
      || marker.amountCents !== Number(accepted.finalPriceCents)) {
      return invalid(op, 'bad_fields:counterSale117:datos', null);
    }
    accepted.counterSale117 = JSON.stringify({ ...marker, folio });
    const finalMarker = readCounterSaleMarker117(accepted);
    if (!finalMarker || finalMarker.folio !== folio || finalMarker.orderId !== op.entityId
      || finalMarker.paymentId !== op.initialPayment?.id || finalMarker.deliverNow !== counterSale!.deliverNow
      || finalMarker.method !== op.initialPayment!.fields.method || finalMarker.amountCents !== Number(accepted.finalPriceCents)) {
      return invalid(op, 'bad_fields:counterSale117:datos', null);
    }
    const finalQuoteProblem = validateRecord('quote', accepted) ?? newImpossibleInstant('quote', before, accepted);
    if (finalQuoteProblem) return invalid(op, finalQuoteProblem, null);
    quoteWrites.push(log('quote', quoteId, 'update'));
    quoteWrites.push(env.DB.prepare(
      `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid()
       WHERE entity = 'quote' AND id = ? AND revision = ? AND deleted_at IS NULL
         AND NOT EXISTS (
           SELECT 1 FROM records m WHERE m.entity = 'quoteMarks118' AND m.id = ? AND m.deleted_at IS NULL
             AND json_extract(m.fields, '$.binnedAt117') IS NOT NULL
         ) RETURNING *`,
    ).bind(
      JSON.stringify(accepted),
      receivedInstants('quote', before, accepted, quote!.received, nowIso, quote!.received_fallback ?? null, quote!.last_write ?? null),
      op.opId, device.code, quoteId, quoteRevision, quoteId,
    ));
    quoteRevision += 1;
  }
  const finalOrderFields = { ...orderFields, ...snapshot, folio, folioReview: review };
  if (counterFlow) {
    const orderProblem = validateRecord('order', finalOrderFields) ?? newImpossibleInstant('order', null, finalOrderFields);
    if (orderProblem) return invalid(op, orderProblem, null);
  }
  return {
    fields: finalOrderFields,
    quoteRevision,
    quoteWrites,
    ...(bookingClientLink ? { bookingClientLink: true } : {}),
    ...(counterFlow ? { counterSale: true, quoteCheckoutMarker: String(accepted.counterSale117) } : {}),
    extra: [
      ...(counterFlow || op.counterQuote !== undefined ? [] : [quoteBinGuard118(env, quoteId)]),
      env.DB.prepare('INSERT INTO order_quote (quote_id, order_id) VALUES (?, ?)').bind(quoteId, op.entityId),
      env.DB.prepare('INSERT INTO folios (folio, order_id) VALUES (?, ?)').bind(folio, op.entityId),
      env.DB.prepare('UPDATE devices SET folio_high = MAX(folio_high, ?) WHERE id = ?').bind(n, device.id),
    ],
  };
}

/** Minimum stored order identity needed to detect an active external folio collision. */
interface ActivePlatformOrder117 {
  id: string;
  originRef: string | null;
  origin: string | null;
  state: string | null;
}

async function activePlatformOrders117(env: Env): Promise<ActivePlatformOrder117[]> {
  const { results } = await env.DB.prepare(
    `SELECT id,
       json_extract(fields, '$.originRef') AS originRef,
       json_extract(fields, '$.origin') AS origin,
       json_extract(fields, '$.state') AS state
     FROM records
     WHERE entity = 'order' AND deleted_at IS NULL
       AND json_extract(fields, '$.origin') = ?
       AND COALESCE(json_extract(fields, '$.state'), '') <> 'cancelado'
     ORDER BY created_seq, id`,
  ).bind(PLATFORM_ORIGIN_117).all<ActivePlatformOrder117>();
  return results;
}

/** Normalized external folio of a stored order, also accepting raw legacy spellings. */
function platformRowReference117(row: ActivePlatformOrder117): string {
  if (row.origin !== PLATFORM_ORIGIN_117 || typeof row.originRef !== 'string') return '';
  return normalizePlatformReference117(row.originRef);
}

function platformSettingCondition117(setting: RecordRow | null): SqlCondition117 {
  if (setting && !setting.deleted_at) {
    return {
      sql: `NOT EXISTS (
        SELECT 1 FROM records
        WHERE entity = 'setting' AND id = ? AND deleted_at IS NULL AND revision = ? AND fields = ?
      )`,
      params: [SETTING_ID, setting.revision, setting.fields],
    };
  }
  return {
    sql: `EXISTS (SELECT 1 FROM records WHERE entity = 'setting' AND id = ? AND deleted_at IS NULL)`,
    params: [SETTING_ID],
  };
}

/**
 * The active platform folio set observed while planning must keep the same membership and external
 * references until the batch commits. Only id/originRef/origin/state travel: revisions, unrelated
 * fields and non-cancelled state transitions do not affect folio uniqueness. Raw legacy spellings
 * stay covered because the planned set is normalized in JS and originRef changes abort safely.
 */
function platformActiveSnapshotCondition117(rows: readonly ActivePlatformOrder117[]): SqlCondition117 {
  const snapshot = rows.map((row) => ({
    id: row.id,
    originRef: row.originRef,
    origin: row.origin,
    state: row.state,
  }));
  return {
    sql: `(SELECT COUNT(*) FROM records
          WHERE entity = 'order' AND deleted_at IS NULL
            AND json_extract(fields, '$.origin') = ?
            AND COALESCE(json_extract(fields, '$.state'), '') <> 'cancelado') <> ?
      OR EXISTS (
        SELECT 1 FROM json_each(?) expected
        WHERE NOT EXISTS (
          SELECT 1 FROM records r
          WHERE r.entity = 'order' AND r.id = json_extract(expected.value, '$.id')
            AND r.deleted_at IS NULL
            AND json_extract(r.fields, '$.origin') = ?
            AND json_extract(r.fields, '$.origin') = json_extract(expected.value, '$.origin')
            AND COALESCE(json_extract(r.fields, '$.state'), '') <> 'cancelado'
            AND json_extract(r.fields, '$.originRef') IS json_extract(expected.value, '$.originRef')
        )
      )`,
    params: [PLATFORM_ORIGIN_117, snapshot.length, JSON.stringify(snapshot), PLATFORM_ORIGIN_117],
  };
}

function platformAbortGuard117(env: Env, conditions: readonly SqlCondition117[]): D1PreparedStatement {
  const sql = conditions.map(({ sql: condition }) => `(${condition})`).join(' OR ');
  return env.DB.prepare(`INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE ${sql}`)
    .bind(...conditions.flatMap(({ params }) => params));
}

/** SQL boolean that is true when the current device/account/workshop no longer authorizes the write of that entity. */
function platformPermissionInvalid117(
  device: DeviceContext,
  expectedWorkshop: string | null,
  permission: string | null = permissionFor('order'),
): SqlCondition117 {
  const params: unknown[] = [device.id, device.uid];
  let permissionClause = '';
  if (permission !== null) {
    permissionClause = `
      AND EXISTS (
        SELECT 1
        FROM json_each(CASE WHEN json_valid(a.permissions) THEN a.permissions ELSE '[]' END)
        WHERE value = ?
      )`;
    params.push(permission);
  }
  let sql = `NOT EXISTS (
    SELECT 1
    FROM devices d
    JOIN accounts a ON a.uid = d.uid
    JOIN allowlist l ON l.uid = d.uid
    WHERE d.id = ? AND d.uid = ? AND d.revoked_at IS NULL
      AND a.status = 'activa' AND a.removed_at IS NULL
      AND (
        a.role = 'admin'
        OR (a.role = 'colaboradora'${permissionClause})
      )
  )`;
  if (expectedWorkshop === null) {
    sql += ` OR EXISTS (SELECT 1 FROM meta WHERE key = 'workshop_id')`;
  } else {
    sql += ` OR NOT EXISTS (SELECT 1 FROM meta WHERE key = 'workshop_id' AND value = ?)`;
    params.push(expectedWorkshop);
  }
  return { sql, params };
}

/** SQL boolean that is true when the request epoch is no longer the stored epoch. */
function platformEpochInvalid117(expectedEpoch: string | null): SqlCondition117 {
  if (expectedEpoch === null) return { sql: `EXISTS (SELECT 1 FROM meta WHERE key = 'epoch')`, params: [] };
  return {
    sql: `NOT EXISTS (SELECT 1 FROM meta WHERE key = 'epoch' AND value = ?)`,
    params: [expectedEpoch],
  };
}

/**
 * #624: reuse the #94 live session/account/workshop/order-permission condition for counter sale and reversal,
 * plus a revoked-session condition so a failed batch answers device_revoked or sin_permiso before any ACK.
 */
async function liveEntityGuard117(env: Env, device: DeviceContext, permission: string | null): Promise<CounterGuard624> {
  const isolated = env.isolatedWorkshop?.id;
  let expectedWorkshop: string | null;
  if (isolated !== undefined) {
    expectedWorkshop = typeof isolated === 'string' ? isolated : null;
  } else {
    const row = await env.DB.prepare("SELECT value FROM meta WHERE key = 'workshop_id'")
      .first<{ value: string }>();
    expectedWorkshop = row?.value ?? null;
  }
  const invalid: SqlCondition117 = isolated !== undefined && typeof isolated !== 'string'
    ? { sql: '1', params: [] }
    : platformPermissionInvalid117(device, expectedWorkshop, permission);
  return {
    invalid,
    revoked: {
      sql: `NOT EXISTS (
        SELECT 1 FROM devices d
        WHERE d.id = ? AND d.uid = ? AND d.revoked_at IS NULL
      )`,
      params: [device.id, device.uid],
    },
  };
}

async function counterGuard624(env: Env, device: DeviceContext): Promise<CounterGuard624> {
  return liveEntityGuard117(env, device, permissionFor('order'));
}

/** One batch statement guards both the request epoch and the live #624 authorization. */
function counterBatchGuard624(
  env: Env,
  guard: CounterGuard624,
  epoch: string | undefined,
): D1PreparedStatement {
  return platformAbortGuard117(env, [
    ...(epoch !== undefined ? [platformEpochInvalid117(epoch)] : []),
    guard.invalid,
  ]);
}

/**
 * #635: live authorization for discard/restore, reusing the existing permission condition. It checks device/account/
 * allowlist/role/workshop (quote permission is open to every active collaborator) and keeps revoked separate so a
 * revoked refusal never returns the current record or leaks the suffix.
 */
async function quoteDraftDiscardGuard117(env: Env, device: DeviceContext): Promise<CounterGuard624> {
  const session = papeleraPermissionInvalid555({ ...env, isolatedWorkshop: undefined }, device, {
    allowOwnUndo: false,
    permission: permissionFor('quote'),
    allowCollaborator: true,
  });
  const conditions: SqlCondition117[] = [session];
  const isolated = env.isolatedWorkshop;
  if (isolated !== undefined) {
    if (typeof isolated.id !== 'string') {
      conditions.push({ sql: '1', params: [] });
    } else {
      // An isolated deployment always requires its expected workshop row, even if it vanished temporarily.
      conditions.push({
        sql: "NOT EXISTS (SELECT 1 FROM meta WHERE key = 'workshop_id' AND value = ?)",
        params: [isolated.id],
      });
    }
  } else {
    const row = await env.DB.prepare("SELECT value FROM meta WHERE key = 'workshop_id'").first<{ value: string }>();
    if (row) {
      conditions.push({
        sql: "NOT EXISTS (SELECT 1 FROM meta WHERE key = 'workshop_id' AND value = ?)",
        params: [row.value],
      });
    } else {
      conditions.push({ sql: "EXISTS (SELECT 1 FROM meta WHERE key = 'workshop_id')", params: [] });
    }
  }
  const sql = conditions.map(({ sql: condition }) => `(${condition})`).join(' OR ');
  return {
    invalid: { sql, params: conditions.flatMap(({ params }) => params) },
    revoked: {
      sql: `NOT EXISTS (SELECT 1 FROM devices d WHERE d.id = ? AND d.uid = ? AND d.revoked_at IS NULL)`,
      params: [device.id, device.uid],
    },
  };
}

async function counterGuardFailure624(
  env: Env,
  op: Operation,
  guard: CounterGuard624,
): Promise<OpResult | null> {
  const row = await env.DB.prepare(
    `SELECT CASE WHEN (${guard.revoked.sql}) THEN 1 ELSE 0 END AS revoked,
            CASE WHEN (${guard.invalid.sql}) THEN 1 ELSE 0 END AS invalid`,
  ).bind(...guard.revoked.params, ...guard.invalid.params)
    .first<{ revoked: number; invalid: number }>();
  // #624: a revoked session or lost permission answers minimal, without reading or attaching record data.
  if (row?.revoked === 1) return invalid(op, 'device_revoked', null);
  if (row?.invalid === 1) return invalid(op, 'sin_permiso', null);
  return null;
}

async function sqlConditionHolds117(env: Env, condition: SqlCondition117): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT CASE WHEN (${condition.sql}) THEN 1 ELSE 0 END AS holds`,
  ).bind(...condition.params).first<{ holds: number }>();
  return row?.holds === 1;
}

/**
 * Manual platform order (E-094): confirmed, without a quote or capture payment, with an internal
 * folio and a normalized active external reference. The same normalized identity is checked here
 * and by the guard inside the write batch, so a concurrent writer can only return the existing order.
 */
async function preparePlatformOrder117(
  env: Env,
  device: DeviceContext,
  op: Operation,
  nowIso: string,
  requestEpoch?: string,
): Promise<PreparedOrder | OpResult> {
  if (!orderExtensions117Enabled(env)) return invalid(op, 'origin_not_enabled', null);
  if (op.initialPayment) return invalid(op, 'bad_initial_payment', null);
  if (op.counterQuote) return invalid(op, 'bad_conversion', null);
  const { folio: requested, state, origin } = op.fields;
  if (origin !== PLATFORM_ORIGIN_117) return invalid(op, 'bad_fields:origin:enumeración', null);
  if (state !== 'confirmado' || JSON.parse(String(op.fields.stateHistory)).length !== 0) {
    return invalid(op, 'bad_state_transition', null);
  }
  const now = Date.parse(nowIso);
  const audit = auditDateProblem(op.fields, now, 'createdAt') ?? orderAuditProblem({}, op.fields, device.uid, now);
  if (audit) return invalid(op, audit, null);

  const rawReference = op.fields.originRef;
  if (typeof rawReference !== 'string') return invalid(op, 'bad_fields:originRef:obligatorio', null);
  const reference = normalizePlatformReference117(rawReference);
  if (!reference) return invalid(op, 'bad_fields:originRef:obligatorio', null);
  if (reference.length > PLATFORM_REFERENCE_MAX_117) return invalid(op, 'bad_fields:originRef:texto', null);
  const buyerName = op.fields.buyer;
  if (typeof buyerName !== 'string' || buyerName.trim().length === 0) return invalid(op, 'bad_fields:buyer:obligatorio', null);

  const itemsCents = op.fields.itemsCents;
  if (typeof itemsCents !== 'number' || !Number.isSafeInteger(itemsCents) || itemsCents <= 0) {
    return invalid(op, 'bad_fields:itemsCents:importe', null);
  }
  const modality = op.fields.modality;
  if (modality === 'recoleccion') {
    if (Number(op.fields.shippingCents) !== 0) return invalid(op, 'bad_fields:shippingCents:recoleccion', null);
    if (typeof op.fields.deliveryTime !== 'string' || op.fields.deliveryTime.trim().length === 0) {
      return invalid(op, 'bad_fields:deliveryTime:obligatorio', null);
    }
    const forbidden = ['address', 'addressRefs', 'shiftId', 'zoneId', 'recipientName', 'recipientPhone', 'deliveryMedium'];
    const present = forbidden.find((key) => op.fields[key] != null);
    if (present) return invalid(op, `bad_fields:${present}:recoleccion`, null);
  } else if (modality === 'envio') {
    if (op.fields.deliveryTime != null) return invalid(op, 'bad_fields:deliveryTime:envio', null);
    if (typeof op.fields.recipientName !== 'string' || op.fields.recipientName.trim().length === 0) {
      return invalid(op, 'bad_fields:recipientName:obligatorio', null);
    }
    if (typeof op.fields.address !== 'string' || op.fields.address.trim().length === 0) {
      return invalid(op, 'bad_fields:address:obligatorio', null);
    }
    if (typeof op.fields.shiftId !== 'string' || op.fields.shiftId.trim().length === 0) {
      return invalid(op, 'bad_fields:shiftId:obligatorio', null);
    }
  } else {
    return invalid(op, 'bad_fields:modality:enumeración', null);
  }

  const activeRows = await activePlatformOrders117(env);
  const already = activeRows.find((row) => platformRowReference117(row) === reference);
  if (already) return conflict(op, await readRow(env, 'order', already.id), 'order_exists');

  const setting = await readRow(env, 'setting', SETTING_ID);
  const ruleFields = setting && !setting.deleted_at ? parseFields(setting) : SEED_SETTINGS;
  const rules = readDeliveryRules(ruleFields);
  const leadRaw = ruleFields.leadTimeHours;
  const leadHours = typeof leadRaw === 'number' && Number.isInteger(leadRaw) && leadRaw >= 0
    ? leadRaw
    : Number(SEED_SETTINGS.leadTimeHours);
  const metaRows = await env.DB.prepare(
    "SELECT key, value FROM meta WHERE key IN ('epoch', 'workshop_id')",
  ).all<{ key: string; value: string }>();
  const isolated = env.isolatedWorkshop?.id;
  if (isolated !== undefined && typeof isolated !== 'string') return invalid(op, 'forbidden', null);
  // HTTP validated the request against this epoch. Never adopt a newer one read here after a restore.
  let expectedEpoch: string | null = requestEpoch !== undefined ? requestEpoch : null;
  let expectedWorkshop: string | null = typeof isolated === 'string' ? isolated : null;
  for (const row of metaRows.results) {
    if (row.key === 'epoch' && requestEpoch === undefined) expectedEpoch = row.value;
    else if (row.key === 'workshop_id' && typeof isolated !== 'string') expectedWorkshop = row.value;
  }
  const warnings = platformDeliveryWarnings117(
    {
      modality: modality === 'envio' ? 'envio' : 'recoleccion',
      deliveryDate: String(op.fields.deliveryDate),
      shiftId: typeof op.fields.shiftId === 'string' ? op.fields.shiftId : null,
      zoneId: typeof op.fields.zoneId === 'string' ? op.fields.zoneId : null,
    },
    { delivery: rules, leadHours },
    nowIso,
  );
  const overrides = overridesOf(op.fields);
  const reasonOverride = overrides.filter((entry) => entry.rule === PLATFORM_EXCEPTION_RULE_117).at(-1);
  if (warnings.length > 0) {
    const reason = typeof reasonOverride?.reason === 'string' ? reasonOverride.reason.trim() : '';
    if (!reason || reason.length > 200) return invalid(op, 'delivery_reason_required', null);
  }

  const n = typeof requested === 'string' ? folioNumber(requested) : null;
  if (typeof requested !== 'string' || !FOLIO_PATTERN.test(requested) || n === null || n <= 0 || !requested.startsWith(`${device.code}-`)) {
    return invalid(op, 'bad_folio', null);
  }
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

  // Runs before the INSERT in the same D1 batch: a changed canonical setting, a lost device/account/workshop,
  // the request epoch or any concurrent active platform order (also a raw legacy equivalent) aborts all writes.
  const permissionInvalid = platformPermissionInvalid117(device, expectedWorkshop);
  const epochInvalid = platformEpochInvalid117(expectedEpoch);
  const createGuard = platformAbortGuard117(env, [
    permissionInvalid,
    epochInvalid,
    platformSettingCondition117(setting),
    platformActiveSnapshotCondition117(activeRows),
  ]);

  return {
    fields: {
      ...op.fields,
      origin: PLATFORM_ORIGIN_117,
      originRef: reference,
      buyer: buyerName.trim(),
      folio,
      folioReview: review,
    },
    quoteRevision: 0,
    quoteWrites: [],
    beforeInsert: [createGuard],
    platformGuard117: { permissionInvalid, epochInvalid },
    extra: [
      env.DB.prepare('INSERT INTO folios (folio, order_id) VALUES (?, ?)').bind(folio, op.entityId),
      env.DB.prepare('UPDATE devices SET folio_high = MAX(folio_high, ?) WHERE id = ?').bind(n, device.id),
    ],
  };
}

function validate(op: Operation, device: DeviceContext): string | null {
  if (op.deviceId !== device.id) return 'device_mismatch';
  // Reserved server-only entities (retention ledger/policy/actions, profile groups) can never be pushed by a device.
  if ((op.entity as string) === 'reserved' || isRetentionEntity118(op.entity)) return 'reserved_entity';
  if (!ENTITIES.includes(op.entity)) return 'bad_entity';
  // P-134: the v2 discount sidecar is written only as a companion of its quote op, never by its own operation.
  if (op.entity === QUOTE_DISCOUNT_ENTITY118) return 'kind_not_allowed';
  // P-21: a collaborator writes only what an administrator allowed her. The record stays as the server has it.
  if (!can(device, permissionFor(op.entity))) return 'sin_permiso';
  if (typeof op.entityId !== 'string' || !ID_PATTERN.test(op.entityId)) return 'bad_id';
  const allowedOperationKeys = new Set([
    'opId', 'deviceId', 'entity', 'entityId', 'kind', 'fields', 'baseRevision', 'prevOpId',
    'counterQuote', 'counterSale117', 'counterReversal117', 'bookingClient117', 'orderCancel118', 'discardId', 'initialPayment', 'redemption', 'giftCancel',
    'reactivateRefund117', 'pageVisibility117', 'quoteDiscount118', 'protocolVersion',
  ]);
  if (Object.keys(op).some((key) => !allowedOperationKeys.has(key))) return 'bad_conversion';
  if (op.discardId !== undefined) {
    if (op.entity !== 'quote' || op.kind !== 'update' || typeof op.discardId !== 'string' || !ID_PATTERN.test(op.discardId)) {
      return 'bad_conversion';
    }
  }
  const problem = validatePatch(op.fields, op.entity);
  if (problem) return problem;
  if ((op.entity === 'calendarMeta118' || op.entity === 'pageMeta118') && op.entityId !== 'global') return 'bad_id';
  if (op.counterQuote !== undefined) {
    const counter = op.counterQuote;
    if (op.entity !== 'order' || op.kind !== 'create' || !counter || !Number.isSafeInteger(counter.baseRevision) || counter.baseRevision < 0) return 'bad_conversion';
    const quoteProblem = validatePatch(counter.fields, 'quote');
    if (quoteProblem) return quoteProblem;
  }
  if (op.initialPayment !== undefined) {
    const payment = op.initialPayment;
    if (op.entity !== 'order' || op.kind !== 'create' || !payment || typeof payment.id !== 'string' || !ID_PATTERN.test(payment.id)) return 'bad_initial_payment';
    const paymentFields = validatePatch(payment.fields, 'payment');
    if (paymentFields) return paymentFields;
  }
  const counterSale = counterSaleOf(op);
  if (counterSale !== undefined) {
    if (op.entity !== 'order' || op.kind !== 'create' || op.counterQuote !== undefined
      || !counterSale || !Number.isSafeInteger(counterSale.baseRevision) || counterSale.baseRevision < 0
      || typeof counterSale.deliverNow !== 'boolean'
      || (counterSale.prevOpId !== undefined && counterSale.prevOpId !== null && typeof counterSale.prevOpId !== 'string')) {
      return 'bad_conversion';
    }
    const quoteFields = validatePatch(counterSale.fields, 'quote');
    if (quoteFields) return quoteFields;
  }
  const counterReversal = counterReversalOf(op);
  if (counterReversal !== undefined) {
    if (op.entity !== 'order' || op.kind !== 'update'
      || !counterReversal?.payment || typeof counterReversal.payment.id !== 'string' || !ID_PATTERN.test(counterReversal.payment.id)
      || !counterReversal.quote || typeof counterReversal.quote.id !== 'string' || !ID_PATTERN.test(counterReversal.quote.id)
      || !Number.isSafeInteger(counterReversal.quote.baseRevision) || counterReversal.quote.baseRevision < 0
      || (counterReversal.quote.prevOpId !== undefined && counterReversal.quote.prevOpId !== null && typeof counterReversal.quote.prevOpId !== 'string')
      || (counterReversal.reason !== undefined && typeof counterReversal.reason !== 'string')) {
      return 'bad_conversion';
    }
    const paymentFields = validatePatch(counterReversal.payment.fields, 'payment');
    if (paymentFields) return paymentFields;
    const quoteFields = validatePatch(counterReversal.quote.fields, 'quote');
    if (quoteFields) return quoteFields;
  }
  if (op.counterSale117 !== undefined && op.counterReversal117 !== undefined) return 'bad_conversion';
  if (op.bookingClient117 !== undefined) {
    const link = op.bookingClient117;
    if (op.entity !== 'order' || op.kind !== 'create' || op.counterQuote !== undefined
      || !link || typeof link.clientId !== 'string' || !ID_PATTERN.test(link.clientId)
      || !Number.isSafeInteger(link.baseRevision) || link.baseRevision < 0
      || (link.prevOpId !== undefined && link.prevOpId !== null && typeof link.prevOpId !== 'string')) {
      return 'bad_conversion';
    }
  }
  const orderCancelProblem = validateOrderCancel118(op, device);
  if (orderCancelProblem) return orderCancelProblem;
  const pageVisibilityProblem = validatePageVisibility117(op);
  if (pageVisibilityProblem) return pageVisibilityProblem;
  const quoteDiscountProblem = validateQuoteDiscountCompanion118(op, device);
  if (quoteDiscountProblem) return quoteDiscountProblem;
  if (op.redemption !== undefined) {
    const r = op.redemption;
    if (op.entity !== 'order' || op.kind !== 'create' || !r || !ID_PATTERN.test(r.id)) return 'bad_redemption';
    if (r.kind !== 'create' && r.kind !== 'update') return 'bad_redemption';
    if (r.kind === 'update' && typeof r.baseRevision !== 'number') return 'missing_revision';
    const problem = validatePatch(r.fields, 'redemption');
    if (problem) return problem;
  }
  if (op.giftCancel !== undefined) {
    const c = op.giftCancel;
    if (op.entity !== 'redemption' || op.kind !== 'update' || !c || !ID_PATTERN.test(c.orderId) || !Number.isSafeInteger(c.baseRevision)) return 'bad_gift';
  }
  if (op.reactivateRefund117 !== undefined) {
    const refundProblem = validateReactivateRefund117(op, device);
    if (refundProblem) return refundProblem;
  }
  if (!kindAllowed(op.entity, op.kind)) return 'kind_not_allowed';
  if (isProtected(op.entity) && op.kind === 'update' && typeof op.baseRevision !== 'number'
    && !touchesQuoteDraftDiscard117(op)) return 'missing_revision';
  return null;
}

/** #648: strict shape of the cancellation sidecar written in the same batch as the order cancel update. */
function validateOrderCancel118(op: Operation, device: DeviceContext): string | null {
  const raw = op.orderCancel118;
  if (raw === undefined) return null;
  if (op.entity !== 'order' || op.kind !== 'update') return 'bad_conversion';
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return 'bad_conversion';
  const allowed = new Set(['kind', 'fields', 'baseRevision', 'prevOpId', 'previousFields']);
  if (Object.keys(raw).some((key) => !allowed.has(key))) return 'bad_conversion';
  if (raw.kind !== 'create' && raw.kind !== 'update') return 'bad_conversion';
  if (!raw.fields || typeof raw.fields !== 'object' || Array.isArray(raw.fields)) return 'bad_conversion';
  if (!Number.isSafeInteger(raw.baseRevision) || raw.baseRevision < 0) return 'bad_conversion';
  if (raw.prevOpId !== undefined && raw.prevOpId !== null && typeof raw.prevOpId !== 'string') return 'bad_conversion';
  if (raw.previousFields !== undefined && raw.previousFields !== null
    && (typeof raw.previousFields !== 'object' || Array.isArray(raw.previousFields))) return 'bad_conversion';
  if (op.fields.state !== 'cancelado' || typeof op.fields.cancelledAt !== 'string'
    || !Number.isFinite(Date.parse(op.fields.cancelledAt))) return 'bad_conversion';
  const fields = raw.fields as Fields;
  const fieldsProblem = validatePatch(fields, ORDER_MARKS_ENTITY118);
  if (fieldsProblem) return fieldsProblem;
  if (raw.kind === 'create') {
    const expected = ['createdBy', 'createdAt', 'orderId', ORDER_CANCELLED_FIELD118];
    if (Object.keys(fields).some((key) => !expected.includes(key))) return 'bad_fields:orderCancel118:campos';
    if (fields.orderId !== op.entityId) return 'bad_fields:orderCancel118:orderId';
    if (fields.createdBy !== device.uid) return 'bad_fields:createdBy:autor';
    if (fields.createdAt !== op.fields.cancelledAt) return 'bad_fields:orderCancel118:createdAt';
    if (fields[ORDER_CANCELLED_FIELD118] !== op.fields.cancelledAt) return 'bad_fields:orderCancel118:cancelledAt';
    const recordProblem = validateRecord(ORDER_MARKS_ENTITY118, fields, { create: true });
    if (recordProblem) return recordProblem;
    return null;
  }
  const keys = Object.keys(fields);
  if (keys.length !== 1 || keys[0] !== ORDER_CANCELLED_FIELD118) return 'bad_fields:orderCancel118:solo';
  if (fields[ORDER_CANCELLED_FIELD118] !== op.fields.cancelledAt) return 'bad_fields:orderCancel118:cancelledAt';
  return null;
}

function pageMetaKeys118(fields: Fields): string[] {
  const meta = readPageMeta118(fields);
  return meta === null ? [] : meta.reviews.map((entry) => entry.key);}

/** #565 p7: strict shape of the typed first-visibility companion attached to a model update. */
function validatePageVisibility117(op: Operation): string | null {
  const raw = op.pageVisibility117;
  if (raw === undefined) return null;
  if (op.entity !== 'model' || op.kind !== 'update') return 'bad_page_visibility117';
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return 'bad_page_visibility117';
  const allowed = new Set([
    'settingId', 'settingBaseRevision', 'visible', 'fields', 'pageMeta', 'previousModelFields',
    'previousSettingFields', 'previousPageMetaFields',
  ]);
  if (Object.keys(raw).some((key) => !allowed.has(key))) return 'bad_page_visibility117';
  if (raw.settingId !== SETTING_ID) return 'bad_fields:pageVisibility117:setting';
  if (!Number.isSafeInteger(raw.settingBaseRevision) || raw.settingBaseRevision < 0) {
    return 'bad_fields:pageVisibility117:revision';
  }
  if (typeof raw.visible !== 'boolean') return 'bad_fields:pageVisibility117:visible';
  if (!raw.fields || typeof raw.fields !== 'object' || Array.isArray(raw.fields)) {
    return 'bad_fields:pageVisibility117:fields';
  }
  const keys = Object.keys(raw.fields);
  if (keys.length !== 1 || keys[0] !== 'page117' || typeof raw.fields.page117 !== 'string') {
    return 'bad_fields:pageVisibility117:page117';
  }
  const fieldsProblem = validatePatch(raw.fields, 'setting');
  if (fieldsProblem) return fieldsProblem;
  const meta = raw.pageMeta;
  if (meta !== undefined) {
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)
      || Object.keys(meta).some((key) => !['create', 'baseRevision', 'fields'].includes(key))
      || typeof meta.create !== 'boolean' || !Number.isSafeInteger(meta.baseRevision) || meta.baseRevision < 0
      || (meta.create && meta.baseRevision !== 0) || (!meta.create && meta.baseRevision < 1)
      || !meta.fields || typeof meta.fields !== 'object' || Array.isArray(meta.fields)) {
      return 'bad_fields:pageVisibility117:pageMeta';
    }
    const metaProblem = validateRecord('pageMeta118', meta.fields);
    if (metaProblem) return metaProblem;
    const decoded = readPageMeta118(meta.fields);
    if (decoded === null || !explicitlyPublishedBouquets118(decoded)) return 'bad_fields:pageVisibility117:pageMeta';
  }
  for (const snapshot of [raw.previousModelFields, raw.previousSettingFields]) {
    if (snapshot === undefined) continue;
    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
      return 'bad_fields:pageVisibility117:previous';
    }
  }
  if (raw.previousPageMetaFields !== undefined && raw.previousPageMetaFields !== null) {
    if (typeof raw.previousPageMetaFields !== 'object' || Array.isArray(raw.previousPageMetaFields)) {
      return 'bad_fields:pageVisibility117:previous';
    }
  }
  return null;
}

type QuoteDiscountCompanion118 = {
  kind: 'create' | 'update';
  baseRevision: number;
  prevOpId?: string | null;
  fields: Fields;
  previousFields?: Fields | null;
};

function quoteDiscountCompanion118(op: Operation): QuoteDiscountCompanion118 | undefined {
  return (op as Operation & { quoteDiscount118?: QuoteDiscountCompanion118 }).quoteDiscount118;
}

/** Whether fields are an editable paired draft that may carry v2 discount metadata. */
function quoteDiscountEditableDraft118(fields: Fields | null | undefined): fields is Fields {
  return fields != null
    && fields.draft117 != null
    && fields.status === 'borrador'
    && fields.sent117 == null
    && fields.sentAt == null
    && fields.validUntil == null
    && fields.answer117 == null
    && fields.discard117 == null
    && fields.counterSale117 == null
    && fields.anonymizedAt == null;
}

/** Strict shape of the atomic `quoteDiscount118` companion attached to a quote create/update. */
function validateQuoteDiscountCompanion118(op: Operation, device: DeviceContext): string | null {
  const raw = quoteDiscountCompanion118(op);
  if (raw === undefined) return null;
  if (op.entity !== 'quote' || (op.kind !== 'create' && op.kind !== 'update')) return 'bad_conversion';
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return 'bad_conversion';
  const allowed = new Set(['kind', 'baseRevision', 'prevOpId', 'fields', 'previousFields']);
  if (Object.keys(raw).some((key) => !allowed.has(key))) return 'bad_conversion';
  if (raw.kind !== 'create' && raw.kind !== 'update') return 'bad_fields:quoteDiscount118:kind';
  if (!Number.isSafeInteger(raw.baseRevision) || raw.baseRevision < 0) return 'bad_fields:quoteDiscount118:revision';
  if (raw.kind === 'create' && raw.baseRevision !== 0) return 'bad_fields:quoteDiscount118:revision';
  if (raw.kind === 'update' && raw.baseRevision < 1) return 'bad_fields:quoteDiscount118:revision';
  if (raw.prevOpId !== undefined && raw.prevOpId !== null && typeof raw.prevOpId !== 'string') return 'bad_conversion';
  if (raw.kind === 'create' && raw.prevOpId != null) return 'bad_fields:quoteDiscount118:revision';
  if (!raw.fields || typeof raw.fields !== 'object' || Array.isArray(raw.fields)) return 'bad_fields:quoteDiscount118:fields';
  if (raw.previousFields !== undefined && raw.previousFields !== null
    && (typeof raw.previousFields !== 'object' || Array.isArray(raw.previousFields))) {
    return 'bad_fields:quoteDiscount118:previous';
  }
  if (new TextEncoder().encode(JSON.stringify(raw)).length > 8 * 1024) return 'bad_fields:quoteDiscount118:tamano';
  const fields = raw.fields as Fields;
  const recordProblem = validateRecord(QUOTE_DISCOUNT_ENTITY118, fields);
  if (recordProblem) return recordProblem;
  if (fields.quoteId !== op.entityId) return 'bad_fields:quoteDiscount118:quoteId';
  if (readQuoteDiscount118(fields, op.entityId) === null) return 'bad_fields:quoteDiscount118:datos';
  if (op.kind === 'create' && raw.kind !== 'create') return 'bad_fields:quoteDiscount118:kind';
  if (raw.kind === 'create' && fields.createdBy !== device.uid) return 'bad_fields:createdBy:autor';
  return null;
}

/** #555: shape of the atomic refund reactivation payload. Only an administrator reactivates a cancelled order. */
function validateReactivateRefund117(op: Operation, device: DeviceContext): string | null {
  if (op.entity !== 'order' || op.kind !== 'update') return 'bad_reactivate_refund117';
  if (device.role !== 'admin') return 'forbidden';
  const raw: unknown = op.reactivateRefund117;
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return 'bad_reactivate_refund117';
  const payload = raw as Record<string, unknown>;
  const confirmedCents = payload.confirmedCents;
  if (typeof confirmedCents !== 'number' || !Number.isSafeInteger(confirmedCents) || confirmedCents < 0) {
    return 'bad_reactivate_refund117';
  }
  const effectiveDate = payload.effectiveDate;
  if (typeof effectiveDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)) return 'bad_reactivate_refund117';
  const date = new Date(`${effectiveDate}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== effectiveDate) return 'bad_reactivate_refund117';
  const reversals = payload.reversals;
  if (!Array.isArray(reversals) || reversals.length > 60) return 'bad_reactivate_refund117';
  const paymentIds = new Set<string>();
  const reversalIds = new Set<string>();
  for (const item of reversals as unknown[]) {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) return 'bad_reactivate_refund117';
    const entry = item as Record<string, unknown>;
    const paymentId = entry.paymentId;
    const reversalId = entry.reversalId;
    if (
      typeof paymentId !== 'string' || !ID_PATTERN.test(paymentId)
      || typeof reversalId !== 'string' || !ID_PATTERN.test(reversalId)
      || paymentIds.has(paymentId) || reversalIds.has(reversalId)
    ) return 'bad_reactivate_refund117';
    paymentIds.add(paymentId);
    reversalIds.add(reversalId);
  }
  return null;
}

/** #647: reads the sidecar mark row for a quote (or null) and whether it holds `binnedAt117`. */
async function quoteMarksRow118(env: Env, quoteId: string): Promise<RecordRow | null> {
  return readRow(env, QUOTE_MARKS_ENTITY118, quoteId);
}

/** #647: one D1 read returns both the canonical quote and its sidecar row (keeps the order-create budget tight). */
async function readQuoteAndMarks118(
  env: Env,
  quoteId: string,
): Promise<{ quote: RecordRow | null; marks: RecordRow | null }> {
  const { results } = await env.DB.prepare(
    "SELECT * FROM records WHERE (entity = 'quote' AND id = ?) OR (entity = 'quoteMarks118' AND id = ?)",
  ).bind(quoteId, quoteId).all<RecordRow>();
  return {
    quote: results.find((row) => row.entity === 'quote') ?? null,
    marks: results.find((row) => row.entity === QUOTE_MARKS_ENTITY118) ?? null,
  };
}

async function quoteBinned118(env: Env, quoteId: string): Promise<boolean> {
  const row = await quoteMarksRow118(env, quoteId);
  return row !== null && !row.deleted_at && isQuoteBinned118(parseFields(row));
}

/** Atomic guard: aborts a quote write/order-create batch if the quote went to Papelera meanwhile. */
function quoteBinGuard118(env: Env, quoteId: string): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE EXISTS (
       SELECT 1 FROM records
       WHERE entity = 'quoteMarks118' AND id = ? AND deleted_at IS NULL
         AND json_extract(fields, '$.binnedAt117') IS NOT NULL
     )`,
  ).bind(quoteId);
}

/** Atomic guard: a new/edited mark row requires the canonical quote alive, not anonymized and not discarded. */
function quoteMarksLiveGuard118(env: Env, quoteId: string): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE NOT EXISTS (
       SELECT 1 FROM records
       WHERE entity = 'quote' AND id = ? AND deleted_at IS NULL
         AND json_extract(fields, '$.anonymizedAt') IS NULL
         AND json_extract(fields, '$.discard117') IS NULL
     )`,
  ).bind(quoteId);
}

/** #647: server checks for the sidecar mark row; quote content is never edited for convenience. */
async function quoteMarksWriteProblem118(
  env: Env,
  device: DeviceContext,
  op: Operation,
  current: RecordRow | null,
  before: Fields | null,
  nowIso: string,
): Promise<string | null> {
  if (op.entity !== QUOTE_MARKS_ENTITY118) return null;
  const problem = quoteMarksPatchProblem118(op.fields, op.kind === 'create' ? 'create' : 'update');
  if (problem) return problem;
  if (op.fields.quoteId !== undefined && op.fields.quoteId !== op.entityId) return 'bad_fields:quoteId:registro';
  if (op.kind === 'create') {
    if (op.fields.createdBy !== device.uid) return 'bad_fields:createdBy:autor';
    const createdAt = typeof op.fields.createdAt === 'string' ? Date.parse(op.fields.createdAt) : Number.NaN;
    if (!Number.isFinite(createdAt) || createdAt > Date.parse(nowIso) + FUTURE_DATE_MARGIN_MS) return 'bad_fields:createdAt:futuro';
    for (const key of [QUOTE_ARCHIVED_FIELD118, QUOTE_BINNED_FIELD117] as const) {
      const value = op.fields[key];
      if (value === undefined || value === null) continue;
      const parsed = typeof value === 'string' ? Date.parse(value) : Number.NaN;
      if (!Number.isFinite(parsed) || parsed > Date.parse(nowIso) + FUTURE_DATE_MARGIN_MS) return `bad_fields:${key}:futuro`;
    }
  }
  const quote = await readRow(env, 'quote', op.entityId);
  if (!quote || quote.deleted_at) return 'unknown_quote';
  const quoteFields = parseFields(quote);
  if (quoteFields.anonymizedAt != null) return 'anonymized';
  if (hasDiscard117(quoteFields)) return 'bad_fields:discard117:estado';
  if (op.kind === 'update' && current) {
    const key = Object.keys(op.fields)[0] as typeof QUOTE_ARCHIVED_FIELD118 | typeof QUOTE_BINNED_FIELD117;
    const value = op.fields[key];
    const now = Date.parse(nowIso);
    if (value !== null) {
      const parsed = typeof value === 'string' ? Date.parse(value) : Number.NaN;
      if (!Number.isFinite(parsed) || parsed > now + FUTURE_DATE_MARGIN_MS) return `bad_fields:${key}:futuro`;
    }
    const wasBinned = before !== null && isQuoteBinned118(before);
    if (key === QUOTE_BINNED_FIELD117) {
      if (wasBinned) {
        if (value !== null) return 'en_papelera';
        const movedAt = current.last_write ? Date.parse(current.last_write) : Number.NaN;
        const undo = op.prevOpId != null && op.prevOpId === current.last_op_id && current.updated_by === device.code
          && Number.isFinite(movedAt) && now - movedAt < UNDO_WINDOW_555_MS;
        return device.role === 'admin' || undo ? null : 'forbidden';
      }
      if (value === null) return device.role === 'admin' ? null : 'forbidden';
      return null;
    }
    if (wasBinned && key === QUOTE_ARCHIVED_FIELD118) return 'en_papelera';
  }
  return null;
}

/** #648: prepara la escritura de la marca lateral de cancelación en el mismo lote que el pedido. */
type QuoteDiscountPlan118 =
  | { problem: string; conflict?: boolean }
  | { log: D1PreparedStatement; record: D1PreparedStatement };

/**
 * P-134: one atomic plan for the v2 discount sidecar attached to a quote create/update. The sidecar row is never
 * writable by its own op; it is inserted/updated in the same D1 batch as the quote projection it fingerprints.
 */
function quoteDiscountBaseCents118(pair: Pair117, part: Part117, base: QuoteDiscountBase118): number | null {
  if (base.kind === 'manual') {
    return Number.isSafeInteger(base.cents) && base.cents > 0 ? base.cents : null;
  }
  if (base.kind === 'rule' && !pair.factors.some((factor) => factor.id === base.id && factor.isPromo !== true)) return null;
  const intent = base.kind === 'auto'
    ? { kind: 'auto' as const }
    : { kind: 'rule' as const, id: base.id };
  const priced = editorPrice117(
    part.recipe.rows.map((row) => row.line),
    pair.factors,
    pair.budget,
    intent,
    part.status,
  );
  return priced !== null && Number.isSafeInteger(priced.priceCents) && priced.priceCents > 0
    ? priced.priceCents
    : null;
}

async function planQuoteDiscount118(
  env: Env,
  device: DeviceContext,
  op: Operation,
  before: Fields | null,
  merged: Fields,
  nowIso: string,
  log: (entity: EntityName, id: string, kind: string) => D1PreparedStatement,
): Promise<QuoteDiscountPlan118 | null> {
  const companion = quoteDiscountCompanion118(op);
  if (!companion) return null;
  if (op.entity !== 'quote' || (op.kind !== 'create' && op.kind !== 'update')) return { problem: 'bad_conversion' };
  const fields = companion.fields;
  if (fields.quoteId !== op.entityId) return { problem: 'bad_fields:quoteDiscount118:quoteId' };
  if (!quoteDiscountEditableDraft118(merged)) return { problem: 'bad_fields:quoteDiscount118:estado' };
  if (op.kind === 'update' && !quoteDiscountEditableDraft118(before)) return { problem: 'bad_fields:quoteDiscount118:estado' };
  if (await quoteBinned118(env, op.entityId)) return { problem: 'en_papelera' };
  const linked = await env.DB.prepare('SELECT 1 AS ok FROM order_quote WHERE quote_id = ?').bind(op.entityId).first();
  if (linked) return { problem: 'bad_fields:quoteDiscount118:estado' };
  const workshop = env.isolatedWorkshop?.id;
  if (typeof workshop !== 'string') return { problem: 'bad_fields:quoteDiscount118:estado' };
  const pair = readPaired117(merged, { workshop, proposal: op.entityId, session: 'server' });
  if (pair === null) return { problem: 'bad_fields:quoteDiscount118:estado' };
  const book = readQuoteDiscount118(fields, op.entityId);
  if (book === null) return { problem: 'bad_fields:quoteDiscount118:datos' };
  const parts = new Map(pair.parts.map((part) => [part.id, part] as const));
  const activeId = pair.scope.option;
  const pendingReview = merged.finalPriceCents === null;
  if (pendingReview) {
    const activeEntry = book.entries.find((entry) => entry.option === activeId);
    if (activeEntry === undefined || activeEntry.mode !== 'v2') return { problem: 'bad_fields:quoteDiscount118:datos' };
  }
  for (const entry of book.entries) {
    const part = parts.get(entry.option);
    if (part === undefined) return { problem: 'bad_fields:quoteDiscount118:datos' };
    if (entry.mode === 'legacy') {
      if (!(part.intent.kind === 'fixed' && (part.intent.source === 'discount' || part.intent.source === 'promo'))) {
        return { problem: 'bad_fields:quoteDiscount118:datos' };
      }
    } else {
      const baseCents = quoteDiscountBaseCents118(pair, part, entry.base);
      if (baseCents === null) return { problem: 'bad_fields:quoteDiscount118:datos' };
      const reviewPrice = baseCents <= entry.amountCents;
      if (reviewPrice) {
        if (!(part.intent.kind === 'fixed' && part.intent.source === 'typed' && part.intent.cents === baseCents)) {
          return { problem: 'bad_fields:quoteDiscount118:datos' };
        }
        if (entry.option === activeId && merged.finalPriceCents !== null) {
          return { problem: 'bad_fields:quoteDiscount118:datos' };
        }
      } else {
        if (!(part.intent.kind === 'fixed' && part.intent.source === 'discount'
          && part.intent.cents === baseCents - entry.amountCents)) {
          return { problem: 'bad_fields:quoteDiscount118:datos' };
        }
        if (entry.option === activeId && merged.finalPriceCents === null) {
          return { problem: 'bad_fields:quoteDiscount118:datos' };
        }
      }
    }
    if (entry.fingerprint !== quoteDiscountPartFingerprint118(pair, part)) {
      return { problem: 'bad_fields:quoteDiscount118:datos' };
    }
  }
  const row = await readRow(env, QUOTE_DISCOUNT_ENTITY118, op.entityId);
  const live = row !== null && row.deleted_at === null ? row : null;
  if (companion.kind === 'create') {
    if (row !== null) return { problem: 'stale_revision', conflict: true };
    if (companion.baseRevision !== 0) return { problem: 'bad_fields:quoteDiscount118:revision' };
    if (fields.createdBy !== device.uid) return { problem: 'bad_fields:createdBy:autor' };
    const createdMs = typeof fields.createdAt === 'string' ? Date.parse(fields.createdAt) : Number.NaN;
    if (!Number.isFinite(createdMs) || createdMs > Date.parse(nowIso) + FUTURE_DATE_MARGIN_MS) {
      return { problem: 'bad_fields:createdAt:futuro' };
    }
    return {
      log: log(QUOTE_DISCOUNT_ENTITY118, op.entityId, 'create'),
      record: env.DB.prepare(
        `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
         VALUES (?, ?, 1, ?, ?, last_insert_rowid(), last_insert_rowid(), NULL, ?, ?) RETURNING *`,
      ).bind(
        QUOTE_DISCOUNT_ENTITY118, op.entityId, op.opId, device.code,
        JSON.stringify(fields), receivedInstants(QUOTE_DISCOUNT_ENTITY118, null, fields, null, nowIso),
      ),
    };
  }
  if (live === null) return { problem: 'stale_revision', conflict: true };
  const liveFields = parseFields(live);
  if (fields.createdBy !== liveFields.createdBy
    || fields.createdAt !== liveFields.createdAt
    || fields.quoteId !== liveFields.quoteId) {
    return { problem: 'bad_fields:quoteDiscount118:datos' };
  }
  const chained = companion.prevOpId != null && live.last_op_id === companion.prevOpId && live.updated_by === device.code;
  if (companion.baseRevision !== live.revision && !chained) return { problem: 'stale_revision', conflict: true };
  return {
    log: log(QUOTE_DISCOUNT_ENTITY118, op.entityId, 'update'),
    record: env.DB.prepare(
      `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid()
       WHERE entity = ? AND id = ? AND revision = ? AND deleted_at IS NULL RETURNING *`,
    ).bind(
      JSON.stringify(fields),
      receivedInstants(QUOTE_DISCOUNT_ENTITY118, liveFields, fields, live.received, nowIso, live.received_fallback ?? null, live.last_write ?? null),
      op.opId, device.code, QUOTE_DISCOUNT_ENTITY118, op.entityId, live.revision,
    ),
  };
}

/** #648: prepara la escritura de la marca lateral de cancelaciA3n en el mismo lote que el pedido. */
type OrderCancelPlan118 =
  | { problem: string; conflict?: boolean }
  | { log: D1PreparedStatement; record: D1PreparedStatement };

async function planOrderCancelMark118(
  env: Env,
  device: DeviceContext,
  op: Operation,
  before: Fields,
  merged: Fields,
  nowIso: string,
  log: (entity: EntityName, id: string, kind: string) => D1PreparedStatement,
): Promise<OrderCancelPlan118 | null> {
  const companion = op.orderCancel118;
  if (!companion) return null;
  if (before.state === 'cancelado' || merged.state !== 'cancelado') return { problem: 'bad_state_transition' };
  if (typeof op.fields.cancelledAt !== 'string'
    || op.fields.cancelledAt !== companion.fields[ORDER_CANCELLED_FIELD118]) {
    return { problem: 'bad_fields:orderCancel118:cancelledAt' };
  }
  const now = Date.parse(nowIso);
  const cancelledMs = Date.parse(op.fields.cancelledAt);
  if (!Number.isFinite(cancelledMs) || cancelledMs > now + FUTURE_DATE_MARGIN_MS) {
    return { problem: 'bad_fields:cancelledAt:futuro' };
  }
  const row = await orderMarksRow118(env, op.entityId);
  const live = row && !row.deleted_at ? row : null;
  if (live) {
    const existing = parseOrderMarks118(parseFields(live), op.entityId);
    if (!existing) return { problem: 'bad_fields:orderMarks118:datos' };
    if (existing.binnedAt) return { problem: 'en_papelera' };
    if (companion.kind === 'update') {
      const chained = companion.prevOpId != null && live.last_op_id === companion.prevOpId && live.updated_by === device.code;
      if (companion.baseRevision !== live.revision && !chained) return { problem: 'stale_revision', conflict: true };
    }
    const beforeFields = parseFields(live);
    const nextFields = { ...beforeFields, [ORDER_CANCELLED_FIELD118]: op.fields.cancelledAt };
    if (validateRecord(ORDER_MARKS_ENTITY118, nextFields)) return { problem: 'bad_fields:orderMarks118:datos' };
    return {
      log: log(ORDER_MARKS_ENTITY118, op.entityId, 'update'),
      record: env.DB.prepare(
        `UPDATE records SET fields = ?, received = ?, revision = revision + 1, last_op_id = ?, updated_by = ?, seq = last_insert_rowid()
         WHERE entity = 'orderMarks118' AND id = ? AND revision = ? AND deleted_at IS NULL RETURNING *`,
      ).bind(
        JSON.stringify(nextFields),
        receivedInstants(ORDER_MARKS_ENTITY118, beforeFields, nextFields, live.received, nowIso, live.received_fallback ?? null, live.last_write ?? null),
        op.opId, device.code, op.entityId, live.revision,
      ),
    };
  }
  if (companion.kind !== 'create') return { problem: 'unknown_record' };
  const fields = companion.fields;
  if (fields.orderId !== op.entityId || fields.createdBy !== device.uid
    || fields.createdAt !== op.fields.cancelledAt) {
    return { problem: 'bad_fields:orderCancel118:datos' };
  }
  const fieldsProblem = orderMarksPatchProblem118(fields, 'create');
  if (fieldsProblem) return { problem: fieldsProblem };
  if (validateRecord(ORDER_MARKS_ENTITY118, fields, { create: true })) return { problem: 'bad_fields:orderCancel118:datos' };
  return {
    log: log(ORDER_MARKS_ENTITY118, op.entityId, 'create'),
    record: env.DB.prepare(
      `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
       VALUES ('orderMarks118', ?, 1, ?, ?, last_insert_rowid(), last_insert_rowid(), NULL, ?, ?) RETURNING *`,
    ).bind(
      op.entityId, op.opId, device.code, JSON.stringify(fields),
      receivedInstants(ORDER_MARKS_ENTITY118, null, fields, null, nowIso),
    ),
  };
}

/** #648: fila lateral de marcas de pedido; nunca toca el registro canónico `order`. */
async function orderMarksRow118(env: Env, orderId: string): Promise<RecordRow | null> {
  return readRow(env, ORDER_MARKS_ENTITY118, orderId);
}

async function orderBinned118(env: Env, orderId: string): Promise<boolean> {
  const row = await orderMarksRow118(env, orderId);
  return row !== null && !row.deleted_at && isOrderBinned118(parseFields(row));
}

/** Atomic guard: aborts an order write batch if its sidecar was moved to Papelera meanwhile. */
function orderBinGuard118(env: Env, orderId: string): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE EXISTS (
       SELECT 1 FROM records
       WHERE entity = 'orderMarks118' AND id = ? AND deleted_at IS NULL
         AND json_extract(fields, '$.binnedAt117') IS NOT NULL
     )`,
  ).bind(orderId);
}

/** Atomic guard: a new/edited mark row requires the canonical order alive. */
function orderMarksLiveGuard118(env: Env, orderId: string): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE NOT EXISTS (
       SELECT 1 FROM records
       WHERE entity = 'order' AND id = ? AND deleted_at IS NULL
     )`,
  ).bind(orderId);
}

/** #648: reglas de las marcas de pedido, espejo de quoteMarks118 (#647) con estado y permiso de pedidos. */
async function orderMarksWriteProblem118(
  env: Env,
  device: DeviceContext,
  op: Operation,
  current: RecordRow | null,
  before: Fields | null,
  nowIso: string,
): Promise<string | null> {
  if (op.entity !== ORDER_MARKS_ENTITY118) return null;
  const problem = orderMarksPatchProblem118(op.fields, op.kind === 'create' ? 'create' : 'update');
  if (problem) return problem;
  if (op.fields.orderId !== undefined && op.fields.orderId !== op.entityId) return 'bad_fields:orderId:registro';
  const now = Date.parse(nowIso);
  if (op.kind === 'create') {
    if (op.fields.createdBy !== device.uid) return 'bad_fields:createdBy:autor';
    const createdAt = typeof op.fields.createdAt === 'string' ? Date.parse(op.fields.createdAt) : Number.NaN;
    if (!Number.isFinite(createdAt) || createdAt > now + FUTURE_DATE_MARGIN_MS) return 'bad_fields:createdAt:futuro';
    for (const key of [ORDER_ARCHIVED_FIELD118, ORDER_BINNED_FIELD117, ORDER_CANCELLED_FIELD118, ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118] as const) {
      const value = op.fields[key];
      if (value === undefined || value === null) continue;
      const parsed = typeof value === 'string' ? Date.parse(value) : Number.NaN;
      if (!Number.isFinite(parsed) || parsed > now + FUTURE_DATE_MARGIN_MS) return `bad_fields:${key}:futuro`;
    }
  }
  const order = await readRow(env, 'order', op.entityId);
  if (!order || order.deleted_at) return 'unknown_order';
  const orderFields = parseFields(order);
  const state = String(orderFields.state ?? '');
  const excluded = op.fields[ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118];
  if (excluded !== undefined && excluded !== null) {
    if (state !== 'entregado') return 'bad_state_transition';
    if (excluded !== effectiveDeliveryKey118(orderFields)) return 'bad_fields:autoArchiveExcludedFor118:entrega';
  }
  if (op.kind === 'create') {
    if (Object.hasOwn(op.fields, ORDER_CANCELLED_FIELD118) && op.fields[ORDER_CANCELLED_FIELD118] != null && state !== 'cancelado') return 'bad_state_transition';
    if (Object.hasOwn(op.fields, ORDER_ARCHIVED_FIELD118) && op.fields[ORDER_ARCHIVED_FIELD118] != null && state !== 'entregado') return 'bad_state_transition';
    if (Object.hasOwn(op.fields, ORDER_BINNED_FIELD117) && op.fields[ORDER_BINNED_FIELD117] != null && state !== 'entregado' && state !== 'cancelado') return 'bad_state_transition';
    return null;
  }
  if (!current) return 'unknown_record';
  const keys = Object.keys(op.fields);
  const parsedBefore = parseOrderMarks118(before);
  const wasBinned = parsedBefore?.binnedAt != null;
  if (keys.includes(ORDER_CANCELLED_FIELD118)) {
    const value = op.fields[ORDER_CANCELLED_FIELD118];
    const parsed = typeof value === 'string' ? Date.parse(value) : Number.NaN;
    if (!Number.isFinite(parsed) || parsed > now + FUTURE_DATE_MARGIN_MS) return `bad_fields:${ORDER_CANCELLED_FIELD118}:futuro`;
    if (state !== 'cancelado') return 'bad_state_transition';
    if (wasBinned) return 'en_papelera';
    return null;
  }
  const key = (keys.includes(ORDER_BINNED_FIELD117) ? ORDER_BINNED_FIELD117 : ORDER_ARCHIVED_FIELD118) as typeof ORDER_ARCHIVED_FIELD118 | typeof ORDER_BINNED_FIELD117;
  const value = op.fields[key];
  if (value !== null) {
    const parsed = typeof value === 'string' ? Date.parse(value) : Number.NaN;
    if (!Number.isFinite(parsed) || parsed > now + FUTURE_DATE_MARGIN_MS) return `bad_fields:${key}:futuro`;
  }
  if (key === ORDER_BINNED_FIELD117) {
    if (wasBinned) {
      if (value !== null) return 'en_papelera';
      const movedAt = current.last_write ? Date.parse(current.last_write) : Number.NaN;
      const undo = op.prevOpId != null && op.prevOpId === current.last_op_id && current.updated_by === device.code
        && Number.isFinite(movedAt) && now - movedAt < UNDO_WINDOW_555_MS;
      return device.role === 'admin' || undo ? null : 'forbidden';
    }
    if (value === null) return null;
    if (state !== 'entregado' && state !== 'cancelado') return 'bad_state_transition';
    return null;
  }
  if (wasBinned) return 'en_papelera';
  if (value !== null && state !== 'entregado') return 'bad_state_transition';
  return null;
}

function validatePatch(fields: Fields, entity: EntityName): string | null {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) return 'bad_fields';
  const entries = Object.entries(fields);
  if (entries.length > 50) return 'bad_fields';
  for (const [key, value] of entries) {
    if (key.length > 64) return 'bad_fields';
    if (typeof value === 'string' && value.length > JSON_FIELD_MAX_BYTES) {
      // #636: the 12 KiB portrait data URL slightly exceeds the generic field cap; the dictionary parser validates it.
      const portrait117 = entity === 'client' && key === 'portrait117' && value.length <= RECORD_MAX_BYTES;
      if (!portrait117) {
        return (entity === 'quote' || entity === 'order') && key === 'lines' ? 'bad_fields:lines:tamaño' : 'bad_fields';
      }
    }
    if (typeof value === 'number' && !Number.isFinite(value)) return 'bad_fields';
    if (value !== null && !['string', 'number', 'boolean'].includes(typeof value)) return 'bad_fields';
  }
  const serverField = serverOnlyField(entity, fields);
  if (serverField) return `server_only_field:${serverField}`;
  return null;
}

type RuleOverride = { rule: string; reason: string; at: string; by: string };
const overridesOf = (fields: Fields): RuleOverride[] => JSON.parse(String(fields.ruleOverrides ?? '[]'));
const historyOf = (fields: Fields): StateChange[] => JSON.parse(String(fields.stateHistory ?? '[]'));
const preservesPrefix = (before: readonly unknown[], after: readonly unknown[]): boolean =>
  before.every((entry, index) => JSON.stringify(entry) === JSON.stringify(after[index]));
const hasAdvanceOverride = (before: RuleOverride[], after: RuleOverride[]): boolean =>
  after.slice(before.length).some((entry) => entry.rule === 'anticipo');

function auditDateProblem(fields: Fields, now: number, ...names: string[]): string | null {
  const future = names.find((name) => Date.parse(String(fields[name])) > now + FUTURE_DATE_MARGIN_MS);
  return future ? `bad_fields:${future}:futuro` : null;
}

/** One shared createdAt check for payments and replacements: never future beyond 6 h, and never before the original minus 6 h. */
function paymentCreatedAtProblem(fields: Fields, now: number, original?: Fields): string | null {
  const createdAt = Date.parse(String(fields.createdAt));
  if (!Number.isFinite(createdAt)) return null;
  if (Number.isFinite(now) && createdAt > now + FUTURE_DATE_MARGIN_MS) return 'bad_fields:createdAt:futuro';
  if (!original) return null;
  const originalAt = Date.parse(String(original.createdAt));
  if (Number.isFinite(originalAt) && createdAt < originalAt - FUTURE_DATE_MARGIN_MS) return 'bad_fields:createdAt:pasado';
  return null;
}

function paymentProblem(fields: Fields, uid: string, nowIso: string): string | null {
  const problem = validateRecord('payment', fields) ?? newImpossibleInstant('payment', null, fields) ?? paymentCreatedAtProblem(fields, Date.parse(nowIso));
  if (problem) return problem;
  if (fields.createdBy !== uid) return 'bad_fields:createdBy:autor';
  // Same device-clock margin as capture instants: a phone a few minutes ahead near
  // the shop's midnight already lives on the next day.
  const latestDay = localDate(new Date(Date.parse(nowIso) + FUTURE_DATE_MARGIN_MS));
  return String(fields.effectiveDate) > latestDay ? 'bad_fields:effectiveDate:futuro' : null;
}

function orderAuditProblem(before: Fields, after: Fields, uid: string, now: number): string | null {
  const previous = overridesOf(before);
  const next = overridesOf(after);
  if (!preservesPrefix(previous, next) || next.slice(previous.length).some((item) =>
    item.by !== uid || Date.parse(item.at) > now + FUTURE_DATE_MARGIN_MS)) {
    return 'bad_fields:ruleOverrides:auditoria';
  }
  const delivering = before.state !== after.state && after.state === 'entregado';
  const cancelling = before.state !== after.state && after.state === 'cancelado';
  const deliveryFields = ['deliveredAt', 'deliveryCapturedAt', 'deliveryCapturedBy', 'receiverName', 'receiverRelation'];
  const cancelFields = ['cancelledAt', 'cancelOutcome', 'cancelNote'];
  if (delivering) {
    if (after.deliveryCapturedBy !== uid) return 'bad_fields:deliveryCapturedBy:autor';
    if (Date.parse(String(after.deliveredAt)) > now + FUTURE_DATE_MARGIN_MS) return 'bad_fields:deliveredAt:futuro';
    const problem = auditDateProblem(after, now, 'deliveryCapturedAt');
    if (problem) return problem;
    const prior = deliveriesOf(before);
    const deliveries = deliveriesOf(after);
    if (typeof after.deliveryHistory !== 'string' || !preservesPrefix(prior, deliveries) || deliveries.length !== prior.length + 1) {
      return 'bad_fields:deliveryHistory:auditoria';
    }
  } else if (deliveryFields.concat('deliveryHistory').some((key) => (before[key] ?? null) !== (after[key] ?? null))) {
    return 'bad_fields:deliveredAt:estado';
  }
  if (cancelling) return auditDateProblem(after, now, 'cancelledAt');
  if (cancelFields.some((key) => (before[key] ?? null) !== (after[key] ?? null))) return 'bad_fields:cancelledAt:estado';
  return null;
}

const samePaymentCheck = (a: PaymentCheck117, b: PaymentCheck117): boolean =>
  a.issue === b.issue && a.by === b.by && a.at === b.at && a.result === b.result
  && a.resolvedAt === b.resolvedAt && a.resolvedBy === b.resolvedBy;

async function paymentChecksProblem(
  env: Env, orderId: string, beforeRaw: Fields[string] | undefined, raw: Fields[string] | undefined, uid: string, now: number,
): Promise<string | null> {
  const before = beforeRaw == null ? {} : readPaymentChecks117(beforeRaw) ?? {};
  const resolvedBefore = Object.entries(before).filter(([, check]) => check.result !== undefined).map(([id]) => id);
  const openBefore = Object.entries(before).filter(([, check]) => check.result === undefined).map(([id]) => id);
  // The trace only grows: neither a resolved entry nor an open mark is erased with {} or null.
  if (raw == null) {
    if (resolvedBefore.length > 0) return 'bad_fields:paymentChecks117:resolved';
    return openBefore.length > 0 ? 'bad_fields:paymentChecks117:abierta' : null;
  }
  const checks = readPaymentChecks117(raw);
  if (!checks) return 'bad_fields:paymentChecks117:datos';
  if (resolvedBefore.some((id) => !Object.hasOwn(checks, id))) return 'bad_fields:paymentChecks117:resolved';
  if (openBefore.some((id) => !Object.hasOwn(checks, id))) return 'bad_fields:paymentChecks117:abierta';
  const entries = Object.entries(checks);
  if (entries.length === 0) return null;
  for (const [id, check] of entries) {
    const previous = before[id];
    const unchanged = previous !== undefined && samePaymentCheck(previous, check);
    if (!unchanged) {
      if (previous === undefined) {
        // A first mark belongs to the current session.
        if (check.by !== uid) return 'bad_fields:paymentChecks117:by';
      } else if (previous.result === undefined) {
        // An open entry keeps its author while its issue, resolution or timestamp changes.
        if (check.by !== previous.by) return 'bad_fields:paymentChecks117:by';
      } else if (check.result === undefined) {
        // A resolved entry is only reopened as a fresh mark by the current session, without leftover resolution.
        if (check.by !== uid) return 'bad_fields:paymentChecks117:by';
        if (check.resolvedAt !== undefined) return 'bad_fields:paymentChecks117:resolvedAt';
        if (check.resolvedBy !== undefined) return 'bad_fields:paymentChecks117:resolvedBy';
      } else {
        // A resolved entry keeps its original mark intact; only its resolution may change, by the current session.
        if (check.by !== previous.by) return 'bad_fields:paymentChecks117:by';
        if (check.issue !== previous.issue) return 'bad_fields:paymentChecks117:issue';
        if (check.at !== previous.at) return 'bad_fields:paymentChecks117:at';
        if (check.resolvedAt === undefined) return 'bad_fields:paymentChecks117:resolvedAt';
        if (check.resolvedBy !== uid) return 'bad_fields:paymentChecks117:resolvedBy';
      }
      if (check.result !== undefined) {
        if (check.resolvedBy !== uid) return 'bad_fields:paymentChecks117:resolvedBy';
      } else if (check.resolvedBy !== undefined && check.resolvedBy !== uid) {
        return 'bad_fields:paymentChecks117:resolvedBy';
      }
    }
    if (Date.parse(check.at) > now + FUTURE_DATE_MARGIN_MS) return 'bad_fields:paymentChecks117:at';
    if (check.resolvedAt !== undefined && Date.parse(check.resolvedAt) > now + FUTURE_DATE_MARGIN_MS) {
      return 'bad_fields:paymentChecks117:resolvedAt';
    }
  }
  const ids = entries.map(([id]) => id);
  const { results } = await env.DB.prepare(
    `SELECT r.id AS id, r.fields AS fields FROM records r, json_each(?) j
     WHERE r.entity = 'payment' AND r.deleted_at IS NULL AND r.id = j.value
       AND json_extract(r.fields, '$.orderId') = ?`,
  ).bind(JSON.stringify(ids), orderId).all<{ id: string; fields: string }>();
  const found = new Map((results ?? []).map((row) => [row.id, JSON.parse(row.fields) as Fields]));
  if (ids.some((id) => !found.has(id))) return 'bad_fields:paymentChecks117:pago';
  const { results: marks } = await env.DB.prepare(
    `SELECT json_extract(fields, '$.reverses') AS reverses, json_extract(fields, '$.replaces') AS replaces
     FROM records WHERE entity = 'payment' AND deleted_at IS NULL AND json_extract(fields, '$.orderId') = ?`,
  ).bind(orderId).all<{ reverses: string | null; replaces: string | null }>();
  const reversed = new Set((marks ?? []).flatMap((row) => typeof row.reverses === 'string' ? [row.reverses] : []));
  const replaced = new Set((marks ?? []).flatMap((row) => typeof row.replaces === 'string' ? [row.replaces] : []));
  for (const [id, check] of entries) {
    const fields = found.get(id)!;
    if (typeof fields.reverses === 'string' || Number(fields.amountCents) <= 0) {
      return 'bad_fields:paymentChecks117:pago';
    }
    const previous = before[id];
    const marking = previous === undefined
      || (previous.result !== undefined && check.result === undefined)
      || previous.issue !== check.issue
      || previous.by !== check.by
      || previous.at !== check.at;
    if (marking && (reversed.has(id) || replaced.has(id))) {
      const resolution = (check.result === 'anulado' && reversed.has(id)) || (check.result === 'corregido' && replaced.has(id));
      if (!resolution) return 'bad_fields:paymentChecks117:pago';
    }
  }
  const resolved = entries.filter(([, check]) => check.result === 'anulado' || check.result === 'corregido');
  if (resolved.length === 0) return null;
  for (const [id, check] of resolved) {
    if (check.result === 'anulado' && !reversed.has(id)) return 'bad_fields:paymentChecks117:result';
    if (check.result === 'corregido' && !replaced.has(id)) return 'bad_fields:paymentChecks117:result';
  }
  return null;
}

interface RefundPaymentRow117 {
  kind: string;
  id: string;
  fields: string | null;
  seq: number;
  deleted_at: string | null;
  reversed: number | boolean;
}

type RefundReversalPlan117 = { paymentId: string; reversalId: string; fields: Fields };

/**
 * #555: the Papelera writes that need a current right: recovering a record (administrator, or Deshacer of the same move),
 * and reactivating a cancelled order (administrator). #609: retiring or restoring a nested presentation is also an
 * administrator write, rechecked in the batch because our normal UPDATE is not protected by the desktop role alone.
 * Returning null leaves every other operation untouched, including ordinary presentation edits.
 */
function papeleraPermission555(
  op: Operation,
  before: Fields,
  merged: Fields,
  current: RecordRow,
  device: DeviceContext,
  now: number,
  presentationBinChanged = false,
): PapeleraPermission555 | null {
  if (op.kind !== 'update') return null;
  const permission = permissionFor(op.entity);
  if (op.entity === 'order') {
    return before.state === 'cancelado' && merged.state !== 'cancelado'
      ? { allowOwnUndo: false, permission }
      : null;
  }
  if (op.entity === ORDER_MARKS_ENTITY118) {
    const beforeMarks = parseOrderMarks118(before);
    const afterMarks = parseOrderMarks118(merged);
    if (!beforeMarks?.binnedAt || afterMarks?.binnedAt) return null;
    const movedAt = current.last_write ? Date.parse(current.last_write) : Number.NaN;
    const allowOwnUndo = op.prevOpId != null && op.prevOpId === current.last_op_id && current.updated_by === device.code
      && Number.isFinite(movedAt) && now - movedAt < UNDO_WINDOW_555_MS;
    return { allowOwnUndo, permission };
  }
  // #609: only a valid update that changes nested bin metadata joins the existing administrator batch guard.
  if (presentationBinChanged) return { allowOwnUndo: false, permission: null };
  if (!isBinEntity117(op.entity) || !isBinned555(before) || isBinned555(merged)) return null;
  // #557 batch recovery remains administrative even when the same op could be read as Deshacer.
  if (Object.hasOwn(op.fields, 'binBatch117')) return { allowOwnUndo: false, permission };
  const movedAt = current.last_write ? Date.parse(current.last_write) : Number.NaN;
  const allowOwnUndo = op.prevOpId != null && op.prevOpId === current.last_op_id && current.updated_by === device.code
    && Number.isFinite(movedAt) && now - movedAt < UNDO_WINDOW_555_MS;
  return { allowOwnUndo, permission };
}

/** #560: tracking switches and order tracking writes recheck device, account and their module permission inside D1. */
function trackingPermission117(op: Operation): PapeleraPermission555 | null {
  if (op.kind !== 'update') return null;
  if (op.entity === 'order' && op.fields.track117 !== undefined) {
    return { allowOwnUndo: false, permission: TRACK_PERMISSION117.order, allowCollaborator: true };
  }
  if (op.entity === 'setting' && changesTrackNew117(op.entity, op.fields)) {
    return { allowOwnUndo: false, permission: TRACK_PERMISSION117.setting, allowCollaborator: true };
  }
  return null;
}

/**
 * Canonical D1 setting for automatic tracking on new orders; any read or shape problem leaves the order untracked.
 * The returned guard aborts the create batch if the setting changes meanwhile, so the retry decides from the new value
 * instead of losing the order. A read failure leaves no guard, as the order still lands untracked.
 */
async function canonicalTrackNew117(
  env: Env,
): Promise<{ track: string | undefined; guard: D1PreparedStatement | null }> {
  let row: { fields: string; revision: number } | null;
  try {
    row = await env.DB.prepare(
      "SELECT fields, revision FROM records WHERE entity = 'setting' AND id = ? AND deleted_at IS NULL",
    ).bind(SETTING_ID).first<{ fields: string; revision: number }>();
  } catch {
    return { track: undefined, guard: null };
  }
  if (!row) {
    const guard = env.DB.prepare(
      `INSERT INTO abort_guard (must_not_be_null)
       SELECT NULL WHERE EXISTS (
         SELECT 1 FROM records WHERE entity = 'setting' AND id = ? AND deleted_at IS NULL
       )`,
    ).bind(SETTING_ID);
    return { track: undefined, guard };
  }
  const guard = env.DB.prepare(
    `INSERT INTO abort_guard (must_not_be_null)
     SELECT NULL WHERE NOT EXISTS (
       SELECT 1 FROM records
       WHERE entity = 'setting' AND id = ? AND deleted_at IS NULL AND revision = ? AND fields = ?
     )`,
  ).bind(SETTING_ID, row.revision, row.fields);
  let parsed: unknown;
  try {
    parsed = JSON.parse(row.fields);
  } catch {
    return { track: undefined, guard };
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return { track: undefined, guard };
  return { track: newOrderTrack117(parsed as Fields), guard };
}

/** SQL boolean that is true when the account no longer has the current right, in the style of the existing admin guard. */
function papeleraPermissionInvalid555(
  env: Env,
  device: DeviceContext,
  requirement: PapeleraPermission555,
  placeholder: (position: number) => string = () => '?',
): { sql: string; params: unknown[] } {
  const collaborator = requirement.allowOwnUndo || requirement.allowCollaborator === true;
  const params: unknown[] = [device.id, device.uid, collaborator ? 1 : 0];
  let permissionClause = '';
  if (requirement.permission !== null) {
    permissionClause = `
          AND EXISTS (
            SELECT 1
            FROM json_each(CASE WHEN json_valid(a.permissions) THEN a.permissions ELSE '[]' END)
            WHERE value = ${placeholder(4)}
          )`;
    params.push(requirement.permission);
  }
  let sql = `(NOT EXISTS (
    SELECT 1
    FROM devices d
    JOIN accounts a ON a.uid = d.uid
    JOIN allowlist l ON l.uid = d.uid
    WHERE d.id = ${placeholder(1)} AND d.uid = ${placeholder(2)} AND d.revoked_at IS NULL
      AND a.status = 'activa' AND a.removed_at IS NULL
      AND (
        a.role = 'admin'
        OR (
          ${placeholder(3)} = 1 AND a.role = 'colaboradora'${permissionClause}
        )
      )
  )`;
  const workshop = env.isolatedWorkshop?.id;
  if (typeof workshop === 'string') {
    sql += ` OR NOT EXISTS (SELECT 1 FROM meta WHERE key = 'workshop_id' AND value = ${placeholder(params.length + 1)})`;
    params.push(workshop);
  }
  return { sql: `${sql})`, params };
}

function papeleraPermissionGuard555(env: Env, device: DeviceContext, requirement: PapeleraPermission555): D1PreparedStatement {
  const invalid = papeleraPermissionInvalid555(env, device, requirement);
  return env.DB.prepare(`INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE ${invalid.sql}`).bind(...invalid.params);
}

async function papeleraPermissionGranted555(env: Env, device: DeviceContext, requirement: PapeleraPermission555): Promise<boolean> {
  const invalid = papeleraPermissionInvalid555(env, device, requirement);
  const row = await env.DB.prepare(`SELECT CASE WHEN ${invalid.sql} THEN 0 ELSE 1 END AS ok`).bind(...invalid.params).first<{ ok: number }>();
  return row?.ok === 1;
}

/**
 * #555: checks the payments the phone saw when it asked to reactivate a refunded order. The payload's IDs and sum must
 * describe exactly today's effective payments (positive, not reversed and not replaced). A new payment, a reversal or a
 * replacement that landed meanwhile returns a conflict before any write. The returned SQL guard repeats the revision,
 * payment set and revision-id checks inside the batch, so a concurrent change aborts the whole transaction and retries.
 */
async function prepareRefundReactivation117(
  env: Env,
  device: DeviceContext,
  op: Operation,
  payload: NonNullable<Operation['reactivateRefund117']>,
  current: RecordRow,
  nowIso: string,
  permission: PapeleraPermission555,
): Promise<{ reversals: RefundReversalPlan117[]; guard: D1PreparedStatement } | OpResult> {
  const orderId = op.entityId;
  const reversalIds = payload.reversals.map((entry) => entry.reversalId);
  const encodedReversalIds = JSON.stringify(reversalIds);
  const { results: rows } = await env.DB.prepare(
    `SELECT 'payment' AS kind, p.id AS id, p.fields AS fields, p.seq AS seq, p.deleted_at AS deleted_at,
       EXISTS (SELECT 1 FROM payment_reversal r WHERE r.reverses = p.id) AS reversed
     FROM records p
     WHERE p.entity = 'payment' AND json_extract(p.fields, '$.orderId') = ?
     UNION ALL
     SELECT 'used' AS kind, r.id AS id, NULL AS fields, 0 AS seq, NULL AS deleted_at, 0 AS reversed
     FROM records r
     WHERE r.entity = 'payment' AND r.id IN (SELECT value FROM json_each(?))
     UNION ALL
     SELECT 'used' AS kind, pr.payment_id AS id, NULL AS fields, 0 AS seq, NULL AS deleted_at, 0 AS reversed
     FROM payment_reversal pr
     WHERE pr.payment_id IN (SELECT value FROM json_each(?))`,
  ).bind(orderId, encodedReversalIds, encodedReversalIds).all<RefundPaymentRow117>();
  let marker = 0;
  let reversalIdInUse = false;
  type Candidate = RefundPayment555 & { fields: Fields; reversed: boolean };
  const candidates: Candidate[] = [];
  for (const row of rows) {
    if (row.kind === 'used') {
      reversalIdInUse = true;
      continue;
    }
    if (Number.isFinite(row.seq)) marker = Math.max(marker, Number(row.seq));
    if (row.deleted_at != null || row.fields == null) continue;
    let fields: Fields;
    try {
      fields = JSON.parse(row.fields) as Fields;
    } catch {
      continue;
    }
    candidates.push({
      id: row.id,
      orderId: typeof fields.orderId === 'string' ? fields.orderId : '',
      amountCents: Number(fields.amountCents),
      reverses: typeof fields.reverses === 'string' ? fields.reverses : null,
      replaces: typeof fields.replaces === 'string' ? fields.replaces : null,
      fields,
      reversed: Boolean(row.reversed),
    });
  }
  const effective = refundablePayments555(orderId, candidates).filter((payment) => !payment.reversed);
  const effectiveById = new Map(effective.map((payment) => [payment.id, payment]));
  const expectedTotal = effective.reduce((sum, payment) => sum + payment.amountCents, 0);
  const payloadIds = payload.reversals.map((entry) => entry.paymentId);
  if (
    payloadIds.length !== effective.length
    || payloadIds.some((paymentId) => !effectiveById.has(paymentId))
    || expectedTotal !== payload.confirmedCents
  ) {
    return conflict(op, current, 'refund_changed');
  }
  if (reversalIdInUse) return conflict(op, current, 'reversal_id_in_use');
  const reversals: RefundReversalPlan117[] = [];
  for (const entry of payload.reversals) {
    const original = effectiveById.get(entry.paymentId)!;
    const method = String(original.fields.method);
    // The negative entry copies the real method and amount, and uses the actor and date of this reactivation.
    const fields: Fields = {
      createdBy: device.uid,
      createdAt: nowIso,
      orderId,
      amountCents: -original.amountCents,
      method,
      effectiveDate: payload.effectiveDate,
      reverses: original.id,
      note: REFUND_NOTE555,
    };
    const problem = paymentProblem(fields, device.uid, nowIso);
    if (problem) return invalid(op, problem, current);
    reversals.push({ paymentId: original.id, reversalId: entry.reversalId, fields });
  }
  const expectedJson = JSON.stringify(effective.map((payment) => ({
    id: payment.id,
    amountCents: payment.amountCents,
    method: String(payment.fields.method),
  })));
  const permissionInvalid = papeleraPermissionInvalid555(env, device, permission, (position) => `?${position + 7}`);
  const guard = env.DB.prepare(
    `WITH expected AS (
       SELECT json_extract(value, '$.id') AS id,
              json_extract(value, '$.amountCents') AS amount_cents,
              json_extract(value, '$.method') AS method
       FROM json_each(?1)
     ),
     actual AS (
       SELECT p.id AS id,
              CAST(json_extract(p.fields, '$.amountCents') AS INTEGER) AS amount_cents,
              json_extract(p.fields, '$.method') AS method
       FROM records p
       WHERE p.entity = 'payment' AND p.deleted_at IS NULL
         AND json_extract(p.fields, '$.orderId') = ?2
         AND json_extract(p.fields, '$.amountCents') > 0
         AND json_extract(p.fields, '$.reverses') IS NULL
         AND NOT EXISTS (
           SELECT 1 FROM records r WHERE r.entity = 'payment' AND r.deleted_at IS NULL
             AND json_extract(r.fields, '$.reverses') = p.id
         )
         AND NOT EXISTS (
           SELECT 1 FROM records r WHERE r.entity = 'payment' AND r.deleted_at IS NULL
             AND json_extract(r.fields, '$.replaces') = p.id
         )
         AND NOT EXISTS (SELECT 1 FROM payment_reversal pr WHERE pr.reverses = p.id)
     )
     INSERT INTO abort_guard (must_not_be_null)
     SELECT NULL WHERE
       NOT EXISTS (
         SELECT 1 FROM records o
         WHERE o.entity = 'order' AND o.id = ?3 AND o.deleted_at IS NULL AND o.revision = ?4
           AND json_extract(o.fields, '$.state') = 'cancelado'
           AND json_extract(o.fields, '$.cancelOutcome') = 'reembolso'
           AND json_extract(o.fields, '$.anonymizedAt') IS NULL
       )
       OR (SELECT COALESCE(MAX(p.seq), 0) FROM records p
           WHERE p.entity = 'payment' AND json_extract(p.fields, '$.orderId') = ?2) <> ?5
       OR (SELECT COUNT(*) FROM actual) <> (SELECT COUNT(*) FROM expected)
       OR EXISTS (
         SELECT 1 FROM expected e
         LEFT JOIN actual a ON a.id = e.id AND a.amount_cents = e.amount_cents AND a.method = e.method
         WHERE a.id IS NULL
       )
       OR EXISTS (
         SELECT 1 FROM actual a
         LEFT JOIN expected e ON e.id = a.id
         WHERE e.id IS NULL
       )
       OR (SELECT COALESCE(SUM(amount_cents), 0) FROM actual) <> ?6
       OR EXISTS (
         SELECT 1 FROM json_each(?7) j
         WHERE EXISTS (SELECT 1 FROM records r WHERE r.entity = 'payment' AND r.id = j.value)
            OR EXISTS (SELECT 1 FROM payment_reversal pr WHERE pr.payment_id = j.value)
       )
       OR ${permissionInvalid.sql}`,
  ).bind(
    expectedJson, orderId, orderId, current.revision, marker, payload.confirmedCents, JSON.stringify(reversalIds),
    ...permissionInvalid.params,
  );
  return { reversals, guard };
}

async function validateOrderChange(
  env: Env, id: string, before: Fields, after: Fields, uid: string, now: number, role: DeviceContext['role'],
  deliveryEdit = false, deliverySettingRow: RecordRow | null = null, atomicRefund = false, counterReversal = false,
): Promise<string | null> {
  // #624: a counter sale undone through counterReversal117 is compensated and can never be revived, directly or refund.
  if (before.state === 'cancelado' && after.state !== 'cancelado' && readCounterReversalMarker117(before) !== null) {
    return 'bad_state_transition';
  }
  // #566: a Club gift is only ever created with its redemption. Once cancelled (from Pedidos, with or without a
  // later card active) it is never reactivated from the generic Papelera menu; a new redeem creates a new attempt id.
  // Ordinary cancelled orders keep their reactivation path untouched.
  if (before.state === 'cancelado' && after.state !== 'cancelado' && (before.gift === true || redemptionOfGift(id) !== null)) {
    return 'bad_state_transition';
  }
  const giftStateProblem = clubGiftStateProblem117(id, before, after);
  if (giftStateProblem) return giftStateProblem;
  if (atomicRefund) {
    // Only a cancelled order whose cancellation refunded the money, coming back to «Falta anticipo».
    if (before.state !== 'cancelado' || before.cancelOutcome !== 'reembolso') return 'bad_state_transition';
    if (before.anonymizedAt != null) return 'anonymized';
    if (role !== 'admin') return 'forbidden';
    if (after.state !== reactivationState555(before)) return 'bad_state_transition';
  }
  const frozen = ['clientId', 'modelId', 'variantId', 'description', 'itemsCents', 'shippingCents', 'totalCents', 'lines', 'imageKeys', 'imageNotes'];
  if (before.origin === PLATFORM_ORIGIN_117) {
    frozen.push('originRef', 'buyer');
  }
  const changed = frozen.find((key) => (before[key] ?? null) !== (after[key] ?? null));
  if (changed) return `immutable_field:${changed}`;
  // m-b: a Club gift is picked up at the shop for $0. Its pickup date can move, but not its modality or shipping.
  if (before.gift === true) {
    if (after.modality !== 'recoleccion') return 'immutable_field:modality';
    if (after.shippingCents !== 0) return 'immutable_field:shippingCents';
  }
  if ((before.booking117 ?? null) !== (after.booking117 ?? null) && !deliveryEdit) return 'immutable_field:booking117';
  if (deliveryEdit) {
    const settingRow = deliverySettingRow;
    const settingFields = settingRow && !settingRow.deleted_at ? parseFields(settingRow) : SEED_SETTINGS;
    const rules = readDeliveryRules(settingFields);
    const leadHours = typeof settingFields.leadTimeHours === 'number' && Number.isFinite(settingFields.leadTimeHours)
      ? settingFields.leadTimeHours
      : Number(SEED_SETTINGS.leadTimeHours);
    const deliveryProblem = deliveryEditProblem117(before, after, {
      rules,
      leadHours,
      at: new Date(now).toISOString(),
      by: uid,
    });
    if (deliveryProblem) return deliveryProblem;
  }
  const previousHistory = historyOf(before);
  const nextHistory = historyOf(after);
  const stateChanged = before.state !== after.state;
  const added = nextHistory.slice(previousHistory.length);
  const reversalChain = counterReversal && stateChanged && after.state === 'cancelado' && added.length >= 1 && added.length <= 4;
  const allowedAdded = reversalChain ? added.length : Number(stateChanged);
  if (!preservesPrefix(previousHistory, nextHistory) || nextHistory.length !== previousHistory.length + allowedAdded) {
    return 'bad_fields:stateHistory:auditoria';
  }
  if (reversalChain) {
    let expected: StateChange[];
    try {
      const patch = counterSaleOrderPatch117(before, {
        actor: uid, at: String(after.cancelledAt ?? after.createdAt ?? ''),
        ...(typeof after.cancelNote === 'string' ? { reason: after.cancelNote } : {}),
      });
      expected = (JSON.parse(String(patch.stateHistory)) as StateChange[]).slice(previousHistory.length);
    } catch {
      return 'bad_state_transition';
    }
    if (added.length !== expected.length || added.some((change, index) =>
      change.from !== expected[index]?.from || change.to !== expected[index]?.to)) {
      return 'bad_state_transition';
    }
  }
  if (stateChanged) {
    const latest = nextHistory.at(-1);
    // #555: only an administrator reactivates a cancelled order, to the state it left, while it keeps its delivery data.
    if (before.state === 'cancelado') {
      if (role !== 'admin') return 'forbidden';
      if (before.anonymizedAt != null) return 'anonymized';
    }
    if (reversalChain && added.length > 1) {
      let from = before.state as OrderState;
      for (const change of added) {
        if (change.from !== from || !orderTransition(from, change.to, after.modality as DeliveryMode)) return 'bad_state_transition';
        if (change.by !== uid || Date.parse(change.at) > now + FUTURE_DATE_MARGIN_MS) {
          return 'bad_fields:stateHistory:auditoria';
        }
        from = change.to;
      }
      if (from !== after.state) return 'bad_state_transition';
    } else {
      const kind = before.state === 'cancelado'
        ? (reactivationState555(before) === after.state ? 'reactivation' : null)
        : orderTransition(before.state as OrderState, after.state as OrderState, after.modality as DeliveryMode);
      if (!kind || !latest || latest.from !== before.state || latest.to !== after.state) return 'bad_state_transition';
      // M2 (vuelta 3): an order cancelled with a refund comes back only once every payment the refund gave back has its
      // reversal. The phone sends the reversals ahead of the order in the same push, so «Recibido» is 0 when it returns.
      // #555: with reactivateRefund117 the Worker writes those reversals in the same batch as this order update instead.
      if (kind === 'reactivation' && before.cancelOutcome === 'reembolso' && !atomicRefund) {
        const unreversed = await env.DB.prepare(
          `SELECT 1 FROM records p WHERE p.entity = 'payment' AND p.deleted_at IS NULL
             AND json_extract(p.fields, '$.orderId') = ? AND json_extract(p.fields, '$.amountCents') > 0
             AND NOT EXISTS (SELECT 1 FROM payment_reversal r WHERE r.reverses = p.id) LIMIT 1`,
        ).bind(id).first();
        if (unreversed) return 'refund_reversal_required';
      }
      if (latest.by !== uid || Date.parse(latest.at) > now + FUTURE_DATE_MARGIN_MS) return 'bad_fields:stateHistory:auditoria';
    }
    if (after.state === 'confirmado' && before.state === 'pendiente_anticipo' && !hasAdvanceOverride(overridesOf(before), overridesOf(after))) {
      const paid = await env.DB.prepare(
        `SELECT 1 FROM records p WHERE p.entity = 'payment' AND p.deleted_at IS NULL
           AND json_extract(p.fields, '$.orderId') = ? AND json_extract(p.fields, '$.amountCents') > 0
           AND NOT EXISTS (SELECT 1 FROM payment_reversal r WHERE r.reverses = p.id) LIMIT 1`,
      ).bind(id).first();
      if (!paid) return 'advance_reason_required';
    }
  }
  return orderAuditProblem(before, after, uid, now);
}

/** The merged fields have already passed the shared dictionary. Reuse the row read for revision checks. */
function validateQuoteUpdate(before: Fields, merged: Fields, now: number): string | null {
  const previous = QUOTE_STATUSES.find((status) => status === before.status);
  const next = merged.status as QuoteStatus;
  if (!previous || !transitionAllowed(previous, next, merged.entry as QuoteEntry)) return 'bad_state_transition';

  // Only a draft can change its snapshot: a sent, accepted (also at the counter), rejected or cancelled quote is frozen.
  // `sentAt` is also frozen so a closed quote cannot shed the marker that keeps its snapshot frozen.
  if (previous !== 'borrador' || before.sentAt != null) {
    // «No la mandé» (P-06) clears only what sending wrote; the rest of the snapshot stays frozen in that same operation.
    const cleared: readonly string[] = previous === 'enviada' && next === 'borrador' ? WRITTEN_BY_SEND.filter((field) => merged[field] == null) : [];
    const changed = [...FROZEN_AFTER_SEND, 'sentAt', 'clientId'].find((field) => before[field] !== merged[field] && !cleared.includes(field));
    if (changed) return `frozen_quote:${changed}`;
  }
  if (next !== 'enviada' && before.sentAt == null && (merged.sentAt != null || merged.validUntil != null)) {
    return 'bad_fields:sentAt:estado';
  }
  const closedChange = ['acceptedAt', 'closedAt'].find((field) => before[field] != null && before[field] !== merged[field]);
  if (closedChange) return `immutable_field:${closedChange}`;
  return quoteShareSnapshot(merged, previous) ?? quoteDates(merged, previous, now);
}

/**
 * One phone accepted the quote without internet and the other tapped «No la mandé» meanwhile (P-06): the client did
 * answer, so the answer stands, with the order and the payment queued behind it. It is proven, not guessed: the
 * phone accepted from a revision that was `enviada` (nothing of its own was queued before), the only change since then left
 * a `borrador`, which is «No la mandé», and the acceptance carries what sending wrote. Returns the quote as that phone saw
 * it; anything else is a conflict.
 *
 * #262 (n1): «No la mandé» by mistake and «Ya la mandé» right after leave the quote `enviada` again, two revisions later,
 * with exactly what sending wrote, the original date included. A frozen field cannot change while it is `enviada`, «No la
 * mandé» clears only what sending wrote, and «Ya la mandé» repeats only that; a new «Enviar» writes the date of its own tap.
 * The same date is not enough by itself: «Ya la mandé» from a draft may carry a new price or recipe in the same step. So
 * the acceptance repeats the version the client answered (ACCEPTED_VERSION), and every field of it must be the one in the
 * account; an acceptance that does not repeat it, from an older app, stays a conflict.
 */
function acceptedBeforeUnsend(op: Operation, current: RecordRow, draft: Fields, now: number): Fields | null {
  const { fields } = op;
  if (op.entity !== 'quote' || op.prevOpId != null || draft.entry === 'mostrador' || fields.status !== 'aceptada') return null;
  const repeated: readonly string[] = WRITTEN_BY_SEND;
  const version: readonly string[] = ACCEPTED_VERSION;
  const known = (key: string) => key === 'status' || key === 'acceptedAt' || repeated.includes(key) || version.includes(key);
  if (fields.sentAt == null || Object.keys(fields).some((key) => !known(key))) return null;
  const same = (key: string) => (fields[key] ?? null) === (draft[key] ?? null);
  const base = op.baseRevision ?? 0;
  if (current.revision === base + 2 && draft.status === 'enviada') {
    return repeated.every(same) && version.every(same) ? draft : null;
  }
  // The version it repeats must still be the one in the account (the step back to draft cannot change it).
  if (version.some((key) => !repeated.includes(key) && key in fields && !same(key))) return null;
  if (current.revision !== base + 1 || draft.status !== 'borrador') return null;
  const sent: Fields = { ...draft, status: 'enviada' };
  for (const key of repeated) if (fields[key] !== undefined) sent[key] = fields[key];
  return validateRecord('quote', sent) ?? validateQuoteUpdate(draft, sent, now) ? null : sent;
}

/** Devices that only write imageKeys keep the notes for the keys they retained. */
function preserveImageNotes(before: Fields, after: Fields): void {
  if (typeof before.imageNotes !== 'string') return;
  const notes: Record<string, string> = JSON.parse(before.imageNotes);
  const keys = new Set(referenceImages(after));
  const entries = Object.entries(notes);
  const remaining = entries.filter(([key]) => keys.has(key));
  if (remaining.length === 0) delete after.imageNotes;
  else after.imageNotes = remaining.length === entries.length ? before.imageNotes : JSON.stringify(Object.fromEntries(remaining));
}

function quoteShareSnapshot(fields: Fields, previous?: QuoteStatus): string | null {
  const photoKey = fields.sharePhotoKey;
  const snapshotField = ['sharePhotoKey', 'shareDescription', 'shareDepositPercent'].find((field) => fields[field] != null);
  if (snapshotField && (!previous || previous === 'borrador' || fields.status === 'borrador') && fields.status !== 'enviada') {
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

async function readRow(env: Env, entity: EntityName, id: string): Promise<RecordRow | null> {
  return env.DB.prepare(
    `SELECT entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received,
       ${lastWriteAfterTracking('records')} AS received_fallback, ${lastWrite('records')} AS last_write FROM records WHERE entity = ? AND id = ?`,
  )
    .bind(entity, id)
    .first<RecordRow>();
}
async function liveClientProblem(env: Env, clientId: string): Promise<string | null> {
  const client = await readRow(env, 'client', clientId);
  if (!client || client.deleted_at) return 'bad_fields:clientId:borrada';
  let fields: Fields;
  try {
    fields = JSON.parse(client.fields) as Fields;
  } catch {
    return 'bad_fields:clientId:borrada';
  }
  if (typeof fields !== 'object' || fields === null || Array.isArray(fields) || validateRecord('client', fields) !== null || fields.mergedInto != null || fields.anonymizedAt != null) {
    return 'bad_fields:clientId:borrada';
  }
  return isBinned555(fields) ? 'bad_fields:clientId:papelera' : null;
}
/**
 * A quote never points at a client the account erased (sync-perdidas, m5). A client the server never saw is not checked:
 * older phones and the tests send quotes for clients that live only on the phone.
 */
async function deletedClientProblem(env: Env, clientId: Fields[string] | undefined): Promise<string | null> {
  if (typeof clientId !== 'string') return null;
  const client = await readRow(env, 'client', clientId);
  if (client?.deleted_at) return 'bad_fields:clientId:borrada';
  // #555: a new quote or order never points at a client in the bin; what was already written keeps pointing at it.
  return client && isBinned555(parseFields(client)) ? 'bad_fields:clientId:papelera' : null;
}

/**
 * Who may move a client, bouquet or supply to the bin and take it out (#555). Moving and recovering are the only writes
 * on a record in the bin, each alone in its operation. Recovering needs an administrator, except Deshacer: the same
 * phone that moved it, naming that move as its predecessor while it is still the record's last write and less than
 * 15 minutes old.
 */
function binChangeProblem555(op: Operation, before: Fields, current: RecordRow, device: DeviceContext, now: number): string | null {
  if (!BIN_ENTITIES555.includes(op.entity)) return null;
  const touches = Object.hasOwn(op.fields, 'binnedAt117');
  const touchesBatch = Object.hasOwn(op.fields, 'binBatch117');
  const keys = Object.keys(op.fields);
  const wasBinned = isBinned555(before);
  // #557: pareja de lote, solo administración. Es un camino propio, distinto de mover/recuperar de #555.
  if (touchesBatch) {
    if (device.role !== 'admin') return 'forbidden';
    if (!touches || keys.length !== 2) return 'bad_fields:binnedAt117:solo';
    const value = op.fields.binnedAt117;
    if (value === null) return null;
    return typeof value === 'string' && Date.parse(value) <= now + FUTURE_DATE_MARGIN_MS ? null : 'bad_fields:binnedAt117:futuro';
  }
  // #555 singular: solo binnedAt117. Editar, mover o recuperar sigue estas reglas.
  if (!touches) return wasBinned ? 'en_papelera' : null;
  if (keys.length !== 1) return 'bad_fields:binnedAt117:solo';
  const value = op.fields.binnedAt117;
  if (wasBinned) {
    // Un registro de lote (#557) no lo recupera una cuenta no administradora ni con binnedAt117 solo.
    if (device.role !== 'admin' && typeof before.binBatch117 === 'string' && before.binBatch117.length > 0) return 'forbidden';
    if (value !== null) return 'en_papelera';
    // Deshacer names the move as its predecessor: the same phone, and its move is still the last write.
    // m2 (vuelta 3): and only within 15 minutes of the move, by the server's clock of that write, not the phone's.
    const movedAt = current.last_write ? Date.parse(current.last_write) : Number.NaN;
    const undo = op.prevOpId != null && op.prevOpId === current.last_op_id && current.updated_by === device.code
      && Number.isFinite(movedAt) && now - movedAt < UNDO_WINDOW_555_MS;
    return device.role === 'admin' || undo ? null : 'forbidden';
  }
  if (value === null) return device.role === 'admin' ? null : 'forbidden';
  return typeof value === 'string' && Date.parse(value) <= now + FUTURE_DATE_MARGIN_MS ? null : 'bad_fields:binnedAt117:futuro';
}

type RestoreKey555 = { field: 'phone' | 'name'; values: string[]; marker: number };

/** Both valid E.164 spellings that normalize to the same client phone (+52 and historic +521). */
function phoneForms555(value: string): string[] {
  const normalized = normalizePhone(value);
  const forms = [value, normalized];
  if (/^\+52\d{10}$/.test(normalized)) forms.push(`+521${normalized.slice(3)}`);
  return forms;
}

/**
 * The stored values of the key that would duplicate an active record when recovering (#555): normalized phone for a
 * client (or folded name when it has no phone), folded name for a bouquet or supply. Returns 'duplicate' when one is
 * already active, null when there is no key, or the raw values and entity sequence marker read in the same query. The
 * marker includes every row of the entity, deleted rows too, so a concurrent create, rename or state change aborts the
 * UPDATE and applyOperation retries with a fresh read. This is a pre-read, not the guarantee: the write's NOT EXISTS
 * with the collected values, the marker check and the batch retry decide concurrent recoveries.
 */
async function restoreKey555(env: Env, entity: EntityName, id: string, before: Fields): Promise<RestoreKey555 | 'duplicate' | null> {
  const phone = entity === 'client' && typeof before.phone === 'string' ? normalizePhone(before.phone) : '';
  const name = (entity !== 'client' || !phone) && typeof before.name === 'string' ? foldText555(before.name) : '';
  const field: 'phone' | 'name' | null = phone ? 'phone' : name ? 'name' : null;
  if (!field) return null;
  const raw = before[field];
  if (typeof raw !== 'string') return null;
  const entityName = field === 'phone' ? 'client' : entity;
  const { results } = await env.DB.prepare(
    `SELECT r.id AS id, r.fields AS fields, m.entity_seq AS entity_seq
     FROM (SELECT COALESCE(MAX(seq), 0) AS entity_seq FROM records WHERE entity = ?) AS m
     LEFT JOIN records AS r
       ON r.entity = ? AND r.deleted_at IS NULL AND r.id <> ? AND json_extract(r.fields, '$.${field}') IS NOT NULL`,
  ).bind(entityName, entityName, id).all<{ id: string | null; fields: string | null; entity_seq: number }>();
  const marker = results[0]?.entity_seq ?? 0;
  const values = new Set<string>(field === 'phone' ? phoneForms555(raw) : [raw]);
  for (const row of results) {
    if (row.id === null || row.fields === null) continue;
    let fields: Fields;
    try {
      fields = JSON.parse(row.fields) as Fields;
    } catch {
      continue;
    }
    if (field === 'phone') {
      if (typeof fields.phone !== 'string' || normalizePhone(fields.phone) !== phone) continue;
      if (!isBinned555(fields) && fields.mergedInto == null && fields.anonymizedAt == null && fields.active !== false) return 'duplicate';
      for (const form of phoneForms555(fields.phone)) values.add(form);
    } else {
      if (typeof fields.name !== 'string' || foldText555(fields.name) !== name) continue;
      if (!isBinned555(fields) && fields.mergedInto == null && fields.anonymizedAt == null && fields.active !== false) return 'duplicate';
      values.add(fields.name);
    }
  }
  return { field, values: [...values], marker };
}

async function recordClientErasure(env: Env, op: Operation, at: string, retry = false): Promise<void> {
  // Log committed deletions only. A retry repairs the log if KV failed after the D1 batch.
  const key = `erasure/${at.slice(0, 10)}-${op.opId}`;
  if (!retry || await env.KV.get(key) === null) {
    await env.KV.put(key, JSON.stringify({ entity: op.entity, id: op.entityId, at }));
  }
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

/**
 * #624: when a counter sale or its undo is refused, the device also needs the account's current paired draft and
 * payment so it can restore the sold marker/restored draft without losing what the florist captured.
 */
async function withCounterRelated117(env: Env, op: Operation, result: OpResult): Promise<OpResult> {
  if ((!op.counterSale117 && !op.counterReversal117 && !op.pageVisibility117)
    || result.status === 'applied' || result.status === 'duplicate') return result;
  const related = [...(result.related ?? [])];
  const seen = new Set(related.map((record) => `${record.entity}:${record.id}`));
  const add = async (entity: EntityName, id: unknown) => {
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) return;
    const key = `${entity}:${id}`;
    if (seen.has(key)) return;
    const record = await readRecord(env, entity, id);
    if (!record) return;
    seen.add(key);
    related.push(record);
  };
  if (op.counterSale117) {
    await add('quote', op.fields.quoteId);
    if (op.initialPayment) await add('payment', op.initialPayment.id);
  }
  if (op.counterReversal117) {
    await add('quote', op.counterReversal117.quote?.id);
    await add('payment', op.counterReversal117.payment?.id);
  }
  if (op.pageVisibility117) {
    await add('setting', op.pageVisibility117.settingId);
  }
  return related.length > 0 ? { ...result, related } : result;
}

function invalid(op: Operation, reason: string, row: RecordRow | null): OpResult {
  return { opId: op.opId, status: 'invalid', record: row ? toRemote(row) : null, reason };
}

function conflict(op: Operation, row: RecordRow | null, reason: string): OpResult {
  return { opId: op.opId, status: 'conflict', record: row ? toRemote(row) : null, reason };
}

function gone(op: Operation, row: RecordRow | null): OpResult {
  return { opId: op.opId, status: 'gone', record: row ? toRemote(row) : null };
}
