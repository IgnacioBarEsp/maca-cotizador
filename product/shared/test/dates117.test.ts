import { describe, expect, it } from 'vitest';
import {
  defaultDates547,
  encodeDates547,
  readDates547,
  validDay547,
  type Annual547,
  type Dates547,
} from '../src/domain/dates117';

function annualById(dates: Dates547, id: string): Annual547 {
  const found = dates.annual.find((entry) => entry.id === id);
  if (found === undefined) {
    throw new Error(`Missing annual entry ${id}`);
  }
  return found;
}

function addCustom(dates: Dates547, count: number): void {
  for (let i = 0; i < count; i += 1) {
    dates.annual.push({
      id: `c${i + 1}`,
      name: `Custom ${i + 1}`,
      m: 1,
      d: 1,
      lead: 0,
      on: true,
      custom: true,
    });
  }
}

function addPeaks(dates: Dates547, count: number): void {
  for (let i = 0; i < count; i += 1) {
    dates.peaks.push({
      id: `p${i + 1}`,
      name: `Peak ${i + 1}`,
      from: '2026-01-01',
      to: '2026-01-02',
    });
  }
}

function addPromos(dates: Dates547, count: number): void {
  for (let i = 0; i < count; i += 1) {
    dates.promos.push({
      id: `q${i + 1}`,
      name: `Promo ${i + 1}`,
      from: '2026-01-01',
      to: '2026-01-02',
      pct: '12.5',
    });
  }
}

function rawWith(base: Dates547, overrides: Record<string, unknown>): string {
  return JSON.stringify({ ...base, ...overrides });
}

function decodedOrThrow(encoded: string): Dates547 {
  const value = readDates547(encoded);
  if (value === null) {
    throw new Error('Expected valid decoded dates117');
  }
  return value;
}

describe('dates117 defaults', () => {
  it('returns the documented defaults', () => {
    expect(defaultDates547()).toEqual({
      enabled: false,
      annual: [
        {
          id: 'valentin',
          name: 'San Valentín',
          m: 2,
          d: 14,
          lead: 7,
          on: true,
          custom: false,
        },
        {
          id: 'marzo',
          name: 'Flores amarillas · marzo',
          m: 3,
          d: 21,
          lead: 7,
          on: true,
          custom: false,
        },
        {
          id: 'madres',
          name: 'Día de las Madres',
          m: 5,
          d: 10,
          lead: 7,
          on: true,
          custom: false,
        },
        {
          id: 'graduacion',
          name: 'Graduaciones',
          m: 6,
          d: 15,
          lead: 7,
          on: true,
          custom: false,
        },
        {
          id: 'septiembre',
          name: 'Flores amarillas · septiembre',
          m: 9,
          d: 21,
          lead: 7,
          on: true,
          custom: false,
        },
        {
          id: 'muertos',
          name: 'Día de Muertos',
          m: 11,
          d: 2,
          lead: 7,
          on: true,
          custom: false,
        },
        {
          id: 'hombre',
          name: 'Día Internacional del Hombre',
          m: 11,
          d: 19,
          lead: 7,
          on: true,
          custom: false,
        },
        {
          id: 'navidad',
          name: 'Navidad',
          m: 12,
          d: 25,
          lead: 7,
          on: true,
          custom: false,
        },
      ],
      peaks: [],
      promos: [],
    });
  });

  it('returns fresh default objects on every call', () => {
    const first = defaultDates547();
    annualById(first, 'valentin').name = 'Cambiado';
    first.peaks.push({
      id: 'p1',
      name: 'Temporal',
      from: '2026-01-01',
      to: '2026-01-02',
    });

    const second = defaultDates547();
    expect(second).toEqual(defaultDates547());
    expect(annualById(second, 'valentin').name).toBe('San Valentín');
    expect(second.peaks).toEqual([]);
  });

  it('treats undefined as fresh defaults in readDates547', () => {
    const first = readDates547(undefined);
    expect(first).toEqual(defaultDates547());
    if (first === null) {
      throw new Error('Expected defaults for undefined');
    }

    annualById(first, 'valentin').name = 'Cambiado';
    first.promos.push({
      id: 'q1',
      name: 'Temporal',
      from: '2026-01-01',
      to: '2026-01-02',
      pct: '10',
    });

    const second = readDates547(undefined);
    expect(second).toEqual(defaultDates547());
    if (second === null) {
      throw new Error('Expected defaults for undefined');
    }
    expect(annualById(second, 'valentin').name).toBe('San Valentín');
    expect(second.promos).toEqual([]);
  });
});

describe('validDay547', () => {
  it('accepts valid calendar days including leap days', () => {
    expect(validDay547('2024-02-29')).toBe(true);
    expect(validDay547('2000-02-29')).toBe(true);
    expect(validDay547('2028-02-29')).toBe(true);
    expect(validDay547('2026-01-01')).toBe(true);
    expect(validDay547('2026-01-31')).toBe(true);
    expect(validDay547('2026-04-30')).toBe(true);
    expect(validDay547('2026-06-30')).toBe(true);
    expect(validDay547('2026-09-30')).toBe(true);
    expect(validDay547('2026-11-30')).toBe(true);
    expect(validDay547('2026-12-31')).toBe(true);
    expect(validDay547('2100-02-28')).toBe(true);
  });

  it('rejects impossible days and malformed strings', () => {
    expect(validDay547('2023-02-29')).toBe(false);
    expect(validDay547('2100-02-29')).toBe(false);
    expect(validDay547('2026-02-29')).toBe(false);
    expect(validDay547('2026-02-30')).toBe(false);
    expect(validDay547('2026-04-31')).toBe(false);
    expect(validDay547('2026-06-31')).toBe(false);
    expect(validDay547('2026-09-31')).toBe(false);
    expect(validDay547('2026-11-31')).toBe(false);
    expect(validDay547('2026-00-10')).toBe(false);
    expect(validDay547('2026-13-01')).toBe(false);
    expect(validDay547('2026-01-00')).toBe(false);
    expect(validDay547('2026-01-32')).toBe(false);
    expect(validDay547('2026-1-1')).toBe(false);
    expect(validDay547('2026-01-1')).toBe(false);
    expect(validDay547('2026-1-01')).toBe(false);
    expect(validDay547('2026/01/01')).toBe(false);
    expect(validDay547('20260101')).toBe(false);
    expect(validDay547('')).toBe(false);
    expect(validDay547(' 2026-01-01')).toBe(false);
    expect(validDay547('2026-01-01 ')).toBe(false);
    expect(validDay547('2026-01-01T00:00:00')).toBe(false);
    expect(validDay547('abcd-01-01')).toBe(false);
  });
});

describe('dates117 round trips', () => {
  it('round trips defaults through encode and read', () => {
    const original = defaultDates547();
    const encoded = encodeDates547(original);
    expect(typeof encoded).toBe('string');
    expect(readDates547(encoded)).toEqual(original);
  });

  it('round trips edited base records, a custom record, a peak, and a promo', () => {
    const dates = defaultDates547();
    dates.enabled = true;

    const valentin = annualById(dates, 'valentin');
    valentin.name = 'San Valentín editado';
    valentin.m = 2;
    valentin.d = 15;
    valentin.lead = 0;
    valentin.on = false;

    dates.annual.push({
      id: 'custom_1-A',
      name: 'Aniversario',
      m: 2,
      d: 29,
      lead: 365,
      on: true,
      custom: true,
    });
    dates.peaks.push({
      id: 'peak_1',
      name: 'Temporada',
      from: '2028-02-29',
      to: '2028-02-29',
    });
    dates.promos.push({
      id: 'promo_1',
      name: 'Promo',
      from: '2028-02-29',
      to: '2028-03-01',
      pct: '0.000001',
    });

    expect(decodedOrThrow(encodeDates547(dates))).toEqual(dates);
  });
});

describe('dates117 annual validation', () => {
  it('allows editing base names and dates while preserving base id and custom=false', () => {
    const dates = defaultDates547();
    const marzo = annualById(dates, 'marzo');
    marzo.name = 'Flores de marzo';
    marzo.m = 3;
    marzo.d = 20;
    marzo.lead = 365;
    marzo.on = false;

    expect(decodedOrThrow(encodeDates547(dates))).toEqual(dates);
  });

  it('trims names before enforcing the 60 character limit', () => {
    const dates = defaultDates547();
    annualById(dates, 'valentin').name = `  ${'a'.repeat(60)}  `;

    const decoded = decodedOrThrow(encodeDates547(dates));
    expect(annualById(decoded, 'valentin').name).toBe('a'.repeat(60));
  });

  it('rejects blank names and names longer than 60 characters after trimming', () => {
    const blank = defaultDates547();
    annualById(blank, 'valentin').name = ' \t\n ';
    expect(() => encodeDates547(blank)).toThrow();

    const long = defaultDates547();
    annualById(long, 'valentin').name = `  ${'b'.repeat(61)}  `;
    expect(() => encodeDates547(long)).toThrow();
  });

  it('accepts leap day in an annual date', () => {
    const dates = defaultDates547();
    annualById(dates, 'valentin').m = 2;
    annualById(dates, 'valentin').d = 29;

    expect(decodedOrThrow(encodeDates547(dates))).toEqual(dates);
  });

  it('rejects impossible or non-integer annual month/day values', () => {
    const badPairs: ReadonlyArray<readonly [number, number]> = [
      [2, 30],
      [2, 31],
      [4, 31],
      [6, 31],
      [9, 31],
      [11, 31],
      [0, 10],
      [13, 1],
      [1, 0],
      [1, 32],
      [1.5, 1],
      [Number.NaN, 1],
      [1, Number.NaN],
    ];

    for (const [m, d] of badPairs) {
      const dates = defaultDates547();
      const valentin = annualById(dates, 'valentin');
      valentin.m = m;
      valentin.d = d;
      expect(() => encodeDates547(dates)).toThrow();
    }
  });

  it('accepts lead boundaries 0 and 365', () => {
    const low = defaultDates547();
    annualById(low, 'valentin').lead = 0;
    expect(decodedOrThrow(encodeDates547(low))).toEqual(low);

    const high = defaultDates547();
    annualById(high, 'valentin').lead = 365;
    expect(decodedOrThrow(encodeDates547(high))).toEqual(high);
  });

  it('rejects out-of-range and non-integer lead values', () => {
    const badLeads: readonly number[] = [
      -1,
      366,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ];

    for (const lead of badLeads) {
      const dates = defaultDates547();
      annualById(dates, 'valentin').lead = lead;
      expect(() => encodeDates547(dates)).toThrow();
    }
  });

  it('accepts 30 custom annual records and rejects 31', () => {
    const max = defaultDates547();
    addCustom(max, 30);
    const decoded = decodedOrThrow(encodeDates547(max));
    expect(decoded.annual).toHaveLength(38);
    expect(decoded).toEqual(max);

    const over = defaultDates547();
    addCustom(over, 31);
    expect(() => encodeDates547(over)).toThrow();
  });

  it('accepts a safe id of length 80 and rejects unsafe ids', () => {
    const boundary = defaultDates547();
    boundary.annual.push({
      id: 'a'.repeat(80),
      name: 'Cumpleaños',
      m: 1,
      d: 1,
      lead: 0,
      on: true,
      custom: true,
    });
    expect(decodedOrThrow(encodeDates547(boundary))).toEqual(boundary);

    const unsafeIds: readonly string[] = [
      '',
      'bad id',
      'bad.id',
      'bad/id',
      'idñ',
      'a'.repeat(81),
    ];
    for (const id of unsafeIds) {
      const dates = defaultDates547();
      dates.annual.push({
        id,
        name: 'Cumpleaños',
        m: 1,
        d: 1,
        lead: 0,
        on: true,
        custom: true,
      });
      expect(() => encodeDates547(dates)).toThrow();
    }
  });

  it('rejects missing, renamed, duplicated, or misflagged base records', () => {
    const missing = defaultDates547();
    missing.annual.splice(0, 1);
    expect(() => encodeDates547(missing)).toThrow();

    const renamed = defaultDates547();
    annualById(renamed, 'valentin').id = 'valentin-2';
    expect(() => encodeDates547(renamed)).toThrow();

    const duplicateBase = defaultDates547();
    duplicateBase.annual.push({
      id: 'navidad',
      name: 'Otra Navidad',
      m: 12,
      d: 25,
      lead: 7,
      on: true,
      custom: true,
    });
    expect(() => encodeDates547(duplicateBase)).toThrow();

    const baseFlaggedCustom = defaultDates547();
    annualById(baseFlaggedCustom, 'valentin').custom = true;
    expect(() => encodeDates547(baseFlaggedCustom)).toThrow();

    const customFlaggedBase = defaultDates547();
    customFlaggedBase.annual.push({
      id: 'c1',
      name: 'Custom',
      m: 1,
      d: 1,
      lead: 0,
      on: true,
      custom: false,
    });
    expect(() => encodeDates547(customFlaggedBase)).toThrow();
  });

  it('rejects duplicate custom annual ids', () => {
    const dates = defaultDates547();
    dates.annual.push(
      {
        id: 'c1',
        name: 'Custom A',
        m: 1,
        d: 1,
        lead: 0,
        on: true,
        custom: true,
      },
      {
        id: 'c1',
        name: 'Custom B',
        m: 1,
        d: 1,
        lead: 0,
        on: true,
        custom: true,
      },
    );
    expect(() => encodeDates547(dates)).toThrow();
  });
});

describe('dates117 peaks and promos', () => {
  it('accepts same-day and leap-day ranges', () => {
    const dates = defaultDates547();
    dates.peaks.push({
      id: 'p1',
      name: 'Un día',
      from: '2028-02-29',
      to: '2028-02-29',
    });
    dates.promos.push({
      id: 'q1',
      name: 'Promo',
      from: '2028-02-29',
      to: '2028-03-01',
      pct: '99.999999',
    });

    expect(decodedOrThrow(encodeDates547(dates))).toEqual(dates);
  });

  it('rejects descending ranges and impossible or malformed dates', () => {
    const ranges: ReadonlyArray<readonly [string, string]> = [
      ['2026-01-02', '2026-01-01'],
      ['2026-02-30', '2026-03-01'],
      ['2026-01-01', '2026-02-29'],
      ['2026-01-01', '2026-04-31'],
      ['2026-1-01', '2026-02-01'],
      ['2026-01-01', '2026-13-01'],
    ];

    for (const [from, to] of ranges) {
      const peakDates = defaultDates547();
      peakDates.peaks.push({ id: 'p1', name: 'Peak', from, to });
      expect(() => encodeDates547(peakDates)).toThrow();

      const promoDates = defaultDates547();
      promoDates.promos.push({ id: 'q1', name: 'Promo', from, to, pct: '10' });
      expect(() => encodeDates547(promoDates)).toThrow();
    }
  });

  it('accepts 60 peaks and rejects 61', () => {
    const max = defaultDates547();
    addPeaks(max, 60);
    const decoded = decodedOrThrow(encodeDates547(max));
    expect(decoded.peaks).toHaveLength(60);
    expect(decoded).toEqual(max);

    const over = defaultDates547();
    addPeaks(over, 61);
    expect(() => encodeDates547(over)).toThrow();
  });

  it('accepts 60 promos and rejects 61', () => {
    const max = defaultDates547();
    addPromos(max, 60);
    const decoded = decodedOrThrow(encodeDates547(max));
    expect(decoded.promos).toHaveLength(60);
    expect(decoded).toEqual(max);

    const over = defaultDates547();
    addPromos(over, 61);
    expect(() => encodeDates547(over)).toThrow();
  });

  it('rejects duplicate peak and promo ids', () => {
    const duplicatePeaks = defaultDates547();
    duplicatePeaks.peaks.push(
      {
        id: 'p1',
        name: 'Peak A',
        from: '2026-01-01',
        to: '2026-01-02',
      },
      {
        id: 'p1',
        name: 'Peak B',
        from: '2026-01-03',
        to: '2026-01-04',
      },
    );
    expect(() => encodeDates547(duplicatePeaks)).toThrow();

    const duplicatePromos = defaultDates547();
    duplicatePromos.promos.push(
      {
        id: 'q1',
        name: 'Promo A',
        from: '2026-01-01',
        to: '2026-01-02',
        pct: '10',
      },
      {
        id: 'q1',
        name: 'Promo B',
        from: '2026-01-03',
        to: '2026-01-04',
        pct: '20',
      },
    );
    expect(() => encodeDates547(duplicatePromos)).toThrow();
  });

  it('enforces names and ids on peaks and promos', () => {
    const longPeakName = defaultDates547();
    longPeakName.peaks.push({
      id: 'p1',
      name: 'x'.repeat(61),
      from: '2026-01-01',
      to: '2026-01-02',
    });
    expect(() => encodeDates547(longPeakName)).toThrow();

    const blankPromoName = defaultDates547();
    blankPromoName.promos.push({
      id: 'q1',
      name: '   ',
      from: '2026-01-01',
      to: '2026-01-02',
      pct: '10',
    });
    expect(() => encodeDates547(blankPromoName)).toThrow();

    const badPeakId = defaultDates547();
    badPeakId.peaks.push({
      id: 'bad id',
      name: 'Peak',
      from: '2026-01-01',
      to: '2026-01-02',
    });
    expect(() => encodeDates547(badPeakId)).toThrow();

    const longPromoId = defaultDates547();
    longPromoId.promos.push({
      id: 'a'.repeat(81),
      name: 'Promo',
      from: '2026-01-01',
      to: '2026-01-02',
      pct: '10',
    });
    expect(() => encodeDates547(longPromoId)).toThrow();
  });

  it('accepts percent strings within bounds and up to six decimal places', () => {
    const validPcts: readonly string[] = [
      '0.000001',
      '0.00001',
      '0.1',
      '12.5',
      '50',
      '50.000000',
      '99.999999',
    ];

    for (const pct of validPcts) {
      const dates = defaultDates547();
      dates.promos.push({
        id: 'q1',
        name: 'Promo',
        from: '2026-01-01',
        to: '2026-01-02',
        pct,
      });
      expect(decodedOrThrow(encodeDates547(dates))).toEqual(dates);
    }
  });

  it('rejects out-of-range and malformed percent strings', () => {
    const invalidPcts: readonly string[] = [
      '0',
      '0.000000',
      '100',
      '100.000000',
      '100.000001',
      '-0.000001',
      '0.0000001',
      '50.1234567',
      '50.0000000',
      'abc',
      '',
      '1e1',
      '50.',
      ' 50',
      '50 ',
      'Infinity',
      'NaN',
    ];

    for (const pct of invalidPcts) {
      const dates = defaultDates547();
      dates.promos.push({
        id: 'q1',
        name: 'Promo',
        from: '2026-01-01',
        to: '2026-01-02',
        pct,
      });
      expect(() => encodeDates547(dates)).toThrow();
    }
  });
});

describe('dates117 malformed serialized input', () => {
  it('rejects non-string values and malformed JSON', () => {
    expect(readDates547(null)).toBeNull();
    expect(readDates547(0)).toBeNull();
    expect(readDates547(false)).toBeNull();
    expect(readDates547({})).toBeNull();
    expect(readDates547([])).toBeNull();
    expect(readDates547('')).toBeNull();
    expect(readDates547('{')).toBeNull();
    expect(readDates547('not-json')).toBeNull();
    expect(readDates547('null')).toBeNull();
    expect(readDates547('[]')).toBeNull();
    expect(readDates547('{}')).toBeNull();
  });

  it('rejects wrong top-level schema', () => {
    const base = defaultDates547();

    expect(readDates547(rawWith(base, { enabled: 'false' }))).toBeNull();
    expect(readDates547(rawWith(base, { enabled: 0 }))).toBeNull();
    expect(readDates547(rawWith(base, { annual: null }))).toBeNull();
    expect(readDates547(rawWith(base, { annual: {} }))).toBeNull();
    expect(readDates547(rawWith(base, { peaks: 'none' }))).toBeNull();
    expect(readDates547(rawWith(base, { promos: {} }))).toBeNull();

    expect(
      readDates547(
        JSON.stringify({
          enabled: false,
          annual: base.annual,
          peaks: base.peaks,
        }),
      ),
    ).toBeNull();
  });

  it('rejects malformed annual entries', () => {
    const base = defaultDates547();

    const wrongMonthType = base.annual.map((entry, index) =>
      index === 0 ? { ...entry, m: '2' } : entry,
    );
    expect(readDates547(rawWith(base, { annual: wrongMonthType }))).toBeNull();

    const wrongOnType = base.annual.map((entry, index) =>
      index === 0 ? { ...entry, on: 1 } : entry,
    );
    expect(readDates547(rawWith(base, { annual: wrongOnType }))).toBeNull();

    const wrongLeadType = base.annual.map((entry, index) =>
      index === 0 ? { ...entry, lead: '7' } : entry,
    );
    expect(readDates547(rawWith(base, { annual: wrongLeadType }))).toBeNull();

    const missingName = [
      {
        id: 'valentin',
        m: 2,
        d: 14,
        lead: 7,
        on: true,
        custom: false,
      },
      ...base.annual.slice(1),
    ];
    expect(readDates547(rawWith(base, { annual: missingName }))).toBeNull();

    const duplicateAnnual = [
      ...base.annual,
      {
        id: 'c1',
        name: 'Custom A',
        m: 1,
        d: 1,
        lead: 0,
        on: true,
        custom: true,
      },
      {
        id: 'c1',
        name: 'Custom B',
        m: 1,
        d: 1,
        lead: 0,
        on: true,
        custom: true,
      },
    ];
    expect(readDates547(rawWith(base, { annual: duplicateAnnual }))).toBeNull();
  });

  it('rejects malformed peak and promo entries', () => {
    const base = defaultDates547();

    expect(
      readDates547(
        rawWith(base, {
          peaks: [{ id: 'p1', name: 'Peak', from: '2026-01-01' }],
        }),
      ),
    ).toBeNull();

    expect(
      readDates547(
        rawWith(base, {
          peaks: [
            {
              id: 'p1',
              name: 'Peak',
              from: 20260101,
              to: '2026-01-02',
            },
          ],
        }),
      ),
    ).toBeNull();

    expect(
      readDates547(
        rawWith(base, {
          promos: [
            {
              id: 'q1',
              name: 'Promo',
              from: '2026-01-01',
              to: '2026-01-02',
            },
          ],
        }),
      ),
    ).toBeNull();

    expect(
      readDates547(
        rawWith(base, {
          promos: [
            {
              id: 'q1',
              name: 'Promo',
              from: '2026-01-01',
              to: '2026-01-02',
              pct: 50,
            },
          ],
        }),
      ),
    ).toBeNull();

    expect(
      readDates547(
        rawWith(base, {
          promos: [
            {
              id: 'q1',
              name: 'Promo',
              from: '2026-13-01',
              to: '2026-13-02',
              pct: '10',
            },
          ],
        }),
      ),
    ).toBeNull();
  });
});

describe('dates117 serialized size limit', () => {
  it('rejects serialized values over 16 KiB', () => {
    const dates = defaultDates547();
    const longName = 'N'.repeat(60);

    for (let i = 0; i < 60; i += 1) {
      const suffix = String(i + 1).padStart(2, '0');
      dates.peaks.push({
        id: `p${suffix}${'x'.repeat(40)}`,
        name: longName,
        from: '2026-01-01',
        to: '2026-12-31',
      });
      dates.promos.push({
        id: `q${suffix}${'y'.repeat(40)}`,
        name: longName,
        from: '2026-01-01',
        to: '2026-12-31',
        pct: '99.999999',
      });
    }

    expect(() => encodeDates547(dates)).toThrow();
    expect(readDates547(JSON.stringify(dates))).toBeNull();
  });
});
