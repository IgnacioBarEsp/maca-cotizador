import { describe, expect, it } from 'vitest';
import {
  encodeStock541,
  parseStockKey541,
  type Stock541,
  type StockKey541,
} from '../src/domain/shelf117';
import {
  planStockMigration117,
  planStockUndo117,
  resolveStockKey117,
  type StockCatalogMaterial117,
  type StockEquivalenceInput117,
  type StockMigrationDiagnostic117,
  type StockMigrationPlan117,
  type StockMigrationResult117,
  type StockUndoPlan117,
  type StockUndoResult117,
} from '../src/domain/migrate-presentation-stock117';

const k = (
  materialId: string,
  recipeUnit: string,
  presentationId: string | null = null,
): string => presentationId === null
  ? `${materialId}|${recipeUnit}`
  : `${materialId}|${recipeUnit}|${presentationId}`;

const keyObject = (
  materialId: string,
  recipeUnit: string,
  presentationId: string | null = null,
): StockKey541 => ({ materialId, recipeUnit, presentationId });

const eq = (
  fromMaterial: string,
  fromUnit: string,
  fromPresentation: string | null,
  toMaterial: string,
  toUnit: string,
  toPresentation: string,
): StockEquivalenceInput117 => ({
  from: keyObject(fromMaterial, fromUnit, fromPresentation),
  to: keyObject(toMaterial, toUnit, toPresentation),
});

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const stockOf = (
  counts: [number, string, number][],
  extra: Partial<Pick<Stock541, 'modes' | 'bought'>> = {},
): Stock541 => ({
  v: 1,
  modes: extra.modes ?? [],
  counts,
  bought: extra.bought ?? [],
});

const codesOf = (diagnostics: readonly StockMigrationDiagnostic117[]): string =>
  diagnostics.map((entry) => entry.code).join(', ');

function migrationOk(result: StockMigrationResult117): StockMigrationPlan117 {
  if (!result.ok) throw new Error(`Migración rechazada: ${codesOf(result.diagnostics)}`);
  return result.plan;
}

function migrationFail(result: StockMigrationResult117): StockMigrationDiagnostic117[] {
  if (result.ok) throw new Error('Se esperaba diagnóstico de migración, no un plan.');
  return result.diagnostics;
}

function undoOk(result: StockUndoResult117): StockUndoPlan117 {
  if (!result.ok) throw new Error(`Undo rechazado: ${codesOf(result.diagnostics)}`);
  return result.plan;
}

function undoFail(result: StockUndoResult117): StockMigrationDiagnostic117[] {
  if (result.ok) throw new Error('Se esperaba diagnóstico de undo, no un plan.');
  return result.diagnostics;
}

function hasCode(
  diagnostics: readonly StockMigrationDiagnostic117[],
  code: StockMigrationDiagnostic117['code'],
): boolean {
  return diagnostics.some((entry) => entry.code === code);
}

describe('migrate-presentation-stock117 (#609, contrato puro)', () => {
  it('migra una clave legada null a la presentación actual y conserva modes, bought, cantidad e instante', () => {
    const sourceLegacy = k('harina', 'tallo');
    const targetActual = k('harina-actual', 'tallo', 'actual-base');
    const untouched = k('otro', 'pieza');
    const bought = ['0123456789abcdef', 'fedcba9876543210'];
    const before = stockOf(
      [
        [10, sourceLegacy, 7],
        [20, untouched, 3],
        [30, sourceLegacy, 4],
      ],
      {
        modes: [[1, 'Manual'], [5, 'Al entregar']],
        bought,
      },
    );
    const snapshot = clone(before);
    const materials: StockCatalogMaterial117[] = [
      { id: 'harina', recipeUnit: 'tallo' },
      {
        id: 'harina-actual',
        recipeUnit: 'tallo',
        presentations: [{ id: 'actual-base', label: 'Actual', unitsPerPackage: 10 }],
      },
    ];
    const equivalences: StockEquivalenceInput117[] = [
      eq('harina', 'tallo', null, 'harina-actual', 'tallo', 'actual-base'),
    ];

    const plan = migrationOk(planStockMigration117({
      stock: before,
      equivalences,
      materials,
    }));

    expect(plan.operation).toBe('migrate-presentation-stock-117');
    expect(plan.before).toEqual(snapshot);
    expect(plan.beforeEncoded).toBe(encodeStock541(before));
    expect(plan.after).toEqual(stockOf(
      [
        [10, targetActual, 7],
        [20, untouched, 3],
        [30, targetActual, 4],
      ],
      {
        modes: [[1, 'Manual'], [5, 'Al entregar']],
        bought,
      },
    ));
    expect(plan.afterEncoded).toBe(encodeStock541(plan.after));
    expect(plan.after.modes).toEqual(before.modes);
    expect(plan.after.bought).toEqual(bought);
    expect(plan.after.counts.map(([, key, total]) => [key, total])).toEqual([
      [targetActual, 7],
      [untouched, 3],
      [targetActual, 4],
    ]);
    expect(plan.after.counts.map(([timestamp]) => timestamp)).toEqual([10, 20, 30]);

    expect(plan.keyMap).toEqual([
      {
        from: { materialId: 'harina', recipeUnit: 'tallo', presentationId: null },
        to: { materialId: 'harina-actual', recipeUnit: 'tallo', presentationId: 'actual-base' },
        fromKey: sourceLegacy,
        toKey: targetActual,
      },
    ]);
    expect(plan.keyLookup).toEqual({ [sourceLegacy]: targetActual });
    expect(resolveStockKey117(sourceLegacy, plan.keyLookup)).toBe(targetActual);
    expect(resolveStockKey117(untouched, plan.keyLookup)).toBe(untouched);
    expect(plan.movedCounts).toEqual([
      { index: 0, timestamp: 10, total: 7, fromKey: sourceLegacy, toKey: targetActual },
      { index: 2, timestamp: 30, total: 4, fromKey: sourceLegacy, toKey: targetActual },
    ]);
    expect(plan.changed).toBe(true);
    expect(plan.alreadyMigrated).toBe(false);

    // El contrato es puro: no muta la entrada ni comparte referencias con el después.
    expect(before).toEqual(snapshot);
    expect(plan.after.bought).not.toBe(before.bought);
    expect(plan.after.modes).not.toBe(before.modes);
  });

  it('materializa la compra implícita null a presentación actual del mismo material con snapshot, keyLookup y undo exactos', () => {
    const sourceKey = k('s', 'tallo');
    const targetKey = k('s', 'tallo', 'actual');
    const untouched = k('otro', 'pieza');
    expect(parseStockKey541(sourceKey)).toEqual(keyObject('s', 'tallo'));
    expect(parseStockKey541(targetKey)).toEqual(keyObject('s', 'tallo', 'actual'));

    const materials: StockCatalogMaterial117[] = [
      {
        id: 's',
        recipeUnit: 'tallo',
        presentations: [
          { id: 'actual', label: 'Actual', unitsPerPackage: 10 },
          { id: 'otra', label: 'Otra', unitsPerPackage: 12 },
        ],
      },
      { id: 'otro', recipeUnit: 'pieza' },
    ];
    const before = stockOf(
      [
        [10, sourceKey, 7],
        [20, untouched, 3],
        [30, sourceKey, 4],
      ],
      { modes: [[1, 'Manual']], bought: ['0123456789abcdef'] },
    );
    const snapshot = clone(before);
    const equivalences: StockEquivalenceInput117[] = [{ from: sourceKey, to: targetKey }];

    const plan = migrationOk(planStockMigration117({ stock: before, equivalences, materials }));

    expect(plan.operation).toBe('migrate-presentation-stock-117');
    expect(plan.before).toEqual(snapshot);
    expect(plan.beforeEncoded).toBe(encodeStock541(before));
    expect(plan.after).toEqual(stockOf(
      [
        [10, targetKey, 7],
        [20, untouched, 3],
        [30, targetKey, 4],
      ],
      { modes: [[1, 'Manual']], bought: ['0123456789abcdef'] },
    ));
    expect(plan.afterEncoded).toBe(encodeStock541(plan.after));
    expect(plan.after.modes).toEqual(before.modes);
    expect(plan.after.bought).toEqual(before.bought);
    expect(plan.keyMap).toEqual([
      {
        from: keyObject('s', 'tallo'),
        to: keyObject('s', 'tallo', 'actual'),
        fromKey: sourceKey,
        toKey: targetKey,
      },
    ]);
    expect(plan.keyLookup).toEqual({ [sourceKey]: targetKey });
    expect(resolveStockKey117(sourceKey, plan.keyLookup)).toBe(targetKey);
    expect(resolveStockKey117(targetKey, plan.keyLookup)).toBe(targetKey);
    expect(resolveStockKey117(untouched, plan.keyLookup)).toBe(untouched);
    expect(plan.movedCounts).toEqual([
      { index: 0, timestamp: 10, total: 7, fromKey: sourceKey, toKey: targetKey },
      { index: 2, timestamp: 30, total: 4, fromKey: sourceKey, toKey: targetKey },
    ]);
    expect(plan.changed).toBe(true);
    expect(plan.alreadyMigrated).toBe(false);
    expect(before).toEqual(snapshot);

    const undo = undoOk(planStockUndo117({ stock: plan.after, plan }));
    expect(undo.operation).toBe('undo-presentation-stock-117');
    expect(undo.before).toEqual(plan.after);
    expect(undo.after).toEqual(before);
    expect(undo.beforeEncoded).toBe(plan.afterEncoded);
    expect(undo.afterEncoded).toBe(plan.beforeEncoded);
    expect(undo.keyMap).toEqual([
      {
        from: keyObject('s', 'tallo', 'actual'),
        to: keyObject('s', 'tallo'),
        fromKey: targetKey,
        toKey: sourceKey,
      },
    ]);
    expect(undo.keyLookup).toEqual({ [targetKey]: sourceKey });
    expect(undo.revertedCounts).toEqual([
      { index: 0, timestamp: 10, total: 7, fromKey: targetKey, toKey: sourceKey },
      { index: 2, timestamp: 30, total: 4, fromKey: targetKey, toKey: sourceKey },
    ]);
    expect(undo.changed).toBe(true);
    expect(undo.alreadyRestored).toBe(false);
  });

  it('valida combinación nueva con unidad efectiva propia de la presentación y herencia del material', () => {
    const materials: StockCatalogMaterial117[] = [
      {
        id: 'flor',
        recipeUnit: 'tallo',
        presentations: [{ id: 'ramo-12', recipeUnit: 'manojo' }],
      },
      {
        id: 'flor-actual',
        recipeUnit: 'tallo',
        presentations: [
          { id: 'base-actual' },
          { id: 'ramo-copia', recipeUnit: 'manojo' },
        ],
      },
    ];
    const before = stockOf([
      [10, k('flor', 'tallo'), 2],
      [20, k('flor', 'manojo', 'ramo-12'), 5],
    ]);
    const equivalences: StockEquivalenceInput117[] = [
      eq('flor', 'tallo', null, 'flor-actual', 'tallo', 'base-actual'),
      eq('flor', 'manojo', 'ramo-12', 'flor-actual', 'manojo', 'ramo-copia'),
    ];

    const plan = migrationOk(planStockMigration117({
      stock: before,
      equivalences,
      materials,
    }));

    expect(plan.after.counts).toEqual([
      [10, k('flor-actual', 'tallo', 'base-actual'), 2],
      [20, k('flor-actual', 'manojo', 'ramo-copia'), 5],
    ]);
    expect(plan.keyLookup).toEqual({
      [k('flor', 'tallo')]: k('flor-actual', 'tallo', 'base-actual'),
      [k('flor', 'manojo', 'ramo-12')]: k('flor-actual', 'manojo', 'ramo-copia'),
    });
  });

  it('rechaza claves inválidas, destino legado null, mismo material, unidad distinta y unidad efectiva incorrecta', () => {
    const validMaterials: StockCatalogMaterial117[] = [
      {
        id: 's',
        recipeUnit: 'tallo',
        presentations: [
          { id: 'sp', recipeUnit: 'manojo' },
          { id: 'sp2', recipeUnit: 'manojo' },
        ],
      },
      { id: 't', recipeUnit: 'tallo', presentations: [{ id: 'tp' }] },
      { id: 't-pieza', recipeUnit: 'pieza', presentations: [{ id: 'tp' }] },
    ];
    const stock = stockOf([[10, k('s', 'tallo'), 1]]);

    const invalidFourSegment = 's|tallo|sp|extra';
    expect(parseStockKey541(invalidFourSegment)).toBeNull();
    const invalidKey = migrationFail(planStockMigration117({
      stock,
      equivalences: [{ from: invalidFourSegment, to: k('t', 'tallo', 'tp') }],
      materials: validMaterials,
    }));
    expect(hasCode(invalidKey, 'invalid_key')).toBe(true);

    const legacyTarget = migrationFail(planStockMigration117({
      stock,
      equivalences: [{ from: k('s', 'tallo'), to: k('t', 'tallo') }],
      materials: validMaterials,
    }));
    expect(hasCode(legacyTarget, 'target_presentation_required')).toBe(true);

    const sameMaterial = migrationFail(planStockMigration117({
      stock: stockOf([[10, k('s', 'manojo', 'sp'), 1]]),
      equivalences: [{ from: k('s', 'manojo', 'sp'), to: k('s', 'manojo', 'sp2') }],
      materials: validMaterials,
    }));
    expect(hasCode(sameMaterial, 'same_material')).toBe(true);

    const unitMismatch = migrationFail(planStockMigration117({
      stock: stockOf([[10, k('s', 'manojo', 'sp'), 1]]),
      equivalences: [{ from: k('s', 'manojo', 'sp'), to: k('t', 'tallo', 'tp') }],
      materials: validMaterials,
    }));
    expect(hasCode(unitMismatch, 'unit_mismatch')).toBe(true);

    const targetEffectiveUnit = migrationFail(planStockMigration117({
      stock,
      equivalences: [{ from: k('s', 'tallo'), to: k('t-pieza', 'tallo', 'tp') }],
      materials: validMaterials,
    }));
    expect(hasCode(targetEffectiveUnit, 'invalid_effective_unit')).toBe(true);

    const sourceEffectiveUnit = migrationFail(planStockMigration117({
      stock: stockOf([[10, k('s', 'tallo', 'sp'), 1]]),
      equivalences: [{ from: k('s', 'tallo', 'sp'), to: k('t', 'tallo', 'tp') }],
      materials: validMaterials,
    }));
    expect(hasCode(sourceEffectiveUnit, 'invalid_effective_unit')).toBe(true);

    const missingPresentation = migrationFail(planStockMigration117({
      stock,
      equivalences: [{ from: k('s', 'tallo'), to: k('t', 'tallo', 'no-existe') }],
      materials: validMaterials,
    }));
    expect(hasCode(missingPresentation, 'missing_presentation')).toBe(true);

    const missingMaterial = migrationFail(planStockMigration117({
      stock,
      equivalences: [{ from: k('s', 'tallo'), to: k('t', 'tallo', 'tp') }],
      materials: [{ id: 't', recipeUnit: 'tallo', presentations: [{ id: 'tp' }] }],
    }));
    expect(hasCode(missingMaterial, 'missing_material')).toBe(true);
  });

  it('rechaza falta de equivalencia para recuentos del material origen y mapas duplicados o en cascada', () => {
    const materials: StockCatalogMaterial117[] = [
      { id: 's', recipeUnit: 'tallo', presentations: [{ id: 'sp' }] },
      { id: 't', recipeUnit: 'tallo', presentations: [{ id: 'tp' }] },
      { id: 'u', recipeUnit: 'tallo', presentations: [{ id: 'up' }] },
    ];
    const stock = stockOf([
      [10, k('s', 'tallo'), 5],
      [20, k('s', 'tallo', 'sp'), 3],
    ]);

    const missing = migrationFail(planStockMigration117({
      stock,
      equivalences: [{ from: k('s', 'tallo'), to: k('t', 'tallo', 'tp') }],
      materials,
    }));
    expect(missing.some(
      (entry) => entry.code === 'missing_equivalence' && entry.countIndex === 1,
    )).toBe(true);

    const duplicate = migrationFail(planStockMigration117({
      stock,
      equivalences: [
        { from: k('s', 'tallo'), to: k('t', 'tallo', 'tp') },
        { from: k('s', 'tallo'), to: k('t', 'tallo', 'tp') },
      ],
      materials,
    }));
    expect(hasCode(duplicate, 'duplicate_equivalence')).toBe(true);

    const chained = migrationFail(planStockMigration117({
      stock: stockOf([]),
      equivalences: [
        { from: k('s', 'tallo'), to: k('t', 'tallo', 'tp') },
        { from: k('t', 'tallo', 'tp'), to: k('u', 'tallo', 'up') },
      ],
      materials,
    }));
    expect(hasCode(chained, 'chained_equivalence')).toBe(true);
  });

  it('devuelve diagnóstico en colisiones de saldo y nunca suma ni borra', () => {
    const materials: StockCatalogMaterial117[] = [
      { id: 'a', recipeUnit: 'tallo' },
      { id: 'b', recipeUnit: 'tallo' },
      { id: 't', recipeUnit: 'tallo', presentations: [{ id: 'p' }] },
    ];
    const target = k('t', 'tallo', 'p');
    const collisions: StockEquivalenceInput117[] = [
      { from: k('a', 'tallo'), to: target },
      { from: k('b', 'tallo'), to: target },
    ];

    const twoPositive = stockOf([
      [100, k('a', 'tallo'), 4],
      [200, k('b', 'tallo'), 6],
    ]);
    const twoPositiveSnapshot = clone(twoPositive);
    const sourceCollision = migrationFail(planStockMigration117({
      stock: twoPositive,
      equivalences: collisions,
      materials,
    }));
    expect(hasCode(sourceCollision, 'balance_collision')).toBe(true);
    expect(twoPositive).toEqual(twoPositiveSnapshot);

    const destinationPositive = migrationFail(planStockMigration117({
      stock: stockOf([
        [100, k('a', 'tallo'), 4],
        [200, target, 1],
      ]),
      equivalences: [{ from: k('a', 'tallo'), to: target }],
      materials,
    }));
    expect(hasCode(destinationPositive, 'destination_balance_conflict')).toBe(true);

    const sameMaterialCollision = migrationFail(planStockMigration117({
      stock: stockOf([
        [100, k('a', 'tallo'), 4],
        [200, k('t', 'tallo'), 2],
      ]),
      equivalences: [
        { from: k('a', 'tallo'), to: target },
        { from: k('t', 'tallo'), to: target },
      ],
      materials,
    }));
    expect(hasCode(sameMaterialCollision, 'balance_collision')).toBe(true);

    const sameMaterialDestinationPositive = migrationFail(planStockMigration117({
      stock: stockOf([
        [100, k('t', 'tallo'), 4],
        [200, target, 1],
      ]),
      equivalences: [{ from: k('t', 'tallo'), to: target }],
      materials,
    }));
    expect(hasCode(sameMaterialDestinationPositive, 'destination_balance_conflict')).toBe(true);

    const zeroSourceAfterPositive = migrationFail(planStockMigration117({
      stock: stockOf([
        [100, k('a', 'tallo'), 4],
        [200, k('b', 'tallo'), 0],
      ]),
      equivalences: collisions,
      materials,
    }));
    expect(hasCode(zeroSourceAfterPositive, 'balance_order_conflict')).toBe(true);

    const zeroDestinationAfterPositive = migrationFail(planStockMigration117({
      stock: stockOf([
        [100, k('a', 'tallo'), 4],
        [200, target, 0],
      ]),
      equivalences: [{ from: k('a', 'tallo'), to: target }],
      materials,
    }));
    expect(hasCode(zeroDestinationAfterPositive, 'balance_order_conflict')).toBe(true);
  });

  it('permite saldo cero compatible sin sumar/borrar y el undo devuelve cada clave original exactamente', () => {
    const materials: StockCatalogMaterial117[] = [
      { id: 'a', recipeUnit: 'tallo' },
      { id: 'b', recipeUnit: 'tallo' },
      { id: 't', recipeUnit: 'tallo', presentations: [{ id: 'p' }] },
    ];
    const target = k('t', 'tallo', 'p');
    const before = stockOf(
      [
        [100, target, 0],
        [150, k('b', 'tallo'), 0],
        [200, k('a', 'tallo'), 4],
      ],
      { modes: [[1, 'Al marcar listo']], bought: ['aaaaaaaaaaaaaaaa'] },
    );
    const equivalences: StockEquivalenceInput117[] = [
      { from: k('a', 'tallo'), to: target },
      { from: k('b', 'tallo'), to: target },
    ];

    const plan = migrationOk(planStockMigration117({
      stock: before,
      equivalences,
      materials,
    }));
    expect(plan.after.counts).toEqual([
      [100, target, 0],
      [150, target, 0],
      [200, target, 4],
    ]);
    // Solo se movieron los dos recuentos de origen; el cero preexistente del destino no se toca.
    expect(plan.movedCounts.map((entry) => entry.index)).toEqual([1, 2]);

    const undo = undoOk(planStockUndo117({ stock: plan.after, plan }));
    expect(undo.before).toEqual(plan.after);
    expect(undo.after).toEqual(before);
    expect(undo.afterEncoded).toBe(plan.beforeEncoded);
    expect(undo.beforeEncoded).toBe(plan.afterEncoded);
    expect(undo.changed).toBe(true);
    expect(undo.alreadyRestored).toBe(false);
    expect(undo.keyMap).toEqual([
      {
        from: keyObject('t', 'tallo', 'p'),
        to: keyObject('a', 'tallo', null),
        fromKey: target,
        toKey: k('a', 'tallo'),
      },
      {
        from: keyObject('t', 'tallo', 'p'),
        to: keyObject('b', 'tallo', null),
        fromKey: target,
        toKey: k('b', 'tallo'),
      },
    ]);
    // El destino converge desde dos orígenes: el lookup inverso ambiguo no elige uno en silencio.
    expect(undo.keyLookup).toEqual({});
    expect(undo.revertedCounts).toEqual([
      { index: 1, timestamp: 150, total: 0, fromKey: target, toKey: k('b', 'tallo') },
      { index: 2, timestamp: 200, total: 4, fromKey: target, toKey: k('a', 'tallo') },
    ]);
  });

  it('es idempotente tras aplicación completa, no duplica y rechaza la mezcla dentro de un mismo destino convergente', () => {
    const materials: StockCatalogMaterial117[] = [
      { id: 'a', recipeUnit: 'tallo' },
      { id: 'b', recipeUnit: 'tallo' },
      { id: 't', recipeUnit: 'tallo', presentations: [{ id: 'p1' }, { id: 'p2' }] },
    ];
    const sourceA = k('a', 'tallo');
    const sourceB = k('b', 'tallo');
    const targetA = k('t', 'tallo', 'p1');
    const targetB = k('t', 'tallo', 'p2');
    const untouched = k('otro', 'pieza');
    const before = stockOf(
      [
        [10, sourceA, 2],
        [20, sourceB, 5],
        [30, untouched, 1],
      ],
      { modes: [[1, 'Manual']], bought: ['0123456789abcdef'] },
    );
    const equivalences: StockEquivalenceInput117[] = [
      { from: sourceA, to: targetA },
      { from: sourceB, to: targetB },
    ];
    const input = { stock: before, equivalences, materials };

    const first = migrationOk(planStockMigration117(input));
    const retryBeforeWrite = migrationOk(planStockMigration117(input));
    expect(retryBeforeWrite).toEqual(first);
    expect(retryBeforeWrite.afterEncoded).toBe(first.afterEncoded);

    const alreadyMoved = migrationOk(planStockMigration117({
      stock: first.after,
      equivalences,
      materials,
    }));
    expect(alreadyMoved.changed).toBe(false);
    expect(alreadyMoved.alreadyMigrated).toBe(true);
    expect(alreadyMoved.before).toEqual(first.after);
    expect(alreadyMoved.after).toEqual(first.after);
    expect(alreadyMoved.beforeEncoded).toBe(first.afterEncoded);
    expect(alreadyMoved.afterEncoded).toBe(first.afterEncoded);
    expect(alreadyMoved.movedCounts).toEqual([]);
    expect(alreadyMoved.after.counts).toHaveLength(before.counts.length);
    expect(alreadyMoved.keyMap).toEqual(first.keyMap);
    expect(alreadyMoved.keyLookup).toEqual(first.keyLookup);

    // El plan de reintento no conserva procedencia; el undo exacto usa el recibo original.
    const retryUndo = planStockUndo117({ stock: alreadyMoved.after, plan: alreadyMoved });
    expect(retryUndo.ok).toBe(false);
    if (!retryUndo.ok) expect(hasCode(retryUndo.diagnostics, 'invalid_plan')).toBe(true);
    const originalUndo = undoOk(planStockUndo117({ stock: first.after, plan: first }));
    expect(originalUndo.after).toEqual(before);

    // Mezcla dentro del mismo destino convergente: A ya está en targetA y B sigue en origen.
    // No se repara parcialmente ni se toca el saldo de entrada.
    const convergentEquivalences: StockEquivalenceInput117[] = [
      { from: sourceA, to: targetA },
      { from: sourceB, to: targetA },
    ];
    const convergentMix = stockOf(
      [
        [10, targetA, 2],
        [20, sourceB, 5],
        [30, untouched, 1],
      ],
      { modes: [[1, 'Manual']], bought: ['0123456789abcdef'] },
    );
    const convergentMixSnapshot = clone(convergentMix);
    const partialResult = planStockMigration117({
      stock: convergentMix,
      equivalences: convergentEquivalences,
      materials,
    });
    const partialDiagnostics = migrationFail(partialResult);
    expect(hasCode(partialDiagnostics, 'partial_state')).toBe(true);
    expect(convergentMix).toEqual(convergentMixSnapshot);
  });

  it('permite grupos independientes ya migrados y pendientes con A+B y conserva cronología, tokens y undo exacto', () => {
    const sourceA = k('A', 'tallo');
    const sourceB = k('B', 'tallo');
    const targetA = k('A-actual', 'tallo', 'actual');
    const targetB = k('B', 'tallo', 'actual');
    const untouched = k('otro', 'pieza');
    expect(parseStockKey541(sourceA)).toEqual(keyObject('A', 'tallo'));
    expect(parseStockKey541(targetB)).toEqual(keyObject('B', 'tallo', 'actual'));

    const materials: StockCatalogMaterial117[] = [
      { id: 'A', recipeUnit: 'tallo' },
      {
        id: 'A-actual',
        recipeUnit: 'tallo',
        presentations: [{ id: 'actual', label: 'Actual', unitsPerPackage: 10 }],
      },
      {
        id: 'B',
        recipeUnit: 'tallo',
        presentations: [{ id: 'actual', label: 'Actual', unitsPerPackage: 10 }],
      },
      { id: 'otro', recipeUnit: 'pieza' },
    ];
    const bought = ['0123456789abcdef', 'fedcba9876543210'];
    // A sigue pendiente en su clave legada; B ya está materializado en B|tallo|actual
    // y no existe B|tallo en el estado. Los destinos son independientes.
    const before = stockOf(
      [
        [10, sourceA, 7],
        [20, untouched, 3],
        [30, targetB, 5],
        [40, sourceA, 4],
      ],
      {
        modes: [[1, 'Manual'], [5, 'Al entregar']],
        bought,
      },
    );
    const snapshot = clone(before);
    const equivalences: StockEquivalenceInput117[] = [
      { from: sourceA, to: targetA },
      { from: sourceB, to: targetB },
    ];

    const plan = migrationOk(planStockMigration117({
      stock: before,
      equivalences,
      materials,
    }));

    expect(plan.before).toEqual(snapshot);
    expect(plan.beforeEncoded).toBe(encodeStock541(before));
    expect(plan.after).toEqual(stockOf(
      [
        [10, targetA, 7],
        [20, untouched, 3],
        [30, targetB, 5],
        [40, targetA, 4],
      ],
      {
        modes: [[1, 'Manual'], [5, 'Al entregar']],
        bought,
      },
    ));
    expect(plan.afterEncoded).toBe(encodeStock541(plan.after));
    expect(plan.after.modes).toEqual(before.modes);
    expect(plan.after.bought).toEqual(bought);
    expect(plan.after.counts.map(([timestamp]) => timestamp)).toEqual([10, 20, 30, 40]);
    expect(plan.movedCounts).toEqual([
      { index: 0, timestamp: 10, total: 7, fromKey: sourceA, toKey: targetA },
      { index: 3, timestamp: 40, total: 4, fromKey: sourceA, toKey: targetA },
    ]);
    expect(plan.changed).toBe(true);
    expect(plan.alreadyMigrated).toBe(false);
    expect(before).toEqual(snapshot);

    const undo = undoOk(planStockUndo117({ stock: plan.after, plan }));
    expect(undo.before).toEqual(plan.after);
    expect(undo.after).toEqual(before);
    expect(undo.beforeEncoded).toBe(plan.afterEncoded);
    expect(undo.afterEncoded).toBe(plan.beforeEncoded);
    expect(undo.revertedCounts).toEqual([
      { index: 0, timestamp: 10, total: 7, fromKey: targetA, toKey: sourceA },
      { index: 3, timestamp: 40, total: 4, fromKey: targetA, toKey: sourceA },
    ]);
    expect(undo.changed).toBe(true);
    expect(undo.alreadyRestored).toBe(false);

    // Tras aplicar sólo falta mover A; B ya migrado sigue intacto.
    const retry = migrationOk(planStockMigration117({
      stock: plan.after,
      equivalences,
      materials,
    }));
    expect(retry.changed).toBe(false);
    expect(retry.alreadyMigrated).toBe(true);
    expect(retry.before).toEqual(plan.after);
    expect(retry.after).toEqual(plan.after);
    expect(retry.movedCounts).toEqual([]);
  });

  it('rechaza A+B cuando ambos convergen al mismo destino y no cambia saldo en el caso ambiguo', () => {
    const sourceA = k('A', 'tallo');
    const sourceB = k('B', 'tallo');
    const target = k('B', 'tallo', 'actual');
    const materials: StockCatalogMaterial117[] = [
      { id: 'A', recipeUnit: 'tallo' },
      {
        id: 'B',
        recipeUnit: 'tallo',
        presentations: [{ id: 'actual', label: 'Actual', unitsPerPackage: 10 }],
      },
    ];
    const equivalences: StockEquivalenceInput117[] = [
      { from: sourceA, to: target },
      { from: sourceB, to: target },
    ];

    // A pendiente y B ya migrado al mismo target: mezcla dentro del grupo convergente.
    const mixed = stockOf(
      [
        [10, target, 5],
        [20, sourceA, 7],
      ],
      { modes: [[1, 'Manual']], bought: ['0123456789abcdef'] },
    );
    const mixedSnapshot = clone(mixed);
    const mixedDiagnostics = migrationFail(planStockMigration117({
      stock: mixed,
      equivalences,
      materials,
    }));
    expect(hasCode(mixedDiagnostics, 'partial_state')).toBe(true);
    expect(mixedDiagnostics.some((entry) => entry.toKey === target)).toBe(true);
    expect(mixed).toEqual(mixedSnapshot);

    // Caso ambiguo: A presente con saldo cero y target con saldo positivo; el destino
    // pudo preexistir o venir de B. Se rechaza sin elegir ni modificar el saldo.
    const ambiguous = stockOf([
      [10, target, 5],
      [20, sourceA, 0],
    ]);
    const ambiguousSnapshot = clone(ambiguous);
    const ambiguousDiagnostics = migrationFail(planStockMigration117({
      stock: ambiguous,
      equivalences,
      materials,
    }));
    expect(hasCode(ambiguousDiagnostics, 'partial_state')).toBe(true);
    expect(ambiguous).toEqual(ambiguousSnapshot);

    // Dos orígenes con saldo positivo que convergen al mismo destino: colisión.
    const collision = stockOf([
      [10, sourceA, 4],
      [20, sourceB, 6],
    ]);
    const collisionSnapshot = clone(collision);
    const collisionDiagnostics = migrationFail(planStockMigration117({
      stock: collision,
      equivalences,
      materials,
    }));
    expect(hasCode(collisionDiagnostics, 'balance_collision')).toBe(true);
    expect(collision).toEqual(collisionSnapshot);
  });

  it('undo exacto, idempotente tras restaurar completo y diagnostica cambios posteriores o estados parciales', () => {
    const materials: StockCatalogMaterial117[] = [
      { id: 'a', recipeUnit: 'tallo' },
      { id: 'b', recipeUnit: 'tallo' },
      { id: 't', recipeUnit: 'tallo', presentations: [{ id: 'p1' }, { id: 'p2' }] },
    ];
    const sourceA = k('a', 'tallo');
    const sourceB = k('b', 'tallo');
    const targetA = k('t', 'tallo', 'p1');
    const targetB = k('t', 'tallo', 'p2');
    const before = stockOf(
      [
        [10, sourceA, 2],
        [20, sourceB, 5],
      ],
      { modes: [[1, 'Al entregar']], bought: ['bbbbbbbbbbbbbbbb'] },
    );
    const equivalences: StockEquivalenceInput117[] = [
      { from: sourceA, to: targetA },
      { from: sourceB, to: targetB },
    ];
    const plan = migrationOk(planStockMigration117({
      stock: before,
      equivalences,
      materials,
    }));

    const undo = undoOk(planStockUndo117({ stock: plan.after, plan }));
    expect(undo.operation).toBe('undo-presentation-stock-117');
    expect(undo.after).toEqual(before);
    expect(undo.afterEncoded).toBe(plan.beforeEncoded);
    expect(undo.before).toEqual(plan.after);
    expect(undo.keyMap).toEqual([
      {
        from: keyObject('t', 'tallo', 'p1'),
        to: keyObject('a', 'tallo', null),
        fromKey: targetA,
        toKey: sourceA,
      },
      {
        from: keyObject('t', 'tallo', 'p2'),
        to: keyObject('b', 'tallo', null),
        fromKey: targetB,
        toKey: sourceB,
      },
    ]);
    expect(undo.keyLookup).toEqual({
      [targetA]: sourceA,
      [targetB]: sourceB,
    });

    const undoAgain = undoOk(planStockUndo117({ stock: undo.after, plan }));
    expect(undoAgain.changed).toBe(false);
    expect(undoAgain.alreadyRestored).toBe(true);
    expect(undoAgain.before).toEqual(before);
    expect(undoAgain.after).toEqual(before);
    expect(undoAgain.revertedCounts).toEqual([]);

    // Un undo parcial no se reanuda: exige before o after completos.
    const partialUndo = clone(plan.after);
    partialUndo.counts[0] = [10, sourceA, 2];
    const partialResult = undoFail(planStockUndo117({ stock: partialUndo, plan }));
    expect(hasCode(partialResult, 'undo_conflict')).toBe(true);

    // Cambio posterior: no se sobrescribe a ciegas.
    const laterChange = clone(plan.after);
    laterChange.counts[1] = [20, targetB, 9];
    const conflict = undoFail(planStockUndo117({ stock: laterChange, plan }));
    expect(hasCode(conflict, 'undo_conflict')).toBe(true);

    const changedBought = clone(plan.after);
    changedBought.bought.push('cccccccccccccccc');
    const boughtConflict = undoFail(planStockUndo117({ stock: changedBought, plan }));
    expect(hasCode(boughtConflict, 'undo_conflict')).toBe(true);

    const changedMode = clone(plan.after);
    changedMode.modes.push([2, 'Manual']);
    const modeConflict = undoFail(planStockUndo117({ stock: changedMode, plan }));
    expect(hasCode(modeConflict, 'undo_conflict')).toBe(true);
  });

  it('rechaza undo sin plan original o con un plan manipulado sin before exacto', () => {
    const materials: StockCatalogMaterial117[] = [
      { id: 'a', recipeUnit: 'tallo' },
      { id: 't', recipeUnit: 'tallo', presentations: [{ id: 'p1' }] },
    ];
    const before = stockOf([[10, k('a', 'tallo'), 2]]);
    const equivalences: StockEquivalenceInput117[] = [
      { from: k('a', 'tallo'), to: k('t', 'tallo', 'p1') },
    ];
    const plan = migrationOk(planStockMigration117({ stock: before, equivalences, materials }));

    const withoutPlan = undoFail(planStockUndo117({
      stock: plan.after,
      equivalences,
      materials,
    } as unknown as Parameters<typeof planStockUndo117>[0]));
    expect(hasCode(withoutPlan, 'invalid_plan')).toBe(true);

    const alteredBefore = clone(plan);
    alteredBefore.beforeEncoded = encodeStock541(stockOf([[10, k('otro', 'pieza'), 2]]));
    const alteredResult = undoFail(planStockUndo117({ stock: plan.after, plan: alteredBefore }));
    expect(hasCode(alteredResult, 'invalid_plan')).toBe(true);

    const alteredMoves = clone(plan);
    alteredMoves.movedCounts = [];
    const movedResult = undoFail(planStockUndo117({ stock: plan.after, plan: alteredMoves }));
    expect(hasCode(movedResult, 'invalid_plan')).toBe(true);

    const chainedPlan = clone(plan);
    chainedPlan.keyMap.push({
      from: keyObject('t', 'tallo', 'p1'),
      to: keyObject('b', 'tallo', 'p2'),
      fromKey: k('t', 'tallo', 'p1'),
      toKey: k('b', 'tallo', 'p2'),
    });
    const chainResult = undoFail(planStockUndo117({ stock: plan.after, plan: chainedPlan }));
    expect(hasCode(chainResult, 'invalid_plan')).toBe(true);
  });

  it('respeta los límites reales de shelf117: clave combinada 200, count y timestamp máximos, y byte limit de encodeStock541', () => {
    const MAX_TIMESTAMP = 8640000000000000;
    const MAX_COUNT = 9999900;
    const unit = 't'.repeat(40);
    const sourceMaterial = 's'.repeat(10);
    const targetMaterial = 'M'.repeat(80);
    const targetPresentation = 'P'.repeat(80);
    expect(sourceMaterial.length + unit.length).toBe(50);
    expect(targetMaterial.length + unit.length + targetPresentation.length).toBe(200);

    const sourceKey = k(sourceMaterial, unit);
    const targetKey = k(targetMaterial, unit, targetPresentation);
    expect(parseStockKey541(targetKey)).toEqual({
      materialId: targetMaterial,
      recipeUnit: unit,
      presentationId: targetPresentation,
    });

    const materials: StockCatalogMaterial117[] = [
      { id: sourceMaterial, recipeUnit: unit },
      {
        id: targetMaterial,
        recipeUnit: unit,
        presentations: [{ id: targetPresentation }],
      },
    ];
    const before = stockOf(
      [
        [0, sourceKey, 0],
        [MAX_TIMESTAMP, sourceKey, MAX_COUNT],
      ],
      {
        modes: [[MAX_TIMESTAMP, 'Manual']],
        bought: ['0123456789abcdef'],
      },
    );
    const plan = migrationOk(planStockMigration117({
      stock: before,
      equivalences: [{ from: sourceKey, to: targetKey }],
      materials,
    }));
    expect(plan.after.counts).toEqual([
      [0, targetKey, 0],
      [MAX_TIMESTAMP, targetKey, MAX_COUNT],
    ]);
    expect(plan.after.modes).toEqual([[MAX_TIMESTAMP, 'Manual']]);
    expect(plan.afterEncoded).toBe(encodeStock541(plan.after));
    expect(plan.beforeEncoded).toBe(encodeStock541(before));

    // 201 en la suma material+unidad+presentación ya no es una clave válida.
    const tooLongUnit = 't'.repeat(41);
    const tooLongTarget = k(targetMaterial, tooLongUnit, targetPresentation);
    expect(parseStockKey541(tooLongTarget)).toBeNull();
    const tooLong = migrationFail(planStockMigration117({
      stock: stockOf([[0, k(sourceMaterial, tooLongUnit), 1]]),
      equivalences: [{ from: k(sourceMaterial, tooLongUnit), to: tooLongTarget }],
      materials: [
        { id: sourceMaterial, recipeUnit: tooLongUnit },
        {
          id: targetMaterial,
          recipeUnit: tooLongUnit,
          presentations: [{ id: targetPresentation }],
        },
      ],
    }));
    expect(hasCode(tooLong, 'invalid_key')).toBe(true);

    // Límite real de 16 KB: busca el primer N donde el antes cabe y el después
    // ya no cabe según encodeStock541 (sin constantes de bytes duplicadas).
    const shortKey = k('s', 'tallo');
    const longMaterial = 'M'.repeat(80);
    const longPresentation = 'P'.repeat(115);
    const longKey = k(longMaterial, 'tallo', longPresentation);
    expect(parseStockKey541(longKey)).toEqual({
      materialId: longMaterial,
      recipeUnit: 'tallo',
      presentationId: longPresentation,
    });
    const byteMaterials: StockCatalogMaterial117[] = [
      { id: 's', recipeUnit: 'tallo' },
      {
        id: longMaterial,
        recipeUnit: 'tallo',
        presentations: [{ id: longPresentation }],
      },
    ];

    let boundary: { before: Stock541; expectedAfter: Stock541 } | null = null;
    let lastFitting: { before: Stock541; expectedAfter: Stock541 } | null = null;
    for (let count = 1; count <= 1000; count += 1) {
      const counts: [number, string, number][] = Array.from(
        { length: count },
        (_, index): [number, string, number] => [index, shortKey, 1],
      );
      const beforeCandidate = stockOf(counts);
      const expectedAfter = stockOf(
        counts.map(
          ([timestamp, , total]): [number, string, number] => [timestamp, longKey, total],
        ),
      );
      let beforeFits = true;
      let afterFits = true;
      try {
        encodeStock541(beforeCandidate);
      } catch {
        beforeFits = false;
      }
      try {
        encodeStock541(expectedAfter);
      } catch {
        afterFits = false;
      }
      expect(beforeFits).toBe(true);
      if (!afterFits) {
        boundary = { before: beforeCandidate, expectedAfter };
        break;
      }
      lastFitting = { before: beforeCandidate, expectedAfter };
    }

    expect(boundary).not.toBeNull();
    expect(lastFitting).not.toBeNull();
    if (boundary === null || lastFitting === null) return;

    const byteLimitFailure = migrationFail(planStockMigration117({
      stock: boundary.before,
      equivalences: [{ from: shortKey, to: longKey }],
      materials: byteMaterials,
    }));
    expect(hasCode(byteLimitFailure, 'stock_limit_exceeded')).toBe(true);
    expect(() => encodeStock541(boundary.expectedAfter)).toThrow();

    const fitsPlan = migrationOk(planStockMigration117({
      stock: lastFitting.before,
      equivalences: [{ from: shortKey, to: longKey }],
      materials: byteMaterials,
    }));
    expect(fitsPlan.after).toEqual(lastFitting.expectedAfter);
    expect(fitsPlan.afterEncoded).toBe(encodeStock541(lastFitting.expectedAfter));
    expect(new TextEncoder().encode(fitsPlan.afterEncoded).length).toBeLessThanOrEqual(16384);

    // Límites de dominio de Stock541: un total fuera de rango no se cuela ni se trunca.
    const invalidDomain = migrationFail(planStockMigration117({
      stock: stockOf([[0, shortKey, MAX_COUNT + 1]]),
      equivalences: [{ from: shortKey, to: longKey }],
      materials: byteMaterials,
    }));
    expect(hasCode(invalidDomain, 'invalid_stock')).toBe(true);
  });
});
