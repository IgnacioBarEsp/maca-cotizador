import { describe, expect, it, vi } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { loadCatalog, saveMaterial, saveModel, type MaterialRecord } from '../catalog/repository';
import { UnlinkedTransport } from '../sync/http-transport';
import { bouquetPriceForSize, convertMeasureQty, normalizedModelBase, purchaseUnits, validateBouquetCosts } from './ramoDraft';

vi.mock('expo-crypto', () => ({}));

const roseMaterial = (id: string, name: string, price = 30000): MaterialRecord => ({
  id, name, kind: 'flor', recipeUnit: 'tallo', packagePriceCents: price, unitsPerPackage: 3,
  seasonPriceCents: null, applyFactor: true, active: true, synonyms: [], notes: null, photoKey: null,
  createdBy: 'cuenta-ficticia', createdAt: '2026-11-28T00:00:00Z',
});
const factors = [{ id: 'f100', label: 'Al 100 %', multiplier: '2.6', isBase: true }];

describe('borrador de la ficha del ramo', () => {
  it('calcula al centavo el precio de la receta y de cada tamaño', () => {
    const recipe = Array.from({ length: 5 }, (_, i) => ({
      materialId: `m${i + 1}`, measure: 'unidad' as const, qty: '2', alternatives: [],
    }));
    const variants = [{ id: 'v1', label: 'Grande', multiplier: '1.5' }];
    const materials = Array.from({ length: 5 }, (_, i) => roseMaterial(`m${i + 1}`, `Flor ficticia ${i + 1}`, (i + 1) * 3000));

    // Costo total = (1000 + 2000 + 3000 + 4000 + 5000) * 2 = 30000 cents ($300.00).
    // Precio base Al 100 % (* 2.6) = 78000 cents ($780.00); Grande (* 1.5) = 117000 cents ($1,170.00).
    expect(bouquetPriceForSize({ id: 'r', name: 'Ramo', recipe, variants, active: true }, materials, factors, 'f100', null))
      .toBe(78000);
    expect(bouquetPriceForSize({ id: 'r', name: 'Ramo', recipe, variants, active: true }, materials, factors, 'f100', 'v1'))
      .toBe(117000);
    expect(bouquetPriceForSize({ id: 'r', name: 'Ramo', recipe, variants: [{ id: 'v', label: 'X2', multiplier: '2' }], active: true }, materials, factors, 'f100', 'v'))
      .toBe(156000);
    expect(bouquetPriceForSize({ id: 'r', name: 'Ramo', recipe, variants: [{ id: 'v', label: 'Chico', multiplier: '0.75' }], active: true }, materials, factors, 'f100', 'v'))
      .toBe(58500);
  });

  it('conserva receta y tamaños sincronizados al guardar solo el nombre aunque tuvieran ceros a la derecha', async () => {
    const store = new MemoryRecordStore();
    let seq = 0;
    const newId = () => `id-${++seq}`;
    const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId);
    const deps = { store, engine, author: 'd1', now: () => '2026-12-03T00:00:00Z', newId };
    const mat = await saveMaterial(deps, null, {
      name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 30000, unitsPerPackage: 3,
      seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
    });
    const created = await saveModel(deps, null, {
      name: 'Ramo original', description: '', photoKey: null, active: true,
      recipe: [{ materialId: mat.id, measure: 'unidad', qty: '2.000', alternatives: [] }],
      variants: [{ id: 'v1', label: 'Grande', multiplier: '1.5000' }],
    });

    const opened = (await loadCatalog(store)).models[0];
    expect(opened).toBeDefined();
    if (!opened) return;
    const base = normalizedModelBase(opened);

    // Simula que el otro dispositivo actualizó entretanto cantidad a 5 y multiplicador a 2.
    await saveModel(deps, created.id, {
      name: 'Ramo original', description: '', photoKey: null, active: true,
      recipe: [{ materialId: mat.id, measure: 'unidad', qty: '5', alternatives: [] }],
      variants: [{ id: 'v1', label: 'Grande', multiplier: '2' }],
    });

    // Esta pantalla solo cambia el nombre usando `base` normalizado.
    await saveModel(deps, created.id, { ...base, name: 'Ramo renombrado' }, base);

    const saved = (await loadCatalog(store)).models[0];
    expect(saved).toBeDefined();
    expect(saved?.name).toBe('Ramo renombrado');
    expect(saved?.recipe[0]?.qty).toBe('5');
    expect(saved?.variants[0]?.multiplier).toBe('2');
  });

  it('convierte cantidades usando las unidades por paquete de la presentación seleccionada', () => {
    const presentation = {
      id: 'p10',
      label: 'Paquete de 10',
      active: true,
      unitsPerPackage: 10,
      packagePriceCents: 10000,
    };
    const material = {
      ...roseMaterial('m1', 'Rosa ficticia'),
      unitsPerPackage: 5,
      presentations: [presentation],
    };

    expect(purchaseUnits(material)).toBe(5);
    expect(purchaseUnits(material, null)).toBe(5);
    expect(purchaseUnits(material, 'missing')).toBe(5);
    expect(purchaseUnits(material, 'p10')).toBe(10);
    expect(convertMeasureQty('2', 'unidad', 'paquete', purchaseUnits(material, 'p10'))).toBe('0.2');
  });

  it('convierte cantidades entre paquete y unidad de forma exacta e idempotente o pide captura explícita', () => {
    expect(convertMeasureQty('2.5', 'unidad', 'unidad', 5)).toBe('2.5');
    expect(convertMeasureQty('0.5', 'paquete', 'unidad', 5)).toBe('2.5');
    expect(convertMeasureQty('5', 'unidad', 'paquete', 5)).toBe('1');
    expect(convertMeasureQty('1', 'unidad', 'paquete', 3)).toBeNull();
    expect(convertMeasureQty('', 'unidad', 'paquete', 5)).toBeNull();
  });

  it('distingue entre insumo faltante y desborde en base y tamaños antes de guardar', () => {
    const mat = roseMaterial('m1', 'Rosa ficticia', 30000);
    const missing = validateBouquetCosts(
      { id: 'r', name: 'Ramo', recipe: [{ materialId: 'inexistente', measure: 'unidad', qty: '1', alternatives: [] }], variants: [], active: true },
      [mat],
      factors,
    );
    expect(missing).toEqual({ ok: false, target: 'base', reason: 'missing' });

    const costly = roseMaterial('m1', 'Rosa ficticia', 300_000_000);
    const baseOverflow = validateBouquetCosts(
      { id: 'r', name: 'Ramo', recipe: [{ materialId: 'm1', measure: 'unidad', qty: '99999999', alternatives: [] }], variants: [], active: true },
      [costly],
      factors,
    );
    expect(baseOverflow).toEqual({ ok: false, target: 'base', reason: 'overflow' });

    const sizeOverflow = validateBouquetCosts(
      {
        id: 'r',
        name: 'Ramo',
        recipe: [{ materialId: 'm1', measure: 'unidad', qty: '100', alternatives: [] }],
        variants: [{ id: 'v-big', label: 'Monumental', multiplier: '99999999' }],
        active: true,
      },
      [costly],
      factors,
    );
    expect(sizeOverflow).toEqual({ ok: false, target: 'size', sizeId: 'v-big', sizeLabel: 'Monumental', reason: 'overflow' });
  });
});
