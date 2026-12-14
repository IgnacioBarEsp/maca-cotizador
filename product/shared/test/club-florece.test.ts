import { describe, expect, it } from 'vitest';
import {
  CLUB_FLORECE_CARD_SIZE,
  clubCard,
  flowerVerdict,
  giftOrderIdFor,
  isGiftOrderId,
  mergeRedemptions,
  planRedemption,
  planUndoRedemption,
  redemptionId,
  resolveRedemptionRace,
  type ClubCardInput,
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
  return planRedemption({ ...input, clientId: CLIENT, cardNumber, now, by });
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
    expect(planRedemption({ ...garden(8), today: '2027-01-02', clientId: CLIENT, cardNumber: 1, now: '2027-01-02T16:00:00.000Z', by: 'a' }))
      .toEqual({ ok: false, reason: 'fuera_de_fechas' });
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

    // The Worker's create rule (sync.ts): an existing id answers `id_in_use` with the stored record.
    const server = new Map<string, ClubRedemption>();
    const push = (record: ClubRedemption) => {
      const stored = server.get(record.id);
      if (stored) return { status: 'invalid' as const, reason: 'id_in_use', record: stored };
      server.set(record.id, record);
      return { status: 'applied' as const, record };
    };
    const gifts = new Set<string>();
    const pushGift = (id: string) => (gifts.has(id) ? 'id_in_use' : (gifts.add(id), 'applied'));

    expect(push(a.redemption).status).toBe('applied');
    expect(pushGift(a.redemption.giftOrderId)).toBe('applied');
    const answer = push(b.redemption);
    expect(answer).toMatchObject({ status: 'invalid', reason: 'id_in_use' });
    expect(pushGift(b.redemption.giftOrderId)).toBe('id_in_use');
    const resolved = resolveRedemptionRace(b.redemption, answer.record);
    expect(resolved).toEqual({ adopt: a.redemption, extraGiftOrderId: null });
    expect(server.size).toBe(1);
    expect(gifts.size).toBe(1);
    expect(clubCard(garden(8, [...server.values()]))).toMatchObject({ redeemed: 1, cardNumber: 2, flowersOnCard: 0 });
  });

  it('two different records for the same card still count as one redemption', () => {
    const input = garden(8);
    const a = redeem(input, 1, '2026-12-14T16:00:00.000Z');
    if (!a.ok) throw new Error('a');
    const stray: ClubRedemption = { ...a.redemption, id: 'cf-importada-1', redeemedAt: '2026-12-14T16:01:00.000Z', giftOrderId: 'cf-importada-1-r1' };
    const { kept, merged } = mergeRedemptions([stray, a.redemption]);
    expect(kept).toEqual([a.redemption]);
    expect(merged).toEqual([stray]);
    expect(clubCard(garden(8, [stray, a.redemption]))).toMatchObject({ redeemed: 1, cardNumber: 2 });
    // A pulled copy of the same record is not a second redemption.
    expect(mergeRedemptions([a.redemption, { ...a.redemption }]).merged).toEqual([]);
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
    const undo = planUndoRedemption([first.redemption], first.redemption.id, '2026-12-14T17:00:00.000Z', 'confirmado');
    if (!undo.ok) throw new Error('undo');
    expect(undo.cancelGiftOrderId).toBe(first.redemption.giftOrderId);
    const undone = [undo.redemption];
    expect(clubCard({ ...input, redemptions: undone })).toMatchObject({ redeemed: 0, flowersOnCard: 8, cardNumber: 1, canRedeem: true });
    expect(planUndoRedemption(undone, first.redemption.id, '2026-12-14T17:01:00.000Z', null)).toEqual({ ok: false, reason: 'ya_deshecha' });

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
    expect(planUndoRedemption(both, one.redemption.id, 'x', null)).toEqual({ ok: false, reason: 'no_es_la_ultima' });
    expect(planUndoRedemption(both, two.redemption.id, 'x', 'entregado')).toEqual({ ok: false, reason: 'regalo_entregado' });
    expect(planUndoRedemption(both, 'cf-no-existe-9', 'x', null)).toEqual({ ok: false, reason: 'no_existe' });
    expect(planUndoRedemption(both, two.redemption.id, 'x', 'listo')).toMatchObject({ ok: true });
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
  });
});
