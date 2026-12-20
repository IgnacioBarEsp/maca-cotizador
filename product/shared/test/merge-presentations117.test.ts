import { describe, expect, it } from 'vitest';
import type { Material, Model } from '../src/domain/catalog';
import { JSON_FIELD_MAX_BYTES } from '../src/domain/dictionary';
import { purchaseFor, seasonPriceForUnits, selectablePresentations } from '../src/domain/material-presentations';
import { planMaterialMerge, resolveOriginReference } from '../src/domain/merge-presentations117';
import { linesFromModel } from '../src/domain/quote';

function makeTarget(): Material {
  return {
    id: 'mat-destino',
    name: 'Rosa destino ficticia',
    kind: 'flor',
    synonyms: ['rosa'],
    recipeUnit: 'tallo',
    packagePriceCents: 20000,
    unitsPerPackage: 10,
    applyFactor: true,
    active: true,
    icon: 'icono-destino',
    color: '#222222',
    colors: [{ id: 'rojo', label: 'Rojo destino', hex: '#ff0000', active: true }],
    presentations: [
      {
        id: 'p-destino',
        label: 'Caja destino',
        unitsPerPackage: 20,
        recipeUnit: 'caja',
        packagePriceCents: 30000,
        active: true,
      },
    ],
  };
}

function makeSource(): Material {
  return {
    id: 'mat-origen',
    name: 'Rosa origen ficticia',
    kind: 'flor',
    synonyms: ['rosa origen'],
    recipeUnit: 'tallo',
    packagePriceCents: 18000,
    unitsPerPackage: 12,
    seasonPriceCents: 21000,
    applyFactor: true,
    active: true,
    icon: 'icono-origen',
    color: '#111111',
    colors: [{ id: 'blanco', label: 'Blanco origen', hex: '#ffffff', active: true }],
    presentations: [
      {
        id: 'p-origen',
        label: 'Manojo origen',
        unitsPerPackage: 6,
        recipeUnit: 'manojo',
        packagePriceCents: 12000,
        active: true,
        colorId: 'blanco',
      },
      {
        id: 'p-pendiente',
        label: 'Pendiente origen',
        unitsPerPackage: 3,
        packagePriceCents: null,
        active: false,
      },
    ],
  };
}

function makeModel(): Model {
  return {
    id: 'mod-ramo',
    name: 'Ramo ficticio',
    recipe: [
      {
        materialId: 'mat-origen',
        measure: 'unidad',
        qty: '2',
        alternatives: ['m-otro'],
        note: 'nota origen',
        colorId: 'blanco',
      },
      {
        materialId: 'mat-destino',
        measure: 'unidad',
        qty: '1',
        alternatives: ['m-otro'],
        note: 'nota destino',
        presentationId: 'p-destino',
      },
      {
        materialId: 'm-otro',
        measure: 'paquete',
        qty: '0.5',
        alternatives: [],
        note: 'nota otro',
      },
    ],
    variants: [
      { id: 'v-jumbo', label: 'Jumbo', multiplier: '2' },
      {
        id: 'v-especial',
        label: 'Especial',
        multiplier: '1',
        recipe117: [
          {
            materialId: 'mat-origen',
            measure: 'paquete',
            qty: '0.5',
            alternatives: [],
            note: 'variante origen',
            presentationId: 'p-origen',
            colorId: 'blanco',
          },
        ],
      },
    ],
    active: true,
  };
}

describe('planMaterialMerge (#613)', () => {
  it('une fichas compatibles: conserva decoración destino, colores, base real, presentaciones previas y evidencia', () => {
    const source = makeSource();
    const target = makeTarget();
    const models = [makeModel()];
    const beforeInput = JSON.stringify({ source, target, models });

    const result = planMaterialMerge({ source, target, models });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result;

    expect(JSON.stringify({ source, target, models })).toBe(beforeInput);

    expect(plan.sourceMaterialId).toBe('mat-origen');
    expect(plan.targetMaterialId).toBe('mat-destino');
    expect(plan.target.name).toBe(target.name);
    expect(plan.target.icon).toBe('icono-destino');
    expect(plan.target.color).toBe('#222222');
    expect(plan.target.packagePriceCents).toBe(20000);
    expect(plan.target.unitsPerPackage).toBe(10);
    expect(plan.target.colors).toEqual([
      { id: 'rojo', label: 'Rojo destino', hex: '#ff0000', active: true },
      { id: 'blanco', label: 'Blanco origen', hex: '#ffffff', active: true },
    ]);
    expect(plan.target.presentations).toEqual([
      {
        id: 'p-destino',
        label: 'Caja destino',
        unitsPerPackage: 20,
        recipeUnit: 'caja',
        packagePriceCents: 30000,
        active: true,
      },
      {
        id: 'base-mat-destino',
        label: 'Rosa destino ficticia',
        unitsPerPackage: 10,
        recipeUnit: 'tallo',
        packagePriceCents: 20000,
        active: true,
        base: true,
      },
      {
        id: 'base-mat-origen',
        label: 'Rosa origen ficticia',
        unitsPerPackage: 12,
        recipeUnit: 'tallo',
        packagePriceCents: 18000,
        seasonPriceCents: 21000,
        active: true,
      },
      {
        id: 'p-origen',
        label: 'Manojo origen',
        unitsPerPackage: 6,
        recipeUnit: 'manojo',
        packagePriceCents: 12000,
        active: true,
        colorId: 'blanco',
      },
      {
        id: 'p-pendiente',
        label: 'Pendiente origen',
        unitsPerPackage: 3,
        recipeUnit: 'tallo',
        packagePriceCents: null,
        active: false,
      },
    ]);

    expect(plan.originMap).toEqual([
      {
        from: { materialId: 'mat-origen' },
        to: { materialId: 'mat-destino', presentationId: 'base-mat-origen' },
      },
      {
        from: { materialId: 'mat-origen', presentationId: 'p-origen', colorId: 'blanco' },
        to: { materialId: 'mat-destino', presentationId: 'p-origen', colorId: 'blanco' },
      },
      {
        from: { materialId: 'mat-origen', presentationId: 'p-pendiente' },
        to: { materialId: 'mat-destino', presentationId: 'p-pendiente' },
      },
      {
        from: { materialId: 'mat-origen', colorId: 'blanco' },
        to: { materialId: 'mat-destino', colorId: 'blanco' },
      },
    ]);

    expect(plan.models[0]!.recipe).toEqual([
      {
        materialId: 'mat-destino',
        measure: 'unidad',
        qty: '2',
        alternatives: ['m-otro'],
        note: 'nota origen',
        colorId: 'blanco',
        presentationId: 'base-mat-origen',
      },
      {
        materialId: 'mat-destino',
        measure: 'unidad',
        qty: '1',
        alternatives: ['m-otro'],
        note: 'nota destino',
        presentationId: 'p-destino',
      },
      {
        materialId: 'm-otro',
        measure: 'paquete',
        qty: '0.5',
        alternatives: [],
        note: 'nota otro',
      },
    ]);
    expect(plan.models[0]!.variants[0]).toEqual({ id: 'v-jumbo', label: 'Jumbo', multiplier: '2' });
    expect(plan.models[0]!.variants[1]!.recipe117).toEqual([
      {
        materialId: 'mat-destino',
        measure: 'paquete',
        qty: '0.5',
        alternatives: [],
        note: 'variante origen',
        presentationId: 'p-origen',
        colorId: 'blanco',
      },
    ]);

    expect(plan.rewrittenLines.map((entry) => [entry.modelId, entry.variantId ?? null, entry.lineIndex])).toEqual([
      ['mod-ramo', null, 0],
      ['mod-ramo', 'v-especial', 0],
    ]);
    expect(plan.rewrittenLines[0]!.before).toEqual(models[0]!.recipe[0]);
    expect(plan.rewrittenLines[0]!.after).toEqual(plan.models[0]!.recipe[0]);

    expect(plan.before.source).toEqual(source);
    expect(plan.before.target).toEqual(target);
    expect(plan.before.models).toEqual(models);
    expect(plan.after.target).toEqual(plan.target);
    expect(plan.after.models).toEqual(plan.models);

    expect(planMaterialMerge({ source, target, models })).toEqual(result);
  });

  it('resuelve colisiones de IDs con destino inequívoco y mapeo por material, presentación y color', () => {
    const target: Material = {
      id: 'mat-A',
      name: 'Destino colisión',
      kind: 'flor',
      synonyms: [],
      recipeUnit: 'tallo',
      packagePriceCents: 10000,
      unitsPerPackage: 10,
      applyFactor: true,
      active: true,
      colors: [{ id: 'rojo', label: 'Rojo destino', hex: '#ff0000', active: true }],
      presentations: [
        { id: 'p-comun', label: 'Común destino', unitsPerPackage: 10, packagePriceCents: 10000, active: true },
        { id: 'base-mat-B', label: 'Base ocupada', unitsPerPackage: 1, packagePriceCents: 100, active: true },
      ],
    };
    const source: Material = {
      id: 'mat-B',
      name: 'Origen colisión',
      kind: 'flor',
      synonyms: [],
      recipeUnit: 'tallo',
      packagePriceCents: 15000,
      unitsPerPackage: 5,
      applyFactor: true,
      active: true,
      colors: [
        { id: 'rojo', label: 'Rojo origen', hex: '#aa0000', active: true },
        { id: 'mat-B-rojo', label: 'Rojo ya existente origen', hex: '#123456', active: true },
      ],
      presentations: [
        {
          id: 'p-comun',
          label: 'Común origen',
          unitsPerPackage: 6,
          recipeUnit: 'manojo',
          packagePriceCents: 9000,
          active: true,
          colorId: 'rojo',
        },
      ],
    };
    const model: Model = {
      id: 'mod-colision',
      name: 'Modelo colisión',
      recipe: [
        { materialId: 'mat-B', measure: 'unidad', qty: '1.5', alternatives: ['m-otro'], note: 'origen con color', colorId: 'rojo' },
        { materialId: 'mat-A', measure: 'unidad', qty: '2', alternatives: [], note: 'destino con color', colorId: 'rojo', presentationId: 'p-comun' },
      ],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result;

    expect(plan.target.presentations).toEqual([
      { id: 'p-comun', label: 'Común destino', unitsPerPackage: 10, packagePriceCents: 10000, active: true },
      { id: 'base-mat-B', label: 'Base ocupada', unitsPerPackage: 1, packagePriceCents: 100, active: true },
      {
        id: 'base-mat-A',
        label: 'Destino colisión',
        unitsPerPackage: 10,
        recipeUnit: 'tallo',
        packagePriceCents: 10000,
        active: true,
        base: true,
      },
      {
        id: 'base-mat-B-2',
        label: 'Origen colisión',
        unitsPerPackage: 5,
        recipeUnit: 'tallo',
        packagePriceCents: 15000,
        active: true,
      },
      {
        id: 'mat-B-p-comun',
        label: 'Común origen',
        unitsPerPackage: 6,
        recipeUnit: 'manojo',
        packagePriceCents: 9000,
        active: true,
        colorId: 'mat-B-rojo-2',
      },
    ]);
    expect(plan.target.colors).toEqual([
      { id: 'rojo', label: 'Rojo destino', hex: '#ff0000', active: true },
      { id: 'mat-B-rojo-2', label: 'Rojo origen', hex: '#aa0000', active: true },
      { id: 'mat-B-rojo', label: 'Rojo ya existente origen', hex: '#123456', active: true },
    ]);
    expect(new Set(plan.target.presentations?.map((presentation) => presentation.id)).size).toBe(5);
    expect(new Set(plan.target.colors?.map((color) => color.id)).size).toBe(3);
    for (const presentation of plan.target.presentations ?? []) {
      expect(presentation.id).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
    }
    for (const color of plan.target.colors ?? []) {
      expect(color.id).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
    }

    expect(plan.originMap).toEqual([
      { from: { materialId: 'mat-B' }, to: { materialId: 'mat-A', presentationId: 'base-mat-B-2' } },
      {
        from: { materialId: 'mat-B', presentationId: 'p-comun', colorId: 'rojo' },
        to: { materialId: 'mat-A', presentationId: 'mat-B-p-comun', colorId: 'mat-B-rojo-2' },
      },
      {
        from: { materialId: 'mat-B', colorId: 'rojo' },
        to: { materialId: 'mat-A', colorId: 'mat-B-rojo-2' },
      },
      {
        from: { materialId: 'mat-B', colorId: 'mat-B-rojo' },
        to: { materialId: 'mat-A', colorId: 'mat-B-rojo' },
      },
    ]);

    expect(plan.models[0]!.recipe).toEqual([
      {
        materialId: 'mat-A',
        measure: 'unidad',
        qty: '1.5',
        alternatives: ['m-otro'],
        note: 'origen con color',
        colorId: 'mat-B-rojo-2',
        presentationId: 'base-mat-B-2',
      },
      {
        materialId: 'mat-A',
        measure: 'unidad',
        qty: '2',
        alternatives: [],
        note: 'destino con color',
        colorId: 'rojo',
        presentationId: 'p-comun',
      },
    ]);
  });

  it('comparte un color idéntico sin duplicarlo y mantiene qty, medida y notas en recetas de variante', () => {
    const target = makeTarget();
    const source: Material = {
      ...makeSource(),
      colors: [{ id: 'rojo', label: 'Rojo destino', hex: '#ff0000', active: true }],
      presentations: [
        { id: 'p-origen', label: 'Manojo origen', unitsPerPackage: 6, recipeUnit: 'manojo', packagePriceCents: 12000, active: true },
      ],
    };
    const model: Model = {
      id: 'mod-tamanos',
      name: 'Tamaños ficticios',
      recipe: [{ materialId: 'mat-destino', measure: 'unidad', qty: '1', alternatives: [], note: 'base' }],
      variants: [
        { id: 'v-sin-receta', label: 'Sin receta', multiplier: '1.5' },
        {
          id: 'v-con-receta',
          label: 'Con receta',
          multiplier: '1',
          recipe117: [
            { materialId: 'mat-origen', measure: 'unidad', qty: '3.25', alternatives: ['m-otro'], note: 'nota variante base', colorId: 'rojo' },
            { materialId: 'mat-origen', measure: 'paquete', qty: '0.5', alternatives: [], note: 'nota variante presentación', presentationId: 'p-origen' },
          ],
        },
      ],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result;

    expect(plan.target.colors).toEqual([{ id: 'rojo', label: 'Rojo destino', hex: '#ff0000', active: true }]);
    expect(plan.originMap).toContainEqual({
      from: { materialId: 'mat-origen', colorId: 'rojo' },
      to: { materialId: 'mat-destino', colorId: 'rojo' },
    });
    expect(plan.target.presentations).toEqual([
      { id: 'p-destino', label: 'Caja destino', unitsPerPackage: 20, recipeUnit: 'caja', packagePriceCents: 30000, active: true },
      {
        id: 'base-mat-destino',
        label: 'Rosa destino ficticia',
        unitsPerPackage: 10,
        recipeUnit: 'tallo',
        packagePriceCents: 20000,
        active: true,
        base: true,
      },
      {
        id: 'base-mat-origen',
        label: 'Rosa origen ficticia',
        unitsPerPackage: 12,
        recipeUnit: 'tallo',
        packagePriceCents: 18000,
        seasonPriceCents: 21000,
        active: true,
      },
      { id: 'p-origen', label: 'Manojo origen', unitsPerPackage: 6, recipeUnit: 'manojo', packagePriceCents: 12000, active: true },
    ]);
    expect(plan.models[0]!.recipe).toEqual([
      {
        materialId: 'mat-destino',
        measure: 'unidad',
        qty: '1',
        alternatives: [],
        note: 'base',
        presentationId: 'base-mat-destino',
      },
    ]);
    expect(plan.models[0]!.variants[0]).toEqual({ id: 'v-sin-receta', label: 'Sin receta', multiplier: '1.5' });
    expect(plan.models[0]!.variants[1]!.multiplier).toBe('1');
    expect(plan.models[0]!.variants[1]!.label).toBe('Con receta');
    expect(plan.models[0]!.variants[1]!.recipe117).toEqual([
      {
        materialId: 'mat-destino',
        measure: 'unidad',
        qty: '3.25',
        alternatives: ['m-otro'],
        note: 'nota variante base',
        colorId: 'rojo',
        presentationId: 'base-mat-origen',
      },
      {
        materialId: 'mat-destino',
        measure: 'paquete',
        qty: '0.5',
        alternatives: [],
        note: 'nota variante presentación',
        presentationId: 'p-origen',
      },
    ]);
    expect(plan.rewrittenLines).toEqual([
      expect.objectContaining({ modelId: 'mod-tamanos', lineIndex: 0 }),
      expect.objectContaining({ modelId: 'mod-tamanos', variantId: 'v-con-receta', lineIndex: 0 }),
      expect.objectContaining({ modelId: 'mod-tamanos', variantId: 'v-con-receta', lineIndex: 1 }),
    ]);
  });

  it('valida IDs, tipo, factor, base y condiciones de temporada con diagnósticos concretos', () => {
    const source = makeSource();
    const target = makeTarget();
    const models = [makeModel()];

    const kind = planMaterialMerge({ source: { ...source, kind: 'follaje' }, target, models });
    expect(kind.ok).toBe(false);
    if (!kind.ok) expect(kind.diagnostics).toContainEqual(expect.objectContaining({ code: 'kind_mismatch', field: 'kind' }));

    const factor = planMaterialMerge({ source: { ...source, applyFactor: false }, target, models });
    expect(factor.ok).toBe(false);
    if (!factor.ok) expect(factor.diagnostics).toContainEqual(expect.objectContaining({ code: 'factor_mismatch', field: 'applyFactor' }));

    const same = planMaterialMerge({ source: { ...source, id: target.id }, target, models });
    expect(same.ok).toBe(false);
    if (!same.ok) expect(same.diagnostics).toContainEqual(expect.objectContaining({ code: 'same_material' }));

    const badId = planMaterialMerge({ source: { ...source, id: 'id con espacio' }, target, models });
    expect(badId.ok).toBe(false);
    if (!badId.ok) expect(badId.diagnostics).toContainEqual(expect.objectContaining({ code: 'invalid_id', field: 'id' }));

    const duplicatePresentation = planMaterialMerge({
      source: {
        ...source,
        presentations: [
          { id: 'p-origen', label: 'Manojo origen', unitsPerPackage: 6, packagePriceCents: 12000, active: true },
          { id: 'p-origen', label: 'Otro', unitsPerPackage: 1, packagePriceCents: 100, active: true },
        ],
      },
      target,
      models,
    });
    expect(duplicatePresentation.ok).toBe(false);
    if (!duplicatePresentation.ok) {
      expect(duplicatePresentation.diagnostics).toContainEqual(expect.objectContaining({ code: 'duplicate_presentation_id', presentationId: 'p-origen' }));
    }

    const badBase = planMaterialMerge({
      source: { ...source, packagePriceCents: null as unknown as number },
      target,
      models,
    });
    expect(badBase.ok).toBe(false);
    if (!badBase.ok) expect(badBase.diagnostics).toContainEqual(expect.objectContaining({ code: 'invalid_base_purchase', field: 'packagePriceCents' }));

    const badSeasonPrice = planMaterialMerge({
      source: { ...source, seasonPriceCents: -1 },
      target,
      models,
    });
    expect(badSeasonPrice.ok).toBe(false);
    if (!badSeasonPrice.ok) expect(badSeasonPrice.diagnostics).toContainEqual(expect.objectContaining({ code: 'invalid_season', field: 'seasonPriceCents' }));

    const differentSeason = planMaterialMerge({
      source: { ...source, seasonUntil117: '2026-12-31' },
      target: { ...target, seasonUntil117: '2027-01-31' },
      models,
    });
    expect(differentSeason.ok).toBe(false);
    if (!differentSeason.ok) {
      expect(differentSeason.diagnostics).toContainEqual(expect.objectContaining({ code: 'season_not_representable', field: 'seasonUntil117' }));
    }

    const sourceWithoutDate = planMaterialMerge({
      source,
      target: { ...target, seasonUntil117: '2027-01-31' },
      models,
    });
    expect(sourceWithoutDate.ok).toBe(true);
    if (sourceWithoutDate.ok) {
      expect(sourceWithoutDate.plan.target.presentations?.find((presentation) => presentation.id === 'base-mat-origen')).toEqual(
        expect.objectContaining({ seasonPriceCents: 21000, packagePriceCents: 18000, unitsPerPackage: 12, recipeUnit: 'tallo' }),
      );
    }

    const sameSeason = planMaterialMerge({
      source: { ...source, seasonUntil117: '2027-01-31' },
      target: { ...target, seasonUntil117: '2027-01-31' },
      models,
    });
    expect(sameSeason.ok).toBe(false);
    if (!sameSeason.ok) {
      expect(sameSeason.diagnostics).toContainEqual(expect.objectContaining({
        code: 'season_not_representable',
        field: 'seasonUntil117',
        message: expect.stringContaining('aunque las fechas coincidan'),
      }));
    }
  });

  it('copia la unidad efectiva del origen en presentaciones que heredaban unidad, con variante y precio', () => {
    const source: Material = {
      ...makeSource(),
      recipeUnit: 'manojo',
      presentations: [
        {
          id: 'p-hereda',
          label: 'Hereda unidad origen',
          unitsPerPackage: 4,
          packagePriceCents: 8000,
          seasonPriceCents: 9000,
          active: true,
        },
      ],
    };
    const target: Material = { ...makeTarget(), recipeUnit: 'tallo' };
    const model: Model = {
      id: 'mod-unidad',
      name: 'Modelo unidad efectiva',
      recipe: [
        { materialId: source.id, measure: 'unidad', qty: '1.5', alternatives: [], presentationId: 'p-hereda' },
      ],
      variants: [
        {
          id: 'v-unidad',
          label: 'Variante unidad',
          multiplier: '1',
          recipe117: [
            { materialId: source.id, measure: 'paquete', qty: '2.25', alternatives: [], presentationId: 'p-hereda' },
          ],
        },
      ],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result;

    expect(plan.target.presentations?.find((presentation) => presentation.id === 'p-hereda')).toEqual(
      expect.objectContaining({ recipeUnit: 'manojo', unitsPerPackage: 4, packagePriceCents: 8000, seasonPriceCents: 9000 }),
    );
    expect(plan.target.presentations?.find((presentation) => presentation.id === 'base-mat-origen')).toEqual(
      expect.objectContaining({ recipeUnit: 'manojo' }),
    );
    expect(plan.models[0]!.recipe[0]).toEqual(expect.objectContaining({
      materialId: target.id,
      presentationId: 'p-hereda',
      qty: '1.5',
      measure: 'unidad',
    }));
    expect(plan.models[0]!.variants[0]!.recipe117?.[0]).toEqual(expect.objectContaining({
      materialId: target.id,
      presentationId: 'p-hereda',
      qty: '2.25',
      measure: 'paquete',
    }));
    for (const useSeasonPrices of [false, true]) {
      const before = purchaseFor(source, 'p-hereda', useSeasonPrices);
      const after = purchaseFor(plan.target, 'p-hereda', useSeasonPrices);
      expect({
        packagePriceCents: after.packagePriceCents,
        unitsPerPackage: after.unitsPerPackage,
        seasonApplied: after.seasonApplied,
        otherPriceCents: after.otherPriceCents,
      }).toEqual({
        packagePriceCents: before.packagePriceCents,
        unitsPerPackage: before.unitsPerPackage,
        seasonApplied: before.seasonApplied,
        otherPriceCents: before.otherPriceCents,
      });
    }
  });

  it('materializa dos legados en exactamente dos opciones visibles con IDs, nombres y ambas referencias', () => {
    const target: Material = {
      id: 'leg-destino',
      name: 'Destino legado',
      kind: 'flor',
      synonyms: [],
      recipeUnit: 'tallo',
      packagePriceCents: 12000,
      unitsPerPackage: 6,
      seasonPriceCents: 15000,
      applyFactor: true,
      active: true,
      icon: 'icono-destino-legado',
      color: '#abcdef',
      colors: [{ id: 'rojo', label: 'Rojo destino', hex: '#ff0000', active: true }],
    };
    const source: Material = {
      id: 'leg-origen',
      name: 'Origen legado',
      kind: 'flor',
      synonyms: [],
      recipeUnit: 'manojo',
      packagePriceCents: 9000,
      unitsPerPackage: 3,
      seasonPriceCents: 11000,
      applyFactor: true,
      active: true,
      icon: 'icono-origen-legado',
      color: '#000000',
    };
    const model: Model = {
      id: 'mod-legado',
      name: 'Modelo legado',
      recipe: [
        { materialId: source.id, measure: 'unidad', qty: '2.250', alternatives: ['otro'], note: 'origen base' },
        { materialId: target.id, measure: 'paquete', qty: '1.5', alternatives: [], note: 'destino base', colorId: 'rojo' },
      ],
      variants: [
        {
          id: 'v-legado',
          label: 'Variante legado',
          multiplier: '1',
          recipe117: [
            { materialId: source.id, measure: 'paquete', qty: '0.75', alternatives: [], note: 'variante origen' },
            { materialId: target.id, measure: 'unidad', qty: '3', alternatives: ['otro'], note: 'variante destino' },
          ],
        },
      ],
      active: true,
    };
    const beforeInput = JSON.stringify({ source, target, models: [model] });

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result;

    expect(JSON.stringify({ source, target, models: [model] })).toBe(beforeInput);
    expect(plan.target.icon).toBe('icono-destino-legado');
    expect(plan.target.color).toBe('#abcdef');
    expect(plan.target.presentations).toEqual([
      {
        id: 'base-leg-destino',
        label: 'Destino legado',
        unitsPerPackage: 6,
        recipeUnit: 'tallo',
        packagePriceCents: 12000,
        seasonPriceCents: 15000,
        active: true,
        base: true,
      },
      {
        id: 'base-leg-origen',
        label: 'Origen legado',
        unitsPerPackage: 3,
        recipeUnit: 'manojo',
        packagePriceCents: 9000,
        seasonPriceCents: 11000,
        active: true,
      },
    ]);
    expect(plan.target.presentations?.map((presentation) => presentation.id)).toEqual([
      'base-leg-destino',
      'base-leg-origen',
    ]);
    expect(selectablePresentations(plan.target).map((presentation) => presentation.id)).toEqual([
      'base-leg-destino',
      'base-leg-origen',
    ]);
    for (const presentation of plan.target.presentations ?? []) {
      expect(presentation.label).not.toContain(presentation.id);
      expect(presentation.label).not.toContain('compra base');
    }
    expect(plan.originMap[0]).toEqual({
      from: { materialId: 'leg-origen' },
      to: { materialId: 'leg-destino', presentationId: 'base-leg-origen' },
    });
    expect(plan.models[0]!.recipe).toEqual([
      {
        materialId: 'leg-destino',
        measure: 'unidad',
        qty: '2.250',
        alternatives: ['otro'],
        note: 'origen base',
        presentationId: 'base-leg-origen',
      },
      {
        materialId: 'leg-destino',
        measure: 'paquete',
        qty: '1.5',
        alternatives: [],
        note: 'destino base',
        colorId: 'rojo',
        presentationId: 'base-leg-destino',
      },
    ]);
    expect(plan.models[0]!.variants[0]!.recipe117).toEqual([
      {
        materialId: 'leg-destino',
        measure: 'paquete',
        qty: '0.75',
        alternatives: [],
        note: 'variante origen',
        presentationId: 'base-leg-origen',
      },
      {
        materialId: 'leg-destino',
        measure: 'unidad',
        qty: '3',
        alternatives: ['otro'],
        note: 'variante destino',
        presentationId: 'base-leg-destino',
      },
    ]);
    expect(plan.rewrittenLines.map((entry) => [entry.modelId, entry.variantId ?? null, entry.lineIndex])).toEqual([
      ['mod-legado', null, 0],
      ['mod-legado', null, 1],
      ['mod-legado', 'v-legado', 0],
      ['mod-legado', 'v-legado', 1],
    ]);
    expect(plan.before.source).toEqual(source);
    expect(plan.before.target).toEqual(target);
    expect(plan.before.models).toEqual([model]);
    expect(plan.after.target).toEqual(plan.target);
    expect(plan.after.models).toEqual(plan.models);

    for (const useSeasonPrices of [false, true]) {
      const sourceBefore = purchaseFor(source, null, useSeasonPrices);
      const sourceAfter = purchaseFor(plan.target, 'base-leg-origen', useSeasonPrices);
      expect({
        packagePriceCents: sourceAfter.packagePriceCents,
        unitsPerPackage: sourceAfter.unitsPerPackage,
        seasonApplied: sourceAfter.seasonApplied,
        otherPriceCents: sourceAfter.otherPriceCents,
      }).toEqual({
        packagePriceCents: sourceBefore.packagePriceCents,
        unitsPerPackage: sourceBefore.unitsPerPackage,
        seasonApplied: sourceBefore.seasonApplied,
        otherPriceCents: sourceBefore.otherPriceCents,
      });
    }
    const targetWithOwnClock = { ...plan.target, seasonActive117: true };
    const targetBeforeWithClock = { ...target, seasonActive117: true };
    for (const useSeasonPrices of [false, true]) {
      const before = purchaseFor(targetBeforeWithClock, null, useSeasonPrices);
      const after = purchaseFor(targetWithOwnClock, 'base-leg-destino', useSeasonPrices);
      expect({
        packagePriceCents: after.packagePriceCents,
        unitsPerPackage: after.unitsPerPackage,
        seasonApplied: after.seasonApplied,
        otherPriceCents: after.otherPriceCents,
      }).toEqual({
        packagePriceCents: before.packagePriceCents,
        unitsPerPackage: before.unitsPerPackage,
        seasonApplied: before.seasonApplied,
        otherPriceCents: before.otherPriceCents,
      });
    }
  });

  it('reutiliza base:true existente en destino y mapea la paridad de base:true en origen sin duplicar', () => {
    const target: Material = {
      ...makeTarget(),
      seasonPriceCents: 25000,
      presentations: [
        {
          id: 'base-destino-propia',
          label: 'Base propia destino',
          unitsPerPackage: 10,
          recipeUnit: 'tallo',
          packagePriceCents: 20000,
          seasonPriceCents: 25000,
          active: true,
          base: true,
        },
      ],
    };
    const source: Material = {
      ...makeSource(),
      seasonPriceCents: 16000,
      presentations: [
        {
          id: 'base-origen-propia',
          label: 'Base propia origen',
          unitsPerPackage: 12,
          recipeUnit: 'tallo',
          packagePriceCents: 18000,
          seasonPriceCents: 16000,
          active: true,
          base: true,
        },
        {
          id: 'p-extra-origen',
          label: 'Extra origen',
          unitsPerPackage: 2,
          packagePriceCents: 5000,
          active: true,
        },
      ],
    };
    const model: Model = {
      id: 'mod-bases-previas',
      name: 'Bases previas',
      recipe: [
        { materialId: source.id, measure: 'unidad', qty: '2', alternatives: [], note: 'origen base implícita' },
        { materialId: source.id, measure: 'unidad', qty: '1', alternatives: [], note: 'origen base explícita', presentationId: 'base-origen-propia' },
        { materialId: source.id, measure: 'unidad', qty: '0.5', alternatives: [], note: 'origen extra', presentationId: 'p-extra-origen' },
        { materialId: target.id, measure: 'unidad', qty: '3', alternatives: [], note: 'destino base implícita' },
      ],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result;

    expect(plan.target.presentations).toEqual([
      {
        id: 'base-destino-propia',
        label: 'Base propia destino',
        unitsPerPackage: 10,
        recipeUnit: 'tallo',
        packagePriceCents: 20000,
        seasonPriceCents: 25000,
        active: true,
        base: true,
      },
      {
        id: 'base-origen-propia',
        label: 'Base propia origen',
        unitsPerPackage: 12,
        recipeUnit: 'tallo',
        packagePriceCents: 18000,
        seasonPriceCents: 16000,
        active: true,
      },
      {
        id: 'p-extra-origen',
        label: 'Extra origen',
        unitsPerPackage: 2,
        recipeUnit: 'tallo',
        packagePriceCents: 5000,
        active: true,
      },
    ]);
    expect(plan.target.presentations?.filter((presentation) => presentation.base === true)).toHaveLength(1);
    expect(plan.target.presentations?.some((presentation) => presentation.id === 'base-mat-destino')).toBe(false);
    expect(plan.target.presentations?.some((presentation) => presentation.id === 'base-mat-origen')).toBe(false);
    expect(plan.originMap.slice(0, 3)).toEqual([
      {
        from: { materialId: 'mat-origen' },
        to: { materialId: 'mat-destino', presentationId: 'base-origen-propia' },
      },
      {
        from: { materialId: 'mat-origen', presentationId: 'base-origen-propia' },
        to: { materialId: 'mat-destino', presentationId: 'base-origen-propia' },
      },
      {
        from: { materialId: 'mat-origen', presentationId: 'p-extra-origen' },
        to: { materialId: 'mat-destino', presentationId: 'p-extra-origen' },
      },
    ]);
    expect(plan.models[0]!.recipe.map((line) => line.presentationId)).toEqual([
      'base-origen-propia',
      'base-origen-propia',
      'p-extra-origen',
      'base-destino-propia',
    ]);
    expect(plan.models[0]!.recipe.map((line) => [line.qty, line.measure, line.note])).toEqual([
      ['2', 'unidad', 'origen base implícita'],
      ['1', 'unidad', 'origen base explícita'],
      ['0.5', 'unidad', 'origen extra'],
      ['3', 'unidad', 'destino base implícita'],
    ]);
  });

  it('documenta el ciclo de temporada: diagnostica fecha de origen no representable y no bloquea fecha sin precio', () => {
    const source = makeSource();
    const target = makeTarget();
    const models = [makeModel()];

    const equalDate = planMaterialMerge({
      source: { ...source, seasonUntil117: '2027-01-31' },
      target: { ...target, seasonUntil117: '2027-01-31' },
      models,
    });
    expect(equalDate.ok).toBe(false);
    if (!equalDate.ok) {
      const diagnostic = equalDate.diagnostics.find((entry) => entry.code === 'season_not_representable');
      expect(diagnostic).toEqual(expect.objectContaining({
        materialId: 'mat-origen',
        field: 'seasonUntil117',
      }));
      expect(diagnostic?.message).toContain('No se cambió ningún precio');
      expect(diagnostic?.message).toMatch(/ajusta manualmente|quítale la temporada/);
    }

    const dateWithoutPrice: Material = {
      ...source,
      seasonUntil117: '2026-12-31',
      seasonPriceCents: undefined,
    };
    const dateOnly = planMaterialMerge({
      source: dateWithoutPrice,
      target: { ...target, seasonUntil117: '2027-01-31' },
      models,
    });
    expect(dateOnly.ok).toBe(true);
    if (dateOnly.ok) {
      expect(dateOnly.plan.target.seasonUntil117).toBe('2027-01-31');
      expect(dateOnly.plan.target.presentations?.find((presentation) => presentation.id === 'base-mat-origen')?.seasonPriceCents).toBeUndefined();
    }

    const globalPresentationSeason: Material = {
      ...source,
      seasonUntil117: '2026-12-31',
      seasonPriceCents: undefined,
      presentations: [
        {
          ...source.presentations![0]!,
          seasonPriceCents: 14000,
        },
      ],
    };
    const representable = planMaterialMerge({
      source: globalPresentationSeason,
      target: { ...target, seasonUntil117: '2027-01-31' },
      models: [makeModel()],
    });
    expect(representable.ok).toBe(true);
    if (representable.ok) {
      for (const useSeasonPrices of [false, true]) {
        const before = purchaseFor(globalPresentationSeason, 'p-origen', useSeasonPrices);
        const after = purchaseFor(representable.plan.target, 'p-origen', useSeasonPrices);
        expect({
          packagePriceCents: after.packagePriceCents,
          unitsPerPackage: after.unitsPerPackage,
          seasonApplied: after.seasonApplied,
          otherPriceCents: after.otherPriceCents,
        }).toEqual({
          packagePriceCents: before.packagePriceCents,
          unitsPerPackage: before.unitsPerPackage,
          seasonApplied: before.seasonApplied,
          otherPriceCents: before.otherPriceCents,
        });
      }
    }
  });

  it('rechaza alternativas y colores ambiguos sin elegir en silencio ni devolver plan', () => {
    const source = makeSource();
    const target = makeTarget();

    const selfAlternativeModel: Model = {
      id: 'mod-alt',
      name: 'Alternativa ambigua',
      recipe: [{ materialId: 'mat-origen', measure: 'unidad', qty: '1', alternatives: ['mat-destino'], note: 'no elegir' }],
      variants: [],
      active: true,
    };
    const selfAlternative = planMaterialMerge({ source, target, models: [selfAlternativeModel] });
    expect(selfAlternative.ok).toBe(false);
    if (!selfAlternative.ok) {
      expect(selfAlternative.diagnostics).toContainEqual(expect.objectContaining({
        code: 'ambiguous_alternative',
        modelId: 'mod-alt',
        lineIndex: 0,
        field: 'alternatives',
      }));
      expect(Object.hasOwn(selfAlternative, 'plan')).toBe(false);
    }

    const duplicateAlternativeModel: Model = {
      id: 'mod-alt-var',
      name: 'Variante alternativa ambigua',
      recipe: [{ materialId: 'm-otro', measure: 'unidad', qty: '1', alternatives: [] }],
      variants: [{
        id: 'v1',
        label: 'V1',
        multiplier: '1',
        recipe117: [{ materialId: 'm-otro', measure: 'unidad', qty: '1', alternatives: ['mat-origen', 'mat-destino'] }],
      }],
      active: true,
    };
    const duplicateAlternative = planMaterialMerge({ source, target, models: [duplicateAlternativeModel] });
    expect(duplicateAlternative.ok).toBe(false);
    if (!duplicateAlternative.ok) {
      expect(duplicateAlternative.diagnostics).toContainEqual(expect.objectContaining({
        code: 'ambiguous_alternative',
        modelId: 'mod-alt-var',
        variantId: 'v1',
        lineIndex: 0,
      }));
    }

    const sourceWithoutColors: Material = { ...source, colors: [], presentations: [] };
    const colorCollisionModel: Model = {
      id: 'mod-color',
      name: 'Color ambiguo',
      recipe: [{ materialId: 'mat-origen', measure: 'unidad', qty: '1', alternatives: [], colorId: 'rojo' }],
      variants: [],
      active: true,
    };
    const colorCollision = planMaterialMerge({ source: sourceWithoutColors, target, models: [colorCollisionModel] });
    expect(colorCollision.ok).toBe(false);
    if (!colorCollision.ok) {
      expect(colorCollision.diagnostics).toContainEqual(expect.objectContaining({
        code: 'ambiguous_color',
        colorId: 'rojo',
        modelId: 'mod-color',
        lineIndex: 0,
      }));
    }

    const missingColorModel: Model = {
      id: 'mod-color-falta',
      name: 'Color ausente',
      recipe: [{ materialId: 'mat-origen', measure: 'unidad', qty: '1', alternatives: [], colorId: 'fantasma' }],
      variants: [],
      active: true,
    };
    const missingColor = planMaterialMerge({ source: sourceWithoutColors, target, models: [missingColorModel] });
    expect(missingColor.ok).toBe(false);
    if (!missingColor.ok) {
      expect(missingColor.diagnostics).toContainEqual(expect.objectContaining({ code: 'missing_color', colorId: 'fantasma' }));
    }

    const presentationColorModel: Model = {
      id: 'mod-color-presentacion',
      name: 'Color de presentación',
      recipe: [{ materialId: 'mat-origen', measure: 'unidad', qty: '1', alternatives: [], presentationId: 'p-origen' }],
      variants: [],
      active: true,
    };
    const presentationColor = planMaterialMerge({ source, target, models: [presentationColorModel] });
    expect(presentationColor.ok).toBe(false);
    if (!presentationColor.ok) {
      expect(presentationColor.diagnostics).toContainEqual(expect.objectContaining({
        code: 'ambiguous_color',
        materialId: 'mat-origen',
        presentationId: 'p-origen',
        colorId: 'blanco',
      }));
    }

    const missingPresentationModel: Model = {
      id: 'mod-presentacion-falta',
      name: 'Presentación ausente',
      recipe: [{ materialId: 'mat-origen', measure: 'unidad', qty: '1', alternatives: [], presentationId: 'p-inexistente' }],
      variants: [],
      active: true,
    };
    const missingPresentation = planMaterialMerge({ source, target, models: [missingPresentationModel] });
    expect(missingPresentation.ok).toBe(false);
    if (!missingPresentation.ok) {
      expect(missingPresentation.diagnostics).toContainEqual(expect.objectContaining({
        code: 'missing_presentation',
        presentationId: 'p-inexistente',
        modelId: 'mod-presentacion-falta',
      }));
    }
  });

  it('rechaza una alternativa al origen cuya compra base no equivale a la destino con diagnóstico accionable', () => {
    const source: Material = { ...makeSource(), colors: [], presentations: [] };
    const target: Material = { ...makeTarget(), colors: [], presentations: [] };
    const model: Model = {
      id: 'mod-alternativa-no-equivalente',
      name: 'Alternativa no equivalente',
      recipe: [{
        materialId: 'm-otro',
        measure: 'unidad',
        qty: '1',
        alternatives: [source.id],
        note: 'no reemplazar en silencio',
      }],
      variants: [],
      active: true,
    };
    const beforeInput = JSON.stringify({ source, target, models: [model] });

    const result = planMaterialMerge({ source, target, models: [model] });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      const diagnostic = result.diagnostics.find((entry) => entry.code === 'alternative_not_equivalent');
      expect(diagnostic).toEqual(expect.objectContaining({
        materialId: source.id,
        field: 'alternatives',
        modelId: 'mod-alternativa-no-equivalente',
        lineIndex: 0,
      }));
      expect(diagnostic?.message).toContain(source.id);
      expect(diagnostic?.message).toContain(target.id);
      expect(diagnostic?.message).toMatch(/compra base|Iguala|quita/);
      expect(Object.hasOwn(result, 'plan')).toBe(false);
    }
    expect(JSON.stringify({ source, target, models: [model] })).toBe(beforeInput);
  });

  it('permite reemplazar una alternativa solo si la compra base es demostrablemente equivalente y preserva la forma canónica', () => {
    const source: Material = {
      ...makeSource(),
      packagePriceCents: 20000,
      unitsPerPackage: 10,
      seasonPriceCents: 25000,
      colors: [],
      presentations: [],
    };
    const target: Material = {
      ...makeTarget(),
      packagePriceCents: 20000,
      unitsPerPackage: 10,
      seasonPriceCents: 25000,
      colors: [],
      presentations: [],
    };
    const model: Model = {
      id: 'mod-alternativa-equivalente',
      name: 'Alternativa equivalente',
      recipe: [{
        materialId: 'm-otro',
        measure: 'unidad',
        qty: '1',
        alternatives: [source.id],
        note: 'reemplazo equivalente',
      }],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const line = result.plan.models[0]!.recipe[0]!;
    expect(line).toEqual({
      materialId: 'm-otro',
      measure: 'unidad',
      qty: '1',
      alternatives: [target.id],
      note: 'reemplazo equivalente',
    });
    expect(Object.hasOwn(line, 'presentationId')).toBe(false);
    expect(Object.hasOwn(line, 'colorId')).toBe(false);
  });

  it('rechaza unir fichas con estado activo diferente porque cambia la disponibilidad', () => {
    const source: Material = { ...makeSource(), active: false, colors: [], presentations: [] };
    const target: Material = { ...makeTarget(), active: true, colors: [], presentations: [] };
    const model: Model = {
      id: 'mod-disponibilidad',
      name: 'Disponibilidad distinta',
      recipe: [{ materialId: 'm-otro', measure: 'unidad', qty: '1', alternatives: [] }],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      const diagnostic = result.diagnostics.find((entry) => entry.code === 'active_mismatch');
      expect(diagnostic).toEqual(expect.objectContaining({
        materialId: source.id,
        field: 'active',
      }));
      expect(diagnostic?.message).toMatch(/disponibilidad|activo|inactivo/);
      expect(Object.hasOwn(result, 'plan')).toBe(false);
    }
  });

  it('rechaza la lista final de más de 60 colores', () => {
    const colorsFor = (prefix: string, count: number) => Array.from({ length: count }, (_, index) => ({
      id: `${prefix}-color-${index + 1}`,
      label: `Color ${prefix} ${index + 1}`,
      hex: '#123456',
      active: true,
    }));
    const source: Material = { ...makeSource(), colors: colorsFor('origen', 31), presentations: [] };
    const target: Material = { ...makeTarget(), colors: colorsFor('destino', 30), presentations: [] };
    const model: Model = {
      id: 'mod-colores-tope',
      name: 'Tope colores',
      recipe: [{ materialId: 'm-otro', measure: 'unidad', qty: '1', alternatives: [] }],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.diagnostics).toContainEqual(expect.objectContaining({
        code: 'too_many_colors',
        field: 'colors',
        message: expect.stringContaining('60'),
      }));
      expect(Object.hasOwn(result, 'plan')).toBe(false);
    }
  });

  it('rechaza la lista final de más de 60 presentaciones', () => {
    const presentationsFor = (prefix: string, count: number) => Array.from({ length: count }, (_, index) => ({
      id: `${prefix}-presentacion-${index + 1}`,
      label: `Presentación ${prefix} ${index + 1}`,
      unitsPerPackage: 1,
      packagePriceCents: 1000,
      active: true,
      ...(index === 0 ? { base: true as const } : {}),
    }));
    const source: Material = { ...makeSource(), colors: [], presentations: presentationsFor('origen', 31) };
    const target: Material = { ...makeTarget(), colors: [], presentations: presentationsFor('destino', 30) };
    const model: Model = {
      id: 'mod-presentaciones-tope',
      name: 'Tope presentaciones',
      recipe: [{ materialId: 'm-otro', measure: 'unidad', qty: '1', alternatives: [] }],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.diagnostics).toContainEqual(expect.objectContaining({
        code: 'too_many_presentations',
        field: 'presentations',
        message: expect.stringContaining('60'),
      }));
      expect(Object.hasOwn(result, 'plan')).toBe(false);
    }
  });

  it('rechaza colores cuyo JSON final supera 16 KB aunque sean 60 o menos', () => {
    const idFor = (prefix: string, index: number) => `${prefix}${String(index + 1).padStart(2, '0')}${'x'.repeat(61)}`;
    const colorsFor = (prefix: string) => Array.from({ length: 30 }, (_, index) => ({
      id: idFor(prefix, index),
      label: 'é'.repeat(120),
      hex: '#abcdef',
      active: true,
    }));
    const source: Material = { ...makeSource(), colors: colorsFor('s'), presentations: [] };
    const target: Material = { ...makeTarget(), colors: colorsFor('d'), presentations: [] };
    const model: Model = {
      id: 'mod-colores-tamano',
      name: 'Tamaño colores',
      recipe: [{ materialId: 'm-otro', measure: 'unidad', qty: '1', alternatives: [] }],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.diagnostics).toContainEqual(expect.objectContaining({
        code: 'colors_json_too_large',
        field: 'colors',
        message: expect.stringContaining('16 KB'),
      }));
      expect(Object.hasOwn(result, 'plan')).toBe(false);
    }
  });

  it('rechaza presentaciones cuyo JSON final supera 16 KB aunque sean 60 o menos', () => {
    const idFor = (prefix: string, index: number) => `${prefix}${String(index + 1).padStart(2, '0')}${'y'.repeat(61)}`;
    const presentationsFor = (prefix: string) => Array.from({ length: 30 }, (_, index) => ({
      id: idFor(prefix, index),
      label: 'é'.repeat(120),
      size: 'é'.repeat(120),
      unitsPerPackage: 1,
      packagePriceCents: 1000,
      active: true,
      ...(index === 0 ? { base: true as const } : {}),
    }));
    const source: Material = { ...makeSource(), colors: [], presentations: presentationsFor('s') };
    const target: Material = { ...makeTarget(), colors: [], presentations: presentationsFor('d') };
    const model: Model = {
      id: 'mod-presentaciones-tamano',
      name: 'Tamaño presentaciones',
      recipe: [{ materialId: 'm-otro', measure: 'unidad', qty: '1', alternatives: [] }],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.diagnostics).toContainEqual(expect.objectContaining({
        code: 'presentations_json_too_large',
        field: 'presentations',
        message: expect.stringContaining('16 KB'),
      }));
      expect(Object.hasOwn(result, 'plan')).toBe(false);
    }
  });

  it('rechaza IDs inválidos en cualquier referencia de receta antes de mapear', () => {
    const source: Material = { ...makeSource(), colors: [], presentations: [] };
    const target: Material = { ...makeTarget(), colors: [], presentations: [] };
    const model: Model = {
      id: 'mod-id-invalido-receta',
      name: 'IDs inválidos',
      recipe: [
        { materialId: 'm-otro', measure: 'unidad', qty: '1', alternatives: ['alternativa con espacio'] },
        { materialId: 'material con espacio', measure: 'unidad', qty: '1', alternatives: [] },
      ],
      variants: [{
        id: 'v-id-invalido',
        label: 'Variante',
        multiplier: '1',
        recipe117: [{ materialId: target.id, measure: 'unidad', qty: '1', alternatives: [], presentationId: 'presentación con espacio' }],
      }],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.diagnostics).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: 'invalid_id', field: 'alternatives[0]', modelId: 'mod-id-invalido-receta', lineIndex: 0 }),
        expect.objectContaining({ code: 'invalid_id', field: 'materialId', modelId: 'mod-id-invalido-receta', lineIndex: 1 }),
        expect.objectContaining({ code: 'invalid_id', field: 'presentationId', modelId: 'mod-id-invalido-receta', variantId: 'v-id-invalido', lineIndex: 0 }),
      ]));
      expect(Object.hasOwn(result, 'plan')).toBe(false);
    }
  });

  it('mantiene IDs generados válidos en todo mapeo aunque los IDs de entrada midan 64 caracteres', () => {
    const longId = (char: string) => char.repeat(64);
    const sharedPresentationId = longId('p');
    const sharedColorId = longId('c');
    const source: Material = {
      ...makeSource(),
      id: longId('s'),
      colors: [{ id: sharedColorId, label: 'Color origen', hex: '#111111', active: true }],
      presentations: [{ id: sharedPresentationId, label: 'Presentación origen', unitsPerPackage: 2, packagePriceCents: 500, active: true, colorId: sharedColorId }],
    };
    const target: Material = {
      ...makeTarget(),
      id: longId('t'),
      colors: [{ id: sharedColorId, label: 'Color destino', hex: '#222222', active: true }],
      presentations: [{ id: sharedPresentationId, label: 'Presentación destino', unitsPerPackage: 3, packagePriceCents: 700, active: true, colorId: sharedColorId }],
    };
    const model: Model = {
      id: 'mod-ids-largos',
      name: 'IDs largos',
      recipe: [{ materialId: source.id, measure: 'unidad', qty: '1', alternatives: [], presentationId: sharedPresentationId, colorId: sharedColorId }],
      variants: [],
      active: true,
    };
    const validId = /^[A-Za-z0-9_-]{1,64}$/;

    const result = planMaterialMerge({ source, target, models: [model] });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result;
    for (const color of plan.target.colors ?? []) expect(color.id).toMatch(validId);
    for (const presentation of plan.target.presentations ?? []) expect(presentation.id).toMatch(validId);
    for (const mapping of plan.originMap) {
      if (mapping.from.materialId !== undefined) expect(mapping.from.materialId).toMatch(validId);
      if (mapping.to.materialId !== undefined) expect(mapping.to.materialId).toMatch(validId);
      if (mapping.from.presentationId !== undefined) expect(mapping.from.presentationId).toMatch(validId);
      if (mapping.to.presentationId !== undefined) expect(mapping.to.presentationId).toMatch(validId);
      if (mapping.from.colorId !== undefined) expect(mapping.from.colorId).toMatch(validId);
      if (mapping.to.colorId !== undefined) expect(mapping.to.colorId).toMatch(validId);
    }
    for (const line of plan.models[0]!.recipe) {
      expect(line.materialId).toMatch(validId);
      if (line.presentationId != null) expect(line.presentationId).toMatch(validId);
      if (line.colorId != null) expect(line.colorId).toMatch(validId);
      for (const alternative of line.alternatives) expect(alternative).toMatch(validId);
    }
  });

  it('diagnostica presentationId inexistente en receta de destino aunque el origen tenga el mismo ID', () => {
    const sharedPresentationId = 'p-compartida';
    const source: Material = {
      ...makeSource(),
      presentations: [{
        id: sharedPresentationId,
        label: 'Presentación origen misma ID',
        unitsPerPackage: 6,
        packagePriceCents: 9000,
        active: true,
      }],
    };
    const target = makeTarget();
    const model: Model = {
      id: 'mod-presentacion-destino-rota',
      name: 'Presentación destino rota',
      recipe: [{
        materialId: target.id,
        measure: 'unidad',
        qty: '1',
        alternatives: [],
        presentationId: sharedPresentationId,
      }],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      const diagnostic = result.diagnostics.find((entry) => entry.code === 'missing_presentation');
      expect(diagnostic).toEqual(expect.objectContaining({
        code: 'missing_presentation',
        materialId: target.id,
        presentationId: sharedPresentationId,
        field: 'presentationId',
        modelId: 'mod-presentacion-destino-rota',
        lineIndex: 0,
      }));
      expect(diagnostic?.message).toMatch(/no existe en la ficha destino|silencio/);
      expect(Object.hasOwn(result, 'plan')).toBe(false);
    }
  });

  it('compone compra y color explícitos en snapshot con presentación genérica antes y después de unir', () => {
    const source: Material = {
      ...makeSource(),
      colors: [{ id: 'blanco', label: 'Blanco origen', hex: '#ffffff', active: true }],
      presentations: [{
        id: 'p-generica',
        label: 'Caja genérica',
        size: 'Grande',
        unitsPerPackage: 8,
        recipeUnit: 'caja',
        packagePriceCents: 16000,
        seasonPriceCents: 17000,
        active: true,
      }],
    };
    const target = makeTarget();
    const model: Model = {
      id: 'mod-snapshot-generica',
      name: 'Ramo snapshot genérico',
      recipe: [{
        materialId: source.id,
        measure: 'unidad',
        qty: '1.25',
        alternatives: [],
        note: 'compra y color explícitos',
        presentationId: 'p-generica',
        colorId: 'blanco',
      }],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result;
    const genericPresentation = plan.target.presentations?.find((presentation) => presentation.id === 'p-generica');
    expect(genericPresentation).toEqual(expect.objectContaining({
      id: 'p-generica',
      label: 'Caja genérica',
      unitsPerPackage: 8,
      recipeUnit: 'caja',
      packagePriceCents: 16000,
      seasonPriceCents: 17000,
      active: true,
    }));
    expect(genericPresentation?.colorId).toBeUndefined();
    expect(plan.models[0]!.recipe[0]).toEqual(expect.objectContaining({
      materialId: target.id,
      presentationId: 'p-generica',
      colorId: 'blanco',
    }));

    const beforeMaterials = new Map<string, Material>([[source.id, source], [target.id, target]]);
    const afterMaterials = new Map<string, Material>([[plan.target.id, plan.target]]);
    for (const useSeasonPrices of [false, true]) {
      const beforeLines = linesFromModel(model, beforeMaterials, null, useSeasonPrices);
      const afterLines = linesFromModel(plan.models[0]!, afterMaterials, null, useSeasonPrices);
      expect(beforeLines).toHaveLength(1);
      expect(afterLines).toHaveLength(1);
      const before = beforeLines[0]!;
      const after = afterLines[0]!;
      expect(after).toEqual(expect.objectContaining({
        type: 'material',
        measure: before.measure,
        qty: before.qty,
        packagePriceCents: before.packagePriceCents,
        unitsPerPackage: before.unitsPerPackage,
        applyFactor: before.applyFactor,
        presentationId: before.presentationId,
        presentationLabel: before.presentationLabel,
        presentationSize: before.presentationSize,
        colorId: before.colorId,
        colorLabel: before.colorLabel,
        colorHex: before.colorHex,
        recipeUnit: before.recipeUnit,
        seasonApplied: before.seasonApplied,
        otherPriceCents: before.otherPriceCents,
        note: before.note,
      }));
      if (before.type === 'material') {
        expect(before).toEqual(expect.objectContaining({
          presentationId: 'p-generica',
          presentationLabel: 'Caja genérica',
          colorId: 'blanco',
          colorLabel: 'Blanco origen',
          colorHex: '#ffffff',
        }));
        expect(before.presentationMissing).toBeUndefined();
        expect('presentationMissing' in after).toBe(false);
      }
    }
  });

  it('conserva raíz válida y Actual pendiente como destinos diferenciados sin colapsar recetas implícitas', () => {
    const source: Material = {
      ...makeSource(),
      seasonPriceCents: 21000,
      presentations: [
        {
          id: 'actual-pendiente',
          label: 'Actual pendiente origen',
          unitsPerPackage: 5,
          recipeUnit: 'manojo',
          packagePriceCents: null,
          active: false,
          base: true,
        },
      ],
    };
    const target = makeTarget();
    const model: Model = {
      id: 'mod-actual-pendiente',
      name: 'Modelo Actual pendiente',
      recipe: [
        {
          materialId: source.id,
          measure: 'unidad',
          qty: '2',
          alternatives: [],
          note: 'compra raíz implícita',
          colorId: 'blanco',
        },
      ],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result;

    expect(plan.target.presentations?.filter((presentation) => presentation.base === true)).toHaveLength(1);
    expect(plan.target.presentations?.find((presentation) => presentation.id === 'base-mat-destino')).toEqual(
      expect.objectContaining({ base: true, packagePriceCents: 20000, unitsPerPackage: 10 }),
    );
    const rootCopy = plan.target.presentations?.find((presentation) => presentation.id === 'base-mat-origen');
    expect(rootCopy).toEqual(expect.objectContaining({
      label: 'Rosa origen ficticia',
      unitsPerPackage: 12,
      recipeUnit: 'tallo',
      packagePriceCents: 18000,
      seasonPriceCents: 21000,
      active: true,
    }));
    expect(rootCopy?.base).toBeUndefined();
    const actualCopy = plan.target.presentations?.find((presentation) => presentation.id === 'actual-pendiente');
    expect(actualCopy).toEqual(expect.objectContaining({
      label: 'Actual pendiente origen',
      unitsPerPackage: 5,
      recipeUnit: 'manojo',
      packagePriceCents: null,
      active: false,
    }));
    expect(actualCopy?.base).toBeUndefined();
    expect(actualCopy?.seasonPriceCents ?? null).toBeNull();

    expect(plan.originMap).toEqual(expect.arrayContaining([
      {
        from: { materialId: 'mat-origen' },
        to: { materialId: 'mat-destino', presentationId: 'base-mat-origen' },
      },
      {
        from: { materialId: 'mat-origen', presentationId: 'actual-pendiente' },
        to: { materialId: 'mat-destino', presentationId: 'actual-pendiente' },
      },
    ]));
    expect(plan.models[0]!.recipe[0]).toEqual(expect.objectContaining({
      materialId: 'mat-destino',
      presentationId: 'base-mat-origen',
      colorId: 'blanco',
      qty: '2',
    }));

    for (const useSeasonPrices of [false, true]) {
      const before = purchaseFor(source, null, useSeasonPrices);
      const after = purchaseFor(plan.target, 'base-mat-origen', useSeasonPrices);
      expect({
        packagePriceCents: after.packagePriceCents,
        unitsPerPackage: after.unitsPerPackage,
        seasonApplied: after.seasonApplied,
        otherPriceCents: after.otherPriceCents,
      }).toEqual({
        packagePriceCents: before.packagePriceCents,
        unitsPerPackage: before.unitsPerPackage,
        seasonApplied: before.seasonApplied,
        otherPriceCents: before.otherPriceCents,
      });
    }
  });

  it('conserva raíz y Actual con distinto costo/paquete, descarta temporada embebida obsoleta y mantiene paridad global', () => {
    const target: Material = {
      ...makeTarget(),
      presentations: [
        {
          id: 'actual-destino',
          label: 'Actual destino',
          unitsPerPackage: 10,
          recipeUnit: 'tallo',
          packagePriceCents: 20000,
          active: true,
          base: true,
        },
      ],
    };
    const source: Material = {
      ...makeSource(),
      seasonPriceCents: 21000,
      presentations: [
        {
          id: 'actual-origen',
          label: 'Actual origen',
          unitsPerPackage: 5,
          recipeUnit: 'tallo',
          packagePriceCents: 25000,
          seasonPriceCents: 99999,
          active: true,
          base: true,
        },
      ],
    };
    const model: Model = {
      id: 'mod-actual-distinto',
      name: 'Modelo Actual distinto',
      recipe: [
        { materialId: source.id, measure: 'unidad', qty: '2', alternatives: [], note: 'raíz origen implícita' },
        {
          materialId: source.id,
          measure: 'paquete',
          qty: '0.75',
          alternatives: [],
          note: 'Actual origen explícito',
          presentationId: 'actual-origen',
        },
        { materialId: target.id, measure: 'unidad', qty: '1', alternatives: [], note: 'raíz destino implícita' },
      ],
      variants: [
        {
          id: 'v-actual',
          label: 'Variante Actual',
          multiplier: '1',
          recipe117: [
            {
              materialId: source.id,
              measure: 'unidad',
              qty: '1.5',
              alternatives: [],
              note: 'Actual en variante',
              presentationId: 'actual-origen',
            },
          ],
        },
      ],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result;

    expect(plan.target.presentations?.filter((presentation) => presentation.base === true)).toEqual([
      expect.objectContaining({ id: 'actual-destino', base: true }),
    ]);
    const rootCopy = plan.target.presentations?.find((presentation) => presentation.id === 'base-mat-origen');
    expect(rootCopy).toEqual(expect.objectContaining({
      label: 'Rosa origen ficticia',
      unitsPerPackage: 12,
      recipeUnit: 'tallo',
      packagePriceCents: 18000,
      seasonPriceCents: 21000,
      active: true,
    }));
    expect(rootCopy?.base).toBeUndefined();
    const actualCopy = plan.target.presentations?.find((presentation) => presentation.id === 'actual-origen');
    expect(actualCopy).toEqual(expect.objectContaining({
      label: 'Actual origen',
      unitsPerPackage: 5,
      recipeUnit: 'tallo',
      packagePriceCents: 25000,
      seasonPriceCents: seasonPriceForUnits(21000, 12, 5),
      active: true,
    }));
    expect(actualCopy?.base).toBeUndefined();
    expect(actualCopy?.seasonPriceCents).not.toBe(99999);

    expect(plan.originMap).toEqual(expect.arrayContaining([
      {
        from: { materialId: 'mat-origen' },
        to: { materialId: 'mat-destino', presentationId: 'base-mat-origen' },
      },
      {
        from: { materialId: 'mat-origen', presentationId: 'actual-origen' },
        to: { materialId: 'mat-destino', presentationId: 'actual-origen' },
      },
    ]));
    expect(plan.models[0]!.recipe.map((line) => line.presentationId)).toEqual([
      'base-mat-origen',
      'actual-origen',
      'actual-destino',
    ]);
    expect(plan.models[0]!.variants[0]!.recipe117?.[0]?.presentationId).toBe('actual-origen');

    for (const useSeasonPrices of [false, true]) {
      const rootBefore = purchaseFor(source, null, useSeasonPrices);
      const rootAfter = purchaseFor(plan.target, 'base-mat-origen', useSeasonPrices);
      expect({
        packagePriceCents: rootAfter.packagePriceCents,
        unitsPerPackage: rootAfter.unitsPerPackage,
        seasonApplied: rootAfter.seasonApplied,
        otherPriceCents: rootAfter.otherPriceCents,
      }).toEqual({
        packagePriceCents: rootBefore.packagePriceCents,
        unitsPerPackage: rootBefore.unitsPerPackage,
        seasonApplied: rootBefore.seasonApplied,
        otherPriceCents: rootBefore.otherPriceCents,
      });

      const actualBefore = purchaseFor(source, 'actual-origen', useSeasonPrices);
      const actualAfter = purchaseFor(plan.target, 'actual-origen', useSeasonPrices);
      expect({
        packagePriceCents: actualAfter.packagePriceCents,
        unitsPerPackage: actualAfter.unitsPerPackage,
        seasonApplied: actualAfter.seasonApplied,
        otherPriceCents: actualAfter.otherPriceCents,
      }).toEqual({
        packagePriceCents: actualBefore.packagePriceCents,
        unitsPerPackage: actualBefore.unitsPerPackage,
        seasonApplied: actualBefore.seasonApplied,
        otherPriceCents: actualBefore.otherPriceCents,
      });
    }

    const beforeMaterials = new Map<string, Material>([[source.id, source], [target.id, target]]);
    const afterMaterials = new Map<string, Material>([[plan.target.id, plan.target]]);
    for (const useSeasonPrices of [false, true]) {
      const beforeLines = linesFromModel(model, beforeMaterials, 'v-actual', useSeasonPrices);
      const afterLines = linesFromModel(plan.models[0]!, afterMaterials, 'v-actual', useSeasonPrices);
      expect(afterLines.map((line) => ({
        packagePriceCents: line.packagePriceCents,
        unitsPerPackage: line.unitsPerPackage,
        seasonApplied: line.seasonApplied,
        otherPriceCents: line.otherPriceCents,
      }))).toEqual(beforeLines.map((line) => ({
        packagePriceCents: line.packagePriceCents,
        unitsPerPackage: line.unitsPerPackage,
        seasonApplied: line.seasonApplied,
        otherPriceCents: line.otherPriceCents,
      })));
    }
  });

  it('ignora la temporada embebida obsoleta al copiar base:true origen sin temporada raíz, incluso con fecha', () => {
    const source: Material = {
      ...makeSource(),
      seasonPriceCents: undefined,
      seasonUntil117: '2026-12-31',
      presentations: [
        {
          id: 'actual-obsoleto',
          label: 'Actual con temporada obsoleta',
          unitsPerPackage: 4,
          recipeUnit: 'tallo',
          packagePriceCents: 19000,
          seasonPriceCents: 77777,
          active: true,
          base: true,
        },
      ],
    };
    const target = makeTarget();
    const model: Model = {
      id: 'mod-actual-obsoleto',
      name: 'Modelo temporada obsoleta',
      recipe: [
        { materialId: source.id, measure: 'unidad', qty: '1', alternatives: [], note: 'raíz' },
        { materialId: source.id, measure: 'unidad', qty: '2', alternatives: [], presentationId: 'actual-obsoleto' },
      ],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result;
    const actualCopy = plan.target.presentations?.find((presentation) => presentation.id === 'actual-obsoleto');
    expect(actualCopy).toEqual(expect.objectContaining({
      packagePriceCents: 19000,
      unitsPerPackage: 4,
    }));
    expect(actualCopy?.seasonPriceCents ?? null).toBe(seasonPriceForUnits(undefined, 12, 4));
    expect(actualCopy?.base).toBeUndefined();
    expect(plan.target.presentations?.find((presentation) => presentation.id === 'base-mat-origen')?.seasonPriceCents).toBeUndefined();

    for (const useSeasonPrices of [false, true]) {
      const before = purchaseFor(source, 'actual-obsoleto', useSeasonPrices);
      const after = purchaseFor(plan.target, 'actual-obsoleto', useSeasonPrices);
      expect({
        packagePriceCents: after.packagePriceCents,
        unitsPerPackage: after.unitsPerPackage,
        seasonApplied: after.seasonApplied,
        otherPriceCents: after.otherPriceCents,
      }).toEqual({
        packagePriceCents: before.packagePriceCents,
        unitsPerPackage: before.unitsPerPackage,
        seasonApplied: before.seasonApplied,
        otherPriceCents: before.otherPriceCents,
      });
    }
  });

  it('diagnostica temporada por fecha al copiar Actual/raíz y evita duplicar base:true sin aplicar plan', () => {
    const source: Material = {
      ...makeSource(),
      seasonUntil117: '2026-12-31',
      seasonPriceCents: 21000,
      presentations: [
        {
          id: 'actual-fecha',
          label: 'Actual con fecha',
          unitsPerPackage: 5,
          recipeUnit: 'tallo',
          packagePriceCents: 25000,
          active: true,
          base: true,
        },
      ],
    };
    const target: Material = {
      ...makeTarget(),
      presentations: [
        {
          id: 'base-destino-marcada',
          label: 'Base marcada destino',
          unitsPerPackage: 10,
          recipeUnit: 'tallo',
          packagePriceCents: 20000,
          active: true,
          base: true,
        },
      ],
    };
    const model: Model = {
      id: 'mod-fecha-actual',
      name: 'Modelo fecha Actual',
      recipe: [{ materialId: source.id, measure: 'unidad', qty: '1', alternatives: [], note: 'raíz con fecha' }],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const diagnostic = result.diagnostics.find((entry) => entry.code === 'season_not_representable');
    expect(diagnostic).toEqual(expect.objectContaining({
      materialId: source.id,
      field: 'seasonUntil117',
    }));
    expect(diagnostic?.message).toContain('No se cambió ningún precio');
    expect(diagnostic?.message).toContain('duplicar el marcador base:true');
    expect(Object.hasOwn(result, 'plan')).toBe(false);
  });

  it('no colapsa recetas implícitas del destino con un Actual distinto o pendiente', () => {
    const actuals = [
      {
        id: 'actual-destino',
        label: 'Actual destino distinto',
        unitsPerPackage: 5,
        recipeUnit: 'tallo',
        packagePriceCents: 25000,
        active: true,
        base: true as const,
      },
      {
        id: 'actual-destino-pendiente',
        label: 'Actual destino pendiente',
        unitsPerPackage: 5,
        recipeUnit: 'tallo',
        packagePriceCents: null,
        active: false,
        base: true as const,
      },
    ];
    for (const actual of actuals) {
      const source: Material = { ...makeSource(), colors: [], presentations: [] };
      const target: Material = { ...makeTarget(), colors: [], presentations: [actual] };
      const model: Model = {
        id: 'mod-destino-implicito',
        name: 'Modelo destino implícito',
        recipe: [{ materialId: target.id, measure: 'unidad', qty: '1', alternatives: [], note: 'raíz destino' }],
        variants: [],
        active: true,
      };

      const result = planMaterialMerge({ source, target, models: [model] });
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const { plan } = result;
      const line = plan.models[0]!.recipe[0]!;
      expect(line.presentationId ?? null).toBeNull();
      expect(plan.target.presentations?.filter((presentation) => presentation.base === true)).toHaveLength(1);
      expect(plan.target.presentations?.find((presentation) => presentation.id === actual.id)).toEqual(actual);

      for (const useSeasonPrices of [false, true]) {
        const before = purchaseFor(target, null, useSeasonPrices);
        const after = purchaseFor(plan.target, line.presentationId, useSeasonPrices);
        expect({
          packagePriceCents: after.packagePriceCents,
          unitsPerPackage: after.unitsPerPackage,
          seasonApplied: after.seasonApplied,
          otherPriceCents: after.otherPriceCents,
        }).toEqual({
          packagePriceCents: before.packagePriceCents,
          unitsPerPackage: before.unitsPerPackage,
          seasonApplied: before.seasonApplied,
          otherPriceCents: before.otherPriceCents,
        });
      }
    }
  });

  it('valida bytes de recipe tras reescribir con el máximo del diccionario y deja el registro total para #609', () => {
    const source: Material = { ...makeSource(), id: 's', colors: [], presentations: [] };
    const target: Material = { ...makeTarget(), id: 't'.repeat(64), colors: [], presentations: [] };
    const model: Model = {
      id: 'mod-receta-bytes',
      name: 'Modelo receta bytes',
      recipe: Array.from({ length: 60 }, () => ({
        materialId: source.id,
        measure: 'unidad' as const,
        qty: '1',
        alternatives: [],
        note: 'x'.repeat(120),
      })),
      variants: [],
      active: true,
    };
    const beforeBytes = new TextEncoder().encode(JSON.stringify(model.recipe)).length;
    expect(beforeBytes).toBeLessThanOrEqual(JSON_FIELD_MAX_BYTES);

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.diagnostics).toContainEqual(expect.objectContaining({
      code: 'recipe_json_too_large',
      field: 'recipe',
      modelId: model.id,
      message: expect.stringContaining('16 KB'),
    }));
    expect(Object.hasOwn(result, 'plan')).toBe(false);
  });

  it('valida bytes de variants tras reescribir con el máximo del diccionario y deja el registro total para #609', () => {
    const source: Material = { ...makeSource(), id: 's', colors: [], presentations: [] };
    const target: Material = { ...makeTarget(), id: 't'.repeat(64), colors: [], presentations: [] };
    const model: Model = {
      id: 'mod-variantes-bytes',
      name: 'Modelo variantes bytes',
      recipe: [{ materialId: target.id, measure: 'unidad', qty: '1', alternatives: [], note: 'base' }],
      variants: Array.from({ length: 8 }, (_, index) => ({
        id: `v-${index + 1}`,
        label: `Variante ${index + 1}`,
        multiplier: '1',
        recipe117: Array.from({ length: 10 }, () => ({
          materialId: source.id,
          measure: 'unidad' as const,
          qty: '1',
          alternatives: [],
          note: 'x'.repeat(100),
        })),
      })),
      active: true,
    };
    const beforeBytes = new TextEncoder().encode(JSON.stringify(model.variants)).length;
    expect(beforeBytes).toBeLessThanOrEqual(JSON_FIELD_MAX_BYTES);

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.diagnostics).toContainEqual(expect.objectContaining({
      code: 'variants_json_too_large',
      field: 'variants',
      modelId: model.id,
      message: expect.stringContaining('16 KB'),
    }));
    expect(Object.hasOwn(result, 'plan')).toBe(false);
  });

  it('resuelve con helper explícito la composición compra+color del originMap en un fixture compuesto', () => {
    const baseSource = makeSource();
    const source: Material = {
      ...baseSource,
      presentations: [
        ...(baseSource.presentations ?? []),
        {
          id: 'p-generica-compuesta',
          label: 'Caja genérica compuesta',
          unitsPerPackage: 8,
          recipeUnit: 'caja',
          packagePriceCents: 16000,
          seasonPriceCents: 17000,
          active: true,
        },
      ],
    };
    const target = makeTarget();
    const model: Model = {
      id: 'mod-origin-map-compuesto',
      name: 'Modelo originMap compuesto',
      recipe: [
        {
          materialId: source.id,
          measure: 'unidad',
          qty: '1',
          alternatives: [],
          note: 'raíz más color',
          colorId: 'blanco',
        },
        {
          materialId: source.id,
          measure: 'unidad',
          qty: '2',
          alternatives: [],
          note: 'presentación genérica más color',
          presentationId: 'p-generica-compuesta',
          colorId: 'blanco',
        },
      ],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result;

    expect(resolveOriginReference(plan.originMap, { materialId: source.id, colorId: 'blanco' })).toEqual({
      materialId: target.id,
      presentationId: 'base-mat-origen',
      colorId: 'blanco',
    });
    expect(resolveOriginReference(plan.originMap, {
      materialId: source.id,
      presentationId: 'p-generica-compuesta',
      colorId: 'blanco',
    })).toEqual({
      materialId: target.id,
      presentationId: 'p-generica-compuesta',
      colorId: 'blanco',
    });
    expect(plan.models[0]!.recipe.map((line) => ({
      presentationId: line.presentationId,
      colorId: line.colorId,
    }))).toEqual([
      { presentationId: 'base-mat-origen', colorId: 'blanco' },
      { presentationId: 'p-generica-compuesta', colorId: 'blanco' },
    ]);
  });

  it('diagnostica temporada base:true fuera de entero seguro sin lanzar ni devolver plan', () => {
    const source: Material = {
      ...makeSource(),
      packagePriceCents: 24000,
      unitsPerPackage: 1,
      seasonPriceCents: 100_000_000_000,
      colors: [],
      presentations: [
        {
          id: 'actual-grande',
          label: 'Actual grande',
          unitsPerPackage: 100_000,
          packagePriceCents: 24000,
          active: true,
          base: true,
        },
      ],
    };
    const target = makeTarget();
    const model: Model = {
      id: 'mod-temporada-grande',
      name: 'Modelo temporada grande',
      recipe: [{ materialId: source.id, measure: 'unidad', qty: '1', alternatives: [], note: 'raíz' }],
      variants: [],
      active: true,
    };
    const beforeInput = JSON.stringify({ source, target, models: [model] });

    const result = planMaterialMerge({ source, target, models: [model] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    const diagnostic = result.diagnostics.find((entry) => entry.code === 'season_not_representable');
    expect(diagnostic).toEqual(expect.objectContaining({
      code: 'season_not_representable',
      materialId: source.id,
      presentationId: 'actual-grande',
      field: 'seasonPriceCents',
    }));
    expect(diagnostic?.message).toContain('No se cambió ningún precio');
    expect(Object.hasOwn(result, 'plan')).toBe(false);
    expect(JSON.stringify({ source, target, models: [model] })).toBe(beforeInput);
  });

  it('respeta el límite exacto de temporada representable al planificar base:true', () => {
    const max = Number.MAX_SAFE_INTEGER;
    const target = makeTarget();
    const model: Model = {
      id: 'mod-temporada-limite',
      name: 'Modelo temporada límite',
      recipe: [{ materialId: 'mat-origen', measure: 'unidad', qty: '1', alternatives: [], note: 'raíz' }],
      variants: [],
      active: true,
    };
    const sourceAtLimit: Material = {
      ...makeSource(),
      packagePriceCents: 10000,
      unitsPerPackage: 1,
      seasonPriceCents: max,
      colors: [],
      presentations: [
        {
          id: 'actual-limite',
          label: 'Actual límite',
          unitsPerPackage: 1,
          packagePriceCents: 24000,
          active: true,
          base: true,
        },
      ],
    };

    const atLimit = planMaterialMerge({ source: sourceAtLimit, target, models: [model] });
    expect(atLimit.ok).toBe(true);
    if (!atLimit.ok) return;
    expect(atLimit.plan.target.presentations?.find((presentation) => presentation.id === 'actual-limite')).toEqual(
      expect.objectContaining({ packagePriceCents: 24000, seasonPriceCents: max, unitsPerPackage: 1 }),
    );
    expect(purchaseFor(atLimit.plan.target, 'actual-limite', false)).toMatchObject({
      packagePriceCents: 24000,
      seasonApplied: false,
      otherPriceCents: max,
    });
    expect(purchaseFor(atLimit.plan.target, 'actual-limite', true)).toMatchObject({
      packagePriceCents: max,
      seasonApplied: true,
      otherPriceCents: 24000,
    });

    const sourceOverLimit: Material = {
      ...sourceAtLimit,
      seasonPriceCents: 4_503_599_627_370_496,
      presentations: [
        {
          id: 'actual-sobre-limite',
          label: 'Actual sobre límite',
          unitsPerPackage: 2,
          packagePriceCents: 24000,
          active: true,
          base: true,
        },
      ],
    };
    const overLimit = planMaterialMerge({ source: sourceOverLimit, target, models: [model] });
    expect(overLimit.ok).toBe(false);
    if (overLimit.ok) return;
    expect(overLimit.diagnostics).toContainEqual(expect.objectContaining({
      code: 'season_not_representable',
      materialId: sourceOverLimit.id,
      presentationId: 'actual-sobre-limite',
      field: 'seasonPriceCents',
    }));
    expect(Object.hasOwn(overLimit, 'plan')).toBe(false);
  });

  it('diagnostica la misma temporada no representable si está en presentaciones base:true del destino', () => {
    const source: Material = { ...makeSource(), colors: [], presentations: [] };
    const target: Material = {
      ...makeTarget(),
      packagePriceCents: 24000,
      unitsPerPackage: 1,
      seasonPriceCents: 100_000_000_000,
      colors: [],
      presentations: [
        {
          id: 'actual-destino-grande',
          label: 'Actual destino grande',
          unitsPerPackage: 100_000,
          packagePriceCents: 24000,
          active: true,
          base: true,
        },
      ],
    };
    const model: Model = {
      id: 'mod-temporal-destino-grande',
      name: 'Modelo temporada destino grande',
      recipe: [{ materialId: target.id, measure: 'unidad', qty: '1', alternatives: [], note: 'destino' }],
      variants: [],
      active: true,
    };

    const result = planMaterialMerge({ source, target, models: [model] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.diagnostics).toContainEqual(expect.objectContaining({
      code: 'season_not_representable',
      materialId: target.id,
      presentationId: 'actual-destino-grande',
      field: 'seasonPriceCents',
    }));
    expect(Object.hasOwn(result, 'plan')).toBe(false);
  });
});
