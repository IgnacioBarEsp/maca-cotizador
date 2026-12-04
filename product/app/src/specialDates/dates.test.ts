import { describe, expect, it } from 'vitest';
import {
  createSpecialDatesStore,
  DEFAULT_SPECIAL_DATES,
  DEFAULT_SPECIAL_DATES_STATE,
  formatSpecialDate,
  isValidMonthDay,
  promoDraftLabel,
  resolveOccurrenceDate,
  sortUpcomingSpecialDates,
} from './dates';
import {
  createSpecialDateReminderController,
  matchesSpecialDateReminder,
  planSpecialDateReminders,
  resolveSpecialDateOpenTarget,
  SPECIAL_DATE_REMINDER_PREFIX,
  type SpecialDateReminderPlatform,
} from './notifications';

describe('catálogo y programación de fechas especiales (#135)', () => {
  it('valida calendario, ordena próximas fechas en México y maneja años no bisiestos', () => {
    expect(isValidMonthDay(2, 29)).toBe(true);
    expect(isValidMonthDay(2, 30)).toBe(false);
    expect(isValidMonthDay(4, 31)).toBe(false);
    expect(isValidMonthDay(13, 1)).toBe(false);
    expect(resolveOccurrenceDate(2026, 2, 29)).toBe('2026-02-28');
    expect(resolveOccurrenceDate(2028, 2, 29)).toBe('2028-02-29');
    expect(formatSpecialDate(11, 2)).toBe('2 de noviembre');
    expect(promoDraftLabel('Día de Muertos')).toBe('Promoción de Día de Muertos');
    expect(promoDraftLabel('Promoción de Navidad')).toBe('Promoción de Navidad');

    const sorted = sortUpcomingSpecialDates(DEFAULT_SPECIAL_DATES, new Date('2026-10-20T15:00:00Z'));
    expect(sorted[0]?.id).toBe('dia-muertos');
    expect(sorted[0]?.nextDate).toBe('2026-11-02');
    expect(sorted[1]?.id).toBe('navidad');
    expect(sorted[2]?.id).toBe('san-valentin');
    expect(sorted[2]?.nextDate).toBe('2027-02-14');
  });

  it('persiste fechas locales en el teléfono con tolerancia a valores corruptos', async () => {
    let raw: string | null = '{incompleto';
    const store = createSpecialDatesStore({
      read: async () => raw,
      write: async (_k, json) => { raw = json; },
    });
    await store.load();
    expect(store.getSnapshot()).toEqual(DEFAULT_SPECIAL_DATES_STATE);
    await store.save((current) => ({
      enabled: true,
      dates: [...current.dates, { id: 'custom-1', name: 'Día del Maestro', month: 5, day: 15, custom: true }],
    }));
    const reloaded = createSpecialDatesStore({
      read: async () => raw,
      write: async (_k, json) => { raw = json; },
    });
    await reloaded.load();
    expect(reloaded.getSnapshot().enabled).toBe(true);
    expect(reloaded.getSnapshot().dates.some((item) => item.id === 'custom-1' && item.custom)).toBe(true);
  });

  it('reintenta una lectura interrumpida y conserva el estado ante una escritura fallida', async () => {
    const saved = { enabled: true, dates: [{ id: 'propia', name: 'Fiesta ficticia', month: 5, day: 15, custom: true }] };
    let raw = JSON.stringify(saved);
    let readFails = true;
    let writeFails = false;
    const store = createSpecialDatesStore({
      read: async () => { if (readFails) throw new Error('Lectura interrumpida'); return raw; },
      write: async (_key, value) => { if (writeFails) throw new Error('Escritura interrumpida'); raw = value; },
    });
    const turnOff = () => store.save((value) => ({ ...value, enabled: false }));
    await expect(turnOff()).rejects.toThrow('No pude leer');
    expect(JSON.parse(raw)).toEqual(saved);
    readFails = false;
    writeFails = true;
    await expect(turnOff()).rejects.toThrow('Escritura interrumpida');
    expect(store.getSnapshot()).toEqual(saved);
    writeFails = false;
    await turnOff();
    expect(JSON.parse(raw)).toEqual({ ...saved, enabled: false });
  });

  it('programa avisos 7 días antes a las 09:00 CST y nunca borra avisos de pedidos al apagar o cambiar', async () => {
    const now = new Date('2026-10-25T14:00:00Z');
    const plan = planSpecialDateReminders([
      { id: 'dia-muertos', name: 'Día de Muertos', month: 11, day: 2 },
    ], now);
    expect(plan).toHaveLength(1);
    expect(plan[0]?.id).toBe(`${SPECIAL_DATE_REMINDER_PREFIX}dia-muertos-2026-11-02`);
    expect(plan[0]?.at).toBe(Date.parse('2026-10-26T09:00:00-06:00'));

    // Pasadas las 09:00 del día -7, pasa al año siguiente sin rebotar al mismo día.
    const latePlan = planSpecialDateReminders([
      { id: 'dia-muertos', name: 'Día de Muertos', month: 11, day: 2 },
    ], new Date('2026-10-26T16:00:00Z'));
    expect(latePlan[0]?.content.data.date).toBe('2027-11-02');

    const saved = new Map<string, { name?: string; date?: string }>([
      ['maca-pedidos-1795971600000-1-1', {}],
    ]);
    let permission = true;
    const platform: SpecialDateReminderPlatform = {
      supported: true,
      permission: async () => permission,
      scheduled: async () => [...saved].map(([id, meta]) => ({ id, ...meta })),
      clear: async (ids) => { for (const id of ids) saved.delete(id); },
      clearDelivered: async () => {},
      schedule: async (reminder) => {
        saved.set(reminder.id, { name: reminder.content.data.name, date: reminder.content.data.date });
      },
    };
    const controller = createSpecialDateReminderController(platform);
    expect(await controller(true, plan, true)).toBe('ready');
    expect(saved.has('maca-pedidos-1795971600000-1-1')).toBe(true);
    expect(saved.has(plan[0]!.id)).toBe(true);
    expect(matchesSpecialDateReminder({ id: plan[0]!.id, name: 'Día de Muertos', date: '2026-11-02' }, plan[0]!)).toBe(true);

    // Apagar limpia exclusivamente maca-fechas- y deja intacto maca-pedidos-.
    expect(await controller(false, [])).toBe('off');
    expect([...saved.keys()]).toEqual(['maca-pedidos-1795971600000-1-1']);

    permission = false;
    expect(await controller(true, plan, true)).toBe('denied');
    expect(resolveSpecialDateOpenTarget({ dateId: 'dia-muertos', name: 'Anterior' }, DEFAULT_SPECIAL_DATES)).toBe('Día de Muertos');
    expect(resolveSpecialDateOpenTarget({ dateId: 'borrada', name: 'Fecha propia' }, DEFAULT_SPECIAL_DATES)).toBe('Fecha propia');
  });
});
