import { describe, expect, it } from 'vitest';
import type { MaterialRecord } from './repository';
import { beginForm117, packageUnit117, prepareForm117, price117 } from './materialForm117';

const today = '2026-12-20', lastDay = '2026-12-21';
const form = () => Object.assign(beginForm117(null, today), {
  name: 'Dalia flor', kind: 'flor', family: 'Dalia', unit: 'caja', base: '3.33',
  packN: '3', packCost: '10', season: '4', until: lastDay, extra: false,
});
const patch = (p: Partial<ReturnType<typeof form>>, items: readonly MaterialRecord[] = []) =>
  prepareForm117({ ...form(), ...p }, null, items, today);
const errored = (r: ReturnType<typeof prepareForm117>) => 'error' in r && r.error.length > 0;
const ok = (r: ReturnType<typeof prepareForm117>) => {
  expect('error' in r).toBe(false);
  if ('error' in r) throw new Error(r.error);
  return r.input;
};
const bad = (p: Partial<ReturnType<typeof form>>, items: readonly MaterialRecord[] = []) =>
  expect(errored(patch(p, items))).toBe(true);

describe('materialForm117', () => {
  it('prices and reopens', () => {
    expect(packageUnit117('3', '10')).toBe(333);
    const input = ok(prepareForm117(form(), null, [], today));
    expect(input.packagePriceCents).toBe(1000);
    expect(input.seasonPriceCents).toBe(1200);
    const m: MaterialRecord = {
      ...input, id: 'm1', createdBy: 'lab', createdAt: '2026-12-20',
      notes: null, photoKey: null,
    };
    expect(price117(m, lastDay)).toBe(400);
    expect(price117(m, '2026-12-22')).toBe(333);
    const reopened = beginForm117(m, today);
    expect(reopened.name).toBe('Dalia flor');
    expect(reopened.season).toBe('4.00');
    expect(reopened.until).toBe(lastDay);
    reopened.season = '';
    reopened.until = '';
    const cleared = ok(prepareForm117(reopened, m, [m], today));
    expect(cleared.seasonPriceCents).toBeNull();
    expect(cleared.seasonUntil117).toBeNull();
    bad({ name: ' dalia FLOR ' }, [m]);
  });

  it('rejects dates', () => {
    bad({ until: '2026-02-30' });
    bad({ until: '2026-12-19' });
  });

  it('rejects packs and base', () => {
    for (const n of ['0', '-3', '2.5']) bad({ packN: n });
    for (const b of ['abc', '0', '-1']) bad({ base: b });
    bad({ packCost: '' });
    bad({ packN: '', packCost: '10' });
    expect(packageUnit117('2.5', '10')).toBeNull();
  });
});
