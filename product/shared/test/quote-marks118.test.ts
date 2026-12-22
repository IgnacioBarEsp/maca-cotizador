import { describe, expect, it } from 'vitest';
import type { Model } from '../src/domain/catalog';
import { permissionFor } from '../src/domain/accounts';
import { catalog117 } from '../src/domain/bouquet-filter117';
import {
  forSize117,
  fromModel117,
  pricedSize117,
  visibleSizes118,
  type Bouquet117,
  type Supply117,
} from '../src/domain/bouquet-size117';
import { byBudget117 } from '../src/domain/budget117';
import {
  changedImmutableField,
  DICTIONARY_ENTITIES,
  kindAllowed,
  validateRecord,
} from '../src/domain/dictionary';
import {
  QUOTE_ARCHIVED_FIELD118,
  QUOTE_BINNED_FIELD117,
  QUOTE_MARKS_ENTITY118,
  createQuoteMarks118,
  hasQuoteMark118,
  parseQuoteMarks118,
  quoteMarksPatchProblem118,
} from '../src/domain/quote-marks118';

const AT = '2026-11-29T05:00:00Z';

describe('quoteMarks118 shared contract', () => {
  it('validates the sidecar record, permissions and operation kinds', () => {
    const fields = createQuoteMarks118('q1', 'uid-ficticio', AT, { [QUOTE_ARCHIVED_FIELD118]: AT });
    expect(fields).toEqual({ createdBy: 'uid-ficticio', createdAt: AT, quoteId: 'q1', archivedAt118: AT });
    expect(validateRecord(QUOTE_MARKS_ENTITY118, fields, { create: true })).toBeNull();
    expect(DICTIONARY_ENTITIES).toContain(QUOTE_MARKS_ENTITY118);
    expect(kindAllowed(QUOTE_MARKS_ENTITY118, 'create')).toBe(true);
    expect(kindAllowed(QUOTE_MARKS_ENTITY118, 'update')).toBe(true);
    expect(kindAllowed(QUOTE_MARKS_ENTITY118, 'delete')).toBe(false);
    expect(permissionFor(QUOTE_MARKS_ENTITY118)).toBeNull();
    expect(changedImmutableField(QUOTE_MARKS_ENTITY118, fields, { quoteId: 'otra' })).toBe('quoteId');
    expect(changedImmutableField(QUOTE_MARKS_ENTITY118, fields, { createdBy: 'otro' })).toBe('createdBy');
  });

  it('rejects unknown fields, missing quoteId and invalid instants', () => {
    expect(validateRecord(QUOTE_MARKS_ENTITY118, {
      createdBy: 'u', createdAt: AT, quoteId: 'q1', archivedAt118: AT, extra: true,
    })).toBe('bad_fields:extra:desconocido');
    expect(validateRecord(QUOTE_MARKS_ENTITY118, {
      createdBy: 'u', createdAt: AT, quoteId: 'q1', binnedAt117: 'ayer',
    })).toBe(`bad_fields:${QUOTE_BINNED_FIELD117}:instante`);
    expect(validateRecord(QUOTE_MARKS_ENTITY118, { createdBy: 'u', createdAt: AT }))
      .toBe('bad_fields:quoteId:obligatorio');
  });

  it('accepts only exclusive marker patches and real instants', () => {
    expect(quoteMarksPatchProblem118(
      createQuoteMarks118('q1', 'u', AT, { [QUOTE_ARCHIVED_FIELD118]: AT }), 'create',
    )).toBeNull();
    expect(quoteMarksPatchProblem118(createQuoteMarks118('q1', 'u', AT), 'create'))
      .toBe('bad_fields:quoteMarks118:marca');
    expect(quoteMarksPatchProblem118({ archivedAt118: AT, binnedAt117: AT }, 'create'))
      .toBe('bad_fields:quoteMarks118:solo');
    expect(quoteMarksPatchProblem118({ [QUOTE_ARCHIVED_FIELD118]: null }, 'update')).toBeNull();
    expect(quoteMarksPatchProblem118({ [QUOTE_BINNED_FIELD117]: AT }, 'update')).toBeNull();
    expect(quoteMarksPatchProblem118({ [QUOTE_ARCHIVED_FIELD118]: AT, [QUOTE_BINNED_FIELD117]: AT }, 'update'))
      .toBe('bad_fields:quoteMarks118:solo');
    expect(quoteMarksPatchProblem118({ [QUOTE_ARCHIVED_FIELD118]: 'no-es-instante' }, 'update'))
      .toBe(`bad_fields:${QUOTE_ARCHIVED_FIELD118}:instante`);
    expect(quoteMarksPatchProblem118({ quoteId: 'q1' }, 'update'))
      .toBe('bad_fields:quoteMarks118:solo');
  });

  it('parses rows, ignores malformed rows and distinguishes active marks', () => {
    expect(parseQuoteMarks118({ quoteId: 'q1', archivedAt118: AT, binnedAt117: null }, 'q1')).toEqual({
      quoteId: 'q1', archivedAt: AT, binnedAt: null,
    });
    expect(parseQuoteMarks118({ quoteId: 'otra', archivedAt118: AT }, 'q1')).toBeNull();
    expect(parseQuoteMarks118({ quoteId: 'q1', archivedAt118: 'mal' }, 'q1')).toBeNull();
    expect(hasQuoteMark118(AT)).toBe(true);
    expect(hasQuoteMark118(null)).toBe(false);
  });
});

describe('visibleSizes118 projection', () => {
  const line = { materialId: 'm', measure: 'unidad' as const, qty: '1', alternatives: [] };
  const model = (): Model => ({
    id: 'b', name: 'Ramo ficticio', recipe: [line], active: true,
    variants: [{ id: 'grande', label: 'Grande', multiplier: '1', recipe117: [{ ...line, qty: '2' }] }],
  });
  // #649's fromModel117 assigns Size117.hidden from its sizes118 contract; #647 consumes that derived property.
  const bouquetWithHidden = (...hidden: (string | null)[]): Bouquet117 => {
    const bouquet = fromModel117(model());
    for (const size of bouquet.sizes) {
      if (hidden.includes(size.id)) size.hidden = true;
    }
    return bouquet;
  };
  const supplies = new Map<string, Supply117>([['m', {
    id: 'm', name: 'Flor ficticia', kind: 'flor', synonyms: [], recipeUnit: 'tallo',
    packagePriceCents: 100, unitsPerPackage: 1, applyFactor: true, active: true,
  }]]);
  const factors = [{ id: 'base', label: 'Base', multiplier: '2', isBase: true }];

  it('supports hiding the base size (id null) and a named variant through derived Size117.hidden without mutating sizes', () => {
    const source = bouquetWithHidden();
    const snapshot = JSON.stringify(source);
    expect(visibleSizes118(source).map((size) => size.id)).toEqual([null, 'grande']);
    expect(visibleSizes118(bouquetWithHidden(null)).map((size) => size.id)).toEqual(['grande']);
    expect(visibleSizes118(bouquetWithHidden('grande')).map((size) => size.id)).toEqual([null]);
    expect(visibleSizes118(bouquetWithHidden(null, 'grande'))).toEqual([]);
    expect(JSON.stringify(source)).toBe(snapshot);
  });

  it('excludes hidden variant and base from F2 catalog and F3 offers while historical editor keeps resolving them', () => {
    const hiddenGrande = bouquetWithHidden('grande');
    const perSize = catalog117([hiddenGrande], supplies, factors, false, { kind: 'all' }, '', { bySize: true });
    expect(perSize.cards).toEqual([{ id: 'b', sizeId: null, label: 'Normal', minimumCents: 200, review: false }]);
    expect(perSize.families).toEqual([{ key: 'f:flor ficticia', name: 'Flor ficticia', count: 1 }]);

    const hiddenBase = bouquetWithHidden(null);
    const grouped = catalog117([hiddenBase], supplies, factors, false, { kind: 'all' }, '');
    expect(grouped.cards).toEqual([{ id: 'b', sizeId: 'grande', minimumCents: 400, review: false }]);

    const variantOffers = byBudget117('W', 1000, [hiddenGrande], supplies, factors, false, []);
    expect(variantOffers.fits.map((offer) => [offer.sizeId, offer.normalCents])).toEqual([[null, 200]]);
    const baseOffers = byBudget117('W', 1000, [hiddenBase], supplies, factors, false, []);
    expect(baseOffers.fits.map((offer) => [offer.sizeId, offer.normalCents])).toEqual([['grande', 400]]);

    expect(forSize117(hiddenGrande, 'grande').recipe).toEqual([{ ...line, qty: '2' }]);
    expect(pricedSize117(hiddenGrande, 'grande', supplies, factors, false)).toMatchObject({ priceCents: 400 });
    expect(pricedSize117(hiddenBase, null, supplies, factors, false)).toMatchObject({ priceCents: 200 });
  });
});
