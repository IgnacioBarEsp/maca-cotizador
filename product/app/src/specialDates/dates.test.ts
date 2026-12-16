import { describe, expect, it } from 'vitest';
import {
  canAddSpecialDate,
  createSpecialDatesStore,
  DEFAULT_SPECIAL_DATES,
  DEFAULT_SPECIAL_DATES_STATE,
  formatSpecialDate,
  isValidMonthDay,
  promoDraftLabel,
  readSpecialDay,
  resolveOccurrenceDate,
  SPECIAL_DATES_KEY,
  SPECIAL_DATES_STATE_KEY,
  saveSpecialDateBack,
  sortUpcomingSpecialDates,
  undoableSpecialDates,
  withDateOff,
  withoutSpecialDate,
  withSpecialDate,
  withSpecialDateBack,
} from './dates';
import {
  createSpecialDateReminderController,
  matchesSpecialDateReminder,
  planSpecialDateReminders,
  resolveSpecialDateOpenTarget,
  SPECIAL_DATE_REMINDER_PREFIX,
  specialDatesDatum,
  type SpecialDateReminderPlatform,
} from './notifications';

/** The phone's storage: what each key holds, as a version of the app would find it. */
function memory(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    read: async (key: string) => values.get(key) ?? null,
    write: async (key: string, json: string) => { values.set(key, json); },
    saved: (key: string) => JSON.parse(values.get(key) ?? 'null'),
    values,
  };
}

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
    expect(store.getSnapshot()).toEqual({ ...DEFAULT_SPECIAL_DATES_STATE, review: true });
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
    const own = { id: 'propia', name: 'Fiesta ficticia', month: 5, day: 15, custom: true };
    const phone = memory({ [SPECIAL_DATES_KEY]: JSON.stringify({ enabled: true, dates: [...DEFAULT_SPECIAL_DATES, own] }) });
    let readFails = true;
    let writeFails = false;
    const store = createSpecialDatesStore({
      read: async (key) => { if (readFails) throw new Error('Lectura interrumpida'); return phone.read(key); },
      write: async (key, value) => { if (writeFails) throw new Error('Escritura interrumpida'); await phone.write(key, value); },
    });
    const turnOff = () => store.save((value) => ({ ...value, enabled: false }));
    await expect(turnOff()).rejects.toThrow('No pude leer');
    expect(phone.saved(SPECIAL_DATES_KEY).enabled).toBe(true);
    readFails = false;
    writeFails = true;
    await expect(turnOff()).rejects.toThrow('Escritura interrumpida');
    expect(store.getSnapshot()).toEqual({ enabled: true, dates: [...DEFAULT_SPECIAL_DATES, own] });
    writeFails = false;
    await turnOff();
    expect(phone.saved(SPECIAL_DATES_STATE_KEY)).toMatchObject({ version: 2, enabled: false, dates: [...DEFAULT_SPECIAL_DATES, own] });
    expect(phone.saved(SPECIAL_DATES_KEY).enabled).toBe(true);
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

describe('interruptor de cada fecha y fechas ya guardadas (#256)', () => {
  const own = { id: 'propia', name: 'Aniversario del taller', month: 5, day: 15, custom: true };
  const find = (state: { dates: readonly { id: string; off?: boolean }[] }, id: string) => state.dates.find((entry) => entry.id === id);
  const at = new Date('2026-12-10T18:00:00Z');

  it('apagar una fecha la conserva, quita su aviso y encenderla la deja con el día que tenía', async () => {
    const phone = memory();
    const store = createSpecialDatesStore(phone);
    await store.save((state) => ({ ...withSpecialDate(state, { id: 'navidad', name: 'Navidad', month: 12, day: 24 }), enabled: true }));
    await store.save((state) => withDateOff(state, 'navidad', true));
    expect(find(store.getSnapshot(), 'navidad')).toEqual({ id: 'navidad', name: 'Navidad', month: 12, day: 24, off: true });
    expect(planSpecialDateReminders(store.getSnapshot().dates, at).some(({ id }) => id.includes('navidad'))).toBe(false);

    const reopened = createSpecialDatesStore(phone);
    await reopened.load();
    expect(find(reopened.getSnapshot(), 'navidad')).toMatchObject({ day: 24, off: true });
    await reopened.save((state) => withDateOff(state, 'navidad', false));
    expect(find(reopened.getSnapshot(), 'navidad')).toEqual({ id: 'navidad', name: 'Navidad', month: 12, day: 24 });
    expect(planSpecialDateReminders(reopened.getSnapshot().dates, at).some(({ id }) => id === 'maca-fechas-navidad-2026-12-24')).toBe(true);
  });

  it('editar una fecha sin indicar su aviso conserva la elección guardada', () => {
    const nameOnly = { ...own, name: 'Aniversario actualizado' };
    const state = { enabled: true, dates: [{ ...own, off: true }] };
    expect(find(withSpecialDate(state, nameOnly), own.id)).toEqual({ ...nameOnly, off: true });
    expect(find(withSpecialDate(state, { ...nameOnly, off: false }), own.id)).toEqual({ ...nameOnly, off: false });
  });

  it('quien había quitado una fecha de México la encuentra apagada; sus días corregidos y sus fechas propias siguen igual', async () => {
    const before = [{ id: 'navidad', name: 'Navidad', month: 12, day: 24 }, own];
    const phone = memory({ [SPECIAL_DATES_KEY]: JSON.stringify({ enabled: true, dates: before }) });
    const store = createSpecialDatesStore(phone);
    await store.load();
    const { dates } = store.getSnapshot();
    expect(dates.filter((entry) => !entry.off)).toEqual(before);
    expect(dates.filter((entry) => entry.off).map(({ id }) => id).sort())
      .toEqual(DEFAULT_SPECIAL_DATES.filter(({ id }) => id !== 'navidad').map(({ id }) => id).sort());
    expect(planSpecialDateReminders(dates, at)).toHaveLength(2);
    await store.save((state) => withDateOff(state, 'san-valentin', false));
    expect(find(store.getSnapshot(), 'san-valentin')).toEqual(DEFAULT_SPECIAL_DATES.find(({ id }) => id === 'san-valentin'));
  });

  it('la clave vieja se lee solo mientras no hay clave nueva, y nunca se escribe (r4)', async () => {
    const oldRaw = JSON.stringify({ enabled: true, dates: [...DEFAULT_SPECIAL_DATES, own] });
    const phone = memory({ [SPECIAL_DATES_KEY]: oldRaw });
    const store = createSpecialDatesStore(phone);
    await store.load();
    expect(phone.values.has(SPECIAL_DATES_STATE_KEY)).toBe(false);
    await store.save((state) => withDateOff(state, own.id, true));
    expect(phone.values.get(SPECIAL_DATES_KEY)).toBe(oldRaw);
    expect(phone.saved(SPECIAL_DATES_STATE_KEY)).toMatchObject({ version: 2, enabled: true });
    // Once the new key exists, the old one is not read again, whatever it holds.
    await phone.write(SPECIAL_DATES_KEY, JSON.stringify({ enabled: false, dates: [] }));
    const back = createSpecialDatesStore(phone);
    await back.load();
    expect(back.getSnapshot().enabled).toBe(true);
    expect(find(back.getSnapshot(), own.id)).toEqual({ ...own, off: true });
    expect(find(back.getSnapshot(), 'navidad')?.off).toBeFalsy();
  });

  it('una clave vieja dañada da las de fábrica, sin aviso de revisar', async () => {
    const store = createSpecialDatesStore(memory({ [SPECIAL_DATES_KEY]: '{"enabled":tr' }));
    await store.load();
    expect(store.getSnapshot()).toEqual(DEFAULT_SPECIAL_DATES_STATE);
  });

  it('una escritura fallida no cambia nada, al apagar ni al encender', async () => {
    for (const off of [true, false]) {
      const phone = memory();
      await createSpecialDatesStore(phone).save((state) => withDateOff(withSpecialDate(state, own), own.id, !off));
      const before = phone.values.get(SPECIAL_DATES_STATE_KEY);
      const broken = createSpecialDatesStore({ read: phone.read, write: async () => { throw new Error('Escritura interrumpida'); } });
      await expect(broken.save((state) => withDateOff(state, own.id, off))).rejects.toThrow('Escritura interrumpida');
      expect(find(broken.getSnapshot(), own.id)).toEqual(!off ? { ...own, off: true } : own);
      expect(phone.values.get(SPECIAL_DATES_STATE_KEY)).toBe(before);
    }
  });

  it('una clave nueva con una fecha dañada conserva las demás, pide revisar y no se reescribe al abrir (r4)', async () => {
    const raw = JSON.stringify({ version: 2, enabled: true, dates: [own, { id: 'rota', name: '', month: 2, day: 30 }, ...DEFAULT_SPECIAL_DATES] });
    const phone = memory({ [SPECIAL_DATES_STATE_KEY]: raw });
    const store = createSpecialDatesStore(phone);
    await store.load();
    expect(store.getSnapshot()).toMatchObject({ enabled: true, review: true });
    expect(find(store.getSnapshot(), own.id)).toEqual(own);
    expect(find(store.getSnapshot(), 'rota')).toBeUndefined();
    expect(phone.values.get(SPECIAL_DATES_STATE_KEY)).toBe(raw);
    await store.save((state) => withDateOff(state, 'navidad', true));
    expect(store.getSnapshot().review).toBeUndefined();
    expect(phone.saved(SPECIAL_DATES_STATE_KEY).dates.map(({ id }: { id: string }) => id)).not.toContain('rota');
  });

  it('una clave nueva cortada rescata cada fecha que aún se lee (r4)', async () => {
    const whole = JSON.stringify({ version: 2, enabled: true, dates: [own, { ...own, id: 'otra', name: 'Feria' }] });
    const phone = memory({ [SPECIAL_DATES_STATE_KEY]: whole.slice(0, whole.length - 20) });
    const store = createSpecialDatesStore(phone);
    await store.load();
    expect(store.getSnapshot()).toMatchObject({ enabled: true, review: true });
    expect(find(store.getSnapshot(), own.id)).toEqual(own);
    expect(find(store.getSnapshot(), 'otra')).toBeUndefined();
    expect(DEFAULT_SPECIAL_DATES.every(({ id }) => find(store.getSnapshot(), id))).toBe(true);
  });

  it('una clave nueva sin nada que rescatar: las de fábrica con el general apagado, aviso y nada escrito (r4)', async () => {
    const phone = memory({ [SPECIAL_DATES_STATE_KEY]: '{roto', [SPECIAL_DATES_KEY]: JSON.stringify({ enabled: true, dates: [own] }) });
    const store = createSpecialDatesStore(phone);
    await store.load();
    expect(store.getSnapshot()).toEqual({ ...DEFAULT_SPECIAL_DATES_STATE, review: true });
    expect(phone.values.get(SPECIAL_DATES_STATE_KEY)).toBe('{roto');
    expect(planSpecialDateReminders(store.getSnapshot().enabled ? store.getSnapshot().dates : [], at)).toHaveLength(0);
  });

  it('más de 30 propias guardadas se conservan todas; solo no se puede agregar otra (r4)', async () => {
    const forty = Array.from({ length: 40 }, (_, index) => ({ ...own, id: `propia-${index}` }));
    const phone = memory({ [SPECIAL_DATES_STATE_KEY]: JSON.stringify({ version: 2, enabled: true, dates: [...DEFAULT_SPECIAL_DATES, ...forty] }) });
    const store = createSpecialDatesStore(phone);
    await store.load();
    expect(store.getSnapshot().dates).toHaveLength(46);
    expect(store.getSnapshot().review).toBeUndefined();
    expect(canAddSpecialDate(store.getSnapshot())).toBe(false);
    await expect(store.save((state) => withSpecialDate(state, { ...own, id: 'otra' }))).rejects.toThrow('Caben 30');
    await store.save((state) => withDateOff(state, 'propia-39', true));
    const reopened = createSpecialDatesStore(phone);
    await reopened.load();
    expect(reopened.getSnapshot().dates.filter(({ id }) => id.startsWith('propia-'))).toHaveLength(40);
    expect(find(reopened.getSnapshot(), 'propia-39')?.off).toBe(true);
  });

  it('la clave vieja con más de 30 se importa completa', async () => {
    const forty = Array.from({ length: 40 }, (_, index) => ({ ...own, id: `propia-${index}` }));
    const store = createSpecialDatesStore(memory({ [SPECIAL_DATES_KEY]: JSON.stringify({ enabled: true, dates: forty }) }));
    await store.load();
    expect(store.getSnapshot().dates.filter(({ id }) => id.startsWith('propia-'))).toHaveLength(40);
  });

  it('quita solo las propias y «Deshacer» devuelve la misma fecha', () => {
    const state = withSpecialDate(DEFAULT_SPECIAL_DATES_STATE, own);
    expect(withoutSpecialDate(state, 'navidad')).toBe(state);
    const without = withoutSpecialDate(state, own.id);
    expect(find(without, own.id)).toBeUndefined();
    const off = { ...own, off: true };
    expect(find(withSpecialDateBack(without, off), own.id)).toEqual(off);
    expect(withSpecialDateBack(state, off)).toBe(state);
  });

  it.each([
    ['15 de mayo', 5, 15], ['15 may', 5, 15], ['15/5', 5, 15], ['15-05', 5, 15], [' 2 DE Noviembre ', 11, 2], ['29 de febrero', 2, 29], ['1 set.', 0, 0],
    ['1ro de enero', 1, 1], ['1º de enero', 1, 1], ['Primero de enero', 1, 1], ['2ro de enero', 0, 0],
  ])('lee el día «%s»', (text, month, day) => {
    if (month) expect(readSpecialDay(text)).toEqual({ month, day });
    else expect(readSpecialDay(text)).toHaveProperty('problem');
  });

  it.each([
    ['31 de febrero', 'Febrero no tiene día 31.'], ['31/4', 'Abril no tiene día 31.'],
    ['mayo', 'Escribe el día y el mes, como 15 de mayo.'], ['15', 'Escribe el día y el mes, como 15 de mayo.'], ['15/13', 'Escribe el día y el mes, como 15 de mayo.'],
  ])('dice qué falta en «%s»', (text, problem) => expect(readSpecialDay(text)).toEqual({ problem }));

  it('el dato de la fila dice cuántas avisan y cuál sigue, y nunca miente con el general apagado', () => {
    const on = { ...DEFAULT_SPECIAL_DATES_STATE, enabled: true };
    expect(specialDatesDatum(on, at)).toBe('6 con aviso · próxima: Navidad');
    expect(specialDatesDatum(withDateOff(on, 'navidad', true), at)).toMatch(/^5 con aviso · próxima: (?!Navidad)/);
    expect(specialDatesDatum({ ...on, dates: on.dates.map((entry) => ({ ...entry, off: true })) }, at)).toBe('Todas apagadas');
    expect(specialDatesDatum(DEFAULT_SPECIAL_DATES_STATE, at)).toBe('Sin avisos');
  });

  it('la próxima es la que avisará primero, no una que ya pasó su semana (#256, revisión)', () => {
    const on = { ...DEFAULT_SPECIAL_DATES_STATE, enabled: true };
    const soon = { ...own, name: 'Feria', month: 12, day: 13 };
    const tenth = new Date('2026-12-10T18:00:00Z');
    expect(specialDatesDatum(withSpecialDate(on, soon), tenth)).toBe('7 con aviso · próxima: Navidad');
    expect(specialDatesDatum({ ...on, dates: [soon] }, tenth)).toBe('1 con aviso · próxima: Feria');
  });

  it('el límite de 30 cuenta solo las propias', async () => {
    const own25 = Array.from({ length: 25 }, (_, index) => ({ ...own, id: `propia-${index}` }));
    const store = createSpecialDatesStore(memory({ [SPECIAL_DATES_KEY]: JSON.stringify({ enabled: true, dates: own25 }) }));
    await store.load();
    expect(store.getSnapshot().dates).toHaveLength(31);
    expect(canAddSpecialDate(store.getSnapshot())).toBe(true);
    await store.save((state) => withSpecialDate(state, { ...own, id: 'otra' }));
    expect(find(store.getSnapshot(), 'otra')).toBeDefined();
  });

  it('«Deshacer» tampoco pasa de 30 propias', () => {
    const thirty = { ...DEFAULT_SPECIAL_DATES_STATE, dates: Array.from({ length: 30 }, (_, index) => ({ ...own, id: `propia-${index}` })) };
    expect(withSpecialDateBack(thirty, { ...own, id: 'otra' }).dates).toHaveLength(30);
  });

  it('«Deshacer» solo se ofrece mientras hay lugar para la fecha (r2-3)', () => {
    const own29 = { ...DEFAULT_SPECIAL_DATES_STATE, dates: Array.from({ length: 29 }, (_, index) => ({ ...own, id: `propia-${index}` })) };
    const a = { ...own, id: 'quitada-a' };
    const b = { ...own, id: 'quitada-b' };
    expect(undoableSpecialDates(own29, [a, b]).map(({ id }) => id)).toEqual(['quitada-a', 'quitada-b']);
    // «Deshacer» on the first fills the list: the second has no room, so it is not offered at all.
    const full = withSpecialDateBack(own29, a);
    expect(full.dates).toHaveLength(30);
    expect(undoableSpecialDates(full, [a, b])).toEqual([]);
    expect(undoableSpecialDates(own29, [{ ...own, id: 'propia-0' }])).toEqual([]);
  });

  it('dos «Deshacer» con un solo lugar: vuelve el primero y el segundo dice que no', async () => {
    const own29 = Array.from({ length: 29 }, (_, index) => ({ ...own, id: `propia-${index}` }));
    const store = createSpecialDatesStore(memory());
    await store.save((state) => ({ ...state, dates: [...state.dates, ...own29] }));
    const [first, second] = await Promise.all([
      saveSpecialDateBack(store.save, { ...own, id: 'quitada-a' }),
      saveSpecialDateBack(store.save, { ...own, id: 'quitada-b' }),
    ]);
    expect([first, second]).toEqual([true, false]);
    expect(find(store.getSnapshot(), 'quitada-b')).toBeUndefined();
  });
  describe('Día de la Mujer ya no viene con la app', () => {
    const womenDay = { id: 'dia-mujer', name: 'Día de la Mujer', month: 3, day: 8 };
    const saved = (entry: object) => memory({ [SPECIAL_DATES_STATE_KEY]: JSON.stringify({ version: 2, enabled: true, dates: [...DEFAULT_SPECIAL_DATES, entry] }) });

    it('las fechas de México de fábrica no la traen', () => {
      expect(DEFAULT_SPECIAL_DATES.some(({ id }) => id === 'dia-mujer')).toBe(false);
      expect(DEFAULT_SPECIAL_DATES.some(({ month, day }) => month === 3 && day === 8)).toBe(false);
    });

    it('un taller que la guardó tal como venía (encendida o apagada) ya no la ofrece', async () => {
      for (const entry of [womenDay, { ...womenDay, off: true }]) {
        const store = createSpecialDatesStore(saved(entry));
        await store.load();
        expect(store.getSnapshot().dates.some(({ id }) => id === 'dia-mujer')).toBe(false);
        expect(store.getSnapshot().review).toBeUndefined();
      }
    });

    it('si le cambió el nombre o el día, es suya y se queda, con su interruptor', async () => {
      const store = createSpecialDatesStore(saved({ ...womenDay, name: 'Comida con mis tías', off: true }));
      await store.load();
      expect(find(store.getSnapshot(), 'dia-mujer')).toEqual({ ...womenDay, name: 'Comida con mis tías', custom: true, off: true });
      expect(canAddSpecialDate(store.getSnapshot())).toBe(true);
      await store.save((state) => withoutSpecialDate(state, 'dia-mujer'));
      expect(find(store.getSnapshot(), 'dia-mujer')).toBeUndefined();
    });

    it('la clave vieja de antes de P-07 tampoco la trae de vuelta, y una propia con otro id no se toca', async () => {
      const store = createSpecialDatesStore(memory({ [SPECIAL_DATES_KEY]: JSON.stringify({ enabled: true, dates: [womenDay, { ...own, id: 'propia-1' }] }) }));
      await store.load();
      expect(find(store.getSnapshot(), 'dia-mujer')).toBeUndefined();
      expect(find(store.getSnapshot(), 'propia-1')).toEqual(own ? { ...own, id: 'propia-1' } : undefined);
    });
  });
});
