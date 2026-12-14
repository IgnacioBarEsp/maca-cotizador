// Club Florece MACA (#199): the loyalty card of 8 «d'tallitos». Domain only: no screen, no sync entity yet.
// Flowers are derived from orders and payments and are never stored. Only a redemption is stored, one per card.
//
// The double-gift bug this module closes: at 8 of 8 the same full card could be redeemed twice (two taps, or two
// phones offline that sync later). The rules below make a redemption idempotent:
// - A redemption is keyed by the client and the card number the florist saw (`redemptionId`), never by "the next card".
//   A second tap with the same card number finds the first redemption and is rejected.
// - The gift order id is derived from the redemption (`giftOrderIdFor`), so two phones create the same two ids. The
//   server already answers a second `create` of an existing id with `id_in_use` and the stored record (sync.ts), as it
//   does for a second reversal of one payment (`already_reversed`): the second phone adopts the stored redemption and
//   no second gift exists. `resolveRedemptionRace` and `mergeRedemptions` describe that outcome for the app.
// - Undo is allowed only on the latest active card; it returns the 8 flowers to the card and cancels its gift order.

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
  /** `redemptionId(clientId, cardNumber)`: the same on every phone. */
  id: string;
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
 * One effective redemption per client and card. Two records for the same card (two phones that wrote different ids,
 * or an import) never give two gifts: the earliest stays and the others are reported so the app cancels their gifts.
 */
export function mergeRedemptions(redemptions: readonly ClubRedemption[]): { kept: ClubRedemption[]; merged: ClubRedemption[] } {
  const byCard = new Map<string, ClubRedemption>();
  const merged: ClubRedemption[] = [];
  const earlier = (a: ClubRedemption, b: ClubRedemption) =>
    a.redeemedAt < b.redeemedAt || (a.redeemedAt === b.redeemedAt && a.id < b.id);
  for (const redemption of redemptions) {
    const key = `${redemption.clientId}\u0000${redemption.cardNumber}`;
    const current = byCard.get(key);
    if (!current) byCard.set(key, redemption);
    else if (current.id === redemption.id) {
      // The same record twice (a pull that repeats it): keep the newest state of it.
      if (redemption.attempt > current.attempt || (redemption.attempt === current.attempt && (redemption.undoneAt ?? '') > (current.undoneAt ?? ''))) {
        byCard.set(key, redemption);
      }
    } else if (earlier(redemption, current)) {
      merged.push(current);
      byCard.set(key, redemption);
    } else merged.push(redemption);
  }
  const kept = [...byCard.values()].sort((a, b) => a.cardNumber - b.cardNumber);
  return { kept, merged };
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
  /** The card in hand; a redemption must carry this number. */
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
  const own = mergeRedemptions(input.redemptions.filter((redemption) => clients.has(redemption.clientId))).kept;
  const giftOrderIds = new Set(input.redemptions.map((redemption) => redemption.giftOrderId));
  const countingOrderIds = input.orders
    .filter((order) => order.clientId !== null && clients.has(order.clientId))
    .filter((order) => flowerVerdict(order, input.payments, input.window, giftOrderIds) === 'cuenta')
    .map((order) => order.id);
  const earned = countingOrderIds.length;
  const redeemed = own.filter((redemption) => redemption.undoneAt === null).length;
  const balance = earned - redeemed * CLUB_FLORECE_CARD_SIZE;
  return {
    earned,
    redeemed,
    flowersOnCard: Math.min(Math.max(balance, 0), CLUB_FLORECE_CARD_SIZE),
    owed: Math.max(-balance, 0),
    cardNumber: redeemed + 1,
    canRedeem: balance >= CLUB_FLORECE_CARD_SIZE && insideWindow(input.today, input.window),
    countingOrderIds,
  };
}

export type RedeemProblem = 'jardin_incompleto' | 'ya_canjeada' | 'tarjeta_equivocada' | 'fuera_de_fechas';

export type RedeemPlan =
  | { ok: true; kind: 'crear' | 'rehacer'; redemption: ClubRedemption }
  | { ok: false; reason: RedeemProblem; existing?: ClubRedemption };

/**
 * Plans the redemption of the card the florist saw (`cardNumber`). A second tap, or a second phone that already
 * pulled the first redemption, gets `ya_canjeada` and the existing record instead of a second gift.
 */
export function planRedemption(
  input: ClubCardInput & { clientId: string; cardNumber: number; now: string; by: string },
): RedeemPlan {
  const id = redemptionId(input.clientId, input.cardNumber);
  const existing = mergeRedemptions(input.redemptions.filter((redemption) => redemption.clientId === input.clientId)).kept
    .find((redemption) => redemption.cardNumber === input.cardNumber);
  if (existing && existing.undoneAt === null) return { ok: false, reason: 'ya_canjeada', existing };
  const card = clubCard(input);
  if (!insideWindow(input.today, input.window)) return { ok: false, reason: 'fuera_de_fechas' };
  if (card.cardNumber !== input.cardNumber) return { ok: false, reason: 'tarjeta_equivocada' };
  if (!card.canRedeem) return { ok: false, reason: 'jardin_incompleto' };
  const attempt = existing ? existing.attempt + 1 : 1;
  return {
    ok: true,
    kind: existing ? 'rehacer' : 'crear',
    redemption: {
      id: existing?.id ?? id,
      clientId: input.clientId,
      cardNumber: input.cardNumber,
      redeemedAt: input.now,
      redeemedBy: input.by,
      attempt,
      giftOrderId: giftOrderIdFor(existing?.id ?? id, attempt),
      undoneAt: null,
    },
  };
}

export type UndoProblem = 'no_existe' | 'ya_deshecha' | 'no_es_la_ultima' | 'regalo_entregado';

/**
 * Undoes a redemption: only the latest active card, and only while its gift has not been delivered. The 8 flowers go
 * back to the card in hand and the app cancels `cancelGiftOrderId`.
 */
export function planUndoRedemption(
  redemptions: readonly ClubRedemption[],
  id: string,
  now: string,
  giftState: OrderState | null,
): { ok: true; redemption: ClubRedemption; cancelGiftOrderId: string } | { ok: false; reason: UndoProblem } {
  const target = redemptions.find((redemption) => redemption.id === id);
  if (!target) return { ok: false, reason: 'no_existe' };
  const kept = mergeRedemptions(redemptions.filter((redemption) => redemption.clientId === target.clientId)).kept;
  const current = kept.find((redemption) => redemption.id === id);
  if (!current) return { ok: false, reason: 'no_existe' };
  if (current.undoneAt !== null) return { ok: false, reason: 'ya_deshecha' };
  const latest = kept.filter((redemption) => redemption.undoneAt === null).at(-1);
  if (latest?.id !== id) return { ok: false, reason: 'no_es_la_ultima' };
  if (giftState === 'entregado') return { ok: false, reason: 'regalo_entregado' };
  return { ok: true, redemption: { ...current, undoneAt: now }, cancelGiftOrderId: current.giftOrderId };
}

/**
 * What a phone does when the server answers its redemption with `id_in_use` (another phone redeemed the same card
 * first): it adopts the stored record. Its own gift order is the same id unless the attempts differ; then the app
 * cancels its local gift so only one gift exists.
 */
export function resolveRedemptionRace(
  local: ClubRedemption,
  stored: ClubRedemption,
): { adopt: ClubRedemption; extraGiftOrderId: string | null } {
  if (local.id !== stored.id) throw new Error('resolveRedemptionRace: ids differ');
  return { adopt: stored, extraGiftOrderId: local.giftOrderId === stored.giftOrderId ? null : local.giftOrderId };
}
