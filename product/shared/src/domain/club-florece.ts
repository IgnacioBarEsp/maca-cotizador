// Club Florece MACA (#199): the loyalty card of 8 «d'tallitos». Domain only: no screen, no sync entity yet.
// Flowers are derived from orders and payments and are never stored. Only a redemption is stored, one per card.
//
// The double-gift bug this module closes: at 8 of 8 the same full card could be redeemed twice (two taps, two phones
// offline that sync later, or the same person redeemed from two merged client cards). The rules below make a
// redemption idempotent in the domain:
// - A redemption belongs to the group of merged client cards (`clientIds`), never to one card of the group. Its id is
//   `redemptionId(cardHolder(clientIds), cardNumber)` and `mergeRedemptions` joins every client of the group, so two
//   phones that opened two cards of one person still meet on one redemption.
// - It carries the card number the florist saw, never "the next card". A second tap finds the first redemption.
// - The gift order id is derived from the redemption (`giftOrderIdFor`), so two phones write the same gift id.
// - Undo is allowed only on the latest active card, with a known gift state, and only before the gift is delivered.
//
// What the server does NOT do yet (task 3.3, the sync change): the Worker has no `redemption` entity, so nothing on
// the server rejects a second redemption record. Until then the guarantee is: both phones write the same ids, and
// whenever the records meet, `mergeRedemptions` keeps one per card. The gift order is an `order`, and the Worker's
// create rule already stores only one order per id; the app still has to treat that second `id_in_use` as adopted
// (the sync engine reports it as failed today). `resolveRedemptionRace` is the rule for when the entity exists.

import type { OrderState } from './order';
import { orderBalance } from './order';
import { localDate } from './quote';

/** «1 compra mínima de $500 MXN = 1 sticker», shipping excluded. */
export const CLUB_FLORECE_MIN_ITEMS_CENTS = 50_000;
/** «Al reunir 8, tu jardín florece». */
export const CLUB_FLORECE_CARD_SIZE = 8;

/** Dates in the shop's calendar (YYYY-MM-DD). `endDate` null means the club has no end yet. */
export interface ClubWindow {
  startDate: string;
  endDate: string | null;
}

export interface ClubOrder {
  id: string;
  clientId: string | null;
  state: OrderState;
  itemsCents: number;
  totalCents: number;
  /** Audit instant of the purchase; its shop-calendar date decides whether it falls inside the club dates. */
  createdAt: string;
  deleted?: boolean;
}

export interface ClubPayment {
  orderId: string;
  amountCents: number;
}

export interface ClubRedemption {
  /** `redemptionId(cardHolder(clientIds), cardNumber)`: the same on every phone that knows the same group. */
  id: string;
  /** The card holder of the group when it was redeemed; any client of the group finds it. */
  clientId: string;
  /** 1 for the first full card, 2 for the second, … */
  cardNumber: number;
  redeemedAt: string;
  redeemedBy: string;
  /** Times this card was redeemed; it grows only when an undone redemption is made again. */
  attempt: number;
  /** `giftOrderIdFor(id, attempt)`. */
  giftOrderId: string;
  undoneAt: string | null;
  /** #566 M2: a redemption uploaded from the old phone meta; its gift was already delivered in hand. */
  historical?: boolean;
}

export type FlowerVerdict =
  | 'cuenta'
  | 'borrado'
  | 'regalo'
  | 'cancelado'
  | 'no_entregado'
  | 'bajo_minimo'
  | 'falta_pago'
  | 'fuera_de_fechas';

const ID_MAX = 64;

export function redemptionId(clientId: string, cardNumber: number): string {
  if (!Number.isSafeInteger(cardNumber) || cardNumber < 1) throw new RangeError('cardNumber');
  const id = `cf-${clientId}-${cardNumber}`;
  if (id.length > ID_MAX) throw new RangeError('redemptionId');
  return id;
}

/**
 * The client id that names a group of merged client cards: the smallest id. It needs no knowledge of which card
 * survived the merge, so every phone that knows the same group builds the same redemption id.
 */
export function cardHolder(clientIds: readonly string[]): string {
  const holder = [...clientIds].sort()[0];
  if (holder === undefined) throw new RangeError('clientIds');
  return holder;
}

export function giftOrderIdFor(redemption: string, attempt: number): string {
  if (!Number.isSafeInteger(attempt) || attempt < 1) throw new RangeError('attempt');
  const id = `${redemption}-r${attempt}`;
  if (id.length > ID_MAX) throw new RangeError('giftOrderId');
  return id;
}

/** Gift orders carry the redemption id, so they are recognized even before the redemption itself is pulled. */
export function isGiftOrderId(id: string): boolean {
  return /^cf-.+-\d+-r\d+$/.test(id);
}

export function insideWindow(date: string, window: ClubWindow): boolean {
  return date >= window.startDate && (window.endDate === null || date <= window.endDate);
}

/**
 * Whether one order earns a flower: delivered, fully paid, $500 or more without shipping, bought inside the club dates,
 * and not a club gift. A cancelled order, or one whose payments were reversed, stops counting.
 */
export function flowerVerdict(
  order: ClubOrder,
  payments: readonly ClubPayment[],
  window: ClubWindow,
  giftOrderIds: ReadonlySet<string> = new Set(),
): FlowerVerdict {
  if (order.deleted) return 'borrado';
  if (giftOrderIds.has(order.id) || isGiftOrderId(order.id)) return 'regalo';
  if (order.state === 'cancelado') return 'cancelado';
  if (order.state !== 'entregado') return 'no_entregado';
  if (order.itemsCents < CLUB_FLORECE_MIN_ITEMS_CENTS) return 'bajo_minimo';
  const own = payments.filter((payment) => payment.orderId === order.id);
  if (orderBalance(order.totalCents, own) > 0n) return 'falta_pago';
  if (!insideWindow(localDate(new Date(order.createdAt)), window)) return 'fuera_de_fechas';
  return 'cuenta';
}

/**
 * One effective redemption per group and card. `groupOf` maps a client id to its group (by default each client is its
 * own group); `clubCard`, `planRedemption` and `planUndoRedemption` pass the group of merged cards, so two records of
 * one person never give two gifts. Never decided by a phone's clock:
 * - the same record twice (a pull that repeats it) keeps its newest state: the higher attempt, and at the same attempt
 *   the undone copy (undo is the only later change of one attempt);
 * - two records for the same card (two cards of one person, an import, a phone that did not know the merge yet) keep
 *   one: the active one, then the one whose gift was delivered (`deliveredGiftOrderIds`), then the one with the
 *   group's own id, then the smallest id. A delivered gift always wins, so the merge never cancels the gift the client
 *   already took home, even when a card with a smaller id joins the group later (199C m1, m2).
 * - the others are reported in `merged` so the app cancels their gifts. A loser whose gift was delivered too cannot be
 *   cancelled: it goes to `extra`, a gift given twice for one card. Its 8 flowers stay spent (`clubCard` subtracts
 *   them), so they never count again.
 */
export function mergeRedemptions(
  redemptions: readonly ClubRedemption[],
  groupOf: (clientId: string) => string = (clientId) => clientId,
  deliveredGiftOrderIds: ReadonlySet<string> = new Set(),
): { kept: ClubRedemption[]; merged: ClubRedemption[]; extra: ClubRedemption[] } {
  // 1. The same record twice (a pull that repeats it) keeps its newest state.
  const byId = new Map<string, ClubRedemption>();
  for (const redemption of redemptions) {
    const current = byId.get(redemption.id);
    const newer = !current || redemption.attempt > current.attempt
      || (redemption.attempt === current.attempt && redemption.undoneAt !== null && current.undoneAt === null);
    if (newer) byId.set(redemption.id, redemption);
  }
  // 2. One record per group and card; the order the records arrived in never matters.
  const byCard = new Map<string, ClubRedemption[]>();
  for (const redemption of byId.values()) {
    const key = `${groupOf(redemption.clientId)}\u0000${redemption.cardNumber}`;
    byCard.set(key, [...(byCard.get(key) ?? []), redemption]);
  }
  const kept: ClubRedemption[] = [];
  const merged: ClubRedemption[] = [];
  const extra: ClubRedemption[] = [];
  const delivered = (r: ClubRedemption) => deliveredGiftOrderIds.has(r.giftOrderId);
  for (const records of byCard.values()) {
    const first = records[0]!;
    const own = `cf-${groupOf(first.clientId)}-${first.cardNumber}`;
    const rank = (r: ClubRedemption) =>
      `${r.undoneAt === null ? 0 : 1}${delivered(r) ? 0 : 1}${r.id === own ? 0 : 1}${r.id}`;
    const [winner, ...losers] = [...records].sort((a, b) => (rank(a) < rank(b) ? -1 : 1));
    kept.push(winner!);
    for (const loser of losers) (delivered(loser) ? extra : merged).push(loser);
  }
  kept.sort((a, b) => a.cardNumber - b.cardNumber);
  return { kept, merged, extra };
}

/** Gift orders the client already took home: delivered and not deleted. A cancelled gift is not delivered. */
export function deliveredGiftOrderIds(orders: readonly ClubOrder[]): Set<string> {
  return new Set(orders.filter((order) => !order.deleted && order.state === 'entregado').map((order) => order.id));
}

/** The group of merged client cards as `groupOf` for `mergeRedemptions`; clients outside it keep their own group. */
export function groupOfClients(clientIds: readonly string[]): (clientId: string) => string {
  const clients = new Set(clientIds);
  const holder = cardHolder(clientIds);
  return (clientId) => (clients.has(clientId) ? holder : clientId);
}

function ownRedemptions(
  clientIds: readonly string[],
  redemptions: readonly ClubRedemption[],
  orders: readonly ClubOrder[] = [],
): { kept: ClubRedemption[]; extra: ClubRedemption[] } {
  const clients = new Set(clientIds);
  const own = redemptions.filter((redemption) => clients.has(redemption.clientId));
  return mergeRedemptions(own, groupOfClients(clientIds), deliveredGiftOrderIds(orders));
}

export interface ClubCard {
  /** Flowers earned by every counting order. */
  earned: number;
  /** Cards redeemed and not undone. */
  redeemed: number;
  /** Flowers on the card in hand, 0 to 8. */
  flowersOnCard: number;
  /** Flowers taken back after a redemption (an order that counted was cancelled or unpaid). */
  owed: number;
  /**
   * Gifts given twice for one card: two records of the same card met after both gifts were delivered. Each one keeps
   * its 8 flowers spent; the app shows it to the shop and never takes the gift back.
   */
  extraGifts: number;
  /**
   * The card in hand; a redemption must carry this number. It is the lowest card with no active redemption, so a hole
   * left by two phones (one undid card 1 while another, offline, redeemed card 2) is filled first instead of blocking.
   */
  cardNumber: number;
  /** The full card can be redeemed today. */
  canRedeem: boolean;
  countingOrderIds: string[];
}

export interface ClubCardInput {
  clientIds: readonly string[];
  orders: readonly ClubOrder[];
  payments: readonly ClubPayment[];
  redemptions: readonly ClubRedemption[];
  window: ClubWindow;
  /** Today in the shop's calendar. */
  today: string;
}

export function clubCard(input: ClubCardInput): ClubCard {
  const clients = new Set(input.clientIds);
  const own = ownRedemptions(input.clientIds, input.redemptions, input.orders);
  const active = own.kept.filter((redemption) => redemption.undoneAt === null);
  const extraGifts = own.extra.length;
  const giftOrderIds = new Set(input.redemptions.map((redemption) => redemption.giftOrderId));
  const countingOrderIds = input.orders
    .filter((order) => order.clientId !== null && clients.has(order.clientId))
    .filter((order) => flowerVerdict(order, input.payments, input.window, giftOrderIds) === 'cuenta')
    .map((order) => order.id);
  const earned = countingOrderIds.length;
  const redeemed = active.length;
  const taken = new Set(active.map((redemption) => redemption.cardNumber));
  let cardNumber = 1;
  while (taken.has(cardNumber)) cardNumber += 1;
  const balance = earned - (redeemed + extraGifts) * CLUB_FLORECE_CARD_SIZE;
  return {
    earned,
    redeemed,
    flowersOnCard: Math.min(Math.max(balance, 0), CLUB_FLORECE_CARD_SIZE),
    owed: Math.max(-balance, 0),
    extraGifts,
    cardNumber,
    canRedeem: balance >= CLUB_FLORECE_CARD_SIZE && insideWindow(input.today, input.window),
    countingOrderIds,
  };
}

export type RedeemProblem = 'jardin_incompleto' | 'ya_canjeada' | 'tarjeta_equivocada' | 'fuera_de_fechas';

export type RedeemPlan =
  | { ok: true; kind: 'crear' | 'rehacer'; redemption: ClubRedemption }
  | { ok: false; reason: RedeemProblem; existing?: ClubRedemption };

/**
 * Plans the redemption of the card the florist saw (`cardNumber`) for the group of merged client cards in `clientIds`,
 * whichever card of the group is open. A second tap, or a second phone that already pulled the first redemption, gets
 * `ya_canjeada` and the existing record instead of a second gift.
 */
export function planRedemption(input: ClubCardInput & { cardNumber: number; now: string; by: string }): RedeemPlan {
  const holder = cardHolder(input.clientIds);
  const id = redemptionId(holder, input.cardNumber);
  const existing = ownRedemptions(input.clientIds, input.redemptions, input.orders).kept
    .find((redemption) => redemption.cardNumber === input.cardNumber);
  if (existing && existing.undoneAt === null) return { ok: false, reason: 'ya_canjeada', existing };
  const card = clubCard(input);
  if (!insideWindow(input.today, input.window)) return { ok: false, reason: 'fuera_de_fechas' };
  if (card.cardNumber !== input.cardNumber) return { ok: false, reason: 'tarjeta_equivocada' };
  if (!card.canRedeem) return { ok: false, reason: 'jardin_incompleto' };
  const attempt = existing ? existing.attempt + 1 : 1;
  const redemption = existing?.id ?? id;
  return {
    ok: true,
    kind: existing ? 'rehacer' : 'crear',
    redemption: {
      id: redemption,
      clientId: existing?.clientId ?? holder,
      cardNumber: input.cardNumber,
      redeemedAt: input.now,
      redeemedBy: input.by,
      attempt,
      giftOrderId: giftOrderIdFor(redemption, attempt),
      undoneAt: null,
    },
  };
}

export type UndoProblem = 'no_existe' | 'ya_deshecha' | 'no_es_la_ultima' | 'regalo_desconocido' | 'regalo_entregado';

/**
 * What the app knows of the gift order before an undo: its state, `sin_pedido` when the app checked after a sync and
 * the gift order does not exist, or null when it does not know. Unknown is never treated as "not delivered".
 */
export type GiftState = OrderState | 'sin_pedido' | null;

/**
 * Undoes a redemption: only the latest active card of the group, only with a known gift state, and only while its gift
 * has not been delivered. The 8 flowers go back to the card in hand and the app cancels `cancelGiftOrderId` (cancel,
 * never delete: a deleted id answers a later create with `gone`; a redo uses a new attempt and a new gift id anyway).
 */
export function planUndoRedemption(input: {
  clientIds: readonly string[];
  redemptions: readonly ClubRedemption[];
  id: string;
  now: string;
  giftState: GiftState;
  /**
   * The group's orders, gift orders included, so the undo sees the same winner as `clubCard`. Required: without them a
   * record that lost to a delivered gift could still be undone (199D m-b). Pass [] only when the app has no orders.
   */
  orders: readonly ClubOrder[];
}): { ok: true; redemption: ClubRedemption; cancelGiftOrderId: string } | { ok: false; reason: UndoProblem } {
  const { kept } = ownRedemptions(input.clientIds, input.redemptions, input.orders);
  const current = kept.find((redemption) => redemption.id === input.id);
  if (!current) return { ok: false, reason: 'no_existe' };
  if (current.undoneAt !== null) return { ok: false, reason: 'ya_deshecha' };
  // #566 M2: a legacy redemption was already delivered in hand; it is never undone.
  if (current.historical === true) return { ok: false, reason: 'regalo_entregado' };
  const latest = kept.filter((redemption) => redemption.undoneAt === null).at(-1);
  if (latest?.id !== input.id) return { ok: false, reason: 'no_es_la_ultima' };
  if (input.giftState === null) return { ok: false, reason: 'regalo_desconocido' };
  if (input.giftState === 'entregado') return { ok: false, reason: 'regalo_entregado' };
  return { ok: true, redemption: { ...current, undoneAt: input.now }, cancelGiftOrderId: current.giftOrderId };
}

/**
 * For the sync change (task 3.3), once the Worker has a `redemption` entity that answers a second create with
 * `id_in_use` and the stored record: the phone adopts the stored record. Its own gift order is the same id unless the
 * attempts differ; then the app cancels its local gift so only one gift exists. No server answers this way today.
 */
export function resolveRedemptionRace(
  local: ClubRedemption,
  stored: ClubRedemption,
): { adopt: ClubRedemption; extraGiftOrderId: string | null } {
  if (local.id !== stored.id) throw new Error('resolveRedemptionRace: ids differ');
  return { adopt: stored, extraGiftOrderId: local.giftOrderId === stored.giftOrderId ? null : local.giftOrderId };
}
