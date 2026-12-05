import { describe, expect, it, vi } from 'vitest';
import {
  createSpecialDateReminderController, planSpecialDateReminders, resolveSpecialDateOpenTarget,
  type SpecialDateReminderIdentity, type SpecialDateReminderPlatform,
} from './notifications';

const date = { id: 'navidad', name: 'Navidad', month: 12, day: 25 };
const before = new Date('2026-12-18T14:59:00Z');
const after = new Date('2026-12-18T15:01:00Z');

describe('avisos de fechas especiales', () => {
  it('calcula siete días naturales a las 09:00 de México y conserva el aviso entregado', () => {
    const [original] = planSpecialDateReminders([date], before);
    expect(original).toMatchObject({
      id: 'maca-fechas-navidad-2026-12-25',
      at: Date.parse('2026-12-18T15:00:00Z'),
      content: { data: { dateId: 'navidad', date: '2026-12-25' } },
    });
    expect(planSpecialDateReminders([date], after).map(({ id }) => id)).toEqual(['maca-fechas-navidad-2027-12-25']);
    expect(planSpecialDateReminders([date], after, true)).toEqual([original]);
    expect(planSpecialDateReminders([date], new Date('2026-12-26T15:00:00Z'), true)
      .map(({ id }) => id)).toEqual(['maca-fechas-navidad-2027-12-25']);
  });

  it('reprograma cambios y apaga sus avisos sin tocar la agenda', async () => {
    const order = { id: 'maca-pedidos-ficticio' };
    const pending = new Map<string, SpecialDateReminderIdentity>([[order.id, order]]);
    const platform: SpecialDateReminderPlatform = {
      supported: true,
      permission: vi.fn(async () => true),
      scheduled: async () => [...pending.values()],
      clear: async (ids) => { for (const id of ids) pending.delete(id); },
      clearDelivered: vi.fn(async () => {}),
      schedule: vi.fn(async (reminder) => {
        const { name, date: occurrence } = reminder.content.data;
        pending.set(reminder.id, { id: reminder.id, name, date: occurrence });
      }),
    };
    const update = createSpecialDateReminderController(platform);
    const initial = planSpecialDateReminders([date], before);
    expect(await update(true, initial, true)).toBe('ready');
    expect(await createSpecialDateReminderController(platform)(true, initial)).toBe('ready');
    expect(platform.schedule).toHaveBeenCalledOnce();

    const renamed = { ...date, name: 'Cena de Navidad' };
    const changed = planSpecialDateReminders([renamed], before);
    expect(await update(true, changed)).toBe('ready');
    expect(platform.schedule).toHaveBeenCalledTimes(2);
    expect(pending.get(changed[0]!.id)?.name).toBe(renamed.name);

    const keep = planSpecialDateReminders([renamed], after, true);
    expect(await update(true, planSpecialDateReminders([renamed], after), false, keep)).toBe('ready');
    expect(platform.clearDelivered).toHaveBeenLastCalledWith(keep);
    expect(await update(false, [])).toBe('off');
    expect(platform.clearDelivered).toHaveBeenLastCalledWith([]);
    expect([...pending.keys()]).toEqual([order.id]);
  });

  it('abre el nombre vigente o conserva el del aviso si se quitó la fecha', () => {
    const payload = { dateId: date.id, name: date.name };
    expect(resolveSpecialDateOpenTarget(payload, [{ ...date, name: 'Navidad del taller' }])).toBe('Navidad del taller');
    expect(resolveSpecialDateOpenTarget(payload, [])).toBe('Navidad');
    expect(resolveSpecialDateOpenTarget({ dateId: date.id }, [])).toBeNull();
  });
});
