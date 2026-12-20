import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { checkModelPage117, checkPagePosts117, checkSettingPage117, readModelPage117 } from '../../../shared/src/domain/page117';
import { buildPublicPage117 } from '../../../shared/src/domain/public-page117';
import { choosePrices117, hidePrices117, priceStatus117, showAllPrices117, type CostReview117, type PriceRow117 } from '../../../shared/src/domain/page-prices117';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import type { LocalRecord, RecordStore } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import { UnlinkedTransport } from '../sync/http-transport';
import type { CatalogDeps } from '../catalog/repository';
import { loadPage117, priceRows117, savePage117 } from './pageStore117';
import { PageConflictError117, PageStaleError117, type PageChange117, type PageSource117 } from './myPageTypes117';

const NOW = '2026-12-18T22:00:00Z';
const BEFORE = '2026-12-01T00:00:00Z';
const KEY_A = 'a'.repeat(32);

type Raw = Record<string, unknown>;

function record(entity: LocalRecord['entity'], id: string, fields: Fields, revision = 1, seq = 1): LocalRecord {
  return { entity, id, revision, lastOpId: null, updatedBy: 'ficticio', seq, deleted: false, fields };
}

function materialFields(patch: Raw = {}): Fields {
  return {
    name: 'Rosa ficticia',
    kind: 'flor',
    synonyms: '[]',
    recipeUnit: 'tallo',
    packagePriceCents: 30000,
    unitsPerPackage: 3,
    seasonPriceCents: null,
    applyFactor: true,
    active: true,
    notes: null,
    photoKey: null,
    costChecked117: BEFORE,
    createdBy: 'ficticio',
    createdAt: BEFORE,
    ...patch,
  } as Fields;
}

function modelFields(patch: Raw = {}): Fields {
  return {
    name: 'Ramo Luna ficticio',
    description: 'Descripción ficticia',
    photoKey: null,
    recipe: JSON.stringify([{ materialId: 'm-rosa', measure: 'unidad', qty: '3', alternatives: [] }]),
    variants: '[]',
    sizeName: null,
    active: true,
    createdBy: 'ficticio',
    createdAt: BEFORE,
    ...patch,
  } as Fields;
}

function settingFields(patch: Fields = {}): Fields {
  return { ...SEED_SETTINGS, ...patch };
}

async function setup(
  modelPatch: Raw = {},
  settingPatch: Fields = {},
  materialPatch: Raw = {},
): Promise<{ deps: CatalogDeps; store: MemoryRecordStore }> {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId);
  const deps: CatalogDeps = { store, engine, author: 'local', now: () => NOW, newId };
  await store.applyPullPage(
    [
      record('setting', SETTING_ID, settingFields(settingPatch), 1, 1),
      record('material', 'm-rosa', materialFields(materialPatch), 1, 2),
      record('model', 'r-luna', modelFields(modelPatch), 1, 3),
    ],
    {},
  );
  return { deps, store };
}

/**
 * Simula un adaptador sin el port opcional de lote atómico sombreando el método de la clase en
 * esta instancia (propia, no compartida) y devuelve la operación para restaurar el prototipo.
 */
function hideAtomicBatch117(store: RecordStore): () => void {
  const own = Object.getOwnPropertyDescriptor(store, 'saveBatch117');
  Object.defineProperty(store, 'saveBatch117', {
    value: undefined,
    configurable: true,
    writable: true,
  });
  return () => {
    if (own) Object.defineProperty(store, 'saveBatch117', own);
    else Reflect.deleteProperty(store, 'saveBatch117');
  };
}

const live = () => true;

async function publicPage117(store: MemoryRecordStore) {
  const records = await store.listRecords();
  const setting = records.find((entry) => entry.entity === 'setting' && entry.id === SETTING_ID && !entry.deleted);
  return buildPublicPage117({
    models: records.filter((entry) => entry.entity === 'model' && !entry.deleted).map((entry) => ({ id: entry.id, fields: entry.fields })),
    setting: setting?.fields ?? null,
    materials: new Map(records.filter((entry) => entry.entity === 'material' && !entry.deleted).map((entry) => [entry.id, entry.fields as unknown as CostReview117])),
    blockedKeys: new Set<string>(),
    now: NOW,
  });
}

describe('pageStore117: Mi página sobre la revisión leída', () => {
  it('lee ramos activos fuera de la Papelera, precios de hoy y estado inicial apagado', async () => {
    const { deps } = await setup();
    const source = await loadPage117(deps, live, NOW);
    expect(source.page).toEqual({ prices: 'off' });
    expect(source.bouquets).toHaveLength(1);
    const bouquet = source.bouquets[0]!;
    expect(bouquet.id).toBe('r-luna');
    expect(bouquet.page).toEqual({ visible: false });
    expect(bouquet.currentSizes.base).toBe(78000);
    expect(bouquet.costUnreviewed).toBe(false);
    expect(bouquet.sizes[0]).toMatchObject({ id: 'base' });
    expect(priceRows117(source)[0]).toMatchObject({ id: 'r-luna', visible: false, costUnreviewed: false });
    expect(priceStatus117(source.page.prices, priceRows117(source))).toBe('Primero elige qué ramos mostrar.');
  });

  it('oculta, muestra y edita un ramo guardando page117 sin costo', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    const shown = await savePage117(deps, live, base, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW);
    expect(shown.bouquets[0]!.page.visible).toBe(true);
    const hidden = await savePage117(deps, live, shown, { kind: 'model', id: 'r-luna', page: { visible: false } }, NOW);
    expect(hidden.bouquets[0]!.page.visible).toBe(false);
    const edited = await savePage117(deps, live, hidden, {
      kind: 'model',
      id: 'r-luna',
      page: { visible: true },
      fields: { name: 'Ramo Luna público', description: 'Doce rosas ficticias' },
    }, NOW);
    expect(edited.bouquets[0]).toMatchObject({ name: 'Ramo Luna público', description: 'Doce rosas ficticias' });
    expect(edited.bouquets[0]!.page.visible).toBe(true);
    const stored = await store.getRecord('model', 'r-luna');
    expect(stored?.fields.name).toBe('Ramo Luna público');
    const rawPage = stored?.fields.page117;
    expect(typeof rawPage).toBe('string');
    expect(checkModelPage117(rawPage)).toBeNull();
    expect(readModelPage117(rawPage)).toEqual({ visible: true });
    expect(String(rawPage)).not.toMatch(/cost/i);
  });

  it('autoriza precios juntos, oculta conservando la copia y mantiene los mensajes de page-prices117', async () => {
    const { deps, store } = await setup({ page117: JSON.stringify({ visible: true }) });
    const base = await loadPage117(deps, live, NOW);
    expect(priceStatus117(base.page.prices, priceRows117(base))).toBe('Precios ocultos. Conservamos tu selección por ramo.');
    const rows = priceRows117(base);
    const action = showAllPrices117(rows, NOW);
    expect(action.mode).toBe('all');
    expect(action.paused).toEqual([]);
    expect(Object.keys(action.prices)).toEqual(['r-luna']);
    const saved = await savePage117(deps, live, base, { kind: 'prices', mode: action.mode, prices: action.prices }, NOW);
    expect(saved.page.prices).toBe('all');
    expect(saved.page.priceDecision?.selected).toEqual(['r-luna']);
    expect(saved.bouquets[0]!.page.price).toEqual({
      sizes: { base: 78000 }, authorizedAt: NOW, generation: saved.page.priceDecision!.generation,
    });
    expect(priceStatus117(saved.page.prices, priceRows117(saved))).toBe('El ramo visible muestra su precio.');
    const storedSetting = await store.getRecord('setting', SETTING_ID);
    expect(checkSettingPage117(storedSetting?.fields.page117)).toBeNull();
    expect(String(storedSetting?.fields.page117)).not.toMatch(/cost/i);
    const hidden = await savePage117(deps, live, saved, { kind: 'prices', mode: hidePrices117().mode, prices: hidePrices117().prices }, NOW);
    expect(hidden.page.prices).toBe('off');
    expect(hidden.page.priceDecision?.selected).toEqual(['r-luna']);
    expect(hidden.bouquets[0]!.page.price).toEqual({
      sizes: { base: 78000 }, authorizedAt: NOW, generation: saved.page.priceDecision!.generation,
    });
    expect(priceStatus117(hidden.page.prices, priceRows117(hidden))).toBe('Precios ocultos. Conservamos tu selección por ramo.');
  });

  it('una decisión por ramo excluye copias viejas y pregunta si otro teléfono cambió la selección', async () => {
    const { deps, store } = await setup({ page117: JSON.stringify({ visible: true }) });
    const base = await loadPage117(deps, live, NOW);
    const rows = priceRows117(base);
    const action = choosePrices117(rows, ['r-luna'], NOW, 'g-mine');
    const saved = await savePage117(deps, live, base, {
      kind: 'prices', mode: action.mode, decision: action.decision, prices: action.prices,
    }, NOW);
    expect(saved.page.prices).toBe('some');
    expect(saved.page.priceDecision).toEqual({ generation: 'g-mine', selected: ['r-luna'] });
    expect(saved.bouquets[0]!.page.price?.generation).toBe('g-mine');

    // Otra sesión cambió solo la selección mientras este teléfono conservaba la misma base.
    const other = JSON.stringify({
      prices: 'some', priceDecision: { generation: 'g-other', selected: [] },
    });
    await store.applyPullPage(
      [record('setting', SETTING_ID, settingFields({ page117: other }), 99, 99)],
      {},
    );
    let conflict: unknown = null;
    try {
      await savePage117(deps, live, saved, {
        kind: 'prices', mode: 'some', decision: { generation: 'g-mine-2', selected: ['r-luna'] }, prices: {},
      }, NOW);
    } catch (error) {
      conflict = error;
    }
    expect(conflict).toBeInstanceOf(PageConflictError117);
    expect((conflict as PageConflictError117).question.label).toBe('Precios «Desde»');
  });

  it('revisa la presentación de la línea y distingue retirada/null de costo 0', async () => {
    const recipe = JSON.stringify([{
      materialId: 'm-rosa', measure: 'unidad', qty: '3', alternatives: [], presentationId: 'p1',
    }]);
    const presentation = (patch: Raw) => JSON.stringify([{
      id: 'p1', label: 'Paquete', unitsPerPackage: 1, packagePriceCents: 1000, active: true, ...patch,
    }]);
    for (const [patch, expected] of [
      [{ packagePriceCents: null }, true],
      [{ active: false, binnedAt117: '2026-12-17T00:00:00Z', previousActive117: true }, true],
      [{ packagePriceCents: 0 }, false],
    ] as [Raw, boolean][]) {
      const { deps } = await setup({ recipe }, {}, { presentations: presentation(patch) });
      const source = await loadPage117(deps, live, NOW);
      expect(source.bouquets[0]!.costUnreviewed, JSON.stringify(patch)).toBe(expected);
    }
  });

  it('al guardar con revisión obsoleta reaplica operaciones de lista y conserva lo del otro teléfono', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    const otherPost = { id: 'otro', kind: 'blog', title: 'Entrada del otro teléfono', text: 'Ficticia', date: '2026-12-17', visible: true };
    await store.applyPullPage(
      [record('setting', SETTING_ID, settingFields({ pagePosts117: JSON.stringify([otherPost]) }), 2, 4)],
      {},
    );
    const change: PageChange117 = {
      kind: 'post',
      action: 'add',
      post: { id: 'mio', kind: 'blog', title: 'Entrada de este teléfono', text: 'Ficticia', date: '2026-12-18', visible: true },
    };
    const saved = await savePage117(deps, live, base, change, NOW);
    expect(saved.posts.map((post) => post.id)).toEqual(['mio', 'otro']);
    const stored = await store.getRecord('setting', SETTING_ID);
    expect(checkPagePosts117(stored?.fields.pagePosts117)).toBeNull();
  });

  it('reaplica mostrar u ocultar y retirar por id sin perder el cambio de la otra lista', async () => {
    const { deps, store } = await setup({}, {
      page117: JSON.stringify({ prices: 'off' }),
      pagePosts117: JSON.stringify([{ id: 'p1', kind: 'blog', title: 'Entrada ficticia', date: '2026-12-18', visible: true }]),
    });
    const base = await loadPage117(deps, live, NOW);
    const other = await store.getRecord('setting', SETTING_ID);
    const otherPage = { ...(JSON.parse(String(other!.fields.page117)) as object), reviews: [{ id: 'r-otra', key: KEY_A, alt: 'Otra reseña', visible: true }] };
    await store.applyPullPage(
      [record('setting', SETTING_ID, { ...other!.fields, page117: JSON.stringify(otherPage) }, 2, 4)],
      {},
    );
    const saved = await savePage117(deps, live, base, { kind: 'post', action: 'visibility', id: 'p1', visible: false }, NOW);
    expect(saved.posts[0]!.visible).toBe(false);
    expect(saved.page.reviews).toEqual([{ id: 'r-otra', key: KEY_A, alt: 'Otra reseña', visible: true }]);
  });

  it('pregunta cuál conservar cuando los dos teléfonos cambiaron el mismo valor escalar', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    await store.applyPullPage(
      [record('setting', SETTING_ID, settingFields({ page117: JSON.stringify({ prices: 'some' }) }), 2, 4)],
      {},
    );
    let conflict: unknown = null;
    try {
      await savePage117(deps, live, base, { kind: 'setting', patch: { prices: 'all' } }, NOW);
    } catch (error) {
      conflict = error;
    }
    expect(conflict).toBeInstanceOf(PageConflictError117);
    expect((conflict as PageConflictError117).question).toMatchObject({
      label: 'Precios «Desde»',
      theirs: 'some',
      mine: 'all',
    });
    const stored = await store.getRecord('setting', SETTING_ID);
    expect(JSON.parse(String(stored?.fields.page117))).toEqual({ prices: 'some' });
  });

  it('un segundo guardado con la misma revisión leída sigue permitido tras recargar la vista', async () => {
    const { deps } = await setup();
    const base = await loadPage117(deps, live, NOW);
    const first = await savePage117(deps, live, base, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW);
    const second = await savePage117(deps, live, first, { kind: 'model', id: 'r-luna', page: { visible: false } }, NOW);
    expect(second.bouquets[0]!.page.visible).toBe(false);
    const rows: PriceRow117[] = priceRows117(second);
    expect(rows).toHaveLength(1);
  });

  it('guarda page117 con la revisión leída para que el servidor rechace una escritura obsoleta', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    await savePage117(deps, live, base, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW);
    const pending = await store.listPending();
    expect(pending).toHaveLength(2);
    expect(pending[0]?.op).toMatchObject({
      entity: 'setting',
      entityId: SETTING_ID,
      baseRevision: 1,
    });
    expect(JSON.parse(String(pending[0]?.op.fields.page117))).toEqual({
      prices: 'off', published: { bouquets: true, reviews: false, blog: false, redes: false },
    });
    expect(pending[1]?.op).toMatchObject({
      entity: 'model',
      entityId: 'r-luna',
      baseRevision: 1,
      fields: { page117: JSON.stringify({ visible: true }) },
    });
  });

  it('persiste el marcador durable de ramos antes del modelo y sobrevive a borrar el último ramo', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    await savePage117(deps, live, base, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW);
    const pending = await store.listPending();
    expect(pending.map((entry) => entry.op.entity)).toEqual(['setting', 'model']);
    const setting = await store.getRecord('setting', SETTING_ID);
    expect(JSON.parse(String(setting?.fields.page117))).toMatchObject({
      published: { bouquets: true },
    });
    // Un cliente viejo (p5) borra el último modelo: el marcador del ajuste sigue en pie.
    const deleted = { ...record('model', 'r-luna', modelFields({ page117: JSON.stringify({ visible: true }) }), 1, 3), deleted: true };
    await store.applyPullPage([deleted], {});
    const after = await loadPage117(deps, live, NOW);
    expect(after.bouquets).toEqual([]);
    expect(after.page.published).toEqual({ bouquets: true, reviews: false, blog: false, redes: false });
    const publicPage = await publicPage117(store);
    expect(publicPage.published.bouquets).toBe(true);
    expect(publicPage.bouquets).toEqual([]);
  });

  it('foto o 3D de un ramo que sigue oculto no vuelve Ramos autoritativo; solo decidir su visibilidad lo marca', async () => {
    const { deps, store } = await setup();
    let source = await loadPage117(deps, live, NOW);

    // Guardar foto de un ramo oculto no publica un catálogo vacío: conserva Ramos no autoritativo.
    source = await savePage117(deps, live, source, {
      kind: 'model', id: 'r-luna', fields: { photoKey: KEY_A },
    }, NOW);
    expect(source.page.published).toEqual({ bouquets: false, reviews: false, blog: false, redes: false });
    expect((await publicPage117(store)).published.bouquets).toBe(false);

    // Guardar 3D y slug del mismo ramo oculto tampoco lo vuelve autoritativo.
    source = await savePage117(deps, live, source, {
      kind: 'model', id: 'r-luna', page: { slug: 'luna-publicada', glb: 'assets/3d-web-v2/luna-publicada.glb' },
    }, NOW);
    expect(source.bouquets[0]!.page).toMatchObject({ visible: false, slug: 'luna-publicada', glb: 'assets/3d-web-v2/luna-publicada.glb' });
    expect(source.page.published?.bouquets).toBe(false);
    expect((await publicPage117(store)).published.bouquets).toBe(false);

    // Mostrar u ocultar sí es una decisión explícita de publicación y marca Ramos como autoritativo.
    source = await savePage117(deps, live, source, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW);
    expect(source.page.published?.bouquets).toBe(true);
    source = await savePage117(deps, live, source, { kind: 'model', id: 'r-luna', page: { visible: false } }, NOW);
    expect(source.page.published?.bouquets).toBe(true);

    // Después de una decisión explícita, otra edición conserva el estado autoritativo previo.
    source = await savePage117(deps, live, source, {
      kind: 'model', id: 'r-luna', fields: { description: 'Descripción ficticia nueva' },
    }, NOW);
    expect(source.bouquets[0]!.description).toBe('Descripción ficticia nueva');
    expect(source.page.published?.bouquets).toBe(true);
  });

  it('si el guardado inicial atómico falla, conserva el catálogo anterior sin marca pública ni cambios', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    const original = store.saveBatch117!;
    let checks = 0;
    store.saveBatch117 = async (entries, meta, check) => {
      checks = 0;
      await original.call(store, entries, meta, () => {
        check();
        checks += 1;
        if (checks === 2) throw new Error('corte atómico');
      });
    };
    await expect(savePage117(deps, live, base, {
      kind: 'model', id: 'r-luna', page: { visible: true, slug: 'luna-publicada' },
    }, NOW)).rejects.toThrow('corte atómico');
    store.saveBatch117 = original;
    expect(await store.listPending()).toEqual([]);
    expect((await store.getRecord('setting', SETTING_ID))?.fields.page117).toBeUndefined();
    expect((await store.getRecord('model', 'r-luna'))?.fields.page117).toBeUndefined();
    const publicPage = await publicPage117(store);
    expect(publicPage.published.bouquets).toBe(false);
    expect(publicPage.bouquets).toEqual([]);
  });

  it('sin lote atómico escribe primero el estado del ramo y la marca después; un fallo no publica vacío ni cambia el enlace', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    const restoreAtomic = hideAtomicBatch117(deps.store);
    const originalUpdate = deps.engine.update;
    const calls: string[] = [];
    deps.engine.update = (entity, id, patch, check, photos, beforeCommit) => {
      calls.push(entity);
      if (entity === 'model') return Promise.reject(new Error('fallo de ramo'));
      return originalUpdate.call(deps.engine, entity, id, patch, check, photos, beforeCommit);
    };
    await expect(savePage117(deps, live, base, {
      kind: 'model', id: 'r-luna', page: { visible: true, slug: 'luna-publicada', glb: 'assets/3d-web-v2/luna-publicada.glb' },
    }, NOW)).rejects.toThrow('fallo de ramo');
    expect(calls).toEqual(['model']);
    expect(await store.listPending()).toEqual([]);
    const stored = await store.getRecord('model', 'r-luna');
    expect(stored?.fields.page117).toBeUndefined();
    expect((await store.getRecord('setting', SETTING_ID))?.fields.page117).toBeUndefined();
    const publicPage = await publicPage117(store);
    expect(publicPage.published.bouquets).toBe(false);
    expect(publicPage.bouquets).toEqual([]);

    // Sin fallo, el mismo camino guarda el ramo y luego el marcador durable.
    calls.length = 0;
    deps.engine.update = (entity, id, patch, check, photos, beforeCommit) => {
      calls.push(entity);
      return originalUpdate.call(deps.engine, entity, id, patch, check, photos, beforeCommit);
    };
    const saved = await savePage117(deps, live, base, {
      kind: 'model', id: 'r-luna', page: { visible: true, slug: 'luna-publicada' },
    }, NOW);
    restoreAtomic();
    expect(calls).toEqual(['model', 'setting']);
    expect(saved.page.published?.bouquets).toBe(true);
  });

  it('sin lote atómico, si falla la escritura de la marca se revierte el ramo y no se inventa éxito', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    hideAtomicBatch117(deps.store);
    const originalUpdate = deps.engine.update;
    const calls: string[] = [];
    deps.engine.update = (entity, id, patch, check, photos, beforeCommit) => {
      calls.push(entity);
      if (entity === 'setting') return Promise.reject(new Error('fallo de marca'));
      return originalUpdate.call(deps.engine, entity, id, patch, check, photos, beforeCommit);
    };
    await expect(savePage117(deps, live, base, {
      kind: 'model', id: 'r-luna', page: { visible: true, slug: 'luna-publicada', glb: 'assets/3d-web-v2/luna-publicada.glb' },
    }, NOW)).rejects.toThrow('fallo de marca');
    expect(calls).toEqual(['model', 'setting', 'model']);
    const stored = await store.getRecord('model', 'r-luna');
    expect(readModelPage117(stored?.fields.page117)).toBeNull();
    expect((await store.getRecord('setting', SETTING_ID))?.fields.page117).toBeUndefined();
    const publicPage = await publicPage117(store);
    expect(publicPage.published.bouquets).toBe(false);
    expect(publicPage.bouquets).toEqual([]);
  });

  it('conserva autoridad separada de Blog y Redes al quitar u ocultar el último de cada tipo', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    const blog = { id: 'b1', kind: 'blog' as const, title: 'Entrada ficticia', date: '2026-12-18', visible: true };
    const withBlog = await savePage117(deps, live, base, { kind: 'post', action: 'add', post: blog }, NOW);
    expect(withBlog.page.published).toEqual({ bouquets: false, reviews: false, blog: true, redes: false });
    const hidden = await savePage117(deps, live, withBlog, { kind: 'post', action: 'visibility', id: 'b1', visible: false }, NOW);
    expect(hidden.page.published).toEqual({ bouquets: false, reviews: false, blog: true, redes: false });
    const removed = await savePage117(deps, live, hidden, { kind: 'post', action: 'remove', id: 'b1' }, NOW);
    expect(removed.posts).toEqual([]);
    expect(removed.page.published).toEqual({ bouquets: false, reviews: false, blog: true, redes: false });
    const stored = await store.getRecord('setting', SETTING_ID);
    expect(JSON.parse(String(stored?.fields.page117)).published).toEqual({
      bouquets: false, reviews: false, blog: true, redes: false,
    });
    const withRed = await savePage117(deps, live, removed, {
      kind: 'post',
      action: 'add',
      post: {
        id: 'r1', kind: 'red', title: 'Publicación ficticia', date: '2026-12-17',
        url: 'https://www.instagram.com/p/Ficticio1/', visible: true,
      },
    }, NOW);
    expect(withRed.page.published).toEqual({ bouquets: false, reviews: false, blog: true, redes: true });
  });

  it('al crear el marcador conserva los defaults p5 legados de secciones ya guardadas', async () => {
    const { deps, store } = await setup({ page117: JSON.stringify({ visible: true }) }, {
      page117: JSON.stringify({
        prices: 'off',
        reviews: [{ id: 'r1', key: KEY_A, alt: 'Reseña ficticia', visible: true }],
      }),
      pagePosts117: JSON.stringify([
        { id: 'r1', kind: 'red', title: 'Red ficticia', date: '2026-12-17', url: 'https://www.instagram.com/p/Ficticio1/', visible: true },
      ]),
    });
    const base = await loadPage117(deps, live, NOW);
    await savePage117(deps, live, base, { kind: 'model', id: 'r-luna', page: { visible: false } }, NOW);
    const stored = await store.getRecord('setting', SETTING_ID);
    expect(JSON.parse(String(stored?.fields.page117)).published).toEqual({
      bouquets: true, reviews: true, blog: true, redes: true,
    });
  });

  it('un ramo en la Papelera no aparece en Mi página aunque diga visible', async () => {
    const { deps } = await setup({
      binnedAt117: '2026-12-17T00:00:00Z',
      page117: JSON.stringify({ visible: true }),
    });
    const source = await loadPage117(deps, live, NOW);
    expect(source.bouquets).toEqual([]);
    const rows = priceRows117(source);
    expect(rows).toEqual([]);
    expect(priceStatus117(source.page.prices, rows)).toBe('Primero elige qué ramos mostrar.');
  });

  it('una sesión revocada no carga ni guarda Mi página y conserva los registros', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    const revoked = () => false;
    await expect(loadPage117(deps, revoked, NOW)).rejects.toBeInstanceOf(PageStaleError117);
    await expect(savePage117(deps, revoked, base, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW))
      .rejects.toBeInstanceOf(PageStaleError117);
    expect(await store.listPending()).toEqual([]);
    const stored = await store.getRecord('model', 'r-luna');
    expect(stored?.fields.page117).toBeUndefined();
    expect(stored?.revision).toBe(1);
  });
});
