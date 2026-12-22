// Club Florece view model (#199, P-28 A3 con cambios). Fictitious data.
import { describe, expect, it } from 'vitest';
import { META, SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { ORDERS_CAPABILITY } from '../../../shared/src/protocol/types';
import {
  CLUB_META, CLUB_META_NOTICE, CLUB_META_NOTICE_TEXT, clubDate, clubMotive, clubView, combineRedemptions,
  loadClubRedemptions, readClubRedemptions, readEntityRedemptions, redeemClubCard, redemptionsFromGiftOrders,
  takeClubNotice, undoClubRedemption,
  type ClubInput, type ClubOrderInput,
} from './clubFlorece';

const transport: Transport = {
  push: async () => ({ status: 200, body: { epoch: 'e', results: [] } }),
  pull: async () => ({ status: 200, body: { epoch: 'e', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 } }),
};
function setup(deviceCode = 'L0') {
  const store = new MemoryRecordStore();
  let n = 0;
  const engine = new SyncEngine(store, transport, { deviceId: 'dev-test', deviceCode }, () => `op-${++n}`);
  return { store, engine, author: 'florista' };
}
/** Linked D1 device: waits for the real Worker ACK and keeps canonical records untouched until it arrives. */
async function linkedSetup() {
  const deps = setup('D1');
  await deps.store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY, [META.epoch]: 'e' });
  return deps;
}

const today = '2026-12-14';
function order(id: string, over: Partial<ClubOrderInput> = {}): ClubOrderInput {
  return { id, clientId: 'c1', state: 'entregado', itemsCents: 68000, totalCents: 68000, createdAt: '2026-12-02T18:00:00Z', ...over };
}
function paid(...orders: ClubOrderInput[]) {
  return orders.map((o) => ({ orderId: o.id, amountCents: o.totalCents }));
}
function input(orders: ClubOrderInput[], over: Partial<ClubInput> = {}): ClubInput {
  return { clientIds: ['c1'], orders, payments: paid(...orders), stored: [], today, synced: true, ...over };
}
const eight = Array.from({ length: 8 }, (_, i) => order(`o${i}`));

describe('clubView', () => {
  it('3 de 8: rings in ink, dashed empties, the exact rule and the date without year', () => {
    const view = clubView(input(eight.slice(0, 3)));
    expect(view.count).toBe('3 de 8');
    expect(view.countRest).toBe(" d'tallitos · hasta el 31 de diciembre");
    expect(view.rings).toEqual(['flor', 'flor', 'flor', 'vacio', 'vacio', 'vacio', 'vacio', 'vacio']);
    expect(view.rule).toBe("Cuenta el pedido que ya llegó, pagado y con el mínimo del Club · faltan 5 para su d'tallito sorpresa");
    expect(view.canRedeem).toBe(false);
    expect(view.notice).toBeNull();
    expect(view.undo).toBeNull();
    expect(view.title).toBe('Club Florece');
  });

  it('8 de 8: gold only here, redeemable, with no notice that it stays on this phone', () => {
    const view = clubView(input(eight));
    expect(view.rings.every((ring) => ring === 'dorado')).toBe(true);
    expect(view.title).toBe('Club Florece · tarjeta 1');
    expect(view.countRest).toBe(" d'tallitos · jardín completo");
    expect(view.rule).toBe('Vigente al 31 de diciembre');
    expect(view.canRedeem).toBe(true);
    expect(view.notice).toBeNull();
  });

  it('after the redemption: card 2 at 0 de 8 with «Deshacer» while the gift is known and not delivered', async () => {
    const deps = setup();
    const written = await redeemClubCard(deps, { ...input(eight), cardNumber: 1, now: '2026-12-14T18:00:00Z', by: 'florista', pickup: { date: '2026-12-16' } });
    expect(written.ok).toBe(true);
    const stored = readEntityRedemptions(await deps.store.listRecords());
    expect(stored).toHaveLength(1);
    const view = clubView(input(eight, { stored }));
    expect(view.title).toBe('Club Florece · tarjeta 2');
    expect(view.count).toBe('0 de 8');
    expect(view.undo).toEqual({ id: 'cf-c1-1', line: 'Tarjeta 1 canjeada', label: 'Deshacer canje de la tarjeta 1' });
    // Unknown gift (something waits to be sent): no «Deshacer» (Minor 4).
    expect(clubView(input(eight, { stored, synced: false })).undo).toBeNull();
    // The gift order travels in the same local transaction as the redemption.
    const gift = (await deps.store.listRecords()).find((record) => record.entity === 'order')!;
    expect(gift.fields).toMatchObject({ gift: true, clientId: 'c1', itemsCents: 0, totalCents: 0, state: 'confirmado', modality: 'recoleccion', deliveryDate: '2026-12-16' });
    const pending = await deps.store.listPending();
    expect(pending[0]?.op.redemption).toMatchObject({ id: 'cf-c1-1', kind: 'create' });
    expect(written.ok && written.opId).toBe(pending[0]?.op.opId);
  });

  it('a second tap meets the first redemption instead of a second gift', async () => {
    const deps = setup();
    const first = await redeemClubCard(deps, { ...input(eight), cardNumber: 1, now: '2026-12-14T18:00:00Z', by: 'florista', pickup: { date: '2026-12-16' } });
    const second = await redeemClubCard(deps, { ...input(eight), cardNumber: 1, now: '2026-12-14T18:00:01Z', by: 'florista', pickup: { date: '2026-12-16' } });
    expect(first.ok).toBe(true);
    expect(second).toEqual({ ok: false, reason: 'ya_canjeada' });
    expect(readEntityRedemptions(await deps.store.listRecords())).toHaveLength(1);
  });

  it('undo leaves canonical records intact while pending, then the exact ACK returns the 8 flowers, cancels the gift and allows a redo with attempt 2', async () => {
    const deps = await linkedSetup();
    await redeemClubCard(deps, { ...input(eight), cardNumber: 1, now: '2026-12-14T18:00:00Z', by: 'florista', pickup: { date: '2026-12-16' } });
    const undone = await undoClubRedemption(deps, { ...input(eight), id: 'cf-c1-1', now: '2026-12-14T18:01:00Z' });
    expect(undone.ok).toBe(true);
    const pendingAfterUndo = await deps.store.listPending();
    expect(undone.ok && undone.opId).toBe(pendingAfterUndo.at(-1)?.op.opId);
    const undoOp = pendingAfterUndo.at(-1)!.op;
    expect(undoOp).toMatchObject({ entity: 'redemption', entityId: 'cf-c1-1', kind: 'update' });

    // While the undo waits in the outbox the canonical redemption and gift stay untouched.
    const pendingRecords = await deps.store.listRecords();
    expect(readEntityRedemptions(pendingRecords)[0]?.undoneAt).toBeNull();
    expect(pendingRecords.find((record) => record.entity === 'order')?.fields.state).toBe('confirmado');

    // Simulate the exact ACK of that op: the server's redemption and cancelled gift come back with its opId.
    const pendingRedemption = pendingRecords.find((record) => record.entity === 'redemption')!;
    const pendingGift = pendingRecords.find((record) => record.entity === 'order')!;
    await deps.store.applyPushResults({
      removeOpIds: [undoOp.opId], conflicts: [], failed: [],
      records: [
        { ...pendingRedemption, revision: 1, lastOpId: undoOp.opId, updatedBy: 'D1', seq: 8, fields: { ...pendingRedemption.fields, ...undoOp.fields } },
        { ...pendingGift, revision: 1, lastOpId: undoOp.opId, updatedBy: 'D1', seq: 9, fields: { ...pendingGift.fields, ...(undoOp.giftCancel?.fields ?? {}) } },
      ],
    });
    const records = await deps.store.listRecords();
    const stored = readEntityRedemptions(records);
    expect(clubView(input(eight, { stored })).count).toBe('8 de 8');
    expect(records.find((record) => record.entity === 'order')?.fields.state).toBe('cancelado');
    const redo = await redeemClubCard(deps, { ...input(eight, { stored }), cardNumber: 1, now: '2026-12-14T18:02:00Z', by: 'florista', pickup: { date: '2026-12-16' } });
    expect(redo.ok && redo.stored[0]!.attempt).toBe(2);
    expect(redo.ok && redo.opId).toBe((await deps.store.listPending()).at(-1)?.op.opId);
  });

  it('uploads the legacy meta once as historical with its delivered $0 gift, keeps pickup117 and clears it only after confirmation (M2)', async () => {
    const deps = setup();
    const legacy = {
      id: 'cf-c1-1', clientId: 'c1', cardNumber: 1, attempt: 1, giftOrderId: 'cf-c1-1-r1',
      redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'florista', undoneAt: null,
      pickup117: { date: '2026-12-14', time: '17:30', card: '  Para Rosa  ' },
    };
    const undone = { ...legacy, id: 'cf-c2-1', clientId: 'c2', giftOrderId: 'cf-c2-1-r1', undoneAt: '2026-12-14T19:00:00Z' };
    await deps.store.setMeta({ [CLUB_META]: JSON.stringify([legacy, undone]) });
    expect(await loadClubRedemptions(deps)).toHaveLength(1);
    // A second load while it waits sends nothing again.
    expect(await loadClubRedemptions(deps)).toHaveLength(1);
    const pending = await deps.store.listPending();
    expect(pending).toHaveLength(1);
    // The server keeps a redemption only with its gift order in the same write (#566 M1); the undone one spent nothing.
    expect(pending[0]?.op).toMatchObject({ entity: 'order', entityId: 'cf-c1-1-r1', kind: 'create', redemption: { id: 'cf-c1-1', kind: 'create' } });
    expect(pending[0]?.op.redemption?.fields).toMatchObject({ historical: true });
    expect(pending[0]?.op.fields).toMatchObject({
      gift: true, clientId: 'c1', totalCents: 0, modality: 'recoleccion', state: 'entregado',
      deliveredAt: '2026-12-14T18:00:00Z', deliveryDate: '2026-12-14', deliveryTime: '17:30', cardMessage: 'Para Rosa',
    });
    expect(await deps.store.getMeta(CLUB_META)).not.toBeNull();
    await deps.store.applyPullPage([{
      entity: 'redemption', id: 'cf-c1-1', revision: 1, lastOpId: pending[0]!.op.opId, updatedBy: 'D1', seq: 8, deleted: false,
      fields: { ...pending[0]!.op.redemption!.fields },
    }], { cursor: '8' });
    await deps.store.applyPushResults({ removeOpIds: [pending[0]!.op.opId], records: [], conflicts: [], failed: [] });
    expect(await loadClubRedemptions(deps)).toHaveLength(1);
    expect(await deps.store.getMeta(CLUB_META)).toBeNull();
  });

  it('does not confirm a legacy redemption with a historical record of another group (M2 negative)', async () => {
    const deps = setup();
    const legacyClient = 'c2';
    const otherClient = 'c3';
    const legacy = {
      id: `cf-${legacyClient}-1`, clientId: legacyClient, cardNumber: 1, attempt: 1, giftOrderId: `cf-${legacyClient}-1-r1`,
      redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'florista', undoneAt: null,
    };
    const raw = JSON.stringify([legacy]);
    await deps.store.setMeta({ [CLUB_META]: raw });
    await deps.store.applyPullPage([{
      entity: 'redemption', id: `cf-${otherClient}-1`, revision: 1, lastOpId: 'op-otro', updatedBy: 'D1', seq: 4, deleted: false,
      fields: {
        createdBy: 'florista', createdAt: '2026-12-14T18:00:00Z', clientId: otherClient, cardNumber: 1, attempt: 1,
        giftOrderId: `cf-${otherClient}-1-r1`, redeemedAt: legacy.redeemedAt, redeemedBy: 'florista', undoneAt: null, historical: true,
      },
    }], { cursor: '4' });
    const uploaded = await loadClubRedemptions(deps);
    expect(uploaded.some((redemption) => redemption.id === legacy.id)).toBe(true);
    expect(await deps.store.getMeta(CLUB_META)).toBe(raw);
    expect((await deps.store.listPending()).map(({ op }) => op.redemption?.id)).toEqual([legacy.id]);
  });

  it('confirms only the legacy group whose canonical record matches when two groups share date and number (M2 concurrent)', async () => {
    const deps = setup();
    const first = {
      id: 'cf-c2-1', clientId: 'c2', cardNumber: 1, attempt: 1, giftOrderId: 'cf-c2-1-r1',
      redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'florista', undoneAt: null,
    };
    const second = {
      ...first, id: 'cf-c3-1', clientId: 'c3', giftOrderId: 'cf-c3-1-r1',
    };
    const raw = JSON.stringify([first, second]);
    await deps.store.setMeta({
      [CLUB_META]: raw,
      'clubFloreceGroup:c2': JSON.stringify(['c2']),
      'clubFloreceGroup:c3': JSON.stringify(['c3']),
    });
    await deps.store.applyPullPage([{
      entity: 'redemption', id: second.id, revision: 1, lastOpId: 'op-de-c3', updatedBy: 'D1', seq: 6, deleted: false,
      fields: {
        createdBy: 'florista', createdAt: '2026-12-14T18:00:00Z', clientId: 'c3', cardNumber: 1, attempt: 1,
        giftOrderId: second.giftOrderId, redeemedAt: second.redeemedAt, redeemedBy: 'florista', undoneAt: null, historical: true,
      },
    }], { cursor: '6' });
    const uploaded = await loadClubRedemptions(deps);
    expect(uploaded.some((redemption) => redemption.id === first.id)).toBe(true);
    expect(await deps.store.getMeta(CLUB_META)).toBe(raw);
    expect((await deps.store.listPending()).map(({ op }) => op.redemption?.id)).toEqual([first.id]);
  });

  it('a legacy redemption the server refused keeps its source, holds retries and leaves a one-time notice (M2)', async () => {
    const deps = setup();
    const legacy = { id: 'cf-c1-1', clientId: 'c1', cardNumber: 1, attempt: 1, giftOrderId: 'cf-c1-1-r1', redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'florista', undoneAt: null };
    const raw = JSON.stringify([legacy]);
    await deps.store.setMeta({ [CLUB_META]: raw });
    await loadClubRedemptions(deps);
    const [entry] = await deps.store.listPending();
    await deps.store.applyPushResults({
      removeOpIds: [], conflicts: [], failed: [{ localSeq: entry!.localSeq, op: entry!.op, reason: 'jardin_incompleto', record: null }],
      records: [
        { entity: 'order', id: 'cf-c1-1-r1', revision: 0, lastOpId: null, updatedBy: null, seq: 0, deleted: true, fields: {} },
        { entity: 'redemption', id: 'cf-c1-1', revision: 0, lastOpId: null, updatedBy: null, seq: 0, deleted: true, fields: {} },
      ],
    });
    expect(await loadClubRedemptions(deps)).toEqual([legacy]);
    expect(await deps.store.listPending()).toHaveLength(0);
    expect((await deps.store.listFailed()).map(({ op }) => op.opId)).toEqual([entry!.op.opId]);
    expect(await deps.store.getMeta(CLUB_META)).toBe(raw);
    expect(await deps.store.getMeta(CLUB_META_NOTICE)).toBe('1');
    expect(await takeClubNotice(deps.store)).toBe(CLUB_META_NOTICE_TEXT);
    expect(await takeClubNotice(deps.store)).toBeNull();
    expect(await loadClubRedemptions(deps)).toEqual([legacy]);
    expect(await deps.store.listPending()).toHaveLength(0);
    expect(await deps.store.getMeta(CLUB_META)).toBe(raw);
    expect(await deps.store.getMeta(CLUB_META_NOTICE)).toBeNull();
    expect(await takeClubNotice(deps.store)).toBeNull();
  });

  it('a cancelled gift does not undo the redemption the workshop kept while a newer card is active (m-a)', () => {
    const first = { id: 'cf-c1-1', clientId: 'c1', cardNumber: 1, attempt: 1, giftOrderId: 'cf-c1-1-r1', redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'florista', undoneAt: null };
    const second = { ...first, id: 'cf-c1-2', cardNumber: 2, giftOrderId: 'cf-c1-2-r1' };
    const sixteen = Array.from({ length: 16 }, (_, i) => order(`p${i}`));
    const gifts = [order('cf-c1-1-r1', { state: 'cancelado', itemsCents: 0, totalCents: 0 }), order('cf-c1-2-r1', { state: 'confirmado', itemsCents: 0, totalCents: 0 })];
    const combined = combineRedemptions([first, second], [...sixteen, ...gifts]);
    expect(combined.filter((r) => r.id === 'cf-c1-1')).toHaveLength(1);
    expect(combined.find((r) => r.id === 'cf-c1-1')?.undoneAt).toBeNull();
    expect(clubView(input([...sixteen, ...gifts], { stored: [first, second] })).count).toBe('0 de 8');
  });

  it('never offers «Deshacer» once the gift was delivered', () => {
    const gift = order('cf-c1-1-r1', { itemsCents: 0, totalCents: 0, state: 'entregado' });
    const view = clubView(input([...eight, gift]));
    expect(view.undo).toBeNull();
    expect(view.count).toBe('0 de 8');
  });

  it('only the latest card can be undone', () => {
    const sixteen = Array.from({ length: 16 }, (_, i) => order(`p${i}`));
    const gifts = [order('cf-c1-1-r1', { state: 'confirmado', totalCents: 0, itemsCents: 0 }), order('cf-c1-2-r1', { state: 'confirmado', totalCents: 0, itemsCents: 0 })];
    const view = clubView(input([...sixteen, ...gifts]));
    expect(view.undo?.id).toBe('cf-c1-2');
  });

  it('cancelling a counted order after the redemption: «debe 1» and 9 more for another gift (owed)', () => {
    const gift = order('cf-c1-1-r1', { itemsCents: 0, totalCents: 0 });
    const cancelled = eight.map((o, i) => (i === 7 ? { ...o, state: 'cancelado' as const } : o));
    const view = clubView(input([...cancelled, gift]));
    expect(view.owed).toBe(1);
    expect(view.count).toBe('0 de 8');
    expect(view.countRest).toBe(" d'tallitos · debe 1 d'tallito");
    expect(view.rule).toBe("El próximo pedido que llegue pagado y con el mínimo del Club repone esa flor · faltan 9 para otro d'tallito sorpresa");
    expect(view.undo).toBeNull();
  });

  it('gift orders from another phone are redemptions here; a cancelled gift is an undone one', () => {
    const [kept, undone] = redemptionsFromGiftOrders([
      order('cf-c1-1-r1'), order('cf-c1-2-r3', { state: 'cancelado', fields: { cancelledAt: '2026-12-10T00:00:00Z' } }), order('normal'),
    ]);
    expect(kept).toMatchObject({ id: 'cf-c1-1', clientId: 'c1', cardNumber: 1, attempt: 1, undoneAt: null });
    expect(undone).toMatchObject({ id: 'cf-c1-2', cardNumber: 2, attempt: 3, undoneAt: '2026-12-10T00:00:00Z' });
  });

  it('drops unreadable meta instead of breaking the profile', () => {
    expect(readClubRedemptions('no es json')).toEqual([]);
    expect(readClubRedemptions(JSON.stringify([{ id: 1 }]))).toEqual([]);
  });
});

describe('clubMotive: the reason comes from flowerVerdict, never a manual «No cuenta»', () => {
  it.each([
    [order('a'), paid(order('a')), "sumó 1 d'tallito"],
    [order('b', { state: 'listo' }), paid(order('b')), 'aún no se entrega'],
    [order('c', { itemsCents: 45000, totalCents: 45000 }), paid(order('c', { totalCents: 45000 })), 'pedido sin el mínimo del Club'],
    [order('d'), [{ orderId: 'd', amountCents: 48000 }], 'falta terminar de pagar'],
    [order('e', { createdAt: '2026-02-18T18:00:00Z' }), paid(order('e')), 'fuera de las fechas del Club'],
    [order('f', { state: 'cancelado' }), [], "se canceló · no suma d'tallito"],
    [order('cf-c1-1-r1'), [], "d'tallito sorpresa · no suma d'tallito"],
  ])('%#', (o, payments, text) => {
    expect(clubMotive(o, payments)).toBe(text);
  });

  it('dates read without the year', () => {
    expect(clubDate('2026-12-31')).toBe('31 de diciembre');
  });
});
