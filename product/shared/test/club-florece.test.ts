import { describe, expect, it } from 'vitest';
import {
  CLUB_FLORECE_CARD_SIZE,
  cardHolder,
  clubCard,
  deliveredGiftOrderIds,
  flowerVerdict,
  giftOrderIdFor,
  groupOfClients,
  isGiftOrderId,
  mergeRedemptions,
  planRedemption,
  planUndoRedemption,
  redemptionId,
  resolveRedemptionRace,
  type ClubCardInput,
  type GiftState,
  type ClubOrder,
  type ClubPayment,
  type ClubRedemption,
} from '../src/domain/club-florece';

// Fictitious data only (the repository is public).
const CLIENT = 'cli-ficticia-01';
const WINDOW = { startDate: '2026-03-01', endDate: '2026-12-31' };
const TODAY = '2026-12-14';

function order(n: number, overrides: Partial<ClubOrder> = {}): ClubOrder {
  return {
    id: `ord-${n}`,
    clientId: CLIENT,
    state: 'entregado',
    itemsCents: 60_000,
    totalCents: 60_000,
    createdAt: '2026-06-10T18:00:00.000Z',
    ...overrides,
  };
}

const paid = (o: ClubOrder): ClubPayment => ({ orderId: o.id, amountCents: o.totalCents });

function garden(count: number, redemptions: ClubRedemption[] = []): ClubCardInput {
  const orders = Array.from({ length: count }, (_, index) => order(index + 1));
  return { clientIds: [CLIENT], orders, payments: orders.map(paid), redemptions, window: WINDOW, today: TODAY };
}

function redeem(input: ClubCardInput, cardNumber: number, now = '2026-12-14T16:00:00.000Z', by = 'florista-a') {
  return planRedemption({ ...input, cardNumber, now, by });
}

function undo(redemptions: ClubRedemption[], id: string, giftState: GiftState, clientIds: string[] = [CLIENT], now = '2026-12-14T17:00:00.000Z', orders: ClubOrder[] = []) {
  return planUndoRedemption({ clientIds, redemptions, id, now, giftState, orders });
}

describe('Club Florece: which orders earn a flower', () => {
  it('counts delivered, fully paid orders of $500 or more without shipping, one flower per order', () => {
    const big = order(1, { itemsCents: 120_000, totalCents: 120_000 });
    expect(flowerVerdict(big, [paid(big)], WINDOW)).toBe('cuenta');
    const exact = order(2, { itemsCents: 50_000, totalCents: 50_000 });
    expect(flowerVerdict(exact, [paid(exact)], WINDOW)).toBe('cuenta');
    // $480 of flowers + $80 shipping = $560 total, but shipping is excluded.
    const shipping = order(3, { itemsCents: 48_000, totalCents: 56_000 });
    expect(flowerVerdict(shipping, [paid(shipping)], WINDOW)).toBe('bajo_minimo');
    const card = clubCard({ ...garden(0), orders: [big, exact, shipping], payments: [big, exact, shipping].map(paid) });
    expect(card.earned).toBe(2);
  });

  it('does not count undelivered, unpaid, cancelled, out-of-dates or gift orders', () => {
    const ready = order(1, { state: 'listo' });
    expect(flowerVerdict(ready, [paid(ready)], WINDOW)).toBe('no_entregado');
    const half = order(2);
    expect(flowerVerdict(half, [{ orderId: half.id, amountCents: 30_000 }], WINDOW)).toBe('falta_pago');
    const reversed = order(3);
    expect(flowerVerdict(reversed, [paid(reversed), { orderId: reversed.id, amountCents: -reversed.totalCents }], WINDOW)).toBe('falta_pago');
    const cancelled = order(4, { state: 'cancelado' });
    expect(flowerVerdict(cancelled, [paid(cancelled)], WINDOW)).toBe('cancelado');
    // 2026-03-01 00:30 in Mexico City is 06:30 UTC; 05:30 UTC is still February 28 in the shop's calendar.
    const early = order(5, { createdAt: '2026-03-01T05:30:00.000Z' });
    expect(flowerVerdict(early, [paid(early)], WINDOW)).toBe('fuera_de_fechas');
    const first = order(6, { createdAt: '2026-03-01T06:30:00.000Z' });
    expect(flowerVerdict(first, [paid(first)], WINDOW)).toBe('cuenta');
    const gift = order(7, { id: giftOrderIdFor(redemptionId(CLIENT, 1), 1) });
    expect(flowerVerdict(gift, [paid(gift)], WINDOW)).toBe('regalo');
    expect(flowerVerdict(order(8, { deleted: true }), [], WINDOW)).toBe('borrado');
  });

  it('adds the flowers of merged client cards', () => {
    const other = order(9, { clientId: 'cli-ficticia-02' });
    const input = garden(3);
    const card = clubCard({ ...input, clientIds: [CLIENT, 'cli-ficticia-02'], orders: [...input.orders, other], payments: [...input.payments, paid(other)] });
    expect(card.earned).toBe(4);
  });
});

describe('Club Florece: redeeming a full card once', () => {
  it('redeems a full card and starts the next one', () => {
    const plan = redeem(garden(8), 1);
    expect(plan).toMatchObject({ ok: true, kind: 'crear' });
    if (!plan.ok) throw new Error('plan');
    expect(plan.redemption.id).toBe(redemptionId(CLIENT, 1));
    expect(plan.redemption.giftOrderId).toBe(`${redemptionId(CLIENT, 1)}-r1`);
    const after = clubCard(garden(8, [plan.redemption]));
    expect(after).toMatchObject({ earned: 8, redeemed: 1, flowersOnCard: 0, owed: 0, cardNumber: 2, canRedeem: false });
  });

  it('rejects an incomplete card and a redemption outside the club dates', () => {
    expect(redeem(garden(CLUB_FLORECE_CARD_SIZE - 1), 1)).toEqual({ ok: false, reason: 'jardin_incompleto' });
    expect(planRedemption({ ...garden(8), today: '2027-01-02', cardNumber: 1, now: '2027-01-02T16:00:00.000Z', by: 'a' }))
      .toEqual({ ok: false, reason: 'fuera_de_fechas' });
    // The card itself says it cannot be redeemed outside the club dates, not only the plan.
    expect(clubCard({ ...garden(8), today: '2027-01-02' })).toMatchObject({ flowersOnCard: 8, canRedeem: false });
    expect(clubCard({ ...garden(8), today: '2026-02-28' }).canRedeem).toBe(false);
    expect(clubCard(garden(8)).canRedeem).toBe(true);
  });

  it('two taps on the same full card give one gift, even with 16 flowers', () => {
    const input = garden(16);
    const first = redeem(input, 1);
    if (!first.ok) throw new Error('first');
    // The second tap still carries card 1, the card the florist saw.
    const second = redeem({ ...input, redemptions: [first.redemption] }, 1);
    expect(second).toEqual({ ok: false, reason: 'ya_canjeada', existing: first.redemption });
    // Card 2 is a separate, deliberate redemption.
    expect(redeem({ ...input, redemptions: [first.redemption] }, 2)).toMatchObject({ ok: true, kind: 'crear' });
    // A stale card number is never moved to "the next card".
    expect(redeem({ ...input, redemptions: [first.redemption] }, 3)).toEqual({ ok: false, reason: 'tarjeta_equivocada' });
  });

  it('two phones offline redeem the same card: the second sync adopts the first, no second gift', () => {
    const input = garden(8);
    const a = redeem(input, 1, '2026-12-14T16:00:00.000Z', 'florista-a');
    const b = redeem(input, 1, '2026-12-14T16:00:05.000Z', 'florista-b');
    if (!a.ok || !b.ok) throw new Error('plans');
    // Same record id and same gift order id on both phones.
    expect(b.redemption.id).toBe(a.redemption.id);
    expect(b.redemption.giftOrderId).toBe(a.redemption.giftOrderId);

    // The Worker has no redemption entity yet (task 3.3): nothing on the server rejects the second record. Whatever
    // path brings both records to one phone, the merge keeps one redemption for the card.
    expect(mergeRedemptions([a.redemption, b.redemption]).kept).toHaveLength(1);
    expect(clubCard(garden(8, [a.redemption, b.redemption]))).toMatchObject({ redeemed: 1, cardNumber: 2, flowersOnCard: 0 });
    // The gift is an `order`; this models sync.ts's order create rule, which stores one order per id (`id_in_use`).
    const gifts = new Set<string>();
    const pushGift = (id: string) => (gifts.has(id) ? 'id_in_use' : (gifts.add(id), 'applied'));
    expect(pushGift(a.redemption.giftOrderId)).toBe('applied');
    expect(pushGift(b.redemption.giftOrderId)).toBe('id_in_use');
    expect(gifts.size).toBe(1);
  });

  it('prepared for task 3.3: a phone adopts the stored record when the future entity answers id_in_use', () => {
    const input = garden(8);
    const a = redeem(input, 1, '2026-12-14T16:00:00.000Z', 'florista-a');
    const b = redeem(input, 1, '2026-12-14T16:00:05.000Z', 'florista-b');
    if (!a.ok || !b.ok) throw new Error('plans');
    expect(resolveRedemptionRace(b.redemption, a.redemption)).toEqual({ adopt: a.redemption, extraGiftOrderId: null });
    expect(() => resolveRedemptionRace(b.redemption, { ...a.redemption, id: 'cf-otra-1' })).toThrow();
  });

  it('two different records for the same card still count as one redemption', () => {
    const input = garden(8);
    const a = redeem(input, 1, '2026-12-14T16:00:00.000Z');
    if (!a.ok) throw new Error('a');
    // The stray record says it was redeemed earlier: a phone clock never decides the winner, the group's own id does.
    const stray: ClubRedemption = { ...a.redemption, id: 'cf-a-importada-1', redeemedAt: '2026-12-14T15:00:00.000Z', giftOrderId: 'cf-a-importada-1-r1' };
    for (const order of [[stray, a.redemption], [a.redemption, stray]]) {
      expect(mergeRedemptions(order)).toEqual({ kept: [a.redemption], merged: [stray], extra: [] });
    }
    expect(clubCard(garden(8, [stray, a.redemption]))).toMatchObject({ redeemed: 1, cardNumber: 2 });
    // An active record beats an undone one, whatever its id.
    const undone = { ...a.redemption, undoneAt: '2026-12-14T16:30:00.000Z' };
    expect(mergeRedemptions([undone, stray])).toEqual({ kept: [stray], merged: [undone], extra: [] });
    // Two foreign ids: the smallest stays, in any order.
    const z = { ...stray, id: 'cf-z-1' };
    expect(mergeRedemptions([z, stray]).kept).toEqual([stray]);
    expect(mergeRedemptions([stray, z]).kept).toEqual([stray]);
    // A pulled copy of the same record is not a second redemption.
    expect(mergeRedemptions([a.redemption, { ...a.redemption }]).merged).toEqual([]);
  });

  it('copies of one record keep its newest state: the higher attempt, then the undo', () => {
    const first = redeem(garden(8), 1);
    if (!first.ok) throw new Error('first');
    const undone1 = { ...first.redemption, undoneAt: '2026-12-14T17:00:00.000Z' };
    const redo: ClubRedemption = { ...first.redemption, attempt: 2, giftOrderId: giftOrderIdFor(first.redemption.id, 2), redeemedAt: '2026-12-14T18:00:00.000Z' };
    // The redo (attempt 2, active) is newer than the undone attempt 1 in either order of arrival.
    expect(mergeRedemptions([redo, undone1]).kept).toEqual([redo]);
    expect(mergeRedemptions([undone1, redo]).kept).toEqual([redo]);
    // At the same attempt the undone copy is newer than the active one.
    expect(mergeRedemptions([undone1, first.redemption]).kept).toEqual([undone1]);
    expect(mergeRedemptions([first.redemption, undone1]).kept).toEqual([undone1]);
  });

  it('a stale race answer with another attempt cancels the local gift', () => {
    const stored: ClubRedemption = {
      id: redemptionId(CLIENT, 1), clientId: CLIENT, cardNumber: 1, redeemedAt: '2026-12-14T16:00:00.000Z',
      redeemedBy: 'a', attempt: 2, giftOrderId: giftOrderIdFor(redemptionId(CLIENT, 1), 2), undoneAt: null,
    };
    const local = { ...stored, attempt: 1, giftOrderId: giftOrderIdFor(stored.id, 1) };
    expect(resolveRedemptionRace(local, stored).extraGiftOrderId).toBe(local.giftOrderId);
  });
});

describe('Club Florece: one person with two merged client cards', () => {
  const OTHER = 'cli-ficticia-00';
  const group = [CLIENT, OTHER];

  it('a full card redeemed from each card of the group gives one gift', () => {
    // 8 flowers in total: 4 bought on each card of the same person.
    const orders = Array.from({ length: 8 }, (_, index) => order(index + 1, { clientId: index < 4 ? CLIENT : OTHER }));
    const input: ClubCardInput = { clientIds: group, orders, payments: orders.map(paid), redemptions: [], window: WINDOW, today: TODAY };
    // Phone A opened one card, phone B the other; the group is listed in another order. Same id, same gift.
    const a = planRedemption({ ...input, cardNumber: 1, now: '2026-12-14T16:00:00.000Z', by: 'florista-a' });
    const b = planRedemption({ ...input, clientIds: [OTHER, CLIENT], cardNumber: 1, now: '2026-12-14T16:00:05.000Z', by: 'florista-b' });
    if (!a.ok || !b.ok) throw new Error('plans');
    expect(cardHolder(group)).toBe(OTHER);
    expect(a.redemption.id).toBe(redemptionId(OTHER, 1));
    expect(b.redemption.giftOrderId).toBe(a.redemption.giftOrderId);
    // A second tap from either card is rejected.
    expect(planRedemption({ ...input, redemptions: [a.redemption], cardNumber: 1, now: 'x', by: 'b' })).toMatchObject({ ok: false, reason: 'ya_canjeada' });
    expect(clubCard({ ...input, redemptions: [a.redemption, b.redemption] })).toMatchObject({ earned: 8, redeemed: 1, owed: 0, cardNumber: 2 });
  });

  it('a phone that did not know the merge yet wrote its own id: the merge joins the two cards', () => {
    // Phone B redeemed under its own card before the merge reached it (8 flowers there); phone A under the group.
    const orders = Array.from({ length: 16 }, (_, index) => order(index + 1, { clientId: index < 8 ? CLIENT : OTHER }));
    const input: ClubCardInput = { clientIds: group, orders, payments: orders.map(paid), redemptions: [], window: WINDOW, today: TODAY };
    const a = planRedemption({ ...input, cardNumber: 1, now: '2026-12-14T16:00:00.000Z', by: 'florista-a' });
    const b = planRedemption({ ...input, clientIds: [CLIENT], orders: orders.slice(0, 8), cardNumber: 1, now: '2026-12-14T15:00:00.000Z', by: 'florista-b' });
    if (!a.ok || !b.ok) throw new Error('plans');
    expect(b.redemption.id).not.toBe(a.redemption.id);
    const both = [b.redemption, a.redemption];
    // Without the group they would be two cards; with it, one card 1 and the other reported to cancel its gift.
    expect(mergeRedemptions(both).kept).toHaveLength(2);
    expect(mergeRedemptions(both, (clientId) => (group.includes(clientId) ? cardHolder(group) : clientId)))
      .toEqual({ kept: [a.redemption], merged: [b.redemption], extra: [] });
    const card = clubCard({ ...input, redemptions: both });
    expect(card).toMatchObject({ earned: 16, redeemed: 1, flowersOnCard: 8, owed: 0, cardNumber: 2, canRedeem: true });
  });

  it('only the latest card of the group can be undone, from either card', () => {
    const orders = Array.from({ length: 16 }, (_, index) => order(index + 1, { clientId: index % 2 ? CLIENT : OTHER }));
    const input: ClubCardInput = { clientIds: group, orders, payments: orders.map(paid), redemptions: [], window: WINDOW, today: TODAY };
    const one = planRedemption({ ...input, cardNumber: 1, now: 't1', by: 'a' });
    if (!one.ok) throw new Error('one');
    const two = planRedemption({ ...input, redemptions: [one.redemption], cardNumber: 2, now: 't2', by: 'a' });
    if (!two.ok) throw new Error('two');
    const both = [one.redemption, two.redemption];
    expect(undo(both, one.redemption.id, 'listo', group)).toEqual({ ok: false, reason: 'no_es_la_ultima' });
    expect(undo(both, two.redemption.id, 'listo', [OTHER, CLIENT])).toMatchObject({ ok: true });
  });
});

describe('Club Florece: merged records whose gift was already delivered (199C)', () => {
  const OTHER = 'cli-ficticia-00';
  const group = [CLIENT, OTHER];

  /** 16 flowers, 8 on each card of the same person. */
  function twoCards(): ClubCardInput {
    const orders = Array.from({ length: 16 }, (_, index) => order(index + 1, { clientId: index < 8 ? CLIENT : OTHER }));
    return { clientIds: group, orders, payments: orders.map(paid), redemptions: [], window: WINDOW, today: TODAY };
  }

  /** Card 1 written twice: under the group's id (phone A) and under CLIENT's own id (phone B, before the merge). */
  function twoRecords(input: ClubCardInput) {
    const a = planRedemption({ ...input, cardNumber: 1, now: '2026-12-14T16:00:00.000Z', by: 'florista-a' });
    const b = planRedemption({ ...input, clientIds: [CLIENT], orders: input.orders.slice(0, 8), cardNumber: 1, now: '2026-12-14T15:00:00.000Z', by: 'florista-b' });
    if (!a.ok || !b.ok) throw new Error('plans');
    return { a: a.redemption, b: b.redemption };
  }

  const giftOrder = (id: string, state: ClubOrder['state'] = 'entregado', clientId = CLIENT): ClubOrder =>
    order(0, { id, clientId, state, itemsCents: 0, totalCents: 0 });

  it('m1: the merge keeps the record whose gift was delivered, so 16 flowers give 2 gifts, not 3', () => {
    const input = twoCards();
    const { a, b } = twoRecords(input);
    // B's gift (CLIENT's own id) was already taken home; A's (the group's id) is still being prepared.
    const orders = [...input.orders, giftOrder(b.giftOrderId), giftOrder(a.giftOrderId, 'listo', OTHER)];
    const delivered = deliveredGiftOrderIds(orders);
    for (const arrival of [[a, b], [b, a]]) {
      expect(mergeRedemptions(arrival, groupOfClients(group), delivered)).toEqual({ kept: [b], merged: [a], extra: [] });
    }
    // Card 1 is B's delivered gift; A's gift is cancelled; the other 8 flowers are card 2. Two gifts in total.
    const card = clubCard({ ...input, orders, redemptions: [a, b] });
    expect(card).toMatchObject({ earned: 16, redeemed: 1, extraGifts: 0, flowersOnCard: 8, owed: 0, cardNumber: 2, canRedeem: true });
    // Card 1 is still taken from either card of the group.
    expect(planRedemption({ ...input, orders, redemptions: [a, b], cardNumber: 1, now: 't', by: 'c' })).toMatchObject({ ok: false, reason: 'ya_canjeada', existing: b });
    // The undo sees the same winner when it gets the orders: B cannot be undone (delivered), A is no longer a card.
    expect(planUndoRedemption({ clientIds: group, redemptions: [a, b], id: a.id, now: 't', giftState: 'listo', orders })).toEqual({ ok: false, reason: 'no_existe' });
    expect(planUndoRedemption({ clientIds: group, redemptions: [a, b], id: b.id, now: 't', giftState: 'entregado', orders })).toEqual({ ok: false, reason: 'regalo_entregado' });
    // 199D m-b: the orders are required, so the undo can never skip the delivered gift and accept the losing record.
    // @ts-expect-error orders is required
    planUndoRedemption({ clientIds: group, redemptions: [a, b], id: a.id, now: 't', giftState: 'listo' });
    expect(undo([a, b], a.id, 'listo', group, 't', orders)).toEqual({ ok: false, reason: 'no_existe' });
  });

  it('m1: with both gifts delivered, one is reported as a gift given twice and its 8 flowers never count again', () => {
    const input = twoCards();
    const { a, b } = twoRecords(input);
    const orders = [...input.orders, giftOrder(b.giftOrderId), giftOrder(a.giftOrderId, 'entregado', OTHER)];
    const merged = mergeRedemptions([b, a], groupOfClients(group), deliveredGiftOrderIds(orders));
    // Both delivered: the group's own id stays, the other is the extra gift, and nothing is left to cancel.
    expect(merged).toEqual({ kept: [a], merged: [], extra: [b] });
    const card = clubCard({ ...input, orders, redemptions: [a, b] });
    expect(card).toMatchObject({ earned: 16, redeemed: 1, extraGifts: 1, flowersOnCard: 0, owed: 0, cardNumber: 2, canRedeem: false });
    expect(planRedemption({ ...input, orders, redemptions: [a, b], cardNumber: 2, now: 't', by: 'c' })).toMatchObject({ ok: false, reason: 'jardin_incompleto' });
    // 8 more flowers make card 2 redeemable again: the extra gift spent 8, never 16.
    const more = Array.from({ length: 8 }, (_, index) => order(100 + index));
    const later = clubCard({ ...input, orders: [...orders, ...more], payments: [...input.payments, ...more.map(paid)], redemptions: [a, b] });
    expect(later).toMatchObject({ earned: 24, flowersOnCard: 8, canRedeem: true, cardNumber: 2 });
  });

  it('m1: a cancelled or deleted gift is not delivered', () => {
    const { a, b } = twoRecords(twoCards());
    expect(deliveredGiftOrderIds([giftOrder(b.giftOrderId, 'cancelado'), { ...giftOrder(a.giftOrderId), deleted: true }]).size).toBe(0);
  });

  it('m2: a card with a smaller id that joins later never cancels the gift already delivered', () => {
    // CLIENT redeemed card 1 alone and took the gift home. Later OTHER (a smaller id) is merged into the group, and a
    // phone that had not pulled the old redemption yet writes card 1 again under the new group id.
    const input = twoCards();
    const old = planRedemption({ ...input, clientIds: [CLIENT], orders: input.orders.slice(0, 8), cardNumber: 1, now: '2026-12-01T16:00:00.000Z', by: 'florista-a' });
    const fresh = planRedemption({ ...input, cardNumber: 1, now: '2026-12-14T16:00:00.000Z', by: 'florista-b' });
    if (!old.ok || !fresh.ok) throw new Error('plans');
    expect(fresh.redemption.id).toBe(redemptionId(OTHER, 1));
    const orders = [...input.orders, giftOrder(old.redemption.giftOrderId)];
    const both = [fresh.redemption, old.redemption];
    // Without the delivery the group's own id wins (199B rule); with it the old record stays and the new gift is cancelled.
    expect(mergeRedemptions(both, groupOfClients(group)).kept).toEqual([fresh.redemption]);
    expect(mergeRedemptions(both, groupOfClients(group), deliveredGiftOrderIds(orders)))
      .toEqual({ kept: [old.redemption], merged: [fresh.redemption], extra: [] });
    expect(clubCard({ ...input, orders, redemptions: both })).toMatchObject({ redeemed: 1, extraGifts: 0, flowersOnCard: 8, cardNumber: 2 });
  });

  it('an undone record still loses to an active one, even if it says its gift was delivered', () => {
    const input = twoCards();
    const { a, b } = twoRecords(input);
    const undoneB = { ...b, undoneAt: '2026-12-14T15:30:00.000Z' };
    const delivered = deliveredGiftOrderIds([giftOrder(b.giftOrderId)]);
    expect(mergeRedemptions([undoneB, a], groupOfClients(group), delivered).kept).toEqual([a]);
  });
});

describe('Club Florece: two phones, one undoes while the other redeems the next card offline', () => {
  it('the hole is filled first, so the card never gets stuck', () => {
    const input = garden(16);
    const one = redeem(input, 1);
    if (!one.ok) throw new Error('one');
    // Phone A undoes card 1 (it thinks card 1 is the latest). Phone B, offline, still sees card 1 and redeems card 2.
    const undoA = undo([one.redemption], one.redemption.id, 'confirmado');
    if (!undoA.ok) throw new Error('undoA');
    const twoB = redeem({ ...input, redemptions: [one.redemption] }, 2, '2026-12-14T17:00:05.000Z', 'florista-b');
    if (!twoB.ok) throw new Error('twoB');
    // Both records meet after the sync, in any order.
    for (const synced of [[undoA.redemption, twoB.redemption], [twoB.redemption, undoA.redemption]]) {
      const card = clubCard({ ...input, redemptions: synced });
      // 16 flowers, one active redemption (card 2): 8 on the card, and the card in hand is the hole, card 1.
      expect(card).toMatchObject({ earned: 16, redeemed: 1, flowersOnCard: 8, owed: 0, cardNumber: 1, canRedeem: true });
      // Card 2 is already redeemed; card 1 can be redeemed again with a new gift id.
      expect(redeem({ ...input, redemptions: synced }, 2)).toMatchObject({ ok: false, reason: 'ya_canjeada' });
      const again = redeem({ ...input, redemptions: synced }, 1);
      expect(again).toMatchObject({ ok: true, kind: 'rehacer', redemption: { attempt: 2 } });
      if (!again.ok) throw new Error('again');
      expect(again.redemption.giftOrderId).toBe(giftOrderIdFor(one.redemption.id, 2));
      const after = [...synced, again.redemption];
      expect(clubCard({ ...input, redemptions: after })).toMatchObject({ redeemed: 2, flowersOnCard: 0, cardNumber: 3, canRedeem: false });
      // Card 2 can still be undone on its own (it is the highest active card); then card 2 is the card in hand.
      expect(undo(synced, twoB.redemption.id, 'listo')).toMatchObject({ ok: true });
    }
  });
});

describe('Club Florece: cancelling an order that already counted', () => {
  it('takes the flower back from the card in hand', () => {
    const input = garden(5);
    const orders = input.orders.map((o, index) => (index === 0 ? { ...o, state: 'cancelado' as const } : o));
    expect(clubCard({ ...input, orders })).toMatchObject({ earned: 4, flowersOnCard: 4 });
  });

  it('after a redemption, the missing flower is owed by the next card', () => {
    const first = redeem(garden(9), 1);
    if (!first.ok) throw new Error('first');
    const input = garden(9, [first.redemption]);
    expect(clubCard(input)).toMatchObject({ flowersOnCard: 1, owed: 0 });
    const orders = input.orders.map((o, index) => (index < 2 ? { ...o, state: 'cancelado' as const } : o));
    const card = clubCard({ ...input, orders });
    expect(card).toMatchObject({ earned: 7, redeemed: 1, flowersOnCard: 0, owed: 1, cardNumber: 2, canRedeem: false });
    // Card 2 needs 9 more counting orders: 1 owed + 8.
    const more = Array.from({ length: 8 }, (_, index) => order(100 + index));
    expect(clubCard({ ...input, orders: [...orders, ...more], payments: [...input.payments, ...more.map(paid)] }))
      .toMatchObject({ flowersOnCard: 7, owed: 0, canRedeem: false });
  });
});

describe('Club Florece: undoing a redemption', () => {
  it('returns the 8 flowers, cancels the gift and allows redeeming the same card again once', () => {
    const input = garden(8);
    const first = redeem(input, 1);
    if (!first.ok) throw new Error('first');
    const undone1 = undo([first.redemption], first.redemption.id, 'confirmado');
    if (!undone1.ok) throw new Error('undo');
    expect(undone1.cancelGiftOrderId).toBe(first.redemption.giftOrderId);
    const undone = [undone1.redemption];
    expect(clubCard({ ...input, redemptions: undone })).toMatchObject({ redeemed: 0, flowersOnCard: 8, cardNumber: 1, canRedeem: true });
    expect(undo(undone, first.redemption.id, 'cancelado')).toEqual({ ok: false, reason: 'ya_deshecha' });

    const again = redeem({ ...input, redemptions: undone }, 1, '2026-12-14T18:00:00.000Z');
    expect(again).toMatchObject({ ok: true, kind: 'rehacer' });
    if (!again.ok) throw new Error('again');
    expect(again.redemption).toMatchObject({ id: first.redemption.id, attempt: 2, undoneAt: null });
    expect(again.redemption.giftOrderId).toBe(giftOrderIdFor(first.redemption.id, 2));
    expect(isGiftOrderId(again.redemption.giftOrderId)).toBe(true);
    // And a second tap after the redo is rejected again.
    expect(redeem({ ...input, redemptions: [again.redemption] }, 1)).toMatchObject({ ok: false, reason: 'ya_canjeada' });
  });

  it('undoes only the latest card and never a delivered gift', () => {
    const input = garden(16);
    const one = redeem(input, 1);
    if (!one.ok) throw new Error('one');
    const two = redeem({ ...input, redemptions: [one.redemption] }, 2);
    if (!two.ok) throw new Error('two');
    const both = [one.redemption, two.redemption];
    expect(undo(both, one.redemption.id, 'listo')).toEqual({ ok: false, reason: 'no_es_la_ultima' });
    expect(undo(both, two.redemption.id, 'entregado')).toEqual({ ok: false, reason: 'regalo_entregado' });
    expect(undo(both, 'cf-no-existe-9', 'listo')).toEqual({ ok: false, reason: 'no_existe' });
    // A redemption of another client is not found from this client.
    expect(undo(both, two.redemption.id, 'listo', ['cli-ficticia-99'])).toEqual({ ok: false, reason: 'no_existe' });
    // Unknown gift state is never read as "not delivered".
    expect(undo(both, two.redemption.id, null)).toEqual({ ok: false, reason: 'regalo_desconocido' });
    expect(undo(both, two.redemption.id, 'sin_pedido')).toMatchObject({ ok: true });
    expect(undo(both, two.redemption.id, 'listo')).toMatchObject({ ok: true });
  });
});

describe('Club Florece: ids', () => {
  it('builds ids the Worker accepts and rejects impossible ones', () => {
    const id = redemptionId('0123456789abcdef0123456789abcdef', 12);
    expect(giftOrderIdFor(id, 3)).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
    expect(() => redemptionId(CLIENT, 0)).toThrow(RangeError);
    expect(() => redemptionId('x'.repeat(64), 1)).toThrow(RangeError);
    expect(() => giftOrderIdFor(id, 0)).toThrow(RangeError);
    expect(isGiftOrderId('ord-1')).toBe(false);
    expect(() => cardHolder([])).toThrow(RangeError);
  });

  it('a gift order id the pattern does not recognize still never earns a flower', () => {
    // An imported or older gift order id: only the redemption that names it marks it as a gift.
    const input = garden(9);
    const legacy: ClubRedemption = {
      id: redemptionId(CLIENT, 1), clientId: CLIENT, cardNumber: 1, redeemedAt: 't', redeemedBy: 'a', attempt: 1, giftOrderId: 'ord-9', undoneAt: null,
    };
    expect(isGiftOrderId('ord-9')).toBe(false);
    expect(flowerVerdict(input.orders[8]!, input.payments, WINDOW)).toBe('cuenta');
    expect(flowerVerdict(input.orders[8]!, input.payments, WINDOW, new Set(['ord-9']))).toBe('regalo');
    expect(clubCard({ ...input, redemptions: [legacy] })).toMatchObject({ earned: 8, redeemed: 1, flowersOnCard: 0 });
  });
});
