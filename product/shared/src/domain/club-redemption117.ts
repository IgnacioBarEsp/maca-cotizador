// Club Florece web v1.17 (#566, design rules 3 and 4): what the Worker checks before it stores a redemption («canje»)
// and its gift order, or undoes one. Pure functions over what the server read from D1, so the same rule runs in the
// Worker and in the tests, and the phone's own count never decides.
//
// The rule reuses #199 (`club-florece.ts`): the server recounts the garden with `clubCard` over its own orders,
// payments and redemptions of the group of merged client cards, and compares the phone's write with what
// `planRedemption` / `planUndoRedemption` would have written. Two guarantees this file adds on top:
// - No double count: every order and every payment is counted once by its id, even if a read returns it twice
//   (a join over two merged client cards, a retried page). A gift order never earns a stamp.
// - Idempotent per card and per gift order: a second create of a card that already has an active redemption, from a
//   second tap, a retry or a second phone, gets `id_in_use` with the stored record and never a second gift. The phone
//   adopts it with `resolveRedemptionRace`; same id and attempt means the same gift order id, so nothing is cancelled.

import {
  CLUB_FLORECE_CARD_SIZE,
  cardHolder,
  clubCard,
  deliveredGiftOrderIds,
  giftOrderIdFor,
  groupOfClients,
  insideWindow,
  mergeRedemptions,
  planUndoRedemption,
  redemptionId,
  type ClubCard,
  type ClubOrder,
  type ClubPayment,
  type ClubRedemption,
  type ClubWindow,
} from './club-florece';
import { giftDayVerdict, type GiftCalendar117, type GiftDayProblem } from './club-gift-day117';
import type { DeliveryMode, OrderState } from './order';
import { localDate } from './quote';

/**
 * The club dates (#199), the same as `CLUB_WINDOW` in the app's `club/clubFlorece.ts`. The Worker needs them to
 * recount the garden; hot-patch.md points the app at this constant so there is one source.
 */
export const CLUB_FLORECE_WINDOW: ClubWindow = Object.freeze({ startDate: '2026-03-01', endDate: '2026-12-31' });

/**
 * #566 (re-revisión v3, Major; D-063 p7): only phones from before #566 kept their redemptions in the device meta
 * (#199). A historical redemption is the one-time upload of that old meta, so it was made before the configured
 * cutoff: the moment of the first paused reader publication, supplied by `CLUB_HISTORICAL_CUTOFF117`. A later one
 * would be a new redemption dressed as already delivered, out of the agenda and impossible to undo. A missing or
 * malformed cutoff rejects only historical uploads with `historico_invalido`; current valid redemptions do not use it.
 */
export function canonicalInstant117(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const at = Date.parse(value);
  return Number.isFinite(at) && new Date(at).toISOString() === value ? value : null;
}

/** The line the gift order carries: «Arreglo sorpresa · Club Florece» at $0. */
export const GIFT_ORDER_DESCRIPTION = 'Arreglo sorpresa · Club Florece';

/** A payment as the server stores it: its id lets the count read it once. */
export interface StoredClubPayment extends ClubPayment {
  id: string;
}

/** A redemption as the server stores it, with the record's revision for `baseRevision`. */
export interface StoredClubRedemption extends ClubRedemption {
  revision: number;
}

/** Everything the server read for one group of merged client cards. */
export interface ClubGroup117 {
  /** Every client card of the group, as the server resolves `client_alias` (the merges `accept_merge` stores). */
  clientIds: readonly string[];
  orders: readonly ClubOrder[];
  payments: readonly StoredClubPayment[];
  redemptions: readonly StoredClubRedemption[];
}

/** The fields of the gift order that the redemption rule looks at. */
export interface GiftOrder117 {
  id: string;
  clientId: string | null;
  origin: string;
  modality: DeliveryMode | string;
  itemsCents: number;
  shippingCents: number;
  totalCents: number;
  state: OrderState | string;
  deliveryDate: string;
  /** #566 M2: a historical gift was delivered when its legacy redemption was made. */
  deliveredAt?: string | null;
}

export type RedemptionRejection =
  | 'bad_redemption'
  /** The id or the holder is not the one of this group: `cf-<holder>-<card>` with the group's smallest client id. */
  | 'bad_fields:id:titular'
  | 'id_in_use'
  | 'conflicto'
  | 'fuera_de_fechas'
  | 'tarjeta_equivocada'
  | 'jardin_incompleto'
  /** A historical redemption that is not the upload of a legacy one: see `historicalProblem117`. */
  | 'historico_invalido'
  | 'bad_gift'
  | 'bad_pickup_date';

export type RedemptionCheck =
  | { ok: true; kind: 'crear' | 'rehacer'; card: ClubCard }
  | { ok: false; reason: RedemptionRejection; existing?: StoredClubRedemption; pickup?: GiftDayProblem };

const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

function isInstant(value: unknown): value is string {
  return typeof value === 'string' && INSTANT.test(value) && Number.isFinite(Date.parse(value));
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1;
}

/** Each order and payment once, by id. The first copy read wins; D1's primary key makes a second one a read artifact. */
export function dedupeGroup(group: ClubGroup117): ClubGroup117 {
  const once = <R extends { id: string }>(rows: readonly R[]): R[] => {
    const seen = new Set<string>();
    return rows.filter((row) => (seen.has(row.id) ? false : (seen.add(row.id), true)));
  };
  return {
    ...group,
    clientIds: [...new Set(group.clientIds)],
    orders: once(group.orders),
    payments: once(group.payments),
  };
}

/** The redemptions of this group that count, one per card (`mergeRedemptions` over the group). */
function keptOf(group: ClubGroup117): StoredClubRedemption[] {
  const clients = new Set(group.clientIds);
  const own = group.redemptions.filter((redemption) => clients.has(redemption.clientId));
  return mergeRedemptions(own, groupOfClients(group.clientIds), deliveredGiftOrderIds(group.orders))
    .kept as StoredClubRedemption[];
}

/** The stamps of the group as the server counts them: the card in hand and whether it can be redeemed today. */
export function groupCard117(group: ClubGroup117, window: ClubWindow, today: string): ClubCard {
  const read = dedupeGroup(group);
  return clubCard({
    clientIds: read.clientIds,
    orders: read.orders,
    payments: read.payments,
    redemptions: read.redemptions,
    window,
    today,
  });
}

/**
 * The redemption a gift order belongs to, read from its id (`<redemption>-r<attempt>`); null for any other order.
 * Pedidos uses it to undo the redemption when its gift is cancelled or deleted (#566 M4).
 */
export function redemptionOfGift(orderId: string): string | null {
  return /^(cf-.+-\d+)-r\d+$/.exec(orderId)?.[1] ?? null;
}

/**
 * #566: a Club gift whose delivery was confirmed (`entregado`) is locked. Correcting its state back to an earlier one
 * would hide the delivery from `planUndoRedemption` and give the 8 stamps back, eluding irreversibility. The gift is
 * recognized by its flag or by the redemption id in its order id, even if a phone strips the flag.
 */
export function clubGiftStateProblem117(
  orderId: string,
  before: { gift?: unknown; state?: unknown },
  after: { state?: unknown },
): 'regalo_entregado' | null {
  if (before.state !== 'entregado' || after.state === 'entregado') return null;
  return before.gift === true || redemptionOfGift(orderId) !== null ? 'regalo_entregado' : null;
}

/** Whether `gift` is the $0 pickup order a redemption creates (design rule 3), or the delivered one of a historical redemption. */
export function isClubGift117(
  gift: GiftOrder117,
  redemption: Pick<ClubRedemption, 'giftOrderId' | 'clientId' | 'historical'> & { redeemedAt?: string },
): boolean {
  const historical = redemption.historical === true;
  return gift.id === redemption.giftOrderId
    && gift.clientId === redemption.clientId
    && gift.origin === 'propio'
    && gift.modality === 'recoleccion'
    && gift.state === (historical ? 'entregado' : 'confirmado')
    && (!historical || gift.deliveredAt === redemption.redeemedAt)
    && gift.itemsCents === 0
    && gift.shippingCents === 0
    && gift.totalCents === 0;
}

/**
 * #566 (re-revisión v3, Major): whether a redemption marked `historical` really is the one-time upload of a legacy
 * meta redemption (#199). Only that upload skips the club dates of today and the pickup day, because it happened in the
 * past and its gift was delivered in hand; anything else marked historical would be a new redemption that never shows
 * in the agenda and can never be undone. It is accepted only when ALL of this holds:
 * (a) `redeemedAt` is no later than the server's clock (`now`, an instant);
 * (b) the shop's day of `redeemedAt` is inside the club dates;
 * (c) `redeemedAt` is before the canonical configured cutoff (`cutoff`; missing or malformed rejects only this
 *     historical branch);
 * (d) the gift was delivered when it was redeemed (`deliveredAt === redeemedAt`; a missing gift is `bad_gift` later);
 * (e) it is the first redemption of the card: the legacy upload never redoes an undone one.
 * The titular, the group, the stamps and `id_in_use` are checked by `checkRedemptionCreate` as for any redemption.
 */
export function historicalProblem117(input: {
  redemption: Pick<ClubRedemption, 'redeemedAt' | 'attempt'>;
  gift: Pick<GiftOrder117, 'deliveredAt'> | null;
  now: string;
  window: ClubWindow;
  redo: boolean;
  cutoff?: string | null;
  historicalCutoff?: string | null;
}): 'historico_invalido' | null {
  const { redemption, gift } = input;
  const at = Date.parse(redemption.redeemedAt);
  const now = isInstant(input.now) ? Date.parse(input.now) : Number.NaN;
  const rawCutoff = input.cutoff !== undefined ? input.cutoff : input.historicalCutoff;
  const cutoff = canonicalInstant117(rawCutoff);
  const cutoffMs = cutoff === null ? Number.NaN : Date.parse(cutoff);
  const valid = isInstant(redemption.redeemedAt)
    && at <= now
    && insideWindow(localDate(new Date(at)), input.window)
    && Number.isFinite(cutoffMs)
    && at < cutoffMs
    && (gift === null || gift.deliveredAt === redemption.redeemedAt)
    && !input.redo && redemption.attempt === 1;
  return valid ? null : 'historico_invalido';
}

/**
 * #566 M1: the group may be named by any of its client ids (the server resolves `client_alias` both ways). Before
 * validating, the titular is normalized to the group's canonical holder (its smallest id) and the redemption and gift
 * ids to the canonical ones. Another group's client id or an id not derived from a group member is refused.
 */
export function normalizeRedemption117(input: {
  group: ClubGroup117;
  redemption: ClubRedemption;
}): { ok: true; redemption: ClubRedemption; sameCard: StoredClubRedemption | null }
  | { ok: false; reason: 'bad_fields:id:titular' | 'bad_redemption' } {
  const group = dedupeGroup(input.group);
  const { redemption } = input;
  if (group.clientIds.length === 0 || !isCount(redemption.cardNumber) || !isCount(redemption.attempt)) {
    return { ok: false, reason: 'bad_redemption' };
  }
  const incomingClient = redemption.clientId;
  if (typeof incomingClient !== 'string' || !group.clientIds.includes(incomingClient)) {
    return { ok: false, reason: 'bad_fields:id:titular' };
  }
  const holder = cardHolder(group.clientIds);
  const sameCard = keptOf(group).find((stored) => stored.cardNumber === redemption.cardNumber) ?? null;
  let expectedId: string;
  let expectedClient: string;
  let canonicalHolderId: string;
  try {
    expectedId = sameCard?.id ?? redemptionId(holder, redemption.cardNumber);
    expectedClient = sameCard?.clientId ?? holder;
    canonicalHolderId = redemptionId(holder, redemption.cardNumber);
  } catch {
    return { ok: false, reason: 'bad_redemption' };
  }
  let incomingIdMatches = false;
  try {
    incomingIdMatches = redemption.id === expectedId
      || redemption.id === canonicalHolderId
      || redemption.id === redemptionId(incomingClient, redemption.cardNumber);
  } catch {
    return { ok: false, reason: 'bad_redemption' };
  }
  if (!incomingIdMatches) return { ok: false, reason: 'bad_fields:id:titular' };
  const expectedAttempt = sameCard ? sameCard.attempt + 1 : 1;
  if (redemption.attempt !== expectedAttempt) return { ok: false, reason: 'bad_redemption' };
  let expectedGift: string;
  let incomingGift: string;
  try {
    expectedGift = giftOrderIdFor(expectedId, redemption.attempt);
    incomingGift = giftOrderIdFor(redemption.id, redemption.attempt);
  } catch {
    return { ok: false, reason: 'bad_redemption' };
  }
  if (redemption.giftOrderId !== expectedGift && redemption.giftOrderId !== incomingGift) {
    return { ok: false, reason: 'bad_redemption' };
  }
  return {
    ok: true,
    sameCard,
    redemption: { ...redemption, id: expectedId, clientId: expectedClient, giftOrderId: expectedGift },
  };
}

/**
 * The `create` of a gift order with its redemption attached (or the redo of an undone card, an `update` of the
 * redemption with `baseRevision`). Every create of a redemption goes through here: one written without its gift order
 * (`gift` null) never passes, so no stamp is spent without a gift. The checks run in this order:
 * 1. the shape of the redemption and its author → `bad_redemption`;
 * 2. an active redemption of the same card in the group → `id_in_use` with the stored record;
 * 3. the ids: `cf-<holder>-<card>` with the holder = smallest id of the group (or the stored record's for a redo) →
 *    `bad_fields:id:titular`; the next attempt and `…-r<attempt>` for the gift → `bad_redemption`; a redo on a
 *    changed record → `conflicto`;
 * 4. the garden recounted by the server: inside the club dates, the card in hand, complete →
 *    `fuera_de_fechas`, `tarjeta_equivocada`, `jardin_incompleto`; a historical one instead of today's dates must be
 *    the legacy upload of `historicalProblem117` → `historico_invalido`;
 * 5. the gift is the $0 pickup order of the titular card, written in the same operation → `bad_gift`;
 * 6. the pickup day follows rule 5 → `bad_pickup_date` with the reason.
 */
export function checkRedemptionCreate(input: {
  group: ClubGroup117;
  redemption: ClubRedemption;
  /** The gift order of the same operation; null when the redemption travels alone, which is always refused. */
  gift: GiftOrder117 | null;
  /** The uid of the session that writes; it must be `redeemedBy`. */
  by: string;
  /** Today in the shop's calendar, from the server's clock. */
  today: string;
  /** The server's clock as an instant; a historical redemption may not be later (re-revisión v3). */
  now: string;
  window: ClubWindow;
  calendar: GiftCalendar117;
  /** Canonical ISO cutoff for historical uploads; missing or malformed rejects only the historical branch. */
  cutoff?: string | null;
  /** Alias of `cutoff`, accepted for callers that name the configured cutoff explicitly. */
  historicalCutoff?: string | null;
  /** For a redo: the revision the phone saw of the undone redemption. */
  baseRevision?: number;
}): RedemptionCheck {
  const group = dedupeGroup(input.group);
  const { redemption, gift } = input;
  if (group.clientIds.length === 0) return { ok: false, reason: 'bad_redemption' };
  if (
    typeof redemption.id !== 'string' || typeof redemption.clientId !== 'string'
    || !isCount(redemption.cardNumber) || !isCount(redemption.attempt)
    || typeof redemption.giftOrderId !== 'string'
    || !isInstant(redemption.redeemedAt) || redemption.redeemedBy !== input.by || redemption.undoneAt !== null
    || (redemption.historical !== undefined && typeof redemption.historical !== 'boolean')
  ) return { ok: false, reason: 'bad_redemption' };

  const sameCard = keptOf(group).find((stored) => stored.cardNumber === redemption.cardNumber);
  if (sameCard && sameCard.undoneAt === null) return { ok: false, reason: 'id_in_use', existing: sameCard };

  const normalized = normalizeRedemption117({ group, redemption });
  if (!normalized.ok) return { ok: false, reason: normalized.reason };
  const storedRedemption = normalized.redemption;
  if (normalized.sameCard && input.baseRevision !== normalized.sameCard.revision) {
    return { ok: false, reason: 'conflicto', existing: normalized.sameCard };
  }

  const card = groupCard117(group, input.window, input.today);
  const historical = storedRedemption.historical === true;
  // The dates are checked before the card, as `planRedemption` does: outside them nothing is redeemed. A historical
  // redemption was made before the old meta was uploaded, so today's club dates and the pickup day do not apply to it,
  // but only when it really is that upload: its own day, the cutoff and its delivery are checked instead (re-revisión v3).
  if (historical) {
    const problem = historicalProblem117({
      redemption: storedRedemption, gift, now: input.now, window: input.window, redo: normalized.sameCard !== null,
      cutoff: input.cutoff, historicalCutoff: input.historicalCutoff,
    });
    if (problem) return { ok: false, reason: problem };
  } else if (!insideWindow(input.today, input.window)) return { ok: false, reason: 'fuera_de_fechas' };
  if (card.cardNumber !== storedRedemption.cardNumber) return { ok: false, reason: 'tarjeta_equivocada' };
  if (historical ? card.flowersOnCard < CLUB_FLORECE_CARD_SIZE : !card.canRedeem) return { ok: false, reason: 'jardin_incompleto' };

  const giftViews = [
    storedRedemption,
    { ...storedRedemption, clientId: redemption.clientId, giftOrderId: redemption.giftOrderId },
    { ...storedRedemption, clientId: redemption.clientId },
    { ...storedRedemption, giftOrderId: redemption.giftOrderId },
  ];
  if (gift === null || !giftViews.some((view) => isClubGift117(gift, view))) return { ok: false, reason: 'bad_gift' };
  if (!historical) {
    const pickup = giftDayVerdict(gift.deliveryDate, input.today, input.calendar);
    if (!pickup.ok) return { ok: false, reason: 'bad_pickup_date', pickup: pickup.reason };
  }

  return { ok: true, kind: normalized.sameCard ? 'rehacer' : 'crear', card };
}

export type UndoRejection =
  | 'bad_redemption'
  | 'conflicto'
  | 'no_existe'
  | 'ya_deshecha'
  | 'no_es_la_ultima'
  | 'regalo_entregado'
  | 'regalo_historico'
  | 'bad_gift';

/** The gift order as the server stores it, for an undo. */
export interface StoredGift117 {
  id: string;
  state: OrderState | string;
  revision: number;
}

/**
 * An undo: an `update` of the redemption that only sets `undoneAt`, with the cancellation of its gift attached, both
 * with `baseRevision`, in one transaction (design rule 4). Rejected when a revision changed (`conflicto`), when the
 * gift was delivered (`regalo_entregado`) or when a later card is active (`no_es_la_ultima`). A redemption linked to a
 * synchronized gift order whose row is missing or deleted is refused as `bad_gift`: absence never enables an undo.
 */
export function checkRedemptionUndo(input: {
  group: ClubGroup117;
  /** The redemption as the phone wants it stored: the stored record with `undoneAt` set. */
  redemption: ClubRedemption;
  baseRevision: number;
  /** The stored gift order, or null when the server has none. */
  gift: StoredGift117 | null;
  /** The cancellation the phone attached: the gift order id, the state it writes and the revision it saw. */
  cancel: { orderId: string; state: string; baseRevision: number } | null;
}): { ok: true; cancelGiftOrderId: string | null } | { ok: false; reason: UndoRejection; existing?: StoredClubRedemption } {
  const group = dedupeGroup(input.group);
  const stored = group.redemptions.find((record) => record.id === input.redemption.id);
  if (!stored) return { ok: false, reason: 'no_existe' };
  if (stored.historical === true) return { ok: false, reason: 'regalo_historico', existing: stored };
  if (input.baseRevision !== stored.revision) return { ok: false, reason: 'conflicto', existing: stored };
  const incoming = input.redemption;
  const undoneAt = incoming.undoneAt;
  if (
    incoming.clientId !== stored.clientId || incoming.cardNumber !== stored.cardNumber
    || incoming.attempt !== stored.attempt || incoming.giftOrderId !== stored.giftOrderId
    || incoming.redeemedAt !== stored.redeemedAt || incoming.redeemedBy !== stored.redeemedBy
    // An undo never turns a redemption historical (a stored historical one was refused above, re-revisión v3): a redo
    // would inherit it and leave the agenda.
    || incoming.historical === true
    || !isInstant(undoneAt)
  ) return { ok: false, reason: 'bad_redemption', existing: stored };
  if (stored.undoneAt !== null) return { ok: false, reason: 'ya_deshecha', existing: stored };
  const gift = input.gift && input.gift.id === stored.giftOrderId ? input.gift : null;
  const liveGift = group.orders.some((order) => order.id === stored.giftOrderId && !order.deleted);
  if (!gift || !liveGift) return { ok: false, reason: 'bad_gift', existing: stored };
  if (input.cancel && input.cancel.baseRevision !== gift.revision) return { ok: false, reason: 'conflicto', existing: stored };
  if (deliveredGiftOrderIds(group.orders).has(stored.giftOrderId) || gift.state === 'entregado') {
    return { ok: false, reason: 'regalo_entregado', existing: stored };
  }

  const plan = planUndoRedemption({
    clientIds: group.clientIds,
    redemptions: group.redemptions,
    id: stored.id,
    now: undoneAt,
    giftState: gift.state as OrderState,
    orders: group.orders,
  });
  if (!plan.ok) {
    const reason = plan.reason === 'regalo_desconocido' ? 'bad_gift' : plan.reason;
    return { ok: false, reason, existing: stored };
  }
  if (!input.cancel || input.cancel.orderId !== gift.id || input.cancel.state !== 'cancelado') {
    return { ok: false, reason: 'bad_gift', existing: stored };
  }
  return { ok: true, cancelGiftOrderId: gift.id };
}
