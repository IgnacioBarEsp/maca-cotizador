import { describe, expect, test } from 'vitest';

import { validateRecord } from '../src/domain/dictionary';
import {
  isPendingPresentation,
  isValidPresentation,
  purchaseFor,
  selectablePresentations,
  unitCostCents,
  type MaterialPresentation,
} from '../src/domain/material-presentations';
import {
  binPresentation,
  isBinnedPresentation,
  isValidPresentationBin,
  restorePresentation,
} from '../src/domain/presentation-bin117';

const BIN_AT = '2026-12-20T10:00:00.000Z';

function presentation(overrides: Partial<MaterialPresentation> = {}): MaterialPresentation {
  return {
    id: 'p1',
    label: 'Caja 10',
    unitsPerPackage: 10,
    recipeUnit: 'tallo',
    colorId: 'rojo',
    packagePriceCents: 1500,
    seasonPriceCents: 1700,
    active: true,
    ...overrides,
  };
}

/** Fila esperada de una lista de presentaciones; falla explícitamente si falta. */
function presentationAt(presentations: readonly MaterialPresentation[], index: number): MaterialPresentation {
  const row = presentations[index];
  if (row === undefined) throw new Error(`Falta la presentación esperada en el índice ${index}`);
  return row;
}

function materialRecord(presentations: readonly unknown[], colors: { id: string; active: boolean }[] = [{ id: 'rojo', active: true }]) {
  return {
    createdBy: 'u1',
    createdAt: BIN_AT,
    name: 'Rosa',
    kind: 'flor',
    recipeUnit: 'tallo',
    packagePriceCents: 100,
    unitsPerPackage: 1,
    colors: JSON.stringify(colors.map((color) => ({ ...color, label: 'Rojo', hex: '#FF0000' }))),
    presentations: JSON.stringify(presentations),
    applyFactor: true,
    active: true,
  };
}

describe('presentation bin contract (#609)', () => {
  test('retirar y deshacer restaura el activo previo sin mutar la entrada original', () => {
    const active = presentation();
    const entries = [active, presentation({ id: 'p2', label: 'Caja 20', active: false })];
    const original = JSON.parse(JSON.stringify(entries)) as MaterialPresentation[];

    const binned = binPresentation(entries, 'p1', BIN_AT);

    expect(entries).toEqual(original);
    expect(binned).not.toBe(entries);
    const first = presentationAt(binned, 0);
    expect(first).not.toBe(active);
    expect(first).toMatchObject({
      id: 'p1', label: 'Caja 10', unitsPerPackage: 10, recipeUnit: 'tallo', colorId: 'rojo',
      packagePriceCents: 1500, active: false, binnedAt117: BIN_AT, previousActive117: true,
    });
    expect(isBinnedPresentation(first)).toBe(true);
    expect(presentationAt(binned, 1)).toBe(presentationAt(entries, 1));

    // Deshacer actual: vuelve exactamente a la lista previa y no deja metadatos.
    expect(restorePresentation(binned, 'p1')).toEqual(entries);

    // Una inactiva ordinaria se retira y se restaura como inactiva, no como activa.
    const binnedInactive = binPresentation(entries, 'p2', BIN_AT);
    expect(presentationAt(binnedInactive, 1)).toMatchObject({ active: false, binnedAt117: BIN_AT, previousActive117: false });
    const restoredInactive = restorePresentation(binnedInactive, 'p2');
    expect(presentationAt(restoredInactive, 1)).toMatchObject({ id: 'p2', active: false });
    expect(isBinnedPresentation(presentationAt(restoredInactive, 1))).toBe(false);
  });

  test('retirar dos veces es idempotente y no pisa el activo anterior', () => {
    const once = binPresentation([presentation()], 'p1', BIN_AT);
    const twice = binPresentation(once, 'p1', '2026-12-21T10:00:00.000Z');
    expect(twice).toEqual(once);
    expect(presentationAt(restorePresentation(twice, 'p1'), 0).active).toBe(true);
  });

  test('pending null conserva null, identidad y unidad al retirar y restaurar', () => {
    const pending = presentation({ id: 'pending', label: 'Por definir', packagePriceCents: null, seasonPriceCents: null, colorId: 'rojo' });
    const binned = binPresentation([pending], 'pending', BIN_AT);
    const retired = presentationAt(binned, 0);

    expect(retired).toMatchObject({
      id: 'pending', label: 'Por definir', unitsPerPackage: 10, recipeUnit: 'tallo', colorId: 'rojo',
      packagePriceCents: null, active: false, binnedAt117: BIN_AT, previousActive117: true,
    });
    expect(isPendingPresentation(retired)).toBe(true);
    expect(selectablePresentations({ presentations: binned, colors: [{ id: 'rojo', active: true }] })).toEqual([]);
    expect(validateRecord('material', materialRecord(binned))).toBeNull();
    expect(isValidPresentation(retired)).toBe(false);

    const restored = presentationAt(restorePresentation(binned, 'pending'), 0);
    expect(restored.packagePriceCents).toBeNull();
    expect(restored.active).toBe(true);
    expect(restored.id).toBe('pending');
  });

  test('retirada conserva precio, identidad y color histórico; receta existente sigue costeando igual', () => {
    const historic = presentation({ id: 'hist', label: 'Caja histórica', colorId: 'rojo', packagePriceCents: 2300, seasonPriceCents: 2500 });
    const ordinary = presentation({ id: 'off', label: 'Inactiva ordinaria', active: false });
    const baseMaterial = {
      id: 'm1', packagePriceCents: 100, unitsPerPackage: 1, seasonPriceCents: 120,
      presentations: [historic, ordinary],
      colors: [{ id: 'rojo', active: true }],
    };
    const before = purchaseFor(baseMaterial, 'hist');
    const beforeUnit = unitCostCents(before);
    expect(selectablePresentations(baseMaterial).map((entry) => entry.id)).toEqual(['hist']);

    const binnedList = binPresentation(baseMaterial.presentations, 'hist', BIN_AT);
    const afterMaterial = { ...baseMaterial, presentations: binnedList };
    const after = purchaseFor(afterMaterial, 'hist');

    expect(after).toEqual(before);
    expect(after.presentationId).toBe('hist');
    expect(after.packagePriceCents).toBe(2300);
    expect(after.unitsPerPackage).toBe(10);
    expect(unitCostCents(after)).toBe(beforeUnit);
    expect(presentationAt(binnedList, 0).colorId).toBe('rojo');
    expect(selectablePresentations(afterMaterial).map((entry) => entry.id)).toEqual([]);
    // La inactiva ordinaria (y su comportamiento de costeo) no cambió.
    expect(purchaseFor(afterMaterial, 'off')).toEqual(purchaseFor(baseMaterial, 'off'));
  });

  test('base:true y color se preservan al retirar y restaurar; dictionary los acepta', () => {
    const base = presentation({ id: 'base', base: true });
    const binned = binPresentation([base], 'base', BIN_AT);
    expect(presentationAt(binned, 0)).toMatchObject({ base: true, colorId: 'rojo', active: false });
    expect(validateRecord('material', materialRecord(binned))).toBeNull();

    const restored = presentationAt(restorePresentation(binned, 'base'), 0);
    expect(restored).toMatchObject({ base: true, colorId: 'rojo', active: true });
    expect(restored.binnedAt117).toBeUndefined();
    expect(restored.previousActive117).toBeUndefined();
    expect(validateRecord('material', materialRecord([restored]))).toBeNull();
  });

  test('entrada histórica legada sin metadatos sigue válida y costeando', () => {
    const legacy = { ...presentation({ id: 'legacy', active: false }), colorId: 'rojo' };
    delete (legacy as Partial<MaterialPresentation>).binnedAt117;
    delete (legacy as Partial<MaterialPresentation>).previousActive117;
    const material = {
      id: 'm1', packagePriceCents: 100, unitsPerPackage: 1,
      presentations: [legacy],
      colors: [{ id: 'rojo', active: true }],
    };

    expect(validateRecord('material', materialRecord([legacy]))).toBeNull();
    expect(isValidPresentation(legacy)).toBe(true);
    expect(isBinnedPresentation(legacy)).toBe(false);
    expect(selectablePresentations(material)).toEqual([]);
    expect(purchaseFor(material, 'legacy')).toMatchObject({
      presentationId: 'legacy', packagePriceCents: 1500, unitsPerPackage: 10,
    });
  });

  test('selector de ofertas excluye retiradas, incluso con active incompatible, y respeta color inactivo', () => {
    const healthy = presentation({ id: 'ok' });
    const brokenBinned = presentation({ id: 'bad-bin', active: true, binnedAt117: BIN_AT, previousActive117: true });
    const inactiveColor = presentation({ id: 'color-off', colorId: 'azul' });
    const inactive = presentation({ id: 'ordinary-off', active: false });
    const selectable = selectablePresentations({
      presentations: [healthy, brokenBinned, inactiveColor, inactive],
      colors: [{ id: 'rojo', active: true }, { id: 'azul', active: false }],
    });

    expect(selectable.map((entry) => entry.id)).toEqual(['ok']);
    expect(isValidPresentationBin(brokenBinned)).toBe(false);
  });

  test('validación de dictionary acepta metadatos canónicos y rechaza metadata inválida', () => {
    const validBinned = binPresentation([presentation()], 'p1', BIN_AT);
    expect(validateRecord('material', materialRecord(validBinned))).toBeNull();

    const badInstant = [{ ...presentation(), active: false, binnedAt117: '20/12/2026', previousActive117: true }];
    const incompatibleActive = [{ ...presentation(), active: true, binnedAt117: BIN_AT, previousActive117: true }];
    const missingPrevious = [{ ...presentation(), active: false, binnedAt117: BIN_AT }];
    const previousWithoutBin = [{ ...presentation(), active: false, previousActive117: false }];
    const badPrevious: unknown[] = [{ ...presentation(), active: false, binnedAt117: BIN_AT, previousActive117: 'sí' }];
    const unknownMetadata = [{ ...presentation(), active: false, binnedAt117: BIN_AT, previousActive117: false, activeBefore117: true }];

    expect(validateRecord('material', materialRecord(badInstant))).toBe('bad_fields:presentations:elemento');
    expect(validateRecord('material', materialRecord(incompatibleActive))).toBe('bad_fields:presentations:elemento');
    expect(validateRecord('material', materialRecord(missingPrevious))).toBe('bad_fields:presentations:elemento');
    expect(validateRecord('material', materialRecord(previousWithoutBin))).toBe('bad_fields:presentations:elemento');
    expect(validateRecord('material', materialRecord(badPrevious))).toBe('bad_fields:presentations:elemento');
    expect(validateRecord('material', materialRecord(unknownMetadata))).toBe('bad_fields:presentations:elemento');
  });

  test('dictionary rechaza IDs duplicados y colorId obsoleto; helpers no duplican ni fallan con ID ausente', () => {
    const duplicate = [presentation(), presentation()];
    expect(validateRecord('material', materialRecord(duplicate))).toBe('bad_fields:presentations:lista');

    const staleColor = [presentation({ id: 'stale', colorId: 'eliminado' })];
    expect(validateRecord('material', materialRecord(staleColor))).toBe('bad_fields:presentations:color');

    const entries = [presentation(), presentation({ id: 'p2' })];
    const binned = binPresentation([...entries, presentation()], 'p1', BIN_AT);
    expect(binned.map((entry) => entry.id)).toEqual(['p1', 'p2']);
    const restored = restorePresentation([...binned, presentation()], 'p1');
    expect(restored.map((entry) => entry.id)).toEqual(['p1', 'p2']);
    expect(new Set(restored.map((entry) => entry.id)).size).toBe(restored.length);

    // ID obsoleta/ausente: no rompe ni duplica.
    const missingBin = binPresentation(entries, 'gone', BIN_AT);
    expect(missingBin).toEqual(entries);
    const missingRestore = restorePresentation(entries, 'gone');
    expect(missingRestore).toEqual(entries);

    // Restaurar una entrada que ya no está retirada es no-op.
    expect(restorePresentation(entries, 'p1')).toEqual(entries);
  });
});
