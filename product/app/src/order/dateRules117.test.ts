import { describe, expect, it } from 'vitest';
import { alerts547, annualList547, calendarError547, parseAnnual547 } from './dateRules117';
import { defaultDates547 } from '../../../shared/src/domain/dates117';

type Dates547 = Parameters<typeof alerts547>[0];
type Annual547 = Dates547['annual'][number];

const dates = (o: Partial<Dates547> = {}): Dates547 => ({
  enabled: true, annual: [], peaks: [], promos: [], ...o
});
const annual = (o: Partial<Annual547> = {}): Annual547 => ({
  id: 'a1', name: 'Evento', m: 1, d: 1, lead: 7, on: true, custom: false, ...o
});
const cal = (d: Dates547, closed: string[]): Parameters<typeof calendarError547>[0] => ({ dates: d, closed });

describe('dateRules117', () => {
  it('parses Spanish annual dates', () => {
    expect(parseAnnual547('15 de mayo')).toEqual({ m: 5, d: 15 });
    expect(parseAnnual547('15/5')).toEqual({ m: 5, d: 15 });
    expect(parseAnnual547('29 de febrero')).toEqual({ m: 2, d: 29 });
    expect(parseAnnual547('31 de febrero')).toBeNull();
  });

  it('clamps Feb29 on nonleap years and rolls over', () => {
    const d = dates({ annual: [annual({ id: 'b', m: 2, d: 29, lead: 0 })] });
    expect(annualList547(d, '2025-02-27')[0]?.next).toBe('2025-02-28');
    expect(annualList547(d, '2025-03-01')[0]?.next).toBe('2026-02-28');
    expect(annualList547(d, '2028-02-27')[0]?.next).toBe('2028-02-29');
  });

  it('lists off annual dates for editing and honors lead 0', () => {
    const off = dates({ annual: [annual({ id: 'off', on: false })] });
    const offList = annualList547(off, '2026-01-01');
    expect(offList).toHaveLength(1);
    expect(offList[0]?.id).toBe('off');
    expect(offList[0]?.on).toBe(false);
    expect(alerts547(off, '2026-01-01')).toHaveLength(0);
    expect(alerts547(off, '2025-12-25')).toHaveLength(0);
    const disabled = dates({ enabled: false, annual: [annual({ id: 'on', name: 'Madres', m: 5, d: 10 })] });
    expect(alerts547(disabled, '2026-05-10')).toHaveLength(0);
    const on = dates({ annual: [annual({ id: 'on', name: 'Madres', m: 5, d: 10, lead: 0 })] });
    expect(annualList547(on, '2026-05-10')[0]?.id).toBe('on');
    expect(alerts547(on, '2026-05-09')).toHaveLength(0);
    expect(alerts547(on, '2026-05-10')).toHaveLength(1);
  });

  it('notices peaks from 7 days before through end', () => {
    const d = dates({ peaks: [{ id: 'p1', name: 'Peak', from: '2026-06-10', to: '2026-06-12' }] });
    const has = (day: string): boolean => alerts547(d, day).some((a) => a.title.includes('Peak'));
    const off = dates({ enabled: false, peaks: [{ id: 'p1', name: 'Peak', from: '2026-06-10', to: '2026-06-12' }] });
    expect(alerts547(off, '2026-06-10').some((a) => a.title.includes('Peak'))).toBe(true);
    expect(has('2026-06-02')).toBe(false);
    expect(has('2026-06-03')).toBe(true);
    expect(has('2026-06-12')).toBe(true);
    expect(has('2026-06-13')).toBe(false);
  });

  it('rejects duplicate and impossible closed days', () => {
    const d = defaultDates547();
    expect(d.annual).toHaveLength(8);
    expect(calendarError547(cal(d, []))).toBeNull();
    expect(calendarError547(cal(d, ['2026-05-01', '2026-05-01']))).not.toBeNull();
    expect(calendarError547(cal(d, ['2026-02-30']))).not.toBeNull();
    expect(calendarError547(cal(d, ['2026-02-29']))).not.toBeNull();
  });
});
