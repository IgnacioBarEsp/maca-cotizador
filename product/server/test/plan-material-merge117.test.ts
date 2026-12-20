import { describe, expect, it } from 'vitest';
import {
  SERVER_ONLY_FIELDS,
  changedImmutableField,
  serverOnlyField,
  validateRecord,
} from '../../shared/src/domain/dictionary';
import {
  encodeStock541,
  readStock541,
  type Stock541,
} from '../../shared/src/domain/shelf117';
import {
  planMaterialMerge117,
  type FieldsRevisionRecord117,
  type MaterialMergeWorkerPlan117,
  type PlanMaterialMergeInput117,
  type PlannedRecordChange117,
} from '../src/plan-material-merge117';

const BINNED_AT = '2026-12-20T12:00:00Z';

function stockWith(counts: [number, string, number][]): Stock541 {
  return {
    v: 1,
    modes: [[1, 'Al entregar']],
    counts,
    bought: ['0123456789abcdef'],
  };
}

function makeInput(): PlanMaterialMergeInput117 {
  const stock = stockWith([
    [10, 'mat-source|tallo', 10],
    [20, 'mat-source|tallo|src-manojo', 5],
    [30, 'mat-target|tallo', 3],
    [40, 'mat-target|tallo|t-otro', 7],
  ]);
  const source: FieldsRevisionRecord117 = {
    id: 'mat-source',
    revision: 3,
    fields: {
      name: 'Rosa roja',
      kind: 'flor',
      synonyms: '["rosa","rosal"]',
      recipeUnit: 'tallo',
      packagePriceCents: 1000,
      unitsPerPackage: 10,
      seasonPriceCents: null,
      family: 'flor',
      seasonUntil117: '2026-12-31',
      costChecked117: '2026-12-01T10:00:00Z',
      applyFactor: true,
      active: true,
      notes: 'nota origen',
      customOrigin: 'origen-ajeno',
      colors: JSON.stringify([{ id: 'rojo', label: 'Rojo', hex: '#FF0000', active: true }]),
      presentations: JSON.stringify([
        {
          id: 'src-manojo',
          label: 'Manojo',
          unitsPerPackage: 20,
          recipeUnit: 'tallo',
          packagePriceCents: 1800,
          active: true,
        },
      ]),
    },
  };
  const target: FieldsRevisionRecord117 = {
    id: 'mat-target',
    revision: 4,
    fields: {
      name: 'Rosa premium',
      kind: 'flor',
      synonyms: '[]',
      recipeUnit: 'tallo',
      packagePriceCents: 500,
      unitsPerPackage: 5,
      seasonPriceCents: 900,
      family: 'flor',
      seasonUntil117: '2026-12-31',
      costChecked117: '2026-12-02T11:00:00Z',
      applyFactor: true,
      active: true,
      notes: 'nota destino',
      customTarget: 'destino-ajeno',
      colors: JSON.stringify([{ id: 'blanco', label: 'Blanco', hex: '#FFFFFF', active: true }]),
      presentations: JSON.stringify([
        {
          id: 't-otro',
          label: 'Otro',
          unitsPerPackage: 3,
          packagePriceCents: 350,
          active: true,
        },
      ]),
    },
  };
  const activeModel: FieldsRevisionRecord117 = {
    id: 'modelo-activo',
    revision: 5,
    fields: {
      name: 'Ramo activo',
      active: true,
      description: 'descripcion activa',
      favorite117: true,
      recipe: JSON.stringify([
        {
          materialId: 'mat-source',
          measure: 'unidad',
          qty: '1',
          alternatives: [],
          note: 'nota linea',
        },
      ]),
      variants: '[]',
    },
  };
  const archivedModel: FieldsRevisionRecord117 = {
    id: 'modelo-archivado',
    revision: 6,
    fields: {
      name: 'Ramo archivado',
      active: false,
      binnedAt117: '2026-11-01T09:00:00Z',
      binBatch117: 'lote-1',
      description: 'descripcion archivada',
      favorite117: true,
      recipe: JSON.stringify([
        {
          materialId: 'mat-target',
          measure: 'unidad',
          qty: '2',
          alternatives: [],
          presentationId: 't-otro',
          note: 'linea destino intacta',
        },
      ]),
      variants: JSON.stringify([
        {
          id: 'grande',
          label: 'Grande',
          multiplier: '1',
          recipe117: [
            {
              materialId: 'mat-source',
              measure: 'paquete',
              qty: '1',
              alternatives: [],
              presentationId: 'src-manojo',
              colorId: 'rojo',
            },
          ],
        },
      ]),
    },
  };
  const untouchedModel: FieldsRevisionRecord117 = {
    id: 'modelo-intacto',
    revision: 7,
    fields: {
      name: 'Ramo sin tocar',
      active: true,
      recipe: JSON.stringify([
        { materialId: 'otro-material', measure: 'unidad', qty: '1', alternatives: [] },
      ]),
      variants: '[]',
      customModel: 'intacto',
    },
  };
  const deletedModel: FieldsRevisionRecord117 = {
    id: 'modelo-borrado',
    revision: 9,
    deleted: true,
    fields: {},
  };
  const setting: FieldsRevisionRecord117 = {
    id: 'global',
    revision: 8,
    fields: {
      factors: JSON.stringify([{ id: 'base', label: 'Base', multiplier: '1.0000', isBase: true }]),
      pricingMode: 'multiplicador',
      shifts: '[]',
      customSetting: 'intacto',
      shelf117: encodeStock541(stock),
    },
  };
  return {
    source,
    target,
    models: [activeModel, archivedModel, untouchedModel, deletedModel],
    setting,
    binnedAt117: BINNED_AT,
    existingAliases: {
      'viejo|tallo': 'mat-source|tallo',
      'viejo|tallo|previa': 'mat-target|tallo',
    },
    existingEquivalences: [
      {
        from: { materialId: 'antiguo', recipeUnit: 'tallo', presentationId: null },
        to: { materialId: 'viejo', recipeUnit: 'tallo', presentationId: null },
      },
    ],
  };
}

function cloneInput(input: PlanMaterialMergeInput117): PlanMaterialMergeInput117 {
  return JSON.parse(JSON.stringify(input)) as PlanMaterialMergeInput117;
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
    Object.freeze(value);
  }
  return value;
}

function parsed<T>(value: unknown): T {
  return JSON.parse(String(value)) as T;
}

function expectOk(input: PlanMaterialMergeInput117): MaterialMergeWorkerPlan117 {
  const result = planMaterialMerge117(input);
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  return result.plan;
}

function changeFor(
  plan: MaterialMergeWorkerPlan117,
  entity: PlannedRecordChange117['entity'],
  id: string,
): PlannedRecordChange117 {
  const change = plan.changes.find((entry) => entry.entity === entity && entry.id === id);
  if (!change) throw new Error(`Falta el cambio ${entity}:${id}`);
  return change;
}

describe('planMaterialMerge117 (#609)', () => {
  it('compone el plan real: reescribe recetas, archiva origen, migra saldos y conserva Fields ajenos', () => {
    const input = deepFreeze(makeInput());
    const snapshot = JSON.stringify(input);
    const plan = expectOk(input);

    expect(plan.operation).toBe('merge-material-presentations-117');
    expect(plan.changed).toBe(true);
    expect(plan.changes.map((change) => `${change.entity}:${change.id}`)).toEqual([
      'material:mat-target',
      'model:modelo-activo',
      'model:modelo-archivado',
      'setting:global',
      'material:mat-source',
    ]);
    expect(plan.changes.every((change) =>
      change.entity === 'material' || change.entity === 'model' || change.entity === 'setting')).toBe(true);

    const target = changeFor(plan, 'material', 'mat-target');
    expect(target.baseRevision).toBe(4);
    expect(target.fields['notes']).toBe('nota destino');
    expect(target.fields['customTarget']).toBe('destino-ajeno');
    expect(target.fields['seasonPriceCents']).toBe(900);
    expect(target.fields['seasonUntil117']).toBe('2026-12-31');
    expect(Object.hasOwn(target.fields, 'mergedInto117')).toBe(false);
    expect(Object.keys(target.patch).sort()).toEqual(['colors', 'presentations']);
    const targetPresentations = parsed<Array<Record<string, unknown>>>(target.fields['presentations']);
    expect(targetPresentations.map((presentation) => presentation['id'])).toEqual([
      't-otro',
      'base-mat-target',
      'base-mat-source',
      'src-manojo',
    ]);
    const targetColors = parsed<Array<Record<string, unknown>>>(target.fields['colors']);
    expect(targetColors.map((color) => color['id'])).toEqual(['blanco', 'rojo']);

    const source = changeFor(plan, 'material', 'mat-source');
    expect(source.baseRevision).toBe(3);
    expect(source.fields['active']).toBe(false);
    expect(source.fields['binnedAt117']).toBe(BINNED_AT);
    expect(source.fields['mergedInto117']).toBe('mat-target');
    expect(source.fields['notes']).toBe('nota origen');
    expect(source.fields['customOrigin']).toBe('origen-ajeno');
    expect(source.fields['presentations']).toBe(input.source.fields['presentations']);
    expect(source.fields['colors']).toBe(input.source.fields['colors']);
    expect(source.patch).toEqual({
      active: false,
      binnedAt117: BINNED_AT,
      mergedInto117: 'mat-target',
    });
    expect(Object.hasOwn(source.fields, 'deleted')).toBe(false);
    expect(Object.hasOwn(source, 'deleted')).toBe(false);

    const activeModel = changeFor(plan, 'model', 'modelo-activo');
    expect(activeModel.baseRevision).toBe(5);
    expect(Object.keys(activeModel.patch)).toEqual(['recipe']);
    expect(activeModel.fields['description']).toBe('descripcion activa');
    expect(activeModel.fields['variants']).toBe('[]');
    const activeRecipe = parsed<Array<Record<string, unknown>>>(activeModel.fields['recipe']);
    expect(activeRecipe[0]).toMatchObject({
      materialId: 'mat-target',
      presentationId: 'base-mat-source',
      measure: 'unidad',
      qty: '1',
      alternatives: [],
      note: 'nota linea',
    });

    const archivedModel = changeFor(plan, 'model', 'modelo-archivado');
    expect(archivedModel.baseRevision).toBe(6);
    expect(Object.keys(archivedModel.patch)).toEqual(['variants']);
    expect(archivedModel.fields['active']).toBe(false);
    expect(archivedModel.fields['binnedAt117']).toBe('2026-11-01T09:00:00Z');
    expect(archivedModel.fields['binBatch117']).toBe('lote-1');
    expect(archivedModel.fields['description']).toBe('descripcion archivada');
    expect(archivedModel.fields['recipe']).toBe(input.models[1]!.fields['recipe']);
    const archivedVariants = parsed<Array<Record<string, unknown>>>(archivedModel.fields['variants']);
    const variantRecipe = archivedVariants[0]!['recipe117'] as Array<Record<string, unknown>>;
    expect(variantRecipe[0]).toMatchObject({
      materialId: 'mat-target',
      presentationId: 'src-manojo',
      colorId: 'rojo',
      measure: 'paquete',
      qty: '1',
    });
    expect(plan.changes.find((change) => change.id === 'modelo-intacto')).toBeUndefined();
    expect(plan.changes.find((change) => change.id === 'modelo-borrado')).toBeUndefined();

    const setting = changeFor(plan, 'setting', 'global');
    expect(setting.baseRevision).toBe(8);
    expect(Object.keys(setting.patch)).toEqual(['shelf117']);
    expect(setting.fields['factors']).toBe(input.setting.fields['factors']);
    expect(setting.fields['pricingMode']).toBe('multiplicador');
    expect(setting.fields['customSetting']).toBe('intacto');
    expect(setting.fields['shelf117']).toBe(plan.stock.afterEncoded);
    expect(readStock541(setting.fields['shelf117'])).toEqual(plan.stock.after);
    expect(plan.stock.before).toEqual(readStock541(input.setting.fields['shelf117']));
    expect(plan.stock.changed).toBe(true);
    expect(plan.stock.movedCounts.map((move) => [move.index, move.total, move.fromKey, move.toKey])).toEqual([
      [0, 10, 'mat-source|tallo', 'mat-target|tallo|base-mat-source'],
      [1, 5, 'mat-source|tallo|src-manojo', 'mat-target|tallo|src-manojo'],
      [2, 3, 'mat-target|tallo', 'mat-target|tallo|base-mat-target'],
    ]);
    expect(plan.stock.after.counts).toEqual([
      [10, 'mat-target|tallo|base-mat-source', 10],
      [20, 'mat-target|tallo|src-manojo', 5],
      [30, 'mat-target|tallo|base-mat-target', 3],
      [40, 'mat-target|tallo|t-otro', 7],
    ]);
    expect(plan.stock.alreadyMigrated).toBe(false);

    expect(plan.aliases).toMatchObject({
      'viejo|tallo': 'mat-target|tallo|base-mat-source',
      'antiguo|tallo': 'mat-target|tallo|base-mat-source',
      'viejo|tallo|previa': 'mat-target|tallo|base-mat-target',
      'mat-source|tallo': 'mat-target|tallo|base-mat-source',
      'mat-source|tallo|src-manojo': 'mat-target|tallo|src-manojo',
      'mat-target|tallo': 'mat-target|tallo|base-mat-target',
    });
    expect(plan.equivalences.find((entry) => entry.fromKey === 'antiguo|tallo')).toMatchObject({
      toKey: 'mat-target|tallo|base-mat-source',
      from: { materialId: 'antiguo', recipeUnit: 'tallo', presentationId: null },
      to: { materialId: 'mat-target', recipeUnit: 'tallo', presentationId: 'base-mat-source' },
    });

    expect(plan.preview.source).toMatchObject({
      id: 'mat-source',
      revision: 3,
      name: 'Rosa roja',
      active: true,
      resulting: { active: false, binnedAt117: BINNED_AT, mergedInto117: 'mat-target' },
    });
    expect(plan.preview.source.presentations[0]).toMatchObject({
      id: 'src-manojo',
      packagePriceCents: 1800,
      unitsPerPackage: 20,
      recipeUnit: 'tallo',
    });
    expect(plan.preview.source.presentations[0]!.unitCost).toEqual({
      packagePriceCents: 1800,
      unitsPerPackage: 20,
      unit: 'tallo',
      unitCostCents: 90,
      unitCostExact: '90/1',
    });
    expect(plan.preview.target).toMatchObject({
      id: 'mat-target',
      revision: 4,
      seasonPriceCents: 900,
      seasonUntil117: '2026-12-31',
    });
    const previewActualSource = plan.preview.target.presentations.find((entry) => entry.id === 'base-mat-source');
    const previewActualTarget = plan.preview.target.presentations.find((entry) => entry.id === 'base-mat-target');
    expect(previewActualSource).toMatchObject({
      packagePriceCents: 1000,
      unitsPerPackage: 10,
      recipeUnit: 'tallo',
      unitCost: { unitCostCents: 100, unitCostExact: '100/1' },
    });
    expect(previewActualTarget).toMatchObject({
      packagePriceCents: 500,
      unitsPerPackage: 5,
      recipeUnit: 'tallo',
      base: true,
      unitCost: { unitCostCents: 100, unitCostExact: '100/1' },
    });
    expect(plan.preview.touchedModelNames).toEqual(['Ramo activo', 'Ramo archivado']);
    expect(plan.preview.touchedModels).toEqual([
      {
        id: 'modelo-activo',
        name: 'Ramo activo',
        active: true,
        archived: false,
        rewrittenLines: 1,
        variantIds: [],
      },
      {
        id: 'modelo-archivado',
        name: 'Ramo archivado',
        active: false,
        archived: true,
        rewrittenLines: 1,
        variantIds: ['grande'],
      },
    ]);
    expect(plan.preview.balances.after).toEqual(plan.stock.after);
    expect(plan.preview.balances.movedCounts).toEqual(plan.stock.movedCounts);
    expect(plan.preview.balances.aliases).toEqual(plan.aliases);
    expect(plan.preview.snapshots).toMatchObject({
      quotes: 'unchanged',
      orders: 'unchanged',
      prices: 'unchanged',
    });
    expect(plan.preview.snapshots.notes.length).toBeGreaterThan(0);

    expect(JSON.stringify(input)).toBe(snapshot);
  });

  it('diagnostica ausencia de mapping de recuento y devuelve cero mutación', () => {
    const input = cloneInput(makeInput());
    const stock = stockWith([
      [10, 'mat-source|tallo', 10],
      [20, 'mat-source|tallo|desconocida', 4],
    ]);
    input.setting.fields['shelf117'] = encodeStock541(stock);
    const frozen = deepFreeze(input);
    const snapshot = JSON.stringify(frozen);

    const result = planMaterialMerge117(frozen);
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('No debía planear con un recuento sin mapping');
    expect(result.diagnostics.some((diagnostic) =>
      diagnostic.code === 'missing_equivalence' && diagnostic.materialId === 'mat-source')).toBe(true);
    expect('plan' in result).toBe(false);
    expect(JSON.stringify(frozen)).toBe(snapshot);
  });

  it('diagnostica colisión de saldos en el mismo destino y devuelve cero mutación', () => {
    const input = cloneInput(makeInput());
    const sourcePresentations = parsed<Array<Record<string, unknown>>>(
      input.source.fields['presentations'],
    );
    sourcePresentations.push({
      id: 'base-mat-source',
      label: 'Actual origen',
      unitsPerPackage: 10,
      recipeUnit: 'tallo',
      packagePriceCents: 1000,
      active: true,
      base: true,
    });
    input.source.fields['presentations'] = JSON.stringify(sourcePresentations);
    const stock = stockWith([
      [10, 'mat-source|tallo', 4],
      [20, 'mat-source|tallo|base-mat-source', 6],
    ]);
    input.setting.fields['shelf117'] = encodeStock541(stock);
    const frozen = deepFreeze(input);
    const snapshot = JSON.stringify(frozen);

    const result = planMaterialMerge117(frozen);
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('No debía planear una colisión de saldos');
    expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toEqual(['balance_collision']);
    expect('plan' in result).toBe(false);
    expect(JSON.stringify(frozen)).toBe(snapshot);
  });

  it('exige una única presentación Actual y rechaza temporadas no representables sin mutar', () => {
    const ambiguous = cloneInput(makeInput());
    ambiguous.target.fields['presentations'] = JSON.stringify([
      { id: 'actual-1', label: 'Actual', unitsPerPackage: 5, packagePriceCents: 500, active: true, base: true },
      { id: 'actual-2', label: 'Actual bis', unitsPerPackage: 5, packagePriceCents: 500, active: true, base: true },
    ]);
    const ambiguousResult = planMaterialMerge117(deepFreeze(ambiguous));
    expect(ambiguousResult.ok).toBe(false);
    if (ambiguousResult.ok) throw new Error('No debía aceptar dos presentaciones Actual');
    expect(ambiguousResult.diagnostics.some((diagnostic) =>
      diagnostic.code === 'ambiguous_current_presentation')).toBe(true);
    expect('plan' in ambiguousResult).toBe(false);

    const seasonal = cloneInput(makeInput());
    seasonal.source.fields['seasonPriceCents'] = 1400;
    seasonal.source.fields['seasonUntil117'] = '2026-12-31';
    const seasonalSnapshot = JSON.stringify(seasonal);
    const seasonalResult = planMaterialMerge117(deepFreeze(seasonal));
    expect(seasonalResult.ok).toBe(false);
    if (seasonalResult.ok) throw new Error('No debía aceptar una temporada ligada a fecha del origen');
    expect(seasonalResult.diagnostics.some((diagnostic) =>
      diagnostic.code === 'season_not_representable')).toBe(true);
    expect('plan' in seasonalResult).toBe(false);
    expect(JSON.stringify(seasonal)).toBe(seasonalSnapshot);
  });

  it('conserva la temporada representable del origen y la vista previa exacta de costo/unidad', () => {
    const input = cloneInput(makeInput());
    Reflect.deleteProperty(input.source.fields, 'seasonUntil117');
    input.source.fields['seasonPriceCents'] = 1400;
    // El destino no tiene temporada: la copia base del origen conserva su precio de temporada.
    Reflect.deleteProperty(input.target.fields, 'seasonUntil117');
    Reflect.deleteProperty(input.target.fields, 'seasonPriceCents');
    const plan = expectOk(deepFreeze(input));
    const sourceBase = plan.preview.target.presentations.find((entry) => entry.id === 'base-mat-source');
    expect(sourceBase).toMatchObject({
      packagePriceCents: 1000,
      unitsPerPackage: 10,
      seasonPriceCents: 1400,
      recipeUnit: 'tallo',
      unitCost: { unitCostCents: 100, unitCostExact: '100/1' },
    });
    const targetChange = changeFor(plan, 'material', 'mat-target');
    expect(targetChange.fields['seasonPriceCents']).toBeUndefined();
    expect(parsed<Array<Record<string, unknown>>>(targetChange.fields['presentations']).find(
      (entry) => entry['id'] === 'base-mat-source',
    )).toMatchObject({ seasonPriceCents: 1400 });
  });

  it('define mergedInto117 como marcador opcional sólo Worker e inmutable para sync normal', () => {
    expect(SERVER_ONLY_FIELDS.material).toContain('mergedInto117');
    expect(serverOnlyField('material', { mergedInto117: 'mat-target' })).toBe('mergedInto117');
    expect(changedImmutableField('material', {}, { mergedInto117: 'mat-target' })).toBe('mergedInto117');
    expect(changedImmutableField('material', { mergedInto117: 'mat-target' }, { mergedInto117: 'otro' }))
      .toBe('mergedInto117');
    const base = {
      createdBy: 'uid-1',
      createdAt: '2026-12-20T12:00:00Z',
      name: 'Rosa roja',
      kind: 'flor',
      recipeUnit: 'tallo',
      packagePriceCents: 1000,
      unitsPerPackage: 10,
      applyFactor: true,
      active: false,
    };
    expect(validateRecord('material', base)).toBeNull();
    expect(validateRecord('material', { ...base, mergedInto117: 'mat-target' })).toBeNull();
    expect(validateRecord('material', { ...base, mergedInto117: 'no válido' }))
      .toBe('bad_fields:mergedInto117:id');
  });

  it('no escribe almacenamiento ni modifica las entradas, incluso en fallo', () => {
    const input = deepFreeze(cloneInput(makeInput()));
    const before = JSON.stringify(input);
    const plan = expectOk(input);
    expect(plan.changes.length).toBeGreaterThan(0);
    expect(JSON.stringify(input)).toBe(before);

    const failing = cloneInput(makeInput());
    failing.setting.fields['shelf117'] = '{no-es-stock';
    const frozenFailing = deepFreeze(failing);
    const failingBefore = JSON.stringify(frozenFailing);
    const result = planMaterialMerge117(frozenFailing);
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('No debía aceptar un shelf117 inválido');
    expect(result.diagnostics.some((diagnostic) => diagnostic.code === 'invalid_setting_fields')).toBe(true);
    expect('plan' in result).toBe(false);
    expect(JSON.stringify(frozenFailing)).toBe(failingBefore);
  });
});
