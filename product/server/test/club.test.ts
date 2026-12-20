import { env } from 'cloudflare:test';
import { afterEach, describe, expect, it } from 'vitest';
import { giftOrderIdFor, redemptionId, resolveRedemptionRace, type ClubRedemption } from '../../shared/src/domain/club-florece';
import { CLUB_FLORECE_WINDOW, checkRedemptionCreate, checkRedemptionUndo } from '../../shared/src/domain/club-redemption117';
import { defaultDates547, encodeDates547 } from '../../shared/src/domain/dates117';
import type { Fields } from '../../shared/src/protocol/types';
import { readClientGroup, readClubGroup, readGiftCalendar } from '../src/club';

// #566 tasks 2.3 and 2.4, read side: the Worker recounts the stamps with what D1 stores, never with the phone's
// count. Rows are put directly, as retention.test.ts does, and removed after each test. Fictitious data only.
const UID = 'uid-ficticio-club';
const NOW = Date.parse('2026-12-14T18:00:00.000Z');
const TODAY = '2026-12-14';

async function put(entity: string, id: string, fields: Fields, options: { revision?: number; deleted?: boolean } = {}): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, 'create', 'prueba', ?)").bind(entity, id, new Date(NOW).toISOString()),
    env.DB.prepare(
      'INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES (?, ?, ?, NULL, \'D0\', last_insert_rowid(), last_insert_rowid(), ?, ?)',
    ).bind(entity, id, options.revision ?? 1, options.deleted ? new Date(NOW).toISOString() : null, JSON.stringify(fields)),
  ]);
}

/** What `accept_merge` stores (sync.ts): the alias row and the absorbed card emptied and deleted. */
async function merge(absorbed: string, kept: string): Promise<void> {
  await env.DB.batch([
    env.DB.prepare('INSERT INTO client_alias (alias_id, target_id) VALUES (?, ?)').bind(absorbed, kept),
    env.DB.prepare("UPDATE records SET deleted_at = ?, fields = '{}', revision = revision + 1 WHERE entity = 'client' AND id = ?")
      .bind(new Date(NOW).toISOString(), absorbed),
  ]);
}

afterEach(async () => {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM client_alias WHERE alias_id LIKE 'club-%' OR target_id LIKE 'club-%'"),
    env.DB.prepare("DELETE FROM records WHERE id LIKE 'club-%' OR id LIKE 'cf-club-%'"),
    env.DB.prepare("DELETE FROM change_log WHERE actor = 'prueba' AND (entity_id LIKE 'club-%' OR entity_id LIKE 'cf-club-%')"),
  ]);
});

const orderFields = (clientId: string, patch: Fields = {}): Fields => ({
  clientId, state: 'entregado', itemsCents: 60_000, totalCents: 60_000, createdAt: '2026-06-10T18:00:00.000Z', ...patch,
});

/** `count` delivered and fully paid orders for the client cards given in turn. */
async function paidOrders(count: number, clients: string[], from = 1): Promise<void> {
  for (let n = from; n < from + count; n += 1) {
    const id = `club-ord-${n}`;
    await put('order', id, orderFields(clients[n % clients.length]!));
    await put('payment', `club-pay-${n}`, { orderId: id, amountCents: 60_000 });
  }
}

function redemption(clientId: string, card = 1, attempt = 1): ClubRedemption {
  const id = redemptionId(clientId, card);
  return { id, clientId, cardNumber: card, attempt, giftOrderId: giftOrderIdFor(id, attempt), redeemedAt: '2026-12-14T18:00:00.000Z', redeemedBy: UID, undoneAt: null };
}

const gift = (r: ClubRedemption) => ({
  id: r.giftOrderId, clientId: r.clientId, origin: 'propio', modality: 'recoleccion',
  itemsCents: 0, shippingCents: 0, totalCents: 0, state: 'confirmado', deliveryDate: '2026-12-16',
});

async function check(clientId: string, r: ClubRedemption, by = UID) {
  const group = await readClubGroup(env.DB, clientId);
  const { today, calendar } = await readGiftCalendar(env.DB, NOW);
  return checkRedemptionCreate({ group, redemption: r, gift: gift(r), by, today, now: new Date(NOW).toISOString(), window: CLUB_FLORECE_WINDOW, calendar });
}

describe('readClientGroup', () => {
  it('follows the client_alias rows of accept_merge both ways (M3)', async () => {
    await put('client', 'club-a', { name: 'Clienta ficticia A' });
    await put('client', 'club-b', { name: 'Clienta ficticia B' });
    await put('client', 'club-c', { name: 'Clienta ficticia C' });
    await put('client', 'club-z', { name: 'Otra clienta ficticia' });
    await merge('club-b', 'club-a');
    await merge('club-c', 'club-b');
    expect(await readClientGroup(env.DB, 'club-c')).toEqual(['club-a', 'club-b', 'club-c']);
    expect(await readClientGroup(env.DB, 'club-a')).toEqual(['club-a', 'club-b', 'club-c']);
    expect(await readClientGroup(env.DB, 'club-z')).toEqual(['club-z']);
  });

  it('ignores mergedInto, which only the server could write and nothing writes', async () => {
    await put('client', 'club-a', { name: 'Clienta ficticia A' });
    await put('client', 'club-b', { name: 'Clienta ficticia B', mergedInto: 'club-a' });
    expect(await readClientGroup(env.DB, 'club-b')).toEqual(['club-b']);
  });

  it('two merged cards add up their stamps (M3)', async () => {
    await put('client', 'club-a', { name: 'Clienta ficticia A' });
    await put('client', 'club-b', { name: 'Clienta ficticia B' });
    await paidOrders(8, ['club-a', 'club-b']);
    expect((await readClubGroup(env.DB, 'club-a')).orders).toHaveLength(4);
    expect(await check('club-a', redemption('club-a'))).toEqual({ ok: false, reason: 'jardin_incompleto' });
    await merge('club-b', 'club-a');
    const group = await readClubGroup(env.DB, 'club-a');
    expect(group.clientIds).toEqual(['club-a', 'club-b']);
    expect(group.orders).toHaveLength(8);
    expect(await check('club-a', redemption('club-a'))).toMatchObject({ ok: true, kind: 'crear', card: { earned: 8 } });
  });
});

describe('the server validates the stamps with its own data', () => {
  it('accepts a full garden spread over merged cards from either card and normalizes the absorbed titular (M1)', async () => {
    await put('client', 'club-a', { name: 'Clienta ficticia A' });
    await put('client', 'club-b', { name: 'Clienta ficticia B' });
    await merge('club-b', 'club-a');
    await paidOrders(8, ['club-a', 'club-b']);
    expect(await check('club-b', redemption('club-a'))).toMatchObject({ ok: true, kind: 'crear', card: { earned: 8 } });
    expect(await check('club-b', redemption('club-b'))).toMatchObject({ ok: true, kind: 'crear', card: { earned: 8 } });
    expect(await check('club-b', redemption('otra'))).toEqual({ ok: false, reason: 'bad_fields:id:titular' });
  });

  it('never counts an order twice: an order edited many times is one stamp', async () => {
    await put('client', 'club-a', { name: 'Clienta ficticia A' });
    await paidOrders(7, ['club-a']);
    await put('order', 'club-ord-editado', orderFields('club-a'), { revision: 9 });
    await put('payment', 'club-pay-editado-1', { orderId: 'club-ord-editado', amountCents: 30_000 });
    await put('payment', 'club-pay-editado-2', { orderId: 'club-ord-editado', amountCents: 30_000 });
    const group = await readClubGroup(env.DB, 'club-a');
    expect(group.orders.filter(({ id }) => id === 'club-ord-editado')).toHaveLength(1);
    expect(await check('club-a', redemption('club-a'))).toMatchObject({ ok: true, card: { earned: 8 } });
  });

  it('a corrected payment date replaces its original instead of paying twice', async () => {
    await put('client', 'club-a', { name: 'Clienta ficticia A' });
    await paidOrders(7, ['club-a']);
    await put('order', 'club-ord-corregido', orderFields('club-a'));
    await put('payment', 'club-pay-original', { orderId: 'club-ord-corregido', amountCents: 30_000 });
    await put('payment', 'club-pay-corregido', { orderId: 'club-ord-corregido', amountCents: 30_000, replaces: 'club-pay-original' });
    const group = await readClubGroup(env.DB, 'club-a');
    expect(group.payments.find(({ id }) => id === 'club-pay-corregido')).toMatchObject({ replaces: 'club-pay-original' });
    expect(await check('club-a', redemption('club-a'))).toEqual({ ok: false, reason: 'jardin_incompleto' });
  });

  it('a gift order, a deleted order, a reversed or deleted payment earn nothing', async () => {
    await put('client', 'club-a', { name: 'Clienta ficticia A' });
    await paidOrders(4, ['club-a']);
    const earlierGift = giftOrderIdFor(redemptionId('club-a', 9), 1);
    await put('order', earlierGift, orderFields('club-a', { totalCents: 0 }));
    await put('order', 'club-ord-borrado', orderFields('club-a'), { deleted: true });
    await put('payment', 'club-pay-borrado-pedido', { orderId: 'club-ord-borrado', amountCents: 60_000 });
    await put('order', 'club-ord-revertido', orderFields('club-a'));
    await put('payment', 'club-pay-rev-1', { orderId: 'club-ord-revertido', amountCents: 60_000 });
    await put('payment', 'club-pay-rev-2', { orderId: 'club-ord-revertido', amountCents: -60_000, reverses: 'club-pay-rev-1' });
    await put('order', 'club-ord-pago-borrado', orderFields('club-a'));
    await put('payment', 'club-pay-borrado', { orderId: 'club-ord-pago-borrado', amountCents: 60_000 }, { deleted: true });
    const result = await check('club-a', redemption('club-a'));
    expect(result).toEqual({ ok: false, reason: 'jardin_incompleto' });
    await put('payment', 'club-pay-borrado-otra-vez', { orderId: 'club-ord-pago-borrado', amountCents: 60_000 });
    await paidOrders(3, ['club-a'], 10);
    expect(await check('club-a', redemption('club-a'))).toMatchObject({ ok: true, card: { earned: 8 } });
  });

  it('two sessions redeem the same card: the stored one wins and the second adopts it', async () => {
    await put('client', 'club-a', { name: 'Clienta ficticia A' });
    await paidOrders(8, ['club-a']);
    const first = redemption('club-a');
    expect(await check('club-a', first)).toMatchObject({ ok: true });
    const { id, ...stored } = first;
    await put('redemption', id, { ...stored, createdBy: UID, createdAt: first.redeemedAt }, { revision: 1 });
    const second = await check('club-a', { ...redemption('club-a'), redeemedBy: 'uid-ficticio-club-b' }, 'uid-ficticio-club-b');
    expect(second).toMatchObject({ ok: false, reason: 'id_in_use', existing: { id, revision: 1, undoneAt: null } });
    if (second.ok || !second.existing) throw new Error('id_in_use expected');
    expect(resolveRedemptionRace(redemption('club-a'), second.existing).extraGiftOrderId).toBeNull();
    // A repeated create of the same card is the same answer: idempotent per card and gift order.
    expect(await check('club-a', first)).toMatchObject({ ok: false, reason: 'id_in_use' });
  });

  it('undo reads the stored gift: refused once delivered', async () => {
    await put('client', 'club-a', { name: 'Clienta ficticia A' });
    await paidOrders(8, ['club-a']);
    const first = redemption('club-a');
    const { id, ...fields } = first;
    await put('redemption', id, fields, { revision: 2 });
    await put('order', first.giftOrderId, orderFields('club-a', { itemsCents: 0, totalCents: 0 }), { revision: 3 });
    const group = await readClubGroup(env.DB, 'club-a');
    expect(group.redemptions).toEqual([{ ...first, revision: 2 }]);
    const undone = { ...first, undoneAt: '2026-12-14T19:00:00.000Z' };
    expect(checkRedemptionUndo({
      group, redemption: undone, baseRevision: 2,
      gift: { id: first.giftOrderId, state: 'entregado', revision: 3 },
      cancel: { orderId: first.giftOrderId, state: 'cancelado', baseRevision: 3 },
    })).toMatchObject({ ok: false, reason: 'regalo_entregado' });
  });
});

describe('readGiftCalendar', () => {
  it('takes today from the server clock in the shop zone and the rest days from the setting', async () => {
    const { today, calendar } = await readGiftCalendar(env.DB, NOW);
    expect(today).toBe(TODAY);
    expect(calendar.restWeekdays).toContain(0);
    expect(calendar.highDemand.some(({ name }) => name === 'San Valentín')).toBe(true);
    const late = await readGiftCalendar(env.DB, Date.parse('2026-12-15T05:30:00.000Z'));
    expect(late.today).toBe(TODAY);
  });

  it('reads the high seasons of #547 from the stored setting', async () => {
    const row = await env.DB.prepare("SELECT fields FROM records WHERE entity = 'setting' AND id = 'global'").first<{ fields: string }>();
    const original = row!.fields;
    const raw = encodeDates547({ ...defaultDates547(), peaks: [{ id: 'temporada-ficticia', name: 'Temporada ficticia', from: '2026-12-16', to: '2026-12-18' }] });
    try {
      await env.DB.prepare("UPDATE records SET fields = json_set(fields, '$.dates117', ?) WHERE entity = 'setting' AND id = 'global'").bind(raw).run();
      const { today, calendar } = await readGiftCalendar(env.DB, NOW);
      expect(calendar.source).toBe('547');
      await put('client', 'club-a', { name: 'Clienta ficticia A' });
      await paidOrders(8, ['club-a']);
      const group = await readClubGroup(env.DB, 'club-a');
      const r = redemption('club-a');
      const base = { group, redemption: r, by: UID, today, now: new Date(NOW).toISOString(), window: CLUB_FLORECE_WINDOW, calendar };
      expect(checkRedemptionCreate({ ...base, gift: gift(r) })).toEqual({ ok: false, reason: 'bad_pickup_date', pickup: 'alta_demanda' });
      expect(checkRedemptionCreate({ ...base, gift: { ...gift(r), deliveryDate: '2026-12-18' } })).toEqual({ ok: false, reason: 'bad_pickup_date', pickup: 'alta_demanda' });
      // Navidad is an annual date that is on, with no high season: the week before it blocks nothing (v1.17).
      expect(checkRedemptionCreate({ ...base, gift: { ...gift(r), deliveryDate: '2026-12-21' } })).toMatchObject({ ok: true, kind: 'crear' });
    } finally {
      await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'setting' AND id = 'global'").bind(original).run();
    }
  });
});
