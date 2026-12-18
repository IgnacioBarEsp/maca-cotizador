import { describe, expect, it } from 'vitest';
import {
  CLUB_STRONG_DATES_199,
  addDays,
  firstGiftDay,
  giftCalendar117,
  giftDayVerdict,
  giftDays,
  highDemandNotices,
  highDemandWindows,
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

  it('takes the strong dates of #547 in their place', () => {
    const calendar = giftCalendar117({}, MONDAY, [{ name: 'Navidad', date: '2026-12-25' }]);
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
