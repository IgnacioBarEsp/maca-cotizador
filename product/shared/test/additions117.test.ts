import { describe, expect, it } from 'vitest';
import {
  extrasCents545,
  normalizeExtras545,
  type Extra545,
  type Ingredient545,
} from '../src/domain/additions117';

const line = {
  materialId: 'mat-harina-000',
  name: 'Harina 000',
  recipeUnit: 'g',
  qty: '250',
  measure: 'unidad',
  unitsPerPackage: 1,
} satisfies Ingredient545;

const model = {
  kind: 'model',
  id: 'modelo-caja-dulce',
  name: 'Caja dulce',
  size: '12',
  price: 1250,
  lines: [line],
} satisfies Extract<Extra545, { kind: 'model' }>;

const paidDetail = {
  kind: 'detail',
  name: 'Velas',
  qty: 3,
  price: 199,
  free: false,
  materialId: 'mat-velas',
  unit: 'unidad',
} satisfies Extract<Extra545, { kind: 'detail' }>;

const freeDetail = {
  kind: 'detail',
  name: 'Topper',
  qty: 1,
  price: 0,
  free: true,
  materialId: null,
  unit: 'unidad',
} satisfies Extract<Extra545, { kind: 'detail' }>;

const same = { kind: 'same' } satisfies Extract<Extra545, { kind: 'same' }>;

describe('normalizeExtras545', () => {
  it('accepts empty, same, model, free and paid detail extras', () => {
    const source: unknown[] = [];
    const empty = normalizeExtras545(source);
    expect(empty).toEqual([]);
    expect(empty).not.toBe(source);

    expect(normalizeExtras545([same, model, freeDetail, paidDetail])).toEqual([
      same,
      model,
      freeDetail,
      paidDetail,
    ]);
  });

  it('canonicalizes key order, clones objects, and round-trips JSON', () => {
    const shuffled = [
      {
        free: false,
        unit: 'unidad',
        materialId: 'mat-velas',
        price: 199,
        qty: 3,
        name: 'Velas',
        kind: 'detail',
      },
      {
        lines: [
          {
            unitsPerPackage: 1,
            measure: 'unidad',
            qty: '250',
            recipeUnit: 'g',
            name: 'Harina 000',
            materialId: 'mat-harina-000',
          },
        ],
        price: 1250,
        size: '12',
        name: 'Caja dulce',
        id: 'modelo-caja-dulce',
        kind: 'model',
      },
      { kind: 'same' },
    ];

    const normalized = normalizeExtras545(shuffled);
    expect(normalized).not.toBeNull();
    if (!normalized) throw new Error('expected normalized extras');

    const expectedJson =
      '[{"kind":"detail","name":"Velas","qty":3,"price":199,"free":false,"materialId":"mat-velas","unit":"unidad"},{"kind":"model","id":"modelo-caja-dulce","name":"Caja dulce","size":"12","price":1250,"lines":[{"materialId":"mat-harina-000","name":"Harina 000","recipeUnit":"g","qty":"250","measure":"unidad","unitsPerPackage":1}]},{"kind":"same"}]';

    expect(JSON.stringify(normalized)).toBe(expectedJson);
    const roundTrip = normalizeExtras545(JSON.parse(expectedJson));
    expect(JSON.stringify(roundTrip)).toBe(expectedJson);
    expect(normalized).not.toBe(shuffled);

    const [first] = normalized;
    expect(first).toBeDefined();
    if (!first) throw new Error('expected first extra');
    expect(Object.getPrototypeOf(first)).toBe(Object.prototype);
    expect(first).not.toBe(shuffled[0]);
  });

  it('rejects null, non-arrays, missing fields and unknown fields', () => {
    expect(normalizeExtras545(null)).toBeNull();
    expect(normalizeExtras545(undefined)).toBeNull();
    expect(normalizeExtras545({ kind: 'same' })).toBeNull();
    expect(normalizeExtras545([{ kind: 'same', note: 'x' }])).toBeNull();

    const missingLines = {
      kind: 'model',
      id: 'modelo-1',
      name: 'Caja',
      size: '12',
      price: 100,
    };
    const missingUnit = {
      kind: 'detail',
      name: 'X',
      qty: 1,
      price: 100,
      free: false,
      materialId: null,
    };
    expect(normalizeExtras545([missingLines])).toBeNull();
    expect(normalizeExtras545([missingUnit])).toBeNull();

    const nestedUnknown = { ...model, lines: [{ ...line, extra: true }] };
    expect(normalizeExtras545([nestedUnknown])).toBeNull();

    const protoPayload = JSON.parse(
      '{"kind":"same","__proto__":{"polluted":true}}',
    );
    expect(normalizeExtras545([protoPayload])).toBeNull();
  });

  it('rejects invalid units, decimal quantities, bad prices and bad free flags', () => {
    const invalid = [
      { ...paidDetail, unit: '' },
      { ...paidDetail, unit: 'unidad|extra' },
      { ...model, lines: [{ ...line, recipeUnit: 'g|kg' }] },
      { ...paidDetail, qty: 1.5 },
      { ...paidDetail, price: 199.5 },
      { ...paidDetail, price: 99999901 },
      { ...freeDetail, price: 1 },
      { ...paidDetail, price: 0 },
      { ...paidDetail, price: -1 },
    ];

    for (const value of invalid) {
      expect(normalizeExtras545([value])).toBeNull();
    }
  });

  it('rejects invalid detail quantity boundaries', () => {
    const invalid = [
      { ...paidDetail, qty: 0 },
      { ...paidDetail, qty: 1000 },
      { ...paidDetail, qty: -1 },
    ];

    for (const value of invalid) {
      expect(normalizeExtras545([value])).toBeNull();
    }
  });

  it('rejects more than 80 extras and payloads over 16 KiB', () => {
    const maxCount = Array.from({ length: 80 }, () => ({ kind: 'same' as const }));
    expect(normalizeExtras545(maxCount)).toHaveLength(80);
    expect(normalizeExtras545([...maxCount, { kind: 'same' as const }])).toBeNull();

    const longName = 'A'.repeat(80);
    const longMaterialId = 'm'.repeat(40);
    const oversized = Array.from({ length: 80 }, () => ({
      ...paidDetail,
      name: longName,
      materialId: longMaterialId,
    }));
    const oversizedJson = JSON.stringify(oversized);
    expect(oversizedJson?.length ?? 0).toBeGreaterThan(16 * 1024);
    expect(normalizeExtras545(oversized)).toBeNull();
  });

  it('rejects control characters', () => {
    const invalid = [
      { ...paidDetail, name: 'Velas\u0000' },
      { ...paidDetail, name: 'Velas\u001f' },
      { ...paidDetail, unit: 'unidad\n' },
      { ...model, lines: [{ ...line, name: 'Harina\u007f' }] },
    ];

    for (const value of invalid) {
      expect(normalizeExtras545([value])).toBeNull();
    }
  });
});

describe('extrasCents545', () => {
  it('adds only extras and multiplies integer cents by detail qty', () => {
    const base = 1500;
    expect(extrasCents545([], base)).toBe(0);
    expect(extrasCents545([same], base)).toBe(base);
    expect(extrasCents545([model], base)).toBe(1250);
    expect(extrasCents545([freeDetail], base)).toBe(0);
    expect(extrasCents545([paidDetail], base)).toBe(3 * 199);
    expect(extrasCents545([model, paidDetail, freeDetail], base)).toBe(
      1250 + 3 * 199,
    );
    expect(
      extrasCents545([same, model, freeDetail, paidDetail], base),
    ).toBe(base + 1250 + 0 + 3 * 199);
  });

  it('returns NaN for invalid bases, invalid extras and overflow', () => {
    expect(extrasCents545([], 0)).toBe(0);
    expect(extrasCents545([], -1)).toBeNaN();
    expect(extrasCents545([], 1.5)).toBeNaN();
    expect(extrasCents545([], Number.NaN)).toBeNaN();
    expect(extrasCents545([], Number.POSITIVE_INFINITY)).toBeNaN();
    expect(extrasCents545([], Number.MAX_SAFE_INTEGER + 1)).toBeNaN();

    const invalidQty: Extra545 = { ...paidDetail, qty: 0 };
    const invalidFree: Extra545 = { ...freeDetail, price: 1 };
    const huge: Extra545 = { ...paidDetail, price: Number.MAX_SAFE_INTEGER };

    expect(extrasCents545([invalidQty], 1000)).toBeNaN();
    expect(extrasCents545([invalidFree], 1000)).toBeNaN();
    expect(extrasCents545([huge], 0)).toBeNaN();
    expect(extrasCents545([same, same], Number.MAX_SAFE_INTEGER)).toBeNaN();
  });
});
