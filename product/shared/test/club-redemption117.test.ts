import { describe, expect, it } from 'vitest';
import { giftOrderIdFor, redemptionId, resolveRedemptionRace, type ClubOrder, type ClubRedemption } from '../src/domain/club-florece';
import { giftCalendar117 } from '../src/domain/club-gift-day117';
import {
  CLUB_FLORECE_WINDOW,
  canonicalInstant117,
  checkRedemptionCreate,
  checkRedemptionUndo,
  clubGiftStateProblem117,
  dedupeGroup,
  groupCard117,
  normalizeRedemption117,
  type ClubGroup117,
  type GiftOrder117,
  type StoredClubPayment,
  type StoredClubRedemption,
} from '../src/domain/club-redemption117';

// #566 design rules 3 and 4: what the Worker checks. Fictitious data only (the repository is public).
const CLIENT = 'cli-ficticia-01';
const UID = 'uid-ficticio';
const TODAY = '2026-12-14';
const NOW = '2026-12-14T18:00:00.000Z';
const CUTOFF = '2026-12-19T06:00:00.000Z';
const CALENDAR = giftCalendar117({ noDeliveryWeekdays: '[0]', noDeliveryDates: '["2026-12-17"]' }, TODAY);

function order(n: number, patch: Partial<ClubOrder> = {}): ClubOrder {
  return {
    id: `ord-${n}`,
    clientId: CLIENT,
    state: 'entregado',
    itemsCents: 60_000,
    totalCents: 60_000,
    createdAt: '2026-06-10T18:00:00.000Z',
    ...patch,
  };
}

const paid = (o: ClubOrder): StoredClubPayment => ({ id: `pay-${o.id}`, orderId: o.id, amountCents: o.totalCents });

function group(count: number, patch: Partial<ClubGroup117> = {}): ClubGroup117 {
  const orders = Array.from({ length: count }, (_, i) => order(i + 1));
  return { clientIds: [CLIENT], orders, payments: orders.map(paid), redemptions: [], ...patch };
}

function redemption(card = 1, attempt = 1, clientId = CLIENT): ClubRedemption {
  const id = redemptionId(clientId, card);
  return { id, clientId, cardNumber: card, redeemedAt: NOW, redeemedBy: UID, attempt, giftOrderId: giftOrderIdFor(id, attempt), undoneAt: null };
}

const stored = (r: ClubRedemption, revision = 1, patch: Partial<ClubRedemption> = {}): StoredClubRedemption => ({ ...r, ...patch, revision });

function gift(r: ClubRedemption, patch: Partial<GiftOrder117> = {}): GiftOrder117 {
  return {
    id: r.giftOrderId,
    clientId: r.clientId,
    origin: 'propio',
    modality: 'recoleccion',
    itemsCents: 0,
    shippingCents: 0,
    totalCents: 0,
    state: 'confirmado',
    deliveryDate: '2026-12-16',
    ...patch,
  };
}

function create(
  g: ClubGroup117,
  r: ClubRedemption,
  patch: {
    gift?: Partial<GiftOrder117>;
    today?: string;
    now?: string;
    baseRevision?: number;
    by?: string;
    cutoff?: string | null;
    historicalCutoff?: string | null;
  } = {},
) {
  const cutoff = 'cutoff' in patch ? patch.cutoff : CUTOFF;
  return checkRedemptionCreate({
    group: g,
    redemption: r,
    gift: gift(r, patch.gift),
    by: patch.by ?? UID,
    today: patch.today ?? TODAY,
    now: patch.now ?? NOW,
    window: CLUB_FLORECE_WINDOW,
    calendar: CALENDAR,
    cutoff,
    ...(patch.historicalCutoff === undefined ? {} : { historicalCutoff: patch.historicalCutoff }),
    ...(patch.baseRevision === undefined ? {} : { baseRevision: patch.baseRevision }),
  });
}

describe('checkRedemptionCreate: the garden', () => {
  it('stores a full card as a new redemption', () => {
    const result = create(group(8), redemption());
    expect(result).toMatchObject({ ok: true, kind: 'crear', card: { flowersOnCard: 8, cardNumber: 1, canRedeem: true } });
  });

  it('keeps the v1.17 Club window from March 1 to December 31 2026 without extending it', () => {
    expect(CLUB_FLORECE_WINDOW).toEqual({ startDate: '2026-03-01', endDate: '2026-12-31' });
  });

  it('rejects a card with seven stamps', () => {
    expect(create(group(7), redemption())).toEqual({ ok: false, reason: 'jardin_incompleto' });
  });

  it('counts each order once even when the read repeats it', () => {
    const base = group(4);
    const repeated = { ...base, orders: [...base.orders, ...base.orders], payments: [...base.payments, ...base.payments] };
    expect(groupCard117(repeated, CLUB_FLORECE_WINDOW, TODAY).earned).toBe(4);
    expect(dedupeGroup(repeated).orders).toHaveLength(4);
    expect(create(repeated, redemption())).toEqual({ ok: false, reason: 'jardin_incompleto' });
  });

  it('counts a repeated payment once, so a half-paid order stays unpaid', () => {
    const base = group(7);
    const half = order(8, { totalCents: 60_000 });
    const payment = { id: 'pay-mitad', orderId: half.id, amountCents: 30_000 };
    const g = { ...base, orders: [...base.orders, half], payments: [...base.payments, payment, payment] };
    expect(groupCard117(g, CLUB_FLORECE_WINDOW, TODAY).earned).toBe(7);
    expect(create(g, redemption())).toEqual({ ok: false, reason: 'jardin_incompleto' });
  });

  it('never gives a stamp for a gift order, even delivered and paid', () => {
    const base = group(7);
    const earlier = order(99, { id: giftOrderIdFor(redemptionId(CLIENT, 9), 1), itemsCents: 60_000, totalCents: 0 });
    const g = { ...base, orders: [...base.orders, earlier] };
    expect(groupCard117(g, CLUB_FLORECE_WINDOW, TODAY).earned).toBe(7);
  });

  it('does not count the stamps of a redeemed card again for the next card', () => {
    const first = redemption(1);
    const g = group(15, { redemptions: [stored(first)] });
    expect(groupCard117(g, CLUB_FLORECE_WINDOW, TODAY)).toMatchObject({ earned: 15, redeemed: 1, flowersOnCard: 7, cardNumber: 2 });
    expect(create(g, redemption(2))).toEqual({ ok: false, reason: 'jardin_incompleto' });
    const sixteen = group(16, { redemptions: [stored(first)] });
    expect(create(sixteen, redemption(2))).toMatchObject({ ok: true, kind: 'crear' });
  });

  it('rejects the wrong card and the days outside the club', () => {
    expect(create(group(8), redemption(2))).toEqual({ ok: false, reason: 'tarjeta_equivocada' });
    expect(create(group(8), redemption(), { today: '2027-01-05', gift: { deliveryDate: '2027-01-07' } }))
      .toEqual({ ok: false, reason: 'fuera_de_fechas' });
  });
});

describe('checkRedemptionCreate: idempotent per card and gift order', () => {
  it('answers a second create of the same card with the stored record', () => {
    const first = redemption();
    const g = group(8, { redemptions: [stored(first, 3)] });
    const second = create(g, redemption());
    expect(second).toEqual({ ok: false, reason: 'id_in_use', existing: stored(first, 3) });
    if (second.ok || !second.existing) throw new Error('id_in_use expected');
    // Same id and attempt: the same gift order id, so the phone adopts and cancels nothing.
    expect(resolveRedemptionRace(redemption(), second.existing)).toEqual({ adopt: second.existing, extraGiftOrderId: null });
  });

  it('two sessions that redeem the same card: the first is stored, the second gets id_in_use', () => {
    const g = group(8);
    const phoneA = redemption();
    const phoneB = { ...redemption(), redeemedBy: 'uid-ficticio-b', redeemedAt: '2026-12-14T18:00:05.000Z' };
    expect(create(g, phoneA)).toMatchObject({ ok: true, kind: 'crear' });
    const after = { ...g, redemptions: [stored(phoneA)] };
    expect(create(after, phoneB, { by: 'uid-ficticio-b' })).toMatchObject({ ok: false, reason: 'id_in_use', existing: { id: phoneA.id } });
  });

  it('finds the active card through the merged group, whatever card is open, and normalizes the absorbed titular (M1)', () => {
    const g: ClubGroup117 = {
      clientIds: ['cli-ficticia-02', CLIENT],
      orders: Array.from({ length: 8 }, (_, i) => order(i + 1, { clientId: i % 2 ? CLIENT : 'cli-ficticia-02' })),
      payments: [],
      redemptions: [],
    };
    g.payments = g.orders.map(paid);
    const absorbed = redemption(1, 1, 'cli-ficticia-02');
    expect(create(g, absorbed)).toMatchObject({ ok: true, kind: 'crear', card: { earned: 8 } });
    expect(normalizeRedemption117({ group: g, redemption: absorbed })).toMatchObject({
      ok: true,
      redemption: { id: redemptionId(CLIENT, 1), clientId: CLIENT, giftOrderId: giftOrderIdFor(redemptionId(CLIENT, 1), 1) },
    });
    const holder = redemption(1, 1, CLIENT);
    expect(create(g, holder)).toMatchObject({ ok: true, kind: 'crear', card: { earned: 8 } });
    expect(create({ ...g, redemptions: [stored(holder)] }, absorbed)).toMatchObject({
      ok: false, reason: 'id_in_use', existing: { id: holder.id },
    });
  });

  it('rejects ids, attempts and authors that do not match the plan', () => {
    const g = group(8);
    const r = redemption();
    expect(create(g, { ...r, attempt: 2, giftOrderId: giftOrderIdFor(r.id, 2) })).toEqual({ ok: false, reason: 'bad_redemption' });
    expect(create(g, { ...r, giftOrderId: `${r.id}-r9` })).toEqual({ ok: false, reason: 'bad_redemption' });
    expect(create(g, { ...r, id: 'cf-otra-1' })).toEqual({ ok: false, reason: 'bad_fields:id:titular' });
    expect(create(g, { ...r, clientId: 'cli-otra' })).toEqual({ ok: false, reason: 'bad_fields:id:titular' });
    expect(create(g, r, { by: 'uid-otro' })).toEqual({ ok: false, reason: 'bad_redemption' });
    expect(create(g, { ...r, undoneAt: NOW })).toEqual({ ok: false, reason: 'bad_redemption' });
    expect(create(g, { ...r, cardNumber: 0 })).toEqual({ ok: false, reason: 'bad_redemption' });
    expect(create({ ...g, clientIds: [] }, r)).toEqual({ ok: false, reason: 'bad_redemption' });
  });

  it('redoes an undone card with the next attempt and the revision the phone saw', () => {
    const first = redemption();
    const g = group(8, { redemptions: [stored(first, 2, { undoneAt: '2026-12-14T19:00:00.000Z' })] });
    const redo = { ...redemption(1, 2) };
    expect(create(g, redo, { baseRevision: 2 })).toMatchObject({ ok: true, kind: 'rehacer' });
    expect(create(g, redo, { baseRevision: 1 })).toMatchObject({ ok: false, reason: 'conflicto' });
    expect(create(g, redemption(1, 3), { baseRevision: 2 })).toEqual({ ok: false, reason: 'bad_redemption' });
    expect(create(g, redemption(1, 1), { baseRevision: 2 })).toEqual({ ok: false, reason: 'bad_redemption' });
  });
});

describe('checkRedemptionCreate: the gift and its day', () => {
  it('never stores a redemption without its gift order in the same write (M1)', () => {
    const g = group(8);
    const r = redemption();
    const alone = checkRedemptionCreate({ group: g, redemption: r, gift: null, by: UID, today: TODAY, now: NOW, window: CLUB_FLORECE_WINDOW, calendar: CALENDAR });
    expect(alone).toEqual({ ok: false, reason: 'bad_gift' });
    const stray = checkRedemptionCreate({ group: g, redemption: { ...r, id: 'cf-otra-1' }, gift: null, by: UID, today: TODAY, now: NOW, window: CLUB_FLORECE_WINDOW, calendar: CALENDAR });
    expect(stray).toEqual({ ok: false, reason: 'bad_fields:id:titular' });
  });

  it('accepts only the $0 pickup order of the titular card', () => {
    const g = group(8);
    const r = redemption();
    expect(create(g, r, { gift: { totalCents: 100 } })).toEqual({ ok: false, reason: 'bad_gift' });
    expect(create(g, r, { gift: { itemsCents: 100 } })).toEqual({ ok: false, reason: 'bad_gift' });
    expect(create(g, r, { gift: { shippingCents: 100 } })).toEqual({ ok: false, reason: 'bad_gift' });
    expect(create(g, r, { gift: { modality: 'envio' } })).toEqual({ ok: false, reason: 'bad_gift' });
    expect(create(g, r, { gift: { origin: 'mostrador' } })).toEqual({ ok: false, reason: 'bad_gift' });
    expect(create(g, r, { gift: { state: 'pendiente_anticipo' } })).toEqual({ ok: false, reason: 'bad_gift' });
    expect(create(g, r, { gift: { clientId: 'cli-otra' } })).toEqual({ ok: false, reason: 'bad_gift' });
    expect(create(g, r, { gift: { id: `${r.id}-r2` } })).toEqual({ ok: false, reason: 'bad_gift' });
  });

  it('repeats the pickup rule so an old phone cannot pass a blocked day', () => {
    const g = group(8);
    const r = redemption();
    expect(create(g, r, { gift: { deliveryDate: '2026-12-15' } })).toEqual({ ok: false, reason: 'bad_pickup_date', pickup: 'anticipacion' });
    expect(create(g, r, { gift: { deliveryDate: '2026-12-20' } })).toEqual({ ok: false, reason: 'bad_pickup_date', pickup: 'domingo' });
    expect(create(g, r, { gift: { deliveryDate: '2026-12-17' } })).toEqual({ ok: false, reason: 'bad_pickup_date', pickup: 'sin_envio' });
    expect(create(g, r, { gift: { deliveryDate: '2027-02-10' } })).toEqual({ ok: false, reason: 'bad_pickup_date', pickup: 'alta_demanda' });
    expect(create(g, r, { gift: { deliveryDate: '2027-02-15' } })).toMatchObject({ ok: true });
  });

  it('accepts a historical redemption outside the club dates and with no pickup day, still checking stamps, titular and id_in_use (M2)', () => {
    const historical = { ...redemption(), historical: true };
    const delivered = { state: 'entregado', deliveredAt: historical.redeemedAt };
    const later = { today: '2027-01-05', now: '2027-01-05T18:00:00.000Z' };
    expect(create(group(8), historical, { ...later, gift: { ...delivered, deliveryDate: '2027-01-07' } }))
      .toMatchObject({ ok: true, kind: 'crear' });
    expect(create(group(7), historical, { ...later, gift: delivered })).toEqual({ ok: false, reason: 'jardin_incompleto' });
    expect(create(group(8), { ...historical, clientId: 'cli-otra' }, { ...later, gift: delivered }))
      .toEqual({ ok: false, reason: 'bad_fields:id:titular' });
    expect(create(group(8, { redemptions: [stored(historical)] }), historical, { ...later, gift: delivered }))
      .toMatchObject({ ok: false, reason: 'id_in_use' });
    expect(create(group(8), historical, { ...later, gift: { ...delivered, state: 'confirmado' } })).toEqual({ ok: false, reason: 'bad_gift' });
  });

  it('refuses as historico_invalido a historical redemption that is not the legacy upload (re-revisión v3, Major)', () => {
    const at = (redeemedAt: string) => ({ ...redemption(), redeemedAt, historical: true });
    const deliveredOf = (r: ClubRedemption) => ({ state: 'entregado', deliveredAt: r.redeemedAt });
    const later = { today: '2027-01-05', now: '2027-01-05T18:00:00.000Z' };
    const refused = { ok: false, reason: 'historico_invalido' };
    // (c) At or after the configured cutoff, even inside the club dates.
    expect(canonicalInstant117(CUTOFF)).toBe(CUTOFF);
    expect(canonicalInstant117('2026-12-19T06:00:00Z')).toBeNull();
    expect(canonicalInstant117('2026-12-19')).toBeNull();
    const afterCutoff = at(CUTOFF);
    expect(create(group(8), afterCutoff, { ...later, gift: deliveredOf(afterCutoff) })).toEqual(refused);
    const lastBefore = at('2026-12-19T05:59:59.999Z');
    expect(create(group(8), lastBefore, { ...later, gift: deliveredOf(lastBefore) })).toMatchObject({ ok: true, kind: 'crear' });
    // (a) Later than the server's clock, even by one second and before the cutoff.
    const future = at('2026-12-14T18:00:01.000Z');
    expect(create(group(8), future, { gift: deliveredOf(future) })).toEqual(refused);
    // (b) A shop day outside the club dates: before March, or the last minutes of February in the shop (UTC-6).
    const before = at('2026-02-20T18:00:00.000Z');
    expect(create(group(8), before, { ...later, gift: deliveredOf(before) })).toEqual(refused);
    const lateFebruary = at('2026-03-01T05:30:00.000Z');
    expect(create(group(8), lateFebruary, { ...later, gift: deliveredOf(lateFebruary) })).toEqual(refused);
    // (d) Delivered at another instant than the redemption.
    const historical = at(NOW);
    expect(create(group(8), historical, { ...later, gift: { state: 'entregado', deliveredAt: '2026-12-15T00:00:00.000Z' } })).toEqual(refused);
    // (e) Never a redo of an undone card: the legacy upload is always the first redemption.
    const undone = stored(redemption(), 2, { undoneAt: '2026-12-14T19:00:00.000Z' });
    const redo = { ...redemption(1, 2), redeemedAt: NOW, historical: true };
    expect(create(group(8, { redemptions: [undone] }), redo, { ...later, baseRevision: 2, gift: deliveredOf(redo) })).toEqual(refused);
    // Without the server's clock nothing historical passes.
    expect(create(group(8), historical, { ...later, now: 'ahora', gift: deliveredOf(historical) })).toEqual(refused);
  });

  it('uses the configured canonical cutoff for historical uploads without extending the Club window', () => {
    const historicalAt = (redeemedAt: string) => {
      const entry = { ...redemption(), redeemedAt, historical: true };
      return { entry, patch: { today: '2027-01-05', now: '2027-01-05T18:00:00.000Z', gift: { state: 'entregado', deliveredAt: redeemedAt } } };
    };
    const before = historicalAt('2026-12-15T23:59:59.999Z');
    expect(create(group(8), before.entry, { ...before.patch, cutoff: '2026-12-16T00:00:00.000Z' }))
      .toMatchObject({ ok: true, kind: 'crear' });
    const atCutoff = historicalAt('2026-12-16T00:00:00.000Z');
    expect(create(group(8), atCutoff.entry, { ...atCutoff.patch, cutoff: '2026-12-16T00:00:00.000Z' }))
      .toEqual({ ok: false, reason: 'historico_invalido' });
    const later = historicalAt('2026-12-16T00:00:00.001Z');
    expect(create(group(8), later.entry, { ...later.patch, cutoff: '2026-12-16T00:00:00.000Z' }))
      .toEqual({ ok: false, reason: 'historico_invalido' });
    // A later configured cutoff accepts what the old fixed date rejected, but never outside the Club window.
    const laterCutoff = historicalAt('2026-12-20T18:00:00.000Z');
    expect(create(group(8), laterCutoff.entry, {
      today: '2027-01-05', now: '2027-01-05T18:00:00.000Z', cutoff: '2026-12-21T00:00:00.000Z',
      gift: { state: 'entregado', deliveredAt: '2026-12-20T18:00:00.000Z' },
    })).toMatchObject({ ok: true, kind: 'crear' });
    const outsideWindow = historicalAt('2026-02-20T18:00:00.000Z');
    expect(create(group(8), outsideWindow.entry, { ...outsideWindow.patch, cutoff: '2026-12-21T00:00:00.000Z' }))
      .toEqual({ ok: false, reason: 'historico_invalido' });
  });

  it('rejects only the historical branch when the cutoff is missing or malformed, keeping a current redemption valid', () => {
    const historical = { ...redemption(), historical: true };
    const delivered = { state: 'entregado', deliveredAt: historical.redeemedAt };
    const later = { today: '2027-01-05', now: '2027-01-05T18:00:00.000Z' };
    for (const cutoff of [undefined, null, '', 'ayer', '2026-12-19', '2026-12-19T06:00:00Z', '2026-12-19T06:00:00.000+00:00', '2026-02-30T00:00:00.000Z']) {
      expect(create(group(8), historical, { ...later, cutoff, gift: delivered }))
        .toEqual({ ok: false, reason: 'historico_invalido' });
      expect(create(group(8), redemption(), { cutoff, gift: { deliveryDate: '2026-12-16' } }))
        .toMatchObject({ ok: true, kind: 'crear' });
    }
  });
});

describe('clubGiftStateProblem117: delivered Club gift state is irreversible (#566)', () => {
  it('refuses correcting a delivered gift back to an earlier or cancelled state', () => {
    expect(clubGiftStateProblem117('ord-normal', { gift: true, state: 'entregado' }, { state: 'listo' }))
      .toBe('regalo_entregado');
    expect(clubGiftStateProblem117(giftOrderIdFor(redemptionId(CLIENT, 1), 1), { state: 'entregado' }, { state: 'cancelado' }))
      .toBe('regalo_entregado');
    expect(clubGiftStateProblem117('cf-ficticia-1-1-r1', { gift: true, state: 'entregado' }, { state: 'confirmado' }))
      .toBe('regalo_entregado');
  });

  it('leaves ordinary orders, forward delivery and non-state edits alone', () => {
    expect(clubGiftStateProblem117('ord-normal', { state: 'entregado' }, { state: 'listo' })).toBeNull();
    expect(clubGiftStateProblem117('ord-normal', { gift: true, state: 'listo' }, { state: 'entregado' })).toBeNull();
    expect(clubGiftStateProblem117('ord-normal', { gift: true, state: 'entregado' }, { state: 'entregado' })).toBeNull();
    expect(clubGiftStateProblem117('ord-normal', { gift: false, state: 'entregado' }, { state: 'listo' })).toBeNull();
  });
});

describe('checkRedemptionUndo', () => {
  const first = redemption();
  const undone = { ...first, undoneAt: '2026-12-14T19:00:00.000Z' };
  const giftOrder = (state: ClubOrder['state']) => order(0, { id: first.giftOrderId, state, itemsCents: 0, totalCents: 0 });
  const undoGroup = (state: ClubOrder['state'], more: StoredClubRedemption[] = []) =>
    group(8, { redemptions: [stored(first, 2), ...more], orders: [...group(8).orders, giftOrder(state)] });
  const cancel = { orderId: first.giftOrderId, state: 'cancelado', baseRevision: 4 };

  it('undoes before delivery and cancels the gift in the same write', () => {
    expect(checkRedemptionUndo({ group: undoGroup('confirmado'), redemption: undone, baseRevision: 2, gift: { id: first.giftOrderId, state: 'confirmado', revision: 4 }, cancel }))
      .toEqual({ ok: true, cancelGiftOrderId: first.giftOrderId });
  });

  it('refuses once the gift was delivered', () => {
    expect(checkRedemptionUndo({ group: undoGroup('entregado'), redemption: undone, baseRevision: 2, gift: { id: first.giftOrderId, state: 'entregado', revision: 4 }, cancel }))
      .toMatchObject({ ok: false, reason: 'regalo_entregado' });
  });

  it('delivery and undo at once: the undo that saw the older gift revision loses', () => {
    expect(checkRedemptionUndo({ group: undoGroup('entregado'), redemption: undone, baseRevision: 2, gift: { id: first.giftOrderId, state: 'entregado', revision: 5 }, cancel }))
      .toMatchObject({ ok: false, reason: 'conflicto' });
  });

  it('refuses when a later card is active or the redemption changed', () => {
    const second = redemption(2);
    const g = group(16, {
      redemptions: [stored(first, 2), stored(second)],
      orders: [...group(16).orders, order(0, { id: first.giftOrderId, state: 'confirmado', itemsCents: 0, totalCents: 0 })],
    });
    expect(checkRedemptionUndo({ group: g, redemption: undone, baseRevision: 2, gift: { id: first.giftOrderId, state: 'confirmado', revision: 4 }, cancel }))
      .toMatchObject({ ok: false, reason: 'no_es_la_ultima' });
    expect(checkRedemptionUndo({ group: undoGroup('confirmado'), redemption: undone, baseRevision: 1, gift: { id: first.giftOrderId, state: 'confirmado', revision: 4 }, cancel }))
      .toMatchObject({ ok: false, reason: 'conflicto' });
    expect(checkRedemptionUndo({ group: undoGroup('confirmado'), redemption: { ...undone, attempt: 2 }, baseRevision: 2, gift: null, cancel: null }))
      .toMatchObject({ ok: false, reason: 'bad_redemption' });
    expect(checkRedemptionUndo({ group: undoGroup('confirmado'), redemption: { ...undone, undoneAt: null }, baseRevision: 2, gift: null, cancel: null }))
      .toMatchObject({ ok: false, reason: 'bad_redemption' });
    expect(checkRedemptionUndo({ group: group(8), redemption: undone, baseRevision: 1, gift: null, cancel: null }))
      .toEqual({ ok: false, reason: 'no_existe' });
    const already = group(8, { redemptions: [stored(undone, 3)] });
    expect(checkRedemptionUndo({ group: already, redemption: undone, baseRevision: 3, gift: null, cancel: null }))
      .toMatchObject({ ok: false, reason: 'ya_deshecha' });
  });

  it('asks for the cancellation of the stored gift and nothing else', () => {
    const storedGift = { id: first.giftOrderId, state: 'confirmado', revision: 4 };
    expect(checkRedemptionUndo({ group: undoGroup('confirmado'), redemption: undone, baseRevision: 2, gift: storedGift, cancel: null }))
      .toMatchObject({ ok: false, reason: 'bad_gift' });
    expect(checkRedemptionUndo({ group: undoGroup('confirmado'), redemption: undone, baseRevision: 2, gift: storedGift, cancel: { ...cancel, state: 'entregado' } }))
      .toMatchObject({ ok: false, reason: 'bad_gift' });
  });

  it('refuses the undo of a linked synchronized redemption whose gift order is absent (negative)', () => {
    const g = group(8, { redemptions: [stored(first, 1)] });
    expect(checkRedemptionUndo({ group: g, redemption: undone, baseRevision: 1, gift: null, cancel: null }))
      .toMatchObject({ ok: false, reason: 'bad_gift' });
    expect(checkRedemptionUndo({ group: g, redemption: undone, baseRevision: 1, gift: null, cancel }))
      .toMatchObject({ ok: false, reason: 'bad_gift' });
  });

  it('refuses a stale non-delivered gift state when the group orders show it delivered (negative)', () => {
    const g = undoGroup('entregado');
    expect(checkRedemptionUndo({
      group: g, redemption: undone, baseRevision: 2, gift: { id: first.giftOrderId, state: 'confirmado', revision: 4 }, cancel,
    })).toMatchObject({ ok: false, reason: 'regalo_entregado' });
  });

  it('never undoes a historical redemption: its gift was already delivered (M2)', () => {
    const historical = { ...first, historical: true };
    const g = group(8, { redemptions: [stored(historical, 2)], orders: [...group(8).orders, giftOrder('entregado')] });
    expect(checkRedemptionUndo({ group: g, redemption: undone, baseRevision: 2, gift: { id: first.giftOrderId, state: 'entregado', revision: 4 }, cancel }))
      .toMatchObject({ ok: false, reason: 'regalo_historico' });
  });

  it('never turns a redemption historical with its undo: a redo would inherit it (re-revisión v3)', () => {
    expect(checkRedemptionUndo({ group: undoGroup('confirmado'), redemption: { ...undone, historical: true }, baseRevision: 2, gift: { id: first.giftOrderId, state: 'confirmado', revision: 4 }, cancel }))
      .toMatchObject({ ok: false, reason: 'bad_redemption' });
  });
});
