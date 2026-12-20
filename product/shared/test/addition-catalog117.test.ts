import { describe, expect, it } from 'vitest';
import { validExtrasCatalog545 } from '../src/domain/addition-catalog117';
import type { Extra545, Ingredient545 } from '../src/domain/additions117';
import { encodeBooking117, readBooking117 } from '../src/domain/booking-fields117';
import { fromModel117 } from '../src/domain/bouquet-size117';
import type { Model } from '../src/domain/catalog';

const DAY = '2026-12-01';
const MATERIAL_PACKAGE_PRICE_CENTS = 1000;
const MATERIAL_UNITS_PER_PACKAGE = 10;
const PRESENTATION_PACKAGE_PRICE_CENTS = 500;
const PRESENTATION_UNITS_PER_PACKAGE = 5;

function makeCatalog(withPresentation: boolean) {
  const recipeLine: Model['recipe'][number] = {
    materialId: 'rosa',
    measure: 'unidad',
    qty: '2',
    alternatives: [],
    ...(withPresentation ? { presentationId: 'p-mazo' } : {}),
  };
  const model: Model = {
    id: 'ramo-presentacion',
    name: 'Ramo con presentación',
    recipe: [recipeLine],
    variants: [],
    active: true,
  };
  const bouquet = fromModel117(model);
  const size = bouquet.sizes[0]?.label ?? '';
  const presentations = [
    {
      id: 'p-mazo',
      label: 'Mazo',
      unitsPerPackage: PRESENTATION_UNITS_PER_PACKAGE,
      recipeUnit: 'manojo',
      packagePriceCents: PRESENTATION_PACKAGE_PRICE_CENTS,
      active: true,
    },
  ];
  const synonyms: string[] = [];
  // Worker Fields only store scalar values: JSON-encoded collections stay as strings.
  const modelFields = {
    name: model.name,
    recipe: JSON.stringify(model.recipe),
    variants: JSON.stringify(model.variants),
    active: model.active,
  };
  const materialFields = {
    name: 'Rosa',
    kind: 'flor',
    synonyms: JSON.stringify(synonyms),
    recipeUnit: 'tallo',
    packagePriceCents: MATERIAL_PACKAGE_PRICE_CENTS,
    unitsPerPackage: MATERIAL_UNITS_PER_PACKAGE,
    seasonPriceCents: null,
    applyFactor: false,
    active: true,
    presentations: JSON.stringify(presentations),
  };
  const get: Parameters<typeof validExtrasCatalog545>[1] = async (entity, id) => {
    if (entity === 'material' && id === 'rosa') {
      return { deleted: false, fields: materialFields };
    }
    if (entity === 'model' && id === 'ramo-presentacion') {
      return { deleted: false, fields: modelFields };
    }
    return null;
  };
  // applyFactor is false, so the expected price is qty 2 times the unit package price.
  const unitPriceCents = withPresentation
    ? PRESENTATION_PACKAGE_PRICE_CENTS / PRESENTATION_UNITS_PER_PACKAGE
    : MATERIAL_PACKAGE_PRICE_CENTS / MATERIAL_UNITS_PER_PACKAGE;
  const expectedPriceCents = 2 * unitPriceCents;
  const extra = (
    line: Pick<Ingredient545, 'presentationId' | 'presentationLabel'> = {},
    price: number = expectedPriceCents,
  ): Extra545 => ({
    kind: 'model',
    id: model.id,
    name: model.name,
    size,
    price,
    lines: [
      {
        materialId: 'rosa',
        name: 'Rosa',
        recipeUnit: withPresentation ? 'manojo' : 'tallo',
        qty: '2',
        measure: 'unidad',
        unitsPerPackage: withPresentation ? PRESENTATION_UNITS_PER_PACKAGE : MATERIAL_UNITS_PER_PACKAGE,
        ...(line.presentationId === undefined
          ? {}
          : { presentationId: line.presentationId }),
        ...(line.presentationLabel === undefined
          ? {}
          : { presentationLabel: line.presentationLabel }),
      },
    ],
  });
  return { get, extra };
}

function bookingWith(extras: readonly Extra545[]): string {
  const encoded = encodeBooking117({
    version: '1',
    option: 'test',
    answeredAt: '2026-11-30T12:00:00.000Z',
    job: '',
    buyer: 'Prueba',
    channel: 'WhatsApp',
    zone: '',
    shift: '',
    driver: '',
    surprise: false,
    paidAt: null,
    reason: '',
    extras: [...extras],
  });
  if (encoded === null) throw new Error('Expected valid booking');
  return encoded;
}

describe('addition-catalog117 validExtrasCatalog545', () => {
  it('exige la presentación efectiva de la receta en altas', async () => {
    const { get, extra } = makeCatalog(true);
    const correct = extra({ presentationId: 'p-mazo', presentationLabel: 'Mazo' });
    expect(await validExtrasCatalog545([correct], get, DAY)).toBe(true);
    expect(
      await validExtrasCatalog545(
        [extra({ presentationId: 'p-mazo' })],
        get,
        DAY,
      ),
    ).toBe(true);

    expect(await validExtrasCatalog545([extra({})], get, DAY)).toBe(false);
    expect(
      await validExtrasCatalog545(
        [extra({ presentationLabel: 'Mazo' })],
        get,
        DAY,
      ),
    ).toBe(false);
    expect(
      await validExtrasCatalog545(
        [extra({ presentationId: 'p-otro', presentationLabel: 'Mazo' })],
        get,
        DAY,
      ),
    ).toBe(false);
    expect(
      await validExtrasCatalog545(
        [extra({ presentationId: 'p-mazo', presentationLabel: 'Otro' })],
        get,
        DAY,
      ),
    ).toBe(false);
  });

  it('admite ID nulo sólo cuando la receta del catálogo no tiene presentación', async () => {
    const { get, extra } = makeCatalog(false);
    expect(await validExtrasCatalog545([extra({})], get, DAY)).toBe(true);
    expect(
      await validExtrasCatalog545(
        [extra({ presentationId: 'p-mazo', presentationLabel: 'Mazo' })],
        get,
        DAY,
      ),
    ).toBe(false);
    expect(
      await validExtrasCatalog545(
        [extra({ presentationLabel: 'Mazo' })],
        get,
        DAY,
      ),
    ).toBe(false);
  });

  it('readBooking117 conserva el legado sin ID sin usarlo como alta válida', async () => {
    const { get, extra } = makeCatalog(true);
    const legacy = extra({}, 1);
    const raw = bookingWith([legacy]);
    const parsed = readBooking117(raw);
    expect(parsed).not.toBeNull();
    const lines = parsed?.extras?.[0]?.kind === 'model' ? parsed.extras[0].lines : [];
    expect(lines[0]).not.toHaveProperty('presentationId');
    expect(lines[0]).not.toHaveProperty('presentationLabel');
    expect(await validExtrasCatalog545(parsed?.extras ?? [], get, DAY)).toBe(false);
  });
});
