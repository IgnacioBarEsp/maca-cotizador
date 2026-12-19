// Club Florece web v1.17 (#566): the garden of the web profile, «Elige la entrega» and the redemption kept in meta.
// Fictitious data only.
import { describe, expect, it } from 'vitest';
import { defaultDates547, encodeDates547 } from '../../../shared/src/domain/dates117';
import { SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import type { EntityName, Fields } from '../../../shared/src/protocol/types';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import {
  club117, clubNote117, clubProblem117, giftDayNote117, loadClub117, redeemClub117, undoClub117,
  type ClubData117, type ClubOrder117, type GiftPickup117,
} from './club117';
import { CLUB_META, CLUB_META_NOTICE_TEXT, CLUB_WINDOW, clubView, readEntityRedemptions } from './clubFlorece';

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
function deps(store: MemoryRecordStore, use: Transport = transport) {
  let tick = 0;
  const engine = new SyncEngine(store, use, { deviceId: 'dev-test', deviceCode: 'L0' }, () => `op-${++nextOp}`);
  return { store, engine, author: 'florista-ficticia', now: () => `2026-12-17T18:00:0${tick++}Z` };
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
    expect(result).toEqual({ ok: true });
    const records = await store.listRecords();
    const stored = readEntityRedemptions(records);
    expect(stored).toHaveLength(1);
    const gift = records.find((record) => record.entity === 'order')!;
    expect(gift.fields).toMatchObject({ gift: true, deliveryDate: '2026-12-19', deliveryTime: '12:00', cardMessage: 'Con cariño del taller', totalCents: 0 });
    const pending = await store.listPending();
    expect(pending).toHaveLength(1);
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

  it('undo returns the 8 stamps and cancels the gift; with writes waiting to be sent it is not offered and is refused', async () => {
    const store = new ShopStore();
    await redeemClub117(deps(store), live, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) });
    const pending = await loadClub117(deps(store), live, CLIENT, data(eight, { synced: false }));
    expect(pending.undoId).toBeNull();
    expect(await undoClub117(deps(store), live, { clientId: CLIENT, id: `cf-${CLIENT}-1`, data: data(eight, { synced: false }) }))
      .toEqual({ ok: false, reason: 'regalo_desconocido' });
    expect(await undoClub117(deps(store), live, { clientId: CLIENT, id: `cf-${CLIENT}-1`, data: data(eight) })).toEqual({ ok: true });
    const records = await store.listRecords();
    expect(records.find((record) => record.entity === 'order')?.fields.state).toBe('cancelado');
    expect(readEntityRedemptions(records)[0]?.undoneAt).not.toBeNull();
    const club = await loadClub117(deps(store), live, CLIENT, data(eight));
    expect(club.count).toBe(8);
    expect(club.gift).toBeNull();
    expect(club.canRedeem).toBe(true);
    expect(await undoClub117(deps(store), live, { clientId: CLIENT, id: `cf-${CLIENT}-1`, data: data(eight) })).toEqual({ ok: false, reason: 'ya_deshecha' });
    const redo = await redeemClub117(deps(store), live, { clientId: CLIENT, cardNumber: 1, pickup, data: data(eight) });
    expect(redo).toEqual({ ok: true });
    expect(readEntityRedemptions(await store.listRecords())[0]!.attempt).toBe(2);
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
    expect(await redeemClub117(d, live, { clientId: ABSORBED, cardNumber: before.cardNumber, pickup, data: data(orders) })).toEqual({ ok: true });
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

  it('a refused legacy meta is erased and shows the notice once (M2)', async () => {
    const store = new ShopStore();
    const legacy = { id: `cf-${CLIENT}-1`, clientId: CLIENT, cardNumber: 1, attempt: 1, giftOrderId: `cf-${CLIENT}-1-r1`, redeemedAt: '2026-12-14T18:00:00Z', redeemedBy: 'florista-ficticia', undoneAt: null };
    await store.setMeta({ [CLUB_META]: JSON.stringify([legacy]) });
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
    expect(withNotice.count).toBe(8);
    expect(await store.getMeta(CLUB_META)).toBeNull();
    const later = await loadClub117(deps(store), live, CLIENT, data(eight));
    expect(later.notice).toBeNull();
  });

  it('says each refusal in plain words', () => {
    expect(clubProblem117('dia')).toBe('Elige un día disponible con dos días de anticipación.');
    expect(clubProblem117('jardin_incompleto')).toBe('Revisa el jardín. No hay ocho sellos disponibles.');
    expect(clubProblem117('ya_canjeada')).toBe('Esta tarjeta ya se canjeó.');
    expect(clubProblem117('regalo_entregado')).toBe('El regalo ya se entregó; no se deshace.');
    expect(clubProblem117('otra')).toBe('No se guardó el canje. Vuelve a intentar.');
  });
});
