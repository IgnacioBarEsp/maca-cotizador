// Club Florece view model (#199, P-28 A3 con cambios). Fictitious data.
import { describe, expect, it } from 'vitest';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import {
  CLUB_META, clubDate, clubMotive, clubView, readClubRedemptions, redeemClubCard, redemptionsFromGiftOrders, undoClubRedemption,
  type ClubInput, type ClubOrderInput,
} from './clubFlorece';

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

  it('8 de 8: gold only here, redeemable, and the notice says it stays on this phone', () => {
    const view = clubView(input(eight));
    expect(view.rings.every((ring) => ring === 'dorado')).toBe(true);
    expect(view.title).toBe('Club Florece · tarjeta 1');
    expect(view.countRest).toBe(" d'tallitos · jardín completo");
    expect(view.rule).toBe('Vigente al 31 de diciembre');
    expect(view.canRedeem).toBe(true);
    expect(view.notice).toBe('El canje se guarda solo en este teléfono');
    expect(view.notice).not.toMatch(/sincroniz|servidor|protege/i);
  });

  it('after the redemption: card 2 at 0 de 8 with «Deshacer» while the gift is known and not delivered', async () => {
    const store = new MemoryRecordStore();
    const written = await redeemClubCard(store, { ...input(eight), cardNumber: 1, now: '2026-12-14T18:00:00Z', by: 'florista' });
    expect(written.ok).toBe(true);
    const stored = readClubRedemptions(await store.getMeta(CLUB_META));
    const view = clubView(input(eight, { stored }));
    expect(view.title).toBe('Club Florece · tarjeta 2');
    expect(view.count).toBe('0 de 8');
    expect(view.undo).toEqual({ id: 'cf-c1-1', line: 'Tarjeta 1 canjeada', label: 'Deshacer canje de la tarjeta 1' });
    // Unknown gift (something waits to be sent): no «Deshacer» (Minor 4).
    expect(clubView(input(eight, { stored, synced: false })).undo).toBeNull();
  });

  it('a second tap meets the first redemption instead of a second gift', async () => {
    const store = new MemoryRecordStore();
    const first = await redeemClubCard(store, { ...input(eight), cardNumber: 1, now: '2026-12-14T18:00:00Z', by: 'florista' });
    const second = await redeemClubCard(store, { ...input(eight), cardNumber: 1, now: '2026-12-14T18:00:01Z', by: 'florista' });
    expect(first.ok).toBe(true);
    expect(second).toEqual({ ok: false, reason: 'ya_canjeada' });
    expect(readClubRedemptions(await store.getMeta(CLUB_META))).toHaveLength(1);
  });

  it('undo gives the 8 flowers back; a redo uses attempt 2', async () => {
    const store = new MemoryRecordStore();
    await redeemClubCard(store, { ...input(eight), cardNumber: 1, now: '2026-12-14T18:00:00Z', by: 'florista' });
    const undone = await undoClubRedemption(store, { ...input(eight), id: 'cf-c1-1', now: '2026-12-14T18:01:00Z' });
    expect(undone.ok).toBe(true);
    const stored = readClubRedemptions(await store.getMeta(CLUB_META));
    expect(clubView(input(eight, { stored })).count).toBe('8 de 8');
    const redo = await redeemClubCard(store, { ...input(eight, { stored }), cardNumber: 1, now: '2026-12-14T18:02:00Z', by: 'florista' });
    expect(redo.ok && redo.stored[0]!.attempt).toBe(2);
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
