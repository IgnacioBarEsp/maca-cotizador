import { describe, expect, it, vi } from 'vitest';
import { createReminderController, planReminders, reminderDestination, REMINDER_LIMIT, type ReminderPlatform } from './notifications';

const now = new Date('2026-11-29T14:00:00Z');
const first = { id: 'pedido-ficticio-A', deliveryDate: '2026-11-29', shiftId: 'SENTINELA_PRIVADO', state: 'confirmado', practice: false,
  description: 'RAMO_PRIVADO', clientId: 'CLIENTE_PRIVADO', fields: { address: 'DOMICILIO_PRIVADO' },
} as const;
const shifts = [{ id: first.shiftId, start: '11:30', label: 'ETIQUETA_PRIVADA' }];

describe('local order reminders', () => {
  it('computes only today and tomorrow with bounded generic payloads, including identifiers', () => {
    const plan = planReminders([first, first, { ...first, deliveryDate: '2026-11-30' },
      { ...first, state: 'cancelado' }, { ...first, state: 'entregado' }, { ...first, practice: true },
      { ...first, deliveryDate: '2026-12-01' }], shifts, now);
    expect(plan.map(({ content }) => content.data)).toEqual([
      { count: 2, shift: 1, orderIds: [first.id, first.id] }, { count: 1, shift: 1, orderIds: [first.id] },
    ]);
    expect(plan[0]?.at).toBe(Date.parse('2026-11-29T17:00:00Z'));
    expect(JSON.stringify(plan)).not.toMatch(/PRIVAD/);
    const manyShifts = Array.from({ length: 100 }, (_, index) => ({ id: String(index), start: '12:00' }));
    expect(planReminders(manyShifts.map(({ id }) => ({ ...first, shiftId: id })), manyShifts, now)).toHaveLength(REMINDER_LIMIT);
  });

  it('reuses schedules after restart, recomputes counts, and clears them on revocation or sign-out', async () => {
    const saved = new Map<string, readonly string[]>([['unrelated', []]]);
    let permission = true;
    const platform: ReminderPlatform = {
      supported: true,
      permission: vi.fn(async () => permission),
      scheduled: async () => [...saved].map(([id, orderIds]) => ({ id, orderIds })),
      clear: vi.fn(async (ids) => { for (const id of ids) saved.delete(id); }),
      clearDelivered: vi.fn(async () => {}),
      schedule: vi.fn(async ({ id, content }) => { saved.set(id, content.data.orderIds); }),
    };
    const plan = planReminders([first], shifts, now);
    const update = createReminderController(platform);
    expect(await update(true, plan, true)).toBe('ready');
    expect(platform.permission).toHaveBeenCalledWith(true);
    expect(await createReminderController(platform)(true, plan)).toBe('ready');
    expect(platform.schedule).toHaveBeenCalledTimes(1);
    const changed = planReminders([first, first], shifts, now);
    await update(true, changed);
    expect(saved.has(plan[0]!.id)).toBe(false);
    expect(saved.has(changed[0]!.id)).toBe(true);
    permission = false;
    expect(await update(true, changed)).toBe('denied');
    expect([...saved.keys()]).toEqual(['unrelated']);
    permission = true;
    await update(true, plan);
    expect(await update(false, [])).toBe('off');
    expect([...saved.keys()]).toEqual(['unrelated']);
    expect(vi.mocked(platform.clearDelivered).mock.calls.filter(([keep]) => keep.length === 0)).toHaveLength(2);
  });

  it('no programa un plan nuevo ni pide permiso cuando la preferencia está apagada', async () => {
    const platform: ReminderPlatform = {
      supported: true, permission: vi.fn(async () => true), scheduled: async () => [],
      clear: vi.fn(async () => {}), clearDelivered: vi.fn(async () => {}), schedule: vi.fn(async () => {}),
    };
    await expect(createReminderController(platform)(false, planReminders([first], shifts, now))).resolves.toBe('off');
    expect(platform.permission).not.toHaveBeenCalled();
    expect(platform.schedule).not.toHaveBeenCalled();
    expect(platform.clearDelivered).toHaveBeenCalledOnce();
  });

  it('opens only the active order named in a single reminder and sends the other cases to the agenda', () => {
    const order = { ...first, id: 'pedido-ficticio', deliveryDate: '2026-11-30' };
    const another = { ...order, id: 'otro-ficticio' };
    const single = planReminders([order], shifts, now)[0]!;
    const multiple = planReminders([order, another], shifts, now)[0]!;
    expect(reminderDestination(single.content.data.orderIds, [order, { ...another, practice: true }])).toBe(order.id);
    expect(reminderDestination(single.content.data.orderIds, [order, another])).toBe(order.id);
    expect(reminderDestination(single.content.data.orderIds, [{ ...order, state: 'entregado' }])).toBeNull();
    expect(reminderDestination(multiple.content.data.orderIds, [order])).toBeNull();
    expect(reminderDestination([], [order])).toBeNull();
  });

  it('reprograma el mismo identificador si B reemplaza a A en el turno sin abrir B desde el aviso viejo', async () => {
    const old = planReminders([first], shifts, now)[0]!;
    const orderB = { ...first, id: 'pedido-ficticio-B' };
    const next = planReminders([orderB], shifts, now)[0]!;
    expect(next.id).toBe(old.id);
    const platform: ReminderPlatform = {
      supported: true, permission: async () => true,
      scheduled: async () => [{ id: old.id, orderIds: old.content.data.orderIds }],
      clear: vi.fn(async () => {}), clearDelivered: vi.fn(async () => {}), schedule: vi.fn(async () => {}),
    };
    await expect(createReminderController(platform)(true, [next])).resolves.toBe('ready');
    expect(platform.clear).toHaveBeenCalledWith([old.id]);
    expect(platform.schedule).toHaveBeenCalledWith(next);
    expect(platform.clearDelivered).toHaveBeenCalledWith([next]);
    expect(reminderDestination(old.content.data.orderIds, [{ ...first, state: 'cancelado' }, orderB])).toBeNull();
  });

  it('un aviso ya entregado conserva A al reordenar los turnos y el nuevo plan cambia el ordinal', () => {
    const secondShift = { id: 'turno-ficticio-B', start: '11:30' };
    const orderB = { ...first, id: 'pedido-ficticio-B', shiftId: secondShift.id };
    const [old] = planReminders([first], [...shifts, secondShift], now);
    const [reordered] = planReminders([first], [secondShift, ...shifts], now);
    expect(reordered?.content.data.shift).toBe(2);
    expect(reminderDestination(old!.content.data.orderIds, [orderB, first])).toBe(first.id);
    const afterAlert = new Date('2026-11-29T17:01:00Z');
    expect(planReminders([first], shifts, afterAlert)).toEqual([]);
    expect(planReminders([first], shifts, afterAlert, true)).toEqual([old]);
  });
});
