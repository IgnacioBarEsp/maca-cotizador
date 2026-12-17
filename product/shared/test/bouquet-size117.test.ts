import { describe, expect, it } from 'vitest';
import type { Model, RecipeLine } from '../src/domain/catalog';
import type { Factor } from '../src/domain/pricing';
import {
  forSize117,
  fromModel117,
  pricedSize117,
} from '../src/domain/bouquet-size117';
import type { Bouquet117, Supply117 } from '../src/domain/bouquet-size117';

function need<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('missing');
  return value;
}

const legacyRecipe = (): RecipeLine[] => [
  { materialId: 'flor', measure: 'unidad', qty: '1.5', alternatives: [] },
  { materialId: 'cinta', measure: 'unidad', qty: '1', alternatives: [] },
];

const legacyModel = (): Model => ({
  id: 'ramo-1',
  name: 'Ramo',
  recipe: legacyRecipe(),
  variants: [{ id: 'legacy', label: 'Legacy', multiplier: '1.5' }],
  active: true,
});

const factors = (): Factor[] => [
  { id: 'promo', label: 'Promo', multiplier: '1.1', isBase: false, isPromo: true },
  { id: 'normal', label: 'Normal', multiplier: '2', isBase: true },
];

const supplies = (
  over: { flor?: Partial<Supply117>; cinta?: Partial<Supply117> } = {},
): Map<string, Supply117> =>
  new Map<string, Supply117>([
    [
      'flor',
      {
        id: 'flor',
        name: 'Flor',
        kind: 'flor',
        synonyms: [],
        recipeUnit: 'unidad',
        packagePriceCents: 800,
        unitsPerPackage: 4,
        seasonPriceCents: 1200,
        applyFactor: true,
        active: true,
        ...over.flor,
      },
    ],
    [
      'cinta',
      {
        id: 'cinta',
        name: 'Cinta',
        kind: 'cinta',
        synonyms: [],
        recipeUnit: 'unidad',
        packagePriceCents: 125,
        unitsPerPackage: 1,
        applyFactor: false,
        active: true,
        ...over.cinta,
      },
    ],
  ]);

const blueLine = (over: Partial<RecipeLine> = {}): RecipeLine => ({
  materialId: 'azul',
  measure: 'unidad',
  qty: '2',
  alternatives: [],
  note: 'nota',
  presentationId: 'p',
  colorId: 'c',
  ...over,
});

const blueBouquet = (lineOver: Partial<RecipeLine> = {}): Bouquet117 => ({
  id: 'ramo-azul',
  name: 'Ramo azul',
  active: true,
  sizes: [
    { id: null, label: 'Normal', multiplier: '1', recipe: legacyRecipe() },
    { id: 'blue', label: 'Blue', multiplier: '1', recipe: [blueLine(lineOver)] },
  ],
});

const blueSupplies = (): Map<string, Supply117> =>
  new Map<string, Supply117>([
    [
      'azul',
      {
        id: 'azul',
        name: 'Flor azul',
        kind: 'flor',
        synonyms: [],
        recipeUnit: 'unidad',
        packagePriceCents: 800,
        unitsPerPackage: 4,
        applyFactor: true,
        active: true,
        presentations: [
          {
            id: 'p',
            label: 'Prueba',
            unitsPerPackage: 5,
            active: true,
            colorId: 'c',
            packagePriceCents: 1500,
          },
        ],
        colors: [{ id: 'c', label: 'Azul', active: true, hex: '#113355' }],
      },
    ],
  ]);

describe('bouquet-size117', () => {
  it('proyecta legacy a Normal y conserva el multiplicador de variantes', () => {
    const model = legacyModel();
    const bouquet = fromModel117(model);

    expect(bouquet.id).toBe(model.id);
    expect(bouquet.name).toBe(model.name);
    expect(bouquet.active).toBe(true);

    const normal = need(bouquet.sizes.find((size) => size.id === null));
    expect(normal).toMatchObject({ id: null, label: 'Normal', multiplier: '1' });

    const legacy = need(bouquet.sizes.find((size) => size.id === 'legacy'));
    expect(legacy).toMatchObject({
      id: 'legacy',
      label: 'Legacy',
      multiplier: '1.5',
    });

    const back = forSize117(bouquet, null);
    expect(back.id).toBe(model.id);
    expect(back.name).toBe(model.name);
    expect(back.active).toBe(true);
    expect(back.recipe).toEqual(model.recipe);
  });

  it('precia base normal, variante legacy y temporada con centavos independientes', () => {
    const bouquet = fromModel117(legacyModel());

    const normal = need(pricedSize117(bouquet, null, supplies(), factors(), false));
    expect(normal.costCents).toBe(425);
    expect(normal.priceCents).toBe(725);
    expect(
      normal.lines.map((line) => [
        line.materialId,
        line.qty,
        line.packagePriceCents,
        line.seasonApplied,
      ]),
    ).toEqual([
      ['flor', '1.5', 800, false],
      ['cinta', '1', 125, false],
    ]);

    const legacy = need(pricedSize117(bouquet, 'legacy', supplies(), factors(), false));
    expect(legacy.costCents).toBe(638);
    expect(legacy.priceCents).toBe(1088);
    expect(legacy.lines.map((line) => line.qty)).toEqual(['2.25', '1.5']);

    const season = need(pricedSize117(bouquet, null, supplies(), factors(), true));
    expect(season.costCents).toBe(575);
    expect(season.priceCents).toBe(1025);
    expect(
      need(season.lines.find((line) => line.materialId === 'flor')).seasonApplied,
    ).toBe(true);
  });

  it('usa receta explícita, presentación, color y nota sin escalar', () => {
    const bouquet = blueBouquet();
    const result = need(pricedSize117(bouquet, 'blue', blueSupplies(), factors(), false));

    expect(result.costCents).toBe(600);
    expect(result.priceCents).toBe(1200);
    expect(result.lines).toHaveLength(1);
    expect(need(result.lines[0])).toMatchObject({
      materialId: 'azul',
      qty: '2',
      packagePriceCents: 1500,
      colorId: 'c',
      presentationId: 'p',
      note: 'nota',
      seasonApplied: false,
    });

    const blue = need(bouquet.sizes.find((size) => size.id === 'blue'));
    expect(forSize117(bouquet, 'blue').recipe).toEqual(blue.recipe);
  });

  it('ignora recipe extra en variantes no confiables', () => {
    const evilRecipe: RecipeLine[] = [
      { materialId: 'evil', measure: 'unidad', qty: '99', alternatives: [] },
    ];
    const wireVariant = {
      id: 'wire',
      label: 'Wire',
      multiplier: '1',
      recipe: evilRecipe,
    };
    const base = legacyModel();
    const model: Model = { ...base, variants: [...base.variants, wireVariant] };

    const bouquet = fromModel117(model);
    const wire = need(bouquet.sizes.find((size) => size.id === 'wire'));
    expect(wire.recipe).toEqual(legacyRecipe());

    const result = need(pricedSize117(bouquet, 'wire', supplies(), factors(), false));
    expect(result.costCents).toBe(425);
    expect(result.priceCents).toBe(725);
  });

  it('rechaza tamaño desconocido o ambiguo', () => {
    const bouquet = fromModel117(legacyModel());
    expect(pricedSize117(bouquet, 'nope', supplies(), factors(), false)).toBeNull();

    const duplicate: Bouquet117 = {
      ...bouquet,
      sizes: [
        ...bouquet.sizes,
        { ...need(bouquet.sizes.find((size) => size.id === 'legacy')), label: 'Otro' },
      ],
    };
    expect(pricedSize117(duplicate, 'legacy', supplies(), factors(), false)).toBeNull();
  });

  it('rechaza ausencia de factor normal', () => {
    const bouquet = fromModel117(legacyModel());
    const promoOnly: Factor[] = [
      { id: 'promo', label: 'Promo', multiplier: '1.1', isBase: false, isPromo: true },
    ];
    expect(pricedSize117(bouquet, null, supplies(), promoOnly, false)).toBeNull();
  });

  it('usa el primer factor no promocional aunque no sea base', () => {
    const bouquet = fromModel117(legacyModel());
    const nonPromoNotBase: Factor[] = [
      { id: 'promo', label: 'Promo', multiplier: '1.1', isBase: false, isPromo: true },
      { id: 'primero', label: 'Primero', multiplier: '2', isBase: false },
      { id: 'base', label: 'Base', multiplier: '3', isBase: true },
    ];
    const result = need(pricedSize117(bouquet, null, supplies(), nonPromoNotBase, false));
    expect(result.costCents).toBe(425);
    expect(result.priceCents).toBe(725);
  });

  it('precia receta existente con presentación inactiva y rechaza faltante, pendiente o color incompatible', () => {
    const inactive = blueSupplies();
    const azul = need(inactive.get('azul'));
    inactive.set('azul', {
      ...azul,
      presentations: (azul.presentations ?? []).map((presentation) => ({
        ...presentation,
        active: false,
      })),
    });
    const inactiveResult = need(pricedSize117(blueBouquet(), 'blue', inactive, factors(), false));
    expect(inactiveResult.costCents).toBe(600);
    expect(inactiveResult.priceCents).toBe(1200);

    expect(
      pricedSize117(blueBouquet({ presentationId: 'nope' }), 'blue', blueSupplies(), factors(), false),
    ).toBeNull();

    const pending = blueSupplies();
    const pendingAzul = need(pending.get('azul'));
    pending.set('azul', {
      ...pendingAzul,
      presentations: (pendingAzul.presentations ?? []).map((presentation) => ({
        ...presentation,
        packagePriceCents: null,
      })),
    });
    expect(pricedSize117(blueBouquet(), 'blue', pending, factors(), false)).toBeNull();

    const mismatch = blueSupplies();
    const mismatchAzul = need(mismatch.get('azul'));
    mismatch.set('azul', {
      ...mismatchAzul,
      colors: [
        ...(mismatchAzul.colors ?? []),
        { id: 'otro', label: 'Otro', active: true, hex: '#000000' },
      ],
    });
    expect(
      pricedSize117(blueBouquet({ colorId: 'otro' }), 'blue', mismatch, factors(), false),
    ).toBeNull();
  });

  it('rechaza insumos inactivos, pendientes, faltantes, sin costo o cantidades inválidas', () => {
    const bouquet = fromModel117(legacyModel());

    expect(pricedSize117(bouquet, null, supplies({ flor: { active: false } }), factors(), false)).toBeNull();
    expect(pricedSize117(bouquet, null, supplies({ flor: { pending: true } }), factors(), false)).toBeNull();
    expect(
      pricedSize117(
        bouquet,
        null,
        supplies({ flor: { packagePriceCents: 0 }, cinta: { packagePriceCents: 0 } }),
        factors(),
        false,
      ),
    ).toBeNull();

    const missing = supplies();
    missing.delete('cinta');
    expect(pricedSize117(bouquet, null, missing, factors(), false)).toBeNull();

    for (const qty of ['0', '-1', 'abc', '']) {
      const model = legacyModel();
      need(model.recipe[0]).qty = qty;
      expect(() => fromModel117(model)).toThrow(RangeError);

      const projected = fromModel117(legacyModel());
      const normal = need(projected.sizes.find((size) => size.id === null));
      need(normal.recipe[0]).qty = qty;
      expect(pricedSize117(projected, null, supplies(), factors(), false)).toBeNull();
    }
  });

  it('no muta entradas ni arreglos anidados al preciar', () => {
    const bouquet = blueBouquet();
    const supplyMap = blueSupplies();
    const factorList = factors();
    const before = JSON.stringify({ bouquet, supplies: [...supplyMap], factorList });

    expect(pricedSize117(bouquet, 'blue', supplyMap, factorList, false)).not.toBeNull();

    expect(JSON.stringify({ bouquet, supplies: [...supplyMap], factorList })).toBe(before);
  });

  it('clona receta y alternativas al adaptar sin tocar el legacy', () => {
    const model = legacyModel();
    const original = JSON.stringify(model);
    const bouquet = fromModel117(model);
    const base = need(bouquet.sizes.find((size) => size.id === null));
    const line = need(base.recipe[0]);

    line.qty = '9';
    line.alternatives.push('mutada');
    base.recipe.push({
      materialId: 'extra',
      measure: 'unidad',
      qty: '1',
      alternatives: [],
    });

    expect(JSON.stringify(model)).toBe(original);
  });
  it('rejects non-unit explicit multiplier', () => {
    const b = blueBouquet();
    need(b.sizes[1]).multiplier = '1.5';
    expect(() => forSize117(b, 'blue')).toThrow(RangeError);
    expect(pricedSize117(b, 'blue', blueSupplies(), factors(), false)).toBeNull();
  });

  it('normalizes legacy numeric strings and factors', () => {
    const model = legacyModel();
    need(model.recipe[0]).qty = '01.5';
    need(model.variants[0]).multiplier = '01.500';
    const localFactors = factors();
    need(localFactors[1]).multiplier = '02';
    expect(pricedSize117(fromModel117(model), 'legacy', supplies(), localFactors, false)).toMatchObject({ costCents: 638, priceCents: 1088 });
  });

  it('devuelve null cuando la presentación es gratuita junto a una compra base con precio', () => {
    const b = blueBouquet();
    need(b.sizes[1]).recipe.push({ materialId: 'azul', measure: 'unidad', qty: '1', alternatives: [] });
    const s = blueSupplies();
    need(need(s.get('azul')).presentations?.[0]).packagePriceCents = 0;
    expect(pricedSize117(b, 'blue', s, factors(), false)).toBeNull();
  });
});
