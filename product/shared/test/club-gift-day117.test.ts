import { describe, expect, it } from 'vitest';
import { defaultDates547, encodeDates547, type Dates547 } from '../src/domain/dates117';
import {
  CLUB_STRONG_DATES_199,
  addDays,
  firstGiftDay,
  giftCalendar117,
  giftDayVerdict,
  giftDays,
  highDemandNotices,
  highDemandWindows,
  highDemandOf547,
  isCalendarDay,
  strongDatesOf199,
  weekdayOf,
  type GiftCalendar117,
} from '../src/domain/club-gift-day117';

// #566 rule 5, the same as `giftDate()` of the HTML v1.17. Fixed dates, the shop's calendar; no personal data.
const MONDAY = '2026-12-14';
const plain = (patch: Partial<GiftCalendar117> = {}): GiftCalendar117 => ({
  restWeekdays: [0],
  noDeliveryDates: [],
  highDemand: highDemandWindows(strongDatesOf199(MONDAY)),
  ...patch,
});

describe('calendar arithmetic', () => {
  it('reads only real days and crosses months and years', () => {
    expect(isCalendarDay('2026-02-30')).toBe(false);
    expect(isCalendarDay('2028-02-29')).toBe(true);
    expect(isCalendarDay('14/12/2026')).toBe(false);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(weekdayOf(MONDAY)).toBe(1);
    expect(weekdayOf('2026-12-20')).toBe(0);
  });
});

describe('giftDayVerdict', () => {
  it('asks for two calendar days after today', () => {
    const calendar = plain();
    expect(giftDayVerdict('2026-12-13', MONDAY, calendar)).toEqual({ ok: false, reason: 'anticipacion' });
    expect(giftDayVerdict(MONDAY, MONDAY, calendar)).toEqual({ ok: false, reason: 'anticipacion' });
    expect(giftDayVerdict('2026-12-15', MONDAY, calendar)).toEqual({ ok: false, reason: 'anticipacion' });
    expect(giftDayVerdict('2026-12-16', MONDAY, calendar)).toEqual({ ok: true });
  });

  it('never offers a Sunday, even when the shop works on Sundays', () => {
    expect(giftDayVerdict('2026-12-20', MONDAY, plain({ restWeekdays: [] }))).toEqual({ ok: false, reason: 'domingo' });
    expect(giftDayVerdict('2026-12-19', MONDAY, plain({ restWeekdays: [] }))).toEqual({ ok: true });
  });

  it('blocks the rest days and the no-delivery dates of the shop', () => {
    expect(giftDayVerdict('2026-12-16', MONDAY, plain({ restWeekdays: [0, 3] }))).toEqual({ ok: false, reason: 'descanso' });
    expect(giftDayVerdict('2026-12-17', MONDAY, plain({ noDeliveryDates: ['2026-12-17'] })))
      .toEqual({ ok: false, reason: 'sin_envio' });
  });

  it('blocks the seven days that end on a strong date and names it', () => {
    const today = '2027-02-01';
    const calendar = plain();
    expect(giftDayVerdict('2027-02-08', today, calendar)).toEqual({ ok: false, reason: 'alta_demanda', demand: 'San Valentín' });
    expect(giftDayVerdict('2027-02-13', today, calendar)).toEqual({ ok: false, reason: 'alta_demanda', demand: 'San Valentín' });
    expect(giftDayVerdict('2027-02-15', today, calendar)).toEqual({ ok: true });
    expect(giftDayVerdict('2027-02-06', today, calendar)).toEqual({ ok: true });
    expect(giftDayVerdict('2027-03-15', today, calendar)).toEqual({ ok: false, reason: 'alta_demanda', demand: 'Día de las Flores Amarillas' });
    expect(giftDayVerdict('2027-05-04', today, calendar)).toEqual({ ok: false, reason: 'alta_demanda', demand: 'Día de las Madres' });
    expect(giftDayVerdict('2027-05-03', today, calendar)).toEqual({ ok: true });
    expect(giftDayVerdict('2027-05-11', today, calendar)).toEqual({ ok: true });
  });

  it('rejects what is not a day', () => {
    expect(giftDayVerdict('2027-02-30', MONDAY, plain())).toEqual({ ok: false, reason: 'fecha_invalida' });
    expect(giftDayVerdict('2026-12-16', 'hoy', plain())).toEqual({ ok: false, reason: 'fecha_invalida' });
  });
});

describe('firstGiftDay', () => {
  it('is the first free day two days ahead', () => {
    expect(firstGiftDay(MONDAY, plain())).toBe('2026-12-16');
    expect(firstGiftDay(MONDAY, plain({ restWeekdays: [0, 3] }))).toBe('2026-12-17');
    expect(firstGiftDay(MONDAY, plain({ noDeliveryDates: ['2026-12-16', '2026-12-17'] }))).toBe('2026-12-18');
  });

  it('jumps over Sunday and the San Valentín week', () => {
    expect(firstGiftDay('2027-02-05', plain())).toBe('2027-02-15');
  });

  it('can fall after the club closes: only the redemption date counts', () => {
    expect(firstGiftDay('2026-12-30', plain())).toBe('2027-01-01');
  });

  it('is null when nothing in the horizon is free', () => {
    expect(firstGiftDay(MONDAY, plain({ restWeekdays: [0, 1, 2, 3, 4, 5, 6] }))).toBeNull();
  });
});

describe('giftCalendar117', () => {
  it('reads the setting as stored and ignores what it cannot read', () => {
    const calendar = giftCalendar117({ noDeliveryWeekdays: '[0,6,0,9]', noDeliveryDates: '["2026-12-24","24 dic","2026-02-30"]' }, MONDAY);
    expect(calendar.restWeekdays).toEqual([0, 6]);
    expect(calendar.noDeliveryDates).toEqual(['2026-12-24']);
    expect(giftCalendar117({ noDeliveryWeekdays: 'no es json' }, MONDAY).restWeekdays).toEqual([]);
  });

  it('uses the three weeks of #199 while #547 has no list', () => {
    const calendar = giftCalendar117({}, MONDAY);
    expect(CLUB_STRONG_DATES_199.map(({ name }) => name)).toEqual(['San Valentín', 'Día de las Flores Amarillas', 'Día de las Madres']);
    expect(calendar.highDemand).toContainEqual({ name: 'San Valentín', from: '2027-02-08', to: '2027-02-14' });
    expect(calendar.highDemand).toContainEqual({ name: 'Día de las Madres', from: '2027-05-04', to: '2027-05-10' });
  });

  it('takes the high seasons given in their place', () => {
    const calendar = giftCalendar117({}, MONDAY, [{ name: 'Navidad', from: '2026-12-19', to: '2026-12-25' }]);
    expect(calendar.highDemand).toEqual([{ name: 'Navidad', from: '2026-12-19', to: '2026-12-25' }]);
    expect(giftDayVerdict('2026-12-21', MONDAY, calendar)).toEqual({ ok: false, reason: 'alta_demanda', demand: 'Navidad' });
    expect(giftDayVerdict('2027-02-10', MONDAY, calendar)).toEqual({ ok: true });
  });
});

describe('giftDays and notices', () => {
  it('gives every shown day its one reason', () => {
    const days = giftDays(MONDAY, plain({ noDeliveryDates: ['2026-12-17'] }), MONDAY, 7);
    expect(days.map(({ date, blocked }) => [date, blocked])).toEqual([
      ['2026-12-14', 'anticipacion'],
      ['2026-12-15', 'anticipacion'],
      ['2026-12-16', null],
      ['2026-12-17', 'sin_envio'],
      ['2026-12-18', null],
      ['2026-12-19', null],
      ['2026-12-20', 'domingo'],
    ]);
    expect(giftDays(MONDAY, plain(), MONDAY, -1)).toEqual([]);
  });

  it('shows each high-demand notice once for the days in view', () => {
    const calendar = plain();
    expect(highDemandNotices(calendar, '2027-02-01', '2027-02-28').map(({ name }) => name)).toEqual(['San Valentín']);
    expect(highDemandNotices(calendar, '2027-02-15', '2027-03-10')).toEqual([]);
    const days = giftDays('2027-02-01', calendar, '2027-02-08', 1);
    expect(days[0]).toEqual({ date: '2027-02-08', blocked: 'alta_demanda', demand: 'San Valentín' });
  });
});

/** A synthetic `dates117` (#547): San Valentín off but inside a high season, an own date with no season, two seasons. */
function synthetic547(): Dates547 {
  const dates = defaultDates547();
  return {
    ...dates,
    annual: [
      ...dates.annual.map((entry) => (entry.id === 'valentin' ? { ...entry, on: false } : entry)),
      { id: 'aniversario-ficticio', name: 'Aniversario ficticio', m: 8, d: 20, lead: 7, on: true, custom: true },
    ],
    peaks: [
      { id: 'temporada-ficticia', name: 'Temporada ficticia', from: '2027-01-11', to: '2027-01-15' },
      { id: 'san-valentin-ficticio', name: 'Temporada de San Valentín', from: '2027-02-08', to: '2027-02-14' },
    ],
  };
}

describe('giftDate of v1.17 with the calendar of #547 (dates117)', () => {
  const TODAY_547 = '2027-01-01';
  const setting = { noDeliveryWeekdays: '[0]', noDeliveryDates: '["2027-01-16"]', dates117: encodeDates547(synthetic547()) };
  const calendar = giftCalendar117(setting, TODAY_547);

  it('reads dates117 from the setting and keeps only its high seasons', () => {
    expect(calendar.source).toBe('547');
    expect(calendar.noDeliveryDates).toEqual(['2027-01-16']);
    expect(calendar.highDemand).toEqual(highDemandOf547(synthetic547()));
    expect(calendar.highDemand.map(({ name }) => name)).toEqual(['Temporada ficticia', 'Temporada de San Valentín']);
  });

  it('blocks a high season from its first to its last day, both included', () => {
    expect(giftDayVerdict('2027-01-11', TODAY_547, calendar)).toEqual({ ok: false, reason: 'alta_demanda', demand: 'Temporada ficticia' });
    expect(giftDayVerdict('2027-01-15', TODAY_547, calendar)).toEqual({ ok: false, reason: 'alta_demanda', demand: 'Temporada ficticia' });
    expect(giftDayVerdict('2027-01-16', TODAY_547, calendar)).toEqual({ ok: false, reason: 'sin_envio' });
    expect(firstGiftDay('2027-01-08', calendar)).toBe('2027-01-18');
  });

  it('San Valentín switched off still blocks its range when it is a high season', () => {
    expect(giftDayVerdict('2027-02-10', TODAY_547, calendar)).toEqual({ ok: false, reason: 'alta_demanda', demand: 'Temporada de San Valentín' });
    expect(giftDayVerdict('2027-02-15', TODAY_547, calendar)).toEqual({ ok: true });
  });

  it('an annual strong date with no high season blocks nothing', () => {
    expect(giftDayVerdict('2027-08-16', TODAY_547, calendar)).toEqual({ ok: true });
    expect(giftDayVerdict('2027-08-20', TODAY_547, calendar)).toEqual({ ok: true });
    expect(giftDayVerdict('2027-12-20', TODAY_547, calendar)).toEqual({ ok: true });
    expect(giftDayVerdict('2027-05-04', TODAY_547, calendar)).toEqual({ ok: true });
  });

  it('the reminders switch changes nothing', () => {
    const on = giftCalendar117({ ...setting, dates117: encodeDates547({ ...synthetic547(), enabled: true }) }, TODAY_547);
    expect(on.highDemand).toEqual(calendar.highDemand);
  });

  it('falls back to the three weeks of #199, as high seasons, only without a readable dates117', () => {
    for (const fields of [{}, { dates117: null }, { dates117: '{"enabled":true}' }, { dates117: 'no es json' }]) {
      const fallback = giftCalendar117(fields, TODAY_547);
      expect(fallback.source).toBe('199');
      expect(giftDayVerdict('2027-02-10', TODAY_547, fallback)).toEqual({ ok: false, reason: 'alta_demanda', demand: 'San Valentín' });
      expect(giftDayVerdict('2027-12-20', TODAY_547, fallback)).toEqual({ ok: true });
    }
  });
});
