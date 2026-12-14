import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { keepImage, pendingImages, readImage, rejectedPhotos, uploadQueued } from '../catalog/images';
import { loadCatalog, saveMaterial, saveModel, type MaterialRecord, type ModelRecord } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { UnlinkedTransport } from '../sync/http-transport';
import { bouquetPriceForSize, convertMeasureQty, normalizedModelBase, RamoScreen, validateBouquetCosts } from './RamoScreen';

vi.mock('react-native', () => ({
  AccessibilityInfo: { setAccessibilityFocus: vi.fn() },
  findNodeHandle: () => null,
  Platform: { OS: 'web' },
  StyleSheet: { create: (styles: object) => styles },
  Text: ({ children }: { children: ReactNode }) => createElement('span', null, children),
  TextInput: ({ value, placeholder, accessibilityLabel }: { value?: string; placeholder?: string; accessibilityLabel?: string }) =>
    createElement('input', { 'aria-label': accessibilityLabel, placeholder, defaultValue: value }),
  View: ({ children }: { children: ReactNode }) => createElement('div', null, children),
}));
vi.mock('expo-crypto', () => ({}));
vi.mock('../platform/photo', () => ({ takePhoto: vi.fn() }));
vi.mock('./art', () => ({ bouquetFor: () => ({ kind: 'blush', seed: 1 }), Icon: () => null }));
vi.mock('./useImage', () => ({ useImage: () => 'data:image/png;base64,aW1hZ2U=', useImageSource: () => ({ uri: 'data:image/png;base64,aW1hZ2U=', pending: false }), rememberImage: vi.fn() }));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  const empty = () => null;
  return {
    BackBar: empty, Body: block, Button: ({ label }: { label: string }) => createElement('button', null, label),
    Notice: block, EditableUnderline: block, editableInputLine: {}, displayTitle: {}, scalableSize: (size: number) => size,
    PhotoPicker: ({ hasPhoto, rejected }: { hasPhoto: boolean; rejected: boolean }) =>
      createElement('button', { 'data-rejected': String(rejected) }, hasPhoto ? 'Cambiar la foto' : 'Agregar una foto'),
    RecipeAddRow: ({ label }: { label: string }) => createElement('button', null, label),
    RecipeRow: ({ name, detail, stepper }: { name: string; detail?: string; stepper?: ReactNode }) =>
      createElement('div', null, createElement('span', null, name), detail && createElement('span', null, detail), stepper),
    Row: block, Screen: ({ children, footer }: { children?: ReactNode; footer?: ReactNode }) => createElement('div', null, children, footer),
    SearchBox: empty, Stepper: ({ value }: { value: string }) => createElement('span', null, value),
    Tap: ({ children, accessibilityLabel }: { children?: ReactNode; accessibilityLabel?: string }) =>
      createElement('div', { 'aria-label': accessibilityLabel }, children),
    Toggle: empty, useBack: () => {}, styles: { recipeLineBorder: {}, backTap: {}, textAction: {}, textActionText: {}, textActionDanger: {} },
    TextAction: ({ label }: { label: string }) => createElement('button', null, label),
    ConfirmWindow: ({ open, label, choices }: { open: boolean; label: string; choices: { label: string }[] }) => open
      ? createElement('div', { role: 'dialog', 'aria-label': label }, choices.map((choice) => createElement('button', { key: choice.label }, choice.label)))
      : null,
  };
});

const first = 'a'.repeat(32);
const other = 'b'.repeat(32);
const photo = { type: 'image/png', base64: 'aW1hZ2U=' };
const warning = 'Esta foto quedó solo aquí. Tómala de nuevo o elige otra para guardarla en tu cuenta.';

const roseMaterial = (id: string, name: string, price = 30000): MaterialRecord => ({
  id, name, kind: 'flor', recipeUnit: 'tallo', packagePriceCents: price, unitsPerPackage: 3,
  seasonPriceCents: null, applyFactor: true, active: true, synonyms: [], notes: null, photoKey: null,
  createdBy: 'cuenta-ficticia', createdAt: '2026-11-28T00:00:00Z',
});
const factors = [{ id: 'f100', label: 'Al 100 %', multiplier: '2.6', isBase: true }];

function renderRamo(photoKey: string, rejectedPhotoKeys: ReadonlySet<string>, patch: Partial<ModelRecord> = {}) {
  const materials = Array.from({ length: 5 }, (_, i) => roseMaterial(`m${i + 1}`, `Flor ficticia ${i + 1}`, (i + 1) * 3000));
  const model: ModelRecord = {
    id: 'ramo-de-prueba', name: 'Ramo de prueba', description: '', active: true,
    recipe: patch.recipe ?? [], variants: patch.variants ?? [], photoKey,
    createdBy: 'cuenta-ficticia', createdAt: '2026-11-28T00:00:00Z',
    ...patch,
  };
  const api: Pick<SessionApi, 'phase' | 'catalog' | 'rejectedPhotoKeys' | 'message'> = {
    phase: 'lista', message: '',
    catalog: { materials, factors, pricing: { mode: 'percentage', prices: [] }, models: [model], settingsEditable: false },
    rejectedPhotoKeys,
  };
  return renderToStaticMarkup(createElement(RamoScreen, { api: api as SessionApi, model, onDone() {}, onQuote() {} }));
}

describe('ficha del ramo en el lugar y aviso de foto', () => {
  it('un rechazo definitivo muestra el aviso y la foto sigue tocable para cambiarla', async () => {
    const store = new MemoryRecordStore();
    await keepImage(store, first, photo);
    await uploadQueued(store, { async putImage() { return 'rejected'; }, async getImage() { return null; } });
    const rejected = await rejectedPhotos(store);

    const screen = renderRamo(first, rejected);
    expect(screen).toContain(warning);
    expect(screen).toContain('<button data-rejected="true">Cambiar la foto</button>');
    expect(await readImage(store, first)).toEqual(photo);
    expect(renderRamo(other, rejected)).not.toContain(warning);
  });

  it('una falla de red deja la foto pendiente y el ramo no muestra el aviso de rechazo', async () => {
    const store = new MemoryRecordStore();
    await keepImage(store, first, photo);
    await uploadQueued(store, {
      async putImage() { throw new Error('offline'); },
      async getImage() { return null; },
    });

    expect(await pendingImages(store)).toBe(1);
    expect(renderRamo(first, await rejectedPhotos(store))).not.toContain(warning);
  });

  it('muestra 3 filas de receta con Ver N más, tamaños con multiplicador editable y precio calculado al centavo', () => {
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

    const screen = renderRamo(other, new Set(), { recipe, variants });
    expect(screen).toContain('$780.00');
    expect(screen).toContain('$1,170.00');
    expect(screen).toContain('Flor ficticia 1');
    expect(screen).toContain('Flor ficticia 3');
    expect(screen).not.toContain('Flor ficticia 4');
    expect(screen).toContain('Ver 2 más');
    expect(screen).toContain('Normal');
    expect(screen).toContain('value="Grande"');
    expect(screen).toContain('value="1.5"');
    expect(screen).toContain('Agregar otro tamaño');
    expect(screen).toContain('Cotizar a partir de este ramo');
    expect(screen).toContain('Descripción que lee la clienta en la cotización');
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
