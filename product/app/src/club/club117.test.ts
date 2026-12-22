// Club Florece web v1.17 (#566): the garden of the web profile, «Elige la entrega» and the redemption kept in meta.
// Fictitious data only.
import { describe, expect, it, vi } from 'vitest';
import { defaultDates547, encodeDates547 } from '../../../shared/src/domain/dates117';
import { META, SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { Conflict, FailedOp, LocalRecord, PendingOp } from '../../../shared/src/protocol/store';
import { ORDERS_CAPABILITY, type EntityName, type Fields } from '../../../shared/src/protocol/types';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import {
  CLUB_ACK_META_117,
  CLUB_EMPTY_117,
  club117, clubAck117, clubNote117, clubPendingNotice117, clubProblem117, clubSettlementNotice117, giftDayNote117,
  loadClub117, readClubAck117, readClubReceipts117, redeemClub117, undoClub117,
  type ClubData117, type ClubOrder117, type ClubTrack117, type GiftPickup117,
} from './club117';
import { CLUB_META, CLUB_META_NOTICE_TEXT, CLUB_WINDOW, clubView, loadClubRedemptions, readEntityRedemptions } from './clubFlorece';

/** Thursday 17 December 2026: the first pickup day is Saturday 19. */
const TODAY = '2026-12-17';
const CLIENT = 'cliente-ficticia-1';

function order(id: string, over: Partial<ClubOrder117> = {}): ClubOrder117 {
  return {
    id, clientId: CLIENT, state: 'entregado', itemsCents: 60_000, totalCents: 60_000,
    createdAt: '2026-11-02T18:00:00Z', folio: `D1-${id}`, ...over,
  };
}
const eight = Array.from({ length: 8 }, (_, index) => order(`p${index + 1}`, { createdAt: `2026-11-${String(index + 2).padStart(2, '0')}T18:00:00Z` }));
function data(orders: ClubOrder117[], over: Partial<ClubData117> = {}): ClubData117 {
  return { orders, payments: orders.map((o) => ({ orderId: o.id, amountCents: o.totalCents })), today: TODAY, synced: true, ...over };
}
const pickup: GiftPickup117 = { date: '2026-12-19', time: '12:00', card: '  Con cariño del taller  ' };

/** A memory store whose `setting` record is the shop's calendar. */
class ShopStore extends MemoryRecordStore {
  constructor(private readonly setting: Fields = {}) { super(); }
  override async getRecord(entity: EntityName, id: string): Promise<LocalRecord | null> {
    if (entity === 'setting' && id === SETTING_ID) {
      return { entity, id, fields: this.setting, deleted: false, seq: 1, revision: 1, lastOpId: null, updatedBy: null };
    }
    return super.getRecord(entity, id);
  }
}

const transport: Transport = {
  push: async () => ({ status: 200, body: { epoch: 'e', results: [] } }),
  pull: async () => ({ status: 200, body: { epoch: 'e', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 } }),
};
let nextOp = 0;
function deps(store: MemoryRecordStore, use: Transport = transport, deviceCode = 'L0') {
  let tick = 0;
  const engine = new SyncEngine(store, use, { deviceId: 'dev-test', deviceCode }, () => `op-${++nextOp}`);
  return { store, engine, author: 'florista-ficticia', now: () => `2026-12-17T18:00:0${tick++}Z` };
}
/** Linked D1 device: waits for the real Worker ACK and keeps canonical records untouched until it arrives. */
async function linkedDeps(store: MemoryRecordStore, use: Transport = transport) {
  await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY, [META.epoch]: 'e1' });
  return deps(store, use, 'D1');
}
const live = () => true;
const giftOrder117 = (record: LocalRecord): ClubOrder117 => ({
  id: record.id, clientId: CLIENT, state: 'confirmado', itemsCents: 0, totalCents: 0,
  createdAt: String(record.fields.createdAt), fields: record.fields,
});

describe('club117: the garden of the web profile', () => {
  it('3 of 8: progress, no redemption and why each order earns a stamp', () => {
    const three = [...eight.slice(0, 3), order('p9', { state: 'confirmado', totalCents: 70_000, itemsCents: 70_000, createdAt: '2026-12-01T18:00:00Z' })];
    const club = club117({ clientId: CLIENT, stored: [], setting: {}, data: data(three, { payments: eight.slice(0, 3).map((o) => ({ orderId: o.id, amountCents: o.totalCents })) }) });
    expect(club.count).toBe(3);
    expect(club.full).toBe(false);
    expect(club.canRedeem).toBe(false);
    expect(club.gift).toBeNull();
    expect(club.rows.map((row) => row.note)).toEqual(['Falta liquidar $700 y entregar.', 'Sumó un sello', 'Sumó un sello', 'Sumó un sello']);
    expect(club.soon).toEqual({ id: 'p9', folio: 'D1-p9', note: 'Falta liquidar $700 y entregar.' });
    expect(club.stampRows.map((row) => row.id)).toEqual(['p3', 'p2', 'p1']);
    expect(club.stampRows.every((row) => row.note === 'Sumó un sello')).toBe(true);
  });

  it('stampRows only lists orders that added a stamp: excludes under minimum, pending, cancelled and gift orders', () => {
    const counted = order('p-counted', { createdAt: '2026-11-20T18:00:00Z' });
    const olderCounted = order('p-older', { createdAt: '2026-11-10T18:00:00Z' });
    const small = order('p-small', { itemsCents: 30_000, totalCents: 30_000, createdAt: '2026-11-25T18:00:00Z' });
    const pending = order('p-pending', { state: 'confirmado', itemsCents: 70_000, totalCents: 70_000, createdAt: '2026-11-26T18:00:00Z' });
    const cancelled = order('p-cancelled', { state: 'cancelado', createdAt: '2026-11-27T18:00:00Z' });
    const gift = order('cf-cliente-ficticia-1-1-r1', { state: 'cancelado', itemsCents: 0, totalCents: 0, createdAt: '2026-11-28T18:00:00Z' });
    const orders = [counted, olderCounted, small, pending, cancelled, gift];
    const club = club117({
      clientId: CLIENT, stored: [], setting: {},
      data: data(orders, { payments: [counted, olderCounted, small, pending].map((entry) => ({ orderId: entry.id, amountCents: entry.totalCents })) }),
    });
    expect(club.count).toBe(2);
    expect(club.rows.some((row) => row.id === gift.id)).toBe(true);
    expect(club.stampRows).toEqual([
      { id: counted.id, folio: 'D1-p-counted', note: 'Sumó un sello' },
      { id: olderCounted.id, folio: 'D1-p-older', note: 'Sumó un sello' },
    ]);
    for (const excluded of [small.id, pending.id, cancelled.id, gift.id]) {
      expect(club.stampRows.some((row) => row.id === excluded), excluded).toBe(false);
    }
  });

  it('8 of 8 on a Thursday: the first day to pick up is Saturday, with the three weeks of #199 as notices', () => {
    const club = club117({ clientId: CLIENT, stored: [], setting: {}, data: data(eight) });
    expect(club.count).toBe(8);
    expect(club.canRedeem).toBe(true);
    expect(club.firstDay).toBe('2026-12-19');
    expect(club.notices.map((notice) => notice.name)).toEqual(['San Valentín', 'Día de las Flores Amarillas', 'Día de las Madres']);
  });

  it('the high seasons of #547 and the no-delivery days move the first day and are named', () => {
    const dates = { ...defaultDates547(), peaks: [{ id: 'temporada-ficticia', name: 'Temporada ficticia', from: '2026-12-19', to: '2026-12-21' }] };
    const setting = { noDeliveryDates: '["2026-12-22"]', dates117: encodeDates547(dates) };
    const club = club117({ clientId: CLIENT, stored: [], setting, data: data(eight) });
    expect(club.firstDay).toBe('2026-12-23');
    expect(club.notices).toEqual([{ name: 'Temporada ficticia', from: '2026-12-19', to: '2026-12-21' }]);
    expect(giftDayNote117('2026-12-20', TODAY, club.calendar)).toBe('Elige un día hábil con dos días de anticipación.');
    expect(giftDayNote117('2026-12-21', TODAY, club.calendar)).toBe('Elige una fecha fuera de la semana de alta demanda.');
    expect(giftDayNote117('2026-12-22', TODAY, club.calendar)).toBe('Ese día el taller no entrega. Elige otro día.');
    expect(giftDayNote117('2026-12-18', TODAY, club.calendar)).toBe('Elige un día hábil con dos días de anticipación.');
    expect(giftDayNote117('2026-12-23', TODAY, club.calendar)).toBeNull();
  });

  it('a corrected payment date replaces the original instead of paying twice and earning a stamp', () => {
    const half = order('p-half', { totalCents: 60_000 });
    const payments = [
      { id: 'p-original', orderId: half.id, amountCents: 30_000 },
      { id: 'p-corregido', orderId: half.id, amountCents: 30_000, replaces: 'p-original' },
    ];
    const club = club117({ clientId: CLIENT, stored: [], setting: {}, data: data([half], { payments }) });
    expect(club.count).toBe(0);
    expect(club.full).toBe(false);
    expect(club.rows.find((row) => row.id === half.id)?.note).toBe('Falta liquidar $300.');
  });

  it('notes in the words of v1.17: gift, cancelled, below the minimum and out of the club dates', () => {
    const none = new Set<string>();
    const payments = [{ orderId: 'x', amountCents: 10_000 }];
    expect(clubNote117(order('cf-c-1-r1'), payments, CLUB_WINDOW, none, false)).toBe('Es un regalo del Club. No suma sello.');
    expect(clubNote117(order('x', { state: 'cancelado' }), payments, CLUB_WINDOW, none, false)).toBe('Pedido cancelado.');
    expect(clubNote117(order('x', { itemsCents: 32_000, totalCents: 32_000 }), payments, CLUB_WINDOW, none, false)).toBe('Faltan $180 en productos para llegar a $500.');
    expect(clubNote117(order('x', { createdAt: '2026-01-10T18:00:00Z' }), payments, CLUB_WINDOW, none, false)).toBe('Fecha fuera de vigencia.');
    expect(clubNote117(order('x'), [{ orderId: 'x', amountCents: 60_000 }], CLUB_WINDOW, none, true)).toBe('Sello canjeado');
  });
});

describe('club117: redeem and undo, kept in this browser like the native card (#199)', () => {
  it('redeems with the pickup, writes redemption and gift together and offers «Deshacer canje»', async () => {
    const store = new ShopStore();
    const d = deps(store);
    const result = await redeemClub117(d, live, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) });
    expect(result).toMatchObject({ ok: true });
    expect(result.ok && typeof result.opId).toBe('string');
    expect(result.ok && result.opId.length).toBeGreaterThan(0);
    const records = await store.listRecords();
    const stored = readEntityRedemptions(records);
    expect(stored).toHaveLength(1);
    const gift = records.find((record) => record.entity === 'order')!;
    expect(gift.fields).toMatchObject({ gift: true, deliveryDate: '2026-12-19', deliveryTime: '12:00', cardMessage: 'Con cariño del taller', totalCents: 0 });
    const pending = await store.listPending();
    expect(pending).toHaveLength(1);
    expect(result.ok && result.opId).toBe(pending[0]?.op.opId);
    expect(pending[0]?.op.redemption).toMatchObject({ id: `cf-${CLIENT}-1`, kind: 'create' });
    expect(await store.getMeta(CLUB_META)).toBeNull();
    const club = await loadClub117(d, live, CLIENT, data(eight));
    expect(club.count).toBe(0);
    expect(club.undoId).toBe(`cf-${CLIENT}-1`);
    expect(club.rows.every((row) => row.note === 'Sello canjeado')).toBe(true);
    const withGift = await loadClub117(d, live, CLIENT, data([...eight, giftOrder117(gift)]));
    expect(withGift.gift).toEqual({ id: `cf-${CLIENT}-1`, cardNumber: 1, pickup: { date: '2026-12-19', time: '12:00', card: 'Con cariño del taller' } });
    // Delivered, nothing is left «Por recoger» (m5); the redemption still counts.
    const delivered = await loadClub117(d, live, CLIENT, data([...eight, { ...giftOrder117(gift), state: 'entregado' }]));
    expect(delivered.gift).toBeNull();
    expect(delivered.count).toBe(0);
    // The native card reads the same entity and sees the same redemption.
    expect(clubView({ clientIds: [CLIENT], orders: eight, payments: data(eight).payments, stored, today: TODAY, synced: true }).count).toBe('0 de 8');
  });

  it('tolerates a synced redemption record and still opens a profile from a version without the entity', async () => {
    const store = new ShopStore();
    const fields = {
      createdBy: 'florista-ficticia', createdAt: '2026-12-17T18:00:00Z', clientId: CLIENT, cardNumber: 1, attempt: 1,
      giftOrderId: `cf-${CLIENT}-1-r1`, redeemedAt: '2026-12-17T18:00:00Z', redeemedBy: 'florista-ficticia', undoneAt: null,
    };
    await store.applyPullPage([{
      entity: 'redemption', id: `cf-${CLIENT}-1`, revision: 1, lastOpId: 'op-1', updatedBy: 'D1', seq: 3, deleted: false, fields,
    }], { cursor: '3' });
    const club = await loadClub117(deps(store), live, CLIENT, data(eight));
    expect(club.count).toBe(0);
    const older = await loadClub117(deps(new ShopStore()), live, CLIENT, data(eight));
    expect(older.count).toBe(8);
    expect(older.canRedeem).toBe(true);
  });

  it('a second tap meets the first redemption instead of a second gift', async () => {
    const store = new ShopStore();
    await redeemClub117(deps(store), live, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) });
    const again = await redeemClub117(deps(store), live, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) });
    expect(again).toEqual({ ok: false, reason: 'ya_canjeada' });
    expect(readEntityRedemptions(await store.listRecords())).toHaveLength(1);
  });

  it('refuses a forbidden day, a missing time, an incomplete garden and a stale session, writing nothing', async () => {
    const store = new ShopStore({ noDeliveryWeekdays: '[1]' });
    const at = (over: Partial<GiftPickup117>, orders = eight) =>
      redeemClub117(deps(store), live, { clientId: CLIENT, cardNumber: 1, pickup: { ...pickup, ...over }, data: data(orders) });
    expect(await at({ date: '2026-12-20' })).toEqual({ ok: false, reason: 'dia' });
    expect(await at({ date: '2026-12-21' })).toEqual({ ok: false, reason: 'dia' });
    expect(await at({ date: '2026-12-18' })).toEqual({ ok: false, reason: 'dia' });
    expect(await at({ time: '' })).toEqual({ ok: false, reason: 'hora' });
    expect(await at({}, eight.slice(0, 7))).toEqual({ ok: false, reason: 'jardin_incompleto' });
    expect(await redeemClub117(deps(store), () => false, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) })).toEqual({ ok: false, reason: 'sesion' });
    let calls = 0;
    const late = () => { calls += 1; return calls === 1; };
    expect(await redeemClub117(deps(store), late, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) })).toEqual({ ok: false, reason: 'sesion' });
    expect(await store.getMeta(CLUB_META)).toBeNull();
    expect((await store.listRecords()).some((record) => record.entity === 'redemption' || record.entity === 'order')).toBe(false);
    await expect(loadClub117(deps(store), () => false, CLIENT, data(eight))).rejects.toThrow('La sesión cambió');
  });

  it('undo leaves canonical records intact while pending, then the exact ACK returns the 8 stamps, cancels the gift and allows redo; with writes waiting to be sent it is not offered and is refused', async () => {
    const store = new ShopStore();
    const linked = () => linkedDeps(store);
    await redeemClub117(await linked(), live, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) });
    const pending = await loadClub117(await linked(), live, CLIENT, data(eight, { synced: false }));
    expect(pending.undoId).toBeNull();
    expect(await undoClub117(await linked(), live, { clientId: CLIENT, id: `cf-${CLIENT}-1`, data: data(eight, { synced: false }) }))
      .toEqual({ ok: false, reason: 'regalo_desconocido' });
    const undone = await undoClub117(await linked(), live, { clientId: CLIENT, id: `cf-${CLIENT}-1`, data: data(eight) });
    expect(undone).toMatchObject({ ok: true });
    const pendingOps = await store.listPending();
    expect(undone.ok && undone.opId).toBe(pendingOps.at(-1)?.op.opId);
    const undoOp = pendingOps.at(-1)!.op;
    expect(undoOp).toMatchObject({ entity: 'redemption', entityId: `cf-${CLIENT}-1`, kind: 'update' });

    // While the undo waits in the outbox the canonical redemption and gift stay untouched.
    const pendingRecords = await store.listRecords();
    expect(pendingRecords.find((record) => record.entity === 'order')?.fields.state).toBe('confirmado');
    expect(readEntityRedemptions(pendingRecords)[0]?.undoneAt).toBeNull();

    // Simulate the exact ACK of that op: the server's redemption and cancelled gift come back with its opId.
    const pendingRedemption = pendingRecords.find((record) => record.entity === 'redemption')!;
    const pendingGift = pendingRecords.find((record) => record.entity === 'order')!;
    await store.applyPushResults({
      removeOpIds: [undoOp.opId], conflicts: [], failed: [],
      records: [
        { ...pendingRedemption, revision: 1, lastOpId: undoOp.opId, updatedBy: 'D1', seq: 1, fields: { ...pendingRedemption.fields, ...undoOp.fields } },
        { ...pendingGift, revision: 1, lastOpId: undoOp.opId, updatedBy: 'D1', seq: 2, fields: { ...pendingGift.fields, ...(undoOp.giftCancel?.fields ?? {}) } },
      ],
    });
    const records = await store.listRecords();
    expect(records.find((record) => record.entity === 'order')?.fields.state).toBe('cancelado');
    expect(readEntityRedemptions(records)[0]?.undoneAt).not.toBeNull();
    const club = await loadClub117(await linked(), live, CLIENT, data(eight));
    expect(club.count).toBe(8);
    expect(club.gift).toBeNull();
    expect(club.canRedeem).toBe(true);
    expect(await undoClub117(await linked(), live, { clientId: CLIENT, id: `cf-${CLIENT}-1`, data: data(eight) })).toEqual({ ok: false, reason: 'ya_deshecha' });
    const redo = await redeemClub117(await linked(), live, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) });
    expect(redo).toMatchObject({ ok: true });
    const redoPending = (await store.listPending()).at(-1)!;
    expect(redo.ok && redo.opId).toBe(redoPending.op.opId);
    expect(redoPending.op.redemption?.fields).toMatchObject({ attempt: 2, giftOrderId: `cf-${CLIENT}-1-r2` });
    // A linked redo also waits for its ACK: the canonical redemption is still the undone one.
    const afterRedo = await store.listRecords();
    expect(readEntityRedemptions(afterRedo)[0]).toMatchObject({ attempt: 1, undoneAt: expect.any(String) });
  });

  it('L0 (local, no Worker) projects undo and redo on the canonical redemption and gift immediately, without waiting for an ACK', async () => {
    const store = new ShopStore();
    const d = deps(store);
    expect(await redeemClub117(d, live, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) })).toMatchObject({ ok: true });
    const gift = (await store.listRecords()).find((record) => record.entity === 'order')!;
    const withGift = data([...eight, giftOrder117(gift)]);
    const beforeUndo = await loadClub117(d, live, CLIENT, withGift);
    expect(beforeUndo).toMatchObject({ count: 0, full: false, undoId: `cf-${CLIENT}-1` });
    expect(beforeUndo.gift).toEqual({
      id: `cf-${CLIENT}-1`, cardNumber: 1, pickup: { date: '2026-12-19', time: '12:00', card: 'Con cariño del taller' },
    });

    const undone = await undoClub117(d, live, { clientId: CLIENT, id: `cf-${CLIENT}-1`, data: withGift });
    expect(undone).toMatchObject({ ok: true });
    const afterUndo = await store.listRecords();
    expect(readEntityRedemptions(afterUndo)[0]?.undoneAt).not.toBeNull();
    const cancelledGift = afterUndo.find((record) => record.entity === 'order')!;
    expect(cancelledGift.fields).toMatchObject({ state: 'cancelado' });
    expect(cancelledGift.fields.cancelledAt).toBeTruthy();
    // The operation still waits in the outbox, but the local canonical view already reflects it.
    expect(await store.listPending()).toHaveLength(2);
    const undoneClub = await loadClub117(d, live, CLIENT, data(eight));
    expect(undoneClub).toMatchObject({ count: 8, full: true, gift: null, undoId: null, canRedeem: true });
    expect(await undoClub117(d, live, { clientId: CLIENT, id: `cf-${CLIENT}-1`, data: data(eight) }))
      .toEqual({ ok: false, reason: 'ya_deshecha' });

    const redo = await redeemClub117(d, live, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) });
    expect(redo).toMatchObject({ ok: true });
    const afterRedo = await store.listRecords();
    expect(readEntityRedemptions(afterRedo)[0]).toMatchObject({
      attempt: 2, giftOrderId: `cf-${CLIENT}-1-r2`, undoneAt: null,
    });
    expect(afterRedo.filter((record) => record.entity === 'order').map((record) => [record.id, record.fields.state]))
      .toEqual(expect.arrayContaining([
        [`cf-${CLIENT}-1-r1`, 'cancelado'],
        [`cf-${CLIENT}-1-r2`, 'confirmado'],
      ]));
    const redoGift = afterRedo.find((record) => record.id === `cf-${CLIENT}-1-r2`)!;
    expect(await loadClub117(d, live, CLIENT, data([...eight, giftOrder117(redoGift)]))).toMatchObject({
      count: 0, full: false, undoId: `cf-${CLIENT}-1`,
    });
  });

  it('propagates the exact operation returned by the engine with another Club operation already queued', async () => {
    const store = new ShopStore();
    const d = deps(store);
    const other = 'cliente-ficticia-2';
    const otherOrders = eight.map((entry, index) => order(`q${index}`, {
      clientId: other, createdAt: `2026-11-${String(index + 2).padStart(2, '0')}T18:00:00Z`,
    }));
    const first = await redeemClub117(d, live, { clientId: other, cardNumber: 1, pickup, data: data(otherOrders) });
    expect(first.ok).toBe(true);
    const second = await redeemClub117(d, live, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) });
    expect(second.ok).toBe(true);
    const pending = await store.listPending();
    expect(pending).toHaveLength(2);
    expect(second.ok && second.opId).toBe(pending[1]?.op.opId);
    expect(pending[1]?.op.redemption?.id).toBe(`cf-${CLIENT}-1`);
    const undo = await undoClub117(d, live, { clientId: CLIENT, id: `cf-${CLIENT}-1`, data: data(eight) });
    expect(undo.ok).toBe(true);
    const afterUndo = await store.listPending();
    expect(undo.ok && undo.opId).toBe(afterUndo.at(-1)?.op.opId);
    expect(afterUndo.at(-1)?.op).toMatchObject({ entity: 'redemption', entityId: `cf-${CLIENT}-1`, kind: 'update' });
  });

  it('opens the absorbed card of two merged cards with the summed stamps and redeems it through the app (M1)', async () => {
    const KEPT = 'cliente-ficticia-1';
    const ABSORBED = 'cliente-ficticia-2';
    const orders = [
      ...Array.from({ length: 4 }, (_, i) => order(`k${i}`, { clientId: KEPT })),
      ...Array.from({ length: 4 }, (_, i) => order(`a${i}`, { clientId: ABSORBED })),
    ];
    let asked = '';
    const mergedTransport: Transport = {
      ...transport,
      clubClientIds: async (clientId) => {
        asked = clientId;
        return { status: 200, body: { clientIds: [KEPT, ABSORBED] } };
      },
    };
    const store = new ShopStore();
    const d = deps(store, mergedTransport);
    const before = await loadClub117(d, live, ABSORBED, data(orders));
    expect(asked).toBe(ABSORBED);
    expect(before.count).toBe(8);
    expect(before.full).toBe(true);
    expect(await redeemClub117(d, live, { clientId: ABSORBED, cardNumber: before.cardNumber, pickup, data: data(orders) })).toMatchObject({ ok: true });
    const pending = await store.listPending();
    expect(pending).toHaveLength(1);
    expect(pending[0]?.op.entityId).toBe(`cf-${KEPT}-1-r1`);
    expect(pending[0]?.op.fields.clientId).toBe(KEPT);
    expect(pending[0]?.op.redemption).toMatchObject({ id: `cf-${KEPT}-1`, fields: { clientId: KEPT } });
    expect(pending[0]?.op.redemption?.fields.historical).toBeUndefined();
    const after = await loadClub117(d, live, ABSORBED, data(orders));
    expect(after.count).toBe(0);
  });

  it('a legacy meta redemption goes up as historical and delivered, with nothing left «Por recoger» (M2)', async () => {
    const store = new ShopStore();
    const legacy = { id: `cf-${CLIENT}-1`, clientId: CLIENT, cardNumber: 1, attempt: 1, giftOrderId: `cf-${CLIENT}-1-r1`, redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'florista-ficticia', undoneAt: null };
    await store.setMeta({ [CLUB_META]: JSON.stringify([legacy]) });
    const club = await loadClub117(deps(store), live, CLIENT, data(eight));
    expect(club.count).toBe(0);
    expect(club.gift).toBeNull();
    expect(club.undoId).toBeNull();
    const [pending] = await store.listPending();
    expect(pending?.op.redemption?.fields).toMatchObject({ historical: true });
    expect(pending?.op.fields).toMatchObject({ gift: true, state: 'entregado', deliveredAt: '2026-12-14T18:00:00Z', itemsCents: 0, shippingCents: 0, totalCents: 0 });
  });

  it('a refused legacy meta is preserved, keeps counting locally and shows the notice once (M2)', async () => {
    const store = new ShopStore();
    const legacy = { id: `cf-${CLIENT}-1`, clientId: CLIENT, cardNumber: 1, attempt: 1, giftOrderId: `cf-${CLIENT}-1-r1`, redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'florista-ficticia', undoneAt: null };
    const raw = JSON.stringify([legacy]);
    await store.setMeta({ [CLUB_META]: raw });
    await loadClub117(deps(store), live, CLIENT, data(eight));
    const [entry] = await store.listPending();
    await store.applyPushResults({
      removeOpIds: [], conflicts: [], failed: [{ localSeq: entry!.localSeq, op: entry!.op, reason: 'jardin_incompleto', record: null }],
      records: [
        { entity: 'order', id: `cf-${CLIENT}-1-r1`, revision: 0, lastOpId: null, updatedBy: null, seq: 0, deleted: true, fields: {} },
        { entity: 'redemption', id: `cf-${CLIENT}-1`, revision: 0, lastOpId: null, updatedBy: null, seq: 0, deleted: true, fields: {} },
      ],
    });
    const withNotice = await loadClub117(deps(store), live, CLIENT, data(eight));
    expect(withNotice.notice).toBe(CLUB_META_NOTICE_TEXT);
    expect(withNotice.count).toBe(0);
    expect(await store.getMeta(CLUB_META)).toBe(raw);
    const later = await loadClub117(deps(store), live, CLIENT, data(eight));
    expect(later.notice).toBeNull();
    expect(later.count).toBe(0);
    expect(await store.getMeta(CLUB_META)).toBe(raw);
  });

  it('one failed legacy upload keeps the source and the other pending entry, and retries next load (M2)', async () => {
    const store = new ShopStore();
    const d = deps(store);
    const first = { id: `cf-${CLIENT}-1`, clientId: CLIENT, cardNumber: 1, attempt: 1, giftOrderId: `cf-${CLIENT}-1-r1`, redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'florista-ficticia', undoneAt: null };
    const second = { ...first, id: `cf-${CLIENT}-2`, cardNumber: 2, giftOrderId: `cf-${CLIENT}-2-r1` };
    const raw = JSON.stringify([first, second]);
    await store.setMeta({ [CLUB_META]: raw });
    const create = vi.spyOn(d.engine, 'createRedemptionGift').mockRejectedValueOnce(new Error('No se pudo'));
    expect((await loadClubRedemptions(d)).map((redemption) => redemption.id).sort()).toEqual([first.id, second.id]);
    expect(await store.getMeta(CLUB_META)).toBe(raw);
    expect((await store.listPending()).map(({ op }) => op.redemption?.id)).toEqual([second.id]);
    expect(create).toHaveBeenCalledTimes(2);
    expect(create.mock.calls.map(([, , redemption]) => redemption.id)).toEqual([first.id, second.id]);
    expect(create.mock.calls.map(([giftId]) => giftId)).toEqual([first.giftOrderId, second.giftOrderId]);
    create.mockRestore();
    const retry = vi.spyOn(d.engine, 'createRedemptionGift');
    await loadClubRedemptions(d);
    expect(retry.mock.calls.map(([, , redemption]) => redemption.id)).toEqual([first.id]);
    const retried = await store.listPending();
    expect(retried).toHaveLength(2);
    expect(retried.map(({ op }) => op.redemption?.id).sort()).toEqual([first.id, second.id]);
    expect(await store.getMeta(CLUB_META)).toBe(raw);
  });

  it('confirms a canonical redemption adopted by ACK and clears the legacy source without duplicates (M2)', async () => {
    const store = new ShopStore();
    const d = deps(store);
    const absorbed = 'cliente-ficticia-2';
    const legacy = { id: `cf-${absorbed}-1`, clientId: absorbed, cardNumber: 1, attempt: 1, giftOrderId: `cf-${absorbed}-1-r1`, redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'florista-ficticia', undoneAt: null };
    const raw = JSON.stringify([legacy]);
    await store.setMeta({
      [CLUB_META]: raw,
      [`clubFloreceGroup:${absorbed}`]: JSON.stringify([absorbed, CLIENT]),
    });
    expect(await loadClubRedemptions(d)).toHaveLength(1);
    expect(await store.getMeta(CLUB_META)).toBe(raw);
    const [entry] = await store.listPending();
    const fields = entry!.op.redemption!.fields;
    const canonicalId = `cf-${CLIENT}-1`;
    const canonicalGift = `${canonicalId}-r1`;
    await store.applyPushResults({
      removeOpIds: [entry!.op.opId], conflicts: [], failed: [],
      records: [
        { entity: 'redemption', id: legacy.id, revision: 0, lastOpId: null, updatedBy: null, seq: 0, deleted: true, fields: {} },
        { entity: 'order', id: legacy.giftOrderId, revision: 0, lastOpId: null, updatedBy: null, seq: 0, deleted: true, fields: {} },
        { entity: 'order', id: canonicalGift, revision: 1, lastOpId: entry!.op.opId, updatedBy: 'D1', seq: 7, deleted: false, fields: { ...entry!.op.fields, clientId: CLIENT } },
        {
          entity: 'redemption', id: canonicalId, revision: 1, lastOpId: entry!.op.opId, updatedBy: 'D1', seq: 8, deleted: false,
          fields: { ...fields, clientId: CLIENT, giftOrderId: canonicalGift },
        },
      ],
    });
    expect((await loadClubRedemptions(d)).map((redemption) => redemption.id)).toEqual([canonicalId]);
    expect(await store.getMeta(CLUB_META)).toBeNull();
  });

  it('says each refusal in plain words', () => {
    expect(clubProblem117('dia')).toBe('Elige un día disponible con dos días de anticipación.');
    expect(clubProblem117('jardin_incompleto')).toBe('Revisa el jardín. No hay ocho sellos disponibles.');
    expect(clubProblem117('ya_canjeada')).toBe('Esta tarjeta ya se canjeó.');
    expect(clubProblem117('regalo_entregado')).toBe('El regalo ya se entregó; no se deshace.');
    expect(clubProblem117('otra')).toBe('No se guardó el canje. Vuelve a intentar.');
    expect(clubProblem117('id_in_use')).toBe(CLUB_EMPTY_117);
  });
});

describe('club117: ACK state tied to the concrete opId', () => {
  const redemption = {
    createdBy: 'florista-ficticia', createdAt: '2026-12-17T18:00:00Z', clientId: CLIENT, cardNumber: 1, attempt: 1,
    giftOrderId: `cf-${CLIENT}-1-r1`, redeemedAt: '2026-12-17T18:00:00Z', redeemedBy: 'florista-ficticia', undoneAt: null,
  };
  const track = (over: Partial<ClubTrack117> = {}): ClubTrack117 => ({
    opId: 'op-1', action: 'redeem', clientId: CLIENT, cardNumber: 1, clientIds: [CLIENT], ...over,
  });
  const operation = (opId: string, action: 'redeem' | 'undo' = 'redeem') => ({
    opId, deviceId: 'dev-test', entity: action === 'redeem' ? 'order' as const : 'redemption' as const,
    entityId: action === 'redeem' ? `cf-${CLIENT}-1-r1` : `cf-${CLIENT}-1`,
    kind: action === 'redeem' ? 'create' as const : 'update' as const, fields: {}, protocolVersion: 1,
    ...(action === 'redeem' ? { redemption: { id: `cf-${CLIENT}-1`, kind: 'create' as const, fields: {} } } : {}),
  });
  const pending = (opId: string, action: 'redeem' | 'undo' = 'redeem'): PendingOp => ({ localSeq: 1, op: operation(opId, action) as unknown as PendingOp['op'] });
  const record = (over: Omit<Partial<LocalRecord>, 'fields'> = {}, fields: Fields = {}): LocalRecord => ({
    entity: 'redemption', id: `cf-${CLIENT}-1`, revision: 1, lastOpId: 'op-1', updatedBy: 'D1', seq: 7, deleted: false,
    fields: { ...redemption, ...fields }, ...over,
  });

  it('pending while the outbox keeps the opId; acknowledged only with the canonical record of that opId', () => {
    const ackPending = pending('op-1');
    expect(clubAck117([], [ackPending], [], [], track())).toEqual({ status: 'pending', opId: 'op-1' });
    expect(clubAck117([record()], [], [], [], track())).toEqual({ status: 'acknowledged', opId: 'op-1' });
    // A canonical redemption from another op does not confirm this opId: it is the late id_in_use reconciliation.
    expect(clubAck117([record({ lastOpId: 'otra-op' })], [], [], [], track())).toEqual({ status: 'reconciled', opId: 'op-1' });
    expect(clubAck117([], [], [], [], track())).toEqual({ status: 'rejected', opId: 'op-1', reason: 'gone' });
  });

  it('rejections and conflicts win over pending and never look saved; a local phone treats its write as truth', () => {
    const op = pending('op-1');
    const failed: FailedOp = { localSeq: 1, op: op.op, reason: 'jardin_incompleto', record: null };
    expect(clubAck117([record()], [op], [failed], [], track())).toEqual({ status: 'rejected', opId: 'op-1', reason: 'jardin_incompleto' });
    const conflict: Conflict = { opId: 'op-1', op: op.op, current: null };
    expect(clubAck117([record()], [op], [], [conflict], track())).toEqual({ status: 'conflict', opId: 'op-1' });
    expect(clubAck117([], [op], [], [], track({ local: true }))).toEqual({ status: 'acknowledged', opId: 'op-1' });
  });

  it('undo only confirms with the undone canonical record of its opId or reports late reconciliation', () => {
    const undo = track({ opId: 'op-u', action: 'undo', redemptionId: `cf-${CLIENT}-1` });
    const undone = record({ lastOpId: 'op-u' }, { undoneAt: '2026-12-17T18:05:00Z' });
    expect(clubAck117([undone], [], [], [], undo)).toEqual({ status: 'acknowledged', opId: 'op-u' });
    expect(clubAck117([undone], [pending('op-u', 'undo')], [], [], undo)).toEqual({ status: 'pending', opId: 'op-u' });
    expect(clubAck117([record({ lastOpId: 'otra-op' }, { undoneAt: '2026-12-17T18:05:00Z' })], [], [], [], undo))
      .toEqual({ status: 'reconciled', opId: 'op-u' });
    expect(clubAck117([record()], [], [], [], undo)).toEqual({ status: 'rejected', opId: 'op-u', reason: 'gone' });
  });

  it('reads the real store after redeem and follows opId through ACK and late adoption', async () => {
    const store = new ShopStore();
    const d = deps(store);
    const result = await redeemClub117(d, live, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const nextTrack: ClubTrack117 = { opId: result.opId, action: 'redeem', clientId: CLIENT, cardNumber: 1, clientIds: [CLIENT] };
    expect(await readClubAck117(store, live, nextTrack)).toEqual({ status: 'pending', opId: result.opId });
    await store.applyPushResults({
      removeOpIds: [result.opId], conflicts: [], failed: [],
      records: [record({ lastOpId: result.opId })],
    });
    expect(await readClubAck117(store, live, nextTrack)).toEqual({ status: 'acknowledged', opId: result.opId });
  });

  it('confirms from an exact durable receipt of the opId and does not call an old ACK gone after another session changes the state', async () => {
    const op = pending('op-1');
    expect(clubAck117([], [op], [], [], track(), { 'op-1': 'applied' })).toEqual({ status: 'acknowledged', opId: 'op-1' });
    expect(clubAck117([], [op], [], [], track(), { 'op-1': 'duplicate' })).toEqual({ status: 'acknowledged', opId: 'op-1' });
    expect(clubAck117([], [op], [], [], track(), { 'otra-op': 'applied' })).toEqual({ status: 'pending', opId: 'op-1' });
    const undo = track({ opId: 'op-u', action: 'undo', redemptionId: `cf-${CLIENT}-1` });
    expect(clubAck117([record()], [], [], [], undo, { 'op-u': 'duplicate' })).toEqual({ status: 'acknowledged', opId: 'op-u' });

    const failed: FailedOp = { localSeq: 1, op: op.op, reason: 'jardin_incompleto', record: null };
    expect(clubAck117([], [op], [failed], [], track(), { 'op-1': 'applied' }))
      .toEqual({ status: 'rejected', opId: 'op-1', reason: 'jardin_incompleto' });
    const conflict: Conflict = { opId: 'op-1', op: op.op, current: null };
    expect(clubAck117([], [op], [], [conflict], track(), { 'op-1': 'applied' })).toEqual({ status: 'conflict', opId: 'op-1' });

    const store = new ShopStore();
    const d = deps(store);
    const result = await redeemClub117(d, live, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) });
    if (!result.ok) throw new Error('redeem expected');
    const nextTrack: ClubTrack117 = { opId: result.opId, action: 'redeem', clientId: CLIENT, cardNumber: 1, clientIds: [CLIENT] };
    expect(await readClubAck117(store, live, nextTrack)).toEqual({ status: 'pending', opId: result.opId });
    await store.setMeta({ [CLUB_ACK_META_117]: JSON.stringify({ [result.opId]: 'applied' }) });
    await store.applyPullPage([record({ lastOpId: 'op-otra-sesion' }, { undoneAt: '2026-12-17T18:05:00Z' })], { cursor: '9' });
    await store.applyPushResults({ removeOpIds: [result.opId], conflicts: [], failed: [], records: [] });
    expect(await readClubAck117(store, live, nextTrack)).toEqual({ status: 'acknowledged', opId: result.opId });
  });

  it('reads only exact applied or duplicate receipts and ignores malformed or unrelated meta', () => {
    expect(CLUB_ACK_META_117).toBe('club-ack-117');
    expect(readClubReceipts117(JSON.stringify({
      'op-1': 'applied', 'op-2': 'duplicate', 'op-3': 'conflict', bad: { clientId: CLIENT }, empty: '',
    }))).toEqual({ 'op-1': 'applied', 'op-2': 'duplicate' });
    expect(readClubReceipts117('{')).toEqual({});
    expect(readClubReceipts117('["op-1"]')).toEqual({});
    expect(readClubReceipts117(null)).toEqual({});
  });

  it('shows honest pending and rejection texts, and the empty-garden text for late id_in_use reconciliation', () => {
    expect(clubPendingNotice117('redeem')).toBe('Canje pendiente · Nuevo jardín');
    expect(clubPendingNotice117('redeem', false)).toContain('Sin conexión');
    expect(clubPendingNotice117('undo')).toBe('Canje pendiente de deshacer · Jardín actualizado');
    expect(clubSettlementNotice117('redeem', { status: 'acknowledged', opId: 'op-1' }))
      .toEqual({ text: 'Canje guardado · Nuevo jardín', tone: 'info' });
    expect(clubSettlementNotice117('undo', { status: 'acknowledged', opId: 'op-1' }))
      .toEqual({ text: 'Canje deshecho · Jardín actualizado', tone: 'info' });
    expect(clubSettlementNotice117('redeem', { status: 'reconciled', opId: 'op-1' }))
      .toEqual({ text: CLUB_EMPTY_117, tone: 'error' });
    expect(clubSettlementNotice117('redeem', { status: 'rejected', opId: 'op-1', reason: 'jardin_incompleto' }))
      .toEqual({ text: 'Revisa el jardín. No hay ocho sellos disponibles.', tone: 'error' });
    expect(clubSettlementNotice117('undo', { status: 'stale', opId: 'op-1' }))
      .toEqual({ text: 'La sesión cambió. Vuelve a abrir la ficha.', tone: 'error' });
  });
});
