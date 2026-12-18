import { describe, expect, it } from 'vitest';
import type { Fields } from '../src/protocol/types';
import { validExtrasCatalog545 } from '../src/domain/addition-catalog117';
import type { Extra545, Ingredient545 } from '../src/domain/additions117';

type Row545 = { deleted: boolean; fields: Fields };
type Get545 = (
  entity: 'material' | 'model' | 'setting',
  id: string,
) => Promise<{ deleted: boolean; fields: Fields } | null>;

const DAY = '2026-12-18';

const asFields = (value: Record<string, unknown>): Fields =>
  value as unknown as Fields;

const row = (fields: Record<string, unknown>): Row545 => ({
  deleted: false,
  fields: asFields(fields),
});

const validIngredient: Ingredient545 = {
  materialId: 'rose',
  name: 'Rosa',
  recipeUnit: 'pieza',
  qty: '2',
  measure: 'unidad',
  unitsPerPackage: 2,
};

const validModelExtra: Extra545 = {
  kind: 'model',
  id: 'bouquet',
  name: 'Ramo',
  size: 'Normal',
  price: 1040,
  lines: [validIngredient],
};

const makeGet = (calls?: string[]): Get545 => {
  return async (entity, id) => {
    if (calls) {
      calls.push(`${entity}:${id}`);
    }

    if (entity === 'material') {
      if (id === 'rose') {
        return row({
          name: 'Rosa',
          kind: 'flor',
          recipeUnit: 'pieza',
          packagePriceCents: 300,
          unitsPerPackage: 1,
          applyFactor: true,
          active: true,
          synonyms: JSON.stringify([]),
          notes: 'synthetic-notes',
          presentations: JSON.stringify([
            {
              id: 'pack',
              label: 'Pack',
              unitsPerPackage: 2,
              packagePriceCents: 400,
              active: true,
            },
          ]),
        });
      }

      if (id === 'zinnia') {
        return row({
          name: 'Zinnia',
          kind: 'flor',
          recipeUnit: 'pieza',
          packagePriceCents: 100,
          unitsPerPackage: 1,
          applyFactor: false,
          active: true,
          synonyms: JSON.stringify([]),
          notes: 'synthetic-notes',
          presentations: JSON.stringify([
            {
              id: 'pack',
              label: 'Pack',
              unitsPerPackage: 1,
              packagePriceCents: 100,
              active: true,
            },
          ]),
        });
      }

      return null;
    }

    if (entity === 'model') {
      if (id === 'bouquet') {
        return row({
          name: 'Ramo',
          active: true,
          recipe: JSON.stringify([
            {
              materialId: 'rose',
              presentationId: 'pack',
              measure: 'unidad',
              qty: '2',
              alternatives: [],
            },
          ]),
          variants: JSON.stringify([
            { id: 'big', label: 'Grande', multiplier: '2' },
          ]),
        });
      }

      return null;
    }

    return null;
  };
};

describe('validExtrasCatalog545', () => {
  it('accepts empty, same-only, and unmatched null-material detail without lookup', async () => {
    const emptyCalls: string[] = [];
    const sameCalls: string[] = [];
    const nullMaterialCalls: string[] = [];

    const empty: Extra545[] = [];
    const same: Extra545[] = [{ kind: 'same' }];
    const unmatched: Extra545[] = [
      {
        kind: 'detail',
        name: 'Servicio',
        qty: 1,
        price: 250,
        free: false,
        materialId: null,
        unit: 'servicio',
      },
    ];

    await expect(
      validExtrasCatalog545(empty, makeGet(emptyCalls), DAY),
    ).resolves.toBe(true);
    await expect(
      validExtrasCatalog545(same, makeGet(sameCalls), DAY),
    ).resolves.toBe(true);
    await expect(
      validExtrasCatalog545(unmatched, makeGet(nullMaterialCalls), DAY),
    ).resolves.toBe(true);

    expect(emptyCalls).toEqual([]);
    expect(sameCalls).toEqual([]);
    expect(nullMaterialCalls).toEqual([]);
  });

  it('accepts a valid model with the catalog-derived price', async () => {
    await expect(
      validExtrasCatalog545([validModelExtra], makeGet(), DAY),
    ).resolves.toBe(true);
  });

  it('accepts a valid model with real setting factors', async () => {
    const baseGet = makeGet();
    const get = async (...args: Parameters<typeof baseGet>) => {
      const setting = await baseGet(...args);
      return setting ?? row({
        factors: JSON.stringify([
          { id: 'base', label: 'Base', multiplier: '2.6', isBase: true },
          { id: 'low', label: 'Low', multiplier: '1.75', isBase: false },
        ]),
      });
    };
    await expect(
      validExtrasCatalog545([validModelExtra], get, DAY),
    ).resolves.toBe(true);
  });

  it('rejects a fake model price', async () => {
    const forgedPrice: Extra545 = {
      ...validModelExtra,
      price: 1039,
    };

    await expect(
      validExtrasCatalog545([forgedPrice], makeGet(), DAY),
    ).resolves.toBe(false);
  });

  it('rejects a forged model id', async () => {
    const forgedId: Extra545 = {
      ...validModelExtra,
      id: 'forged-model',
    };

    await expect(
      validExtrasCatalog545([forgedId], makeGet(), DAY),
    ).resolves.toBe(false);
  });

  it('rejects changed ingredient quantities', async () => {
    const changedQty: Extra545 = {
      ...validModelExtra,
      lines: [
        {
          ...validIngredient,
          qty: '3',
        },
      ],
    };

    await expect(
      validExtrasCatalog545([changedQty], makeGet(), DAY),
    ).resolves.toBe(false);
  });

  it('accepts a free detail linked to an active non-factor material', async () => {
    const detail: Extra545 = {
      kind: 'detail',
      name: 'Zinnia',
      qty: 1,
      price: 0,
      free: true,
      materialId: 'zinnia',
      unit: 'pieza',
    };

    await expect(
      validExtrasCatalog545([detail], makeGet(), DAY),
    ).resolves.toBe(true);
  });

  it('rejects a free detail linked to an active factor material', async () => {
    const detail: Extra545 = {
      kind: 'detail',
      name: 'Rosa',
      qty: 1,
      price: 0,
      free: true,
      materialId: 'rose',
      unit: 'pieza',
    };

    await expect(
      validExtrasCatalog545([detail], makeGet(), DAY),
    ).resolves.toBe(false);
  });
});
