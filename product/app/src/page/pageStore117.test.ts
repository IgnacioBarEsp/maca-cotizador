import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { checkModelPage117, checkPagePosts117, checkSettingPage117, readModelPage117 } from '../../../shared/src/domain/page117';
import { buildPublicPage117 } from '../../../shared/src/domain/public-page117';
import { choosePrices117, hidePrices117, priceStatus117, showAllPrices117, type CostReview117, type PriceRow117 } from '../../../shared/src/domain/page-prices117';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import type { LocalRecord, RecordStore } from '../../../shared/src/protocol/store';
import type { Fields, OpResult, Operation, RemoteRecord } from '../../../shared/src/protocol/types';
import { UnlinkedTransport } from '../sync/http-transport';
import type { CatalogDeps } from '../catalog/repository';
import { loadPage117, priceRows117, savePage117 } from './pageStore117';
import { PageConflictError117, PageStaleError117, type PageChange117, type PageSource117 } from './myPageTypes117';

const NOW = '2026-12-18T22:00:00Z';
const BEFORE = '2026-12-17T22:00:00Z';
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

function remoteSnapshot117(local: LocalRecord, op: Operation): RemoteRecord {
  return {
    entity: local.entity,
    id: local.id,
    revision: local.revision + 1,
    lastOpId: op.opId,
    updatedBy: 'local',
    seq: local.seq + 1,
    deleted: local.deleted,
    fields: { ...local.fields },
  };
}

/** Synthetic Worker answer for the single visibility companion operation through the real engine path. */
async function ackPageVisibility117(
  store: MemoryRecordStore,
  result: (op: Operation, current: { model: LocalRecord; setting: LocalRecord; pageMeta: LocalRecord }) => OpResult,
): Promise<Operation> {
  const pending = await store.listPending();
  expect(pending).toHaveLength(1);
  const op = pending[0]!.op;
  const model = await store.getRecord('model', op.entityId);
  const settingId = op.pageVisibility117?.settingId;
  const setting = settingId ? await store.getRecord('setting', settingId) : null;
  const pageMeta = await store.getRecord('pageMeta118', 'global');
  if (!model || !setting || !pageMeta) throw new Error('Faltan registros locales para el ACK sintético.');
  const epoch = (await store.getMeta('epoch')) ?? '';
  const engine = new SyncEngine(store, {
    push: async () => ({
      status: 200,
      body: { epoch, results: [result(op, { model, setting, pageMeta })] },
    }),
    pull: async () => ({
      status: 200,
      body: { epoch, records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 },
    }),
  }, { deviceId: 'local', deviceCode: 'A1' }, () => `ack-${op.opId}`);
  const report = await engine.sync();
  expect(report.state).toBe('synced');
  return op;
}

/** Synthetic Worker answer for pending non-companion saves through the real engine path, with canonical revisions. */
async function ackPending117(store: MemoryRecordStore): Promise<Operation[]> {
  const pending = await store.listPending();
  expect(pending.length).toBeGreaterThan(0);
  const snapshots = await Promise.all(pending.map(async ({ op }) => {
    const local = await store.getRecord(op.entity, op.entityId);
    if (!local) throw new Error('Falta el registro local para el ACK sintético.');
    return { op, record: remoteSnapshot117(local, op) };
  }));
  const epoch = (await store.getMeta('epoch')) ?? '';
  const results = new Map(snapshots.map(({ op, record }) => [op.opId, {
    opId: op.opId,
    status: 'applied' as const,
    record,
  }]));
  const engine = new SyncEngine(store, {
    push: async (request) => ({
      status: 200,
      body: {
        epoch,
        results: request.ops.map((op) => {
          const result = results.get(op.opId);
          if (!result) throw new Error('Falta la respuesta sintética para la operación pendiente.');
          return result;
        }),
      },
    }),
    pull: async () => ({
      status: 200,
      body: { epoch, records: [], nextCursor: 0, hasMore: false, folioHighWater: 0 },
    }),
  }, { deviceId: 'local', deviceCode: 'A1' }, () => `ack-${pending[0]!.op.opId}`);
  const report = await engine.sync();
  expect(report.state).toBe('synced');
  expect(await store.listPending()).toEqual([]);
  return pending.map(({ op }) => op);
}

const live = () => true;

async function publicPage117(store: MemoryRecordStore) {
  const records = await store.listRecords();
  const setting = records.find((entry) => entry.entity === 'setting' && entry.id === SETTING_ID && !entry.deleted);
  const meta = records.find((entry) => entry.entity === 'pageMeta118' && entry.id === 'global' && !entry.deleted);
  return buildPublicPage117({
    models: records.filter((entry) => entry.entity === 'model' && !entry.deleted).map((entry) => ({ id: entry.id, fields: entry.fields })),
    setting: setting?.fields ?? null,
    materials: new Map(records.filter((entry) => entry.entity === 'material' && !entry.deleted).map((entry) => [entry.id, entry.fields as unknown as CostReview117])),
    blockedKeys: new Set<string>(),
    pageMeta: meta?.fields ?? null,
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

  it('«Ya revisé los costos de hoy» escribe solo costChecked117 en el material real y conserva precio y ajuste', async () => {
    const { deps, store } = await setup(
      { page117: JSON.stringify({ visible: true }) },
      { page117: JSON.stringify({ prices: 'all' }) },
      { costChecked117: null },
    );
    await store.applyPullPage([
      record('material', 'm-extra', materialFields({ name: 'Eucalipto ficticio', costChecked117: null }), 1, 10),
    ], {});
    const before = await loadPage117(deps, live, NOW);
    expect(before.bouquets[0]!.costUnreviewed).toBe(true);
    expect(before.page.prices).toBe('all');
    const materialBefore = (await store.getRecord('material', 'm-rosa'))!;
    const otherBefore = (await store.getRecord('material', 'm-extra'))!;
    const settingBefore = (await store.getRecord('setting', SETTING_ID))!;
    const saved = await savePage117(deps, live, before, { kind: 'review-costs' }, NOW);
    expect(saved.bouquets[0]!.costUnreviewed).toBe(false);
    const materialAfter = (await store.getRecord('material', 'm-rosa'))!;
    expect(Object.keys(materialAfter.fields).filter((key) => materialAfter.fields[key] !== materialBefore.fields[key]))
      .toEqual(['costChecked117']);
    expect(materialAfter.fields.costChecked117).toBe(NOW);
    expect(materialAfter.fields.packagePriceCents).toBe(30000);
    expect(await store.getRecord('material', 'm-extra')).toEqual(otherBefore);
    expect(await store.getRecord('setting', SETTING_ID)).toEqual(settingBefore);
    const pending = await store.listPending();
    expect(pending).toHaveLength(1);
    expect(pending[0]!.op).toMatchObject({
      entity: 'material', entityId: 'm-rosa', kind: 'update', fields: { costChecked117: NOW },
    });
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

  it('guarda page117 con la revisión leída en una sola operación con ambas revisiones para que el servidor rechace una escritura obsoleta', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    await savePage117(deps, live, base, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW);
    const pending = await store.listPending();
    expect(pending).toHaveLength(1);
    expect(pending[0]?.op).toMatchObject({
      entity: 'model',
      entityId: 'r-luna',
      kind: 'update',
      baseRevision: 1,
      fields: { page117: JSON.stringify({ visible: true }) },
      pageVisibility117: {
        settingId: SETTING_ID,
        settingBaseRevision: 1,
        visible: true,
      },
    });
    expect(JSON.parse(String(pending[0]?.op.pageVisibility117?.fields.page117))).toEqual({
      prices: 'off', published: { bouquets: true },
    });
    const storedSetting = await store.getRecord('setting', SETTING_ID);
    expect(JSON.parse(String(storedSetting?.fields.page117))).toEqual({
      prices: 'off', published: { bouquets: true },
    });
  });

  it('persiste el marcador durable de ramos tras el ACK del compañero y sobrevive a borrar el último ramo', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    await savePage117(deps, live, base, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW);
    const pending = await store.listPending();
    expect(pending.map(({ op }) => op.entity)).toEqual(['model']);
    expect(pending[0]?.op.pageVisibility117).toMatchObject({
      settingId: SETTING_ID,
      settingBaseRevision: 1,
      visible: true,
    });
    const setting = await store.getRecord('setting', SETTING_ID);
    expect(JSON.parse(String(setting?.fields.page117))).toEqual({
      prices: 'off', published: { bouquets: true },
    });
    const acked = await ackPageVisibility117(store, (op, { model, setting: currentSetting, pageMeta }) => ({
      opId: op.opId,
      status: 'applied',
      record: remoteSnapshot117(model, op),
      related: [remoteSnapshot117(currentSetting, op), remoteSnapshot117(pageMeta, op)],
    }));
    expect(acked.pageVisibility117?.pageMeta).toMatchObject({ create: true, baseRevision: 0 });
    expect(await store.listPending()).toEqual([]);
    expect(await store.listFailed()).toEqual([]);
    expect(await store.listConflicts()).toEqual([]);
    // Un cliente viejo (p5) borra el último modelo: el marcador del ajuste sigue en pie.
    const deleted = { ...record('model', 'r-luna', modelFields({ page117: JSON.stringify({ visible: true }) }), 1, 3), deleted: true };
    await store.applyPullPage([deleted], {});
    const after = await loadPage117(deps, live, NOW);
    expect(after.bouquets).toEqual([]);
    expect(after.page.published).toEqual({ bouquets: true });
    const publicPage = await publicPage117(store);
    expect(publicPage.published.bouquets).toBe(true);
    expect(publicPage.bouquets).toEqual([]);
  });

  it('un Worker anterior que rechaza pageMeta retiene la cola y el borrador sin p?rdida; el redespliegue la aplica', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    await savePage117(deps, live, base, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW);
    const before = await store.listPending();
    expect(before).toHaveLength(1);
    const opId = before[0]!.op.opId;
    await ackPageVisibility117(store, (operation, { model }) => ({
      opId: operation.opId,
      status: 'invalid',
      reason: 'bad_page_visibility117',
      record: {
        entity: 'model', id: model.id, revision: 1, lastOpId: null, updatedBy: 'ficticio', seq: model.seq,
        deleted: false, fields: modelFields(),
      },
    }));
    expect(await store.listFailed()).toEqual([]);
    expect(await store.listPending()).toMatchObject([{ op: { opId, pageVisibility117: { pageMeta: { create: true } } } }]);
    const localModel = await store.getRecord('model', 'r-luna');
    expect(readModelPage117(localModel?.fields.page117)).toEqual({ visible: true });
    expect(JSON.parse(String((await store.getRecord('setting', SETTING_ID))?.fields.page117))).toEqual({
      prices: 'off', published: { bouquets: true },
    });
    expect(await store.getRecord('pageMeta118', 'global')).toMatchObject({ deleted: false, fields: { publishedBouquets: true } });

    await ackPageVisibility117(store, (operation, { model, setting, pageMeta }) => ({
      opId: operation.opId,
      status: 'applied',
      record: remoteSnapshot117(model, operation),
      related: [remoteSnapshot117(setting, operation), remoteSnapshot117(pageMeta, operation)],
    }));
    expect(await store.listPending()).toEqual([]);
    expect(await store.listFailed()).toEqual([]);
    const page = await publicPage117(store);
    expect(page.published.bouquets).toBe(true);
    expect(page.bouquets.map((entry) => entry.id)).toEqual(['r-luna']);
  });

  it('legado realista con published.bouquets=true y cero visibles cae al paquete hasta que una decisi?n v1.18 escribe el lateral', async () => {
    const { deps, store } = await setup(
      { page117: JSON.stringify({ visible: false }) },
      { page117: JSON.stringify({ prices: 'off', published: { bouquets: true } }) },
    );
    let source = await loadPage117(deps, live, NOW);
    expect(source.page.published).toEqual({ bouquets: true });
    expect(source.meta?.publishedBouquets).toBeUndefined();
    let page = await publicPage117(store);
    expect(page.published.bouquets).toBe(false);
    expect(page.bouquets).toEqual([]);
    expect(page.capabilities).toContain('bouquets-explicit-v118');

    // New v1.18 explicit hidden decision writes the lateral together with canonical and keeps zero authoritative.
    source = await savePage117(deps, live, source, { kind: 'model', id: 'r-luna', page: { visible: false } }, NOW);
    expect(source.meta?.publishedBouquets).toBe(true);
    expect(source.metaRevision).toBe(0);
    const pending = await store.listPending();
    expect(pending).toHaveLength(1);
    expect(pending[0]?.op.pageVisibility117?.pageMeta).toMatchObject({
      create: true,
      baseRevision: 0,
      fields: { version: 1, publishedBouquets: true },
    });
    page = await publicPage117(store);
    expect(page.published.bouquets).toBe(true);
    expect(page.bouquets).toEqual([]);
    await ackPageVisibility117(store, (op, { model, setting, pageMeta }) => ({
      opId: op.opId,
      status: 'applied',
      record: remoteSnapshot117(model, op),
      related: [remoteSnapshot117(setting, op), remoteSnapshot117(pageMeta, op)],
    }));
    expect((await store.getRecord('pageMeta118', 'global'))?.fields).toMatchObject({ publishedBouquets: true });

    // Showing the bouquet again respects visibility and keeps the marker.
    source = await loadPage117(deps, live, NOW);
    source = await savePage117(deps, live, source, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW);
    source = await savePage117(deps, live, source, { kind: 'model', id: 'r-luna', page: { visible: false } }, NOW);
    page = await publicPage117(store);
    expect(page.published.bouquets).toBe(true);
    expect(page.bouquets).toEqual([]);
  });

  it('destacar, quitar destacada y actualizar metadatos conservan publishedBouquets en el lateral', async () => {
    const { deps, store } = await setup({}, {
      page117: JSON.stringify({
        prices: 'off',
        reviews: [{ id: 'r1', key: KEY_A, alt: 'Reseña ficticia', visible: true }],
      }),
    });
    await store.applyPullPage([
      record('pageMeta118', 'global', { version: 1, publishedBouquets: true, reviews: '[]' }, 1, 10),
    ], {});
    let source = await loadPage117(deps, live, NOW);
    expect(source.meta?.publishedBouquets).toBe(true);
    source = await savePage117(deps, live, source, { kind: 'featured', id: 'r1' }, NOW);
    expect(await store.getRecord('pageMeta118', 'global')).toMatchObject({
      fields: { publishedBouquets: true, featuredReviewId: 'r1' },
    });
    await ackPending117(store);
    source = await loadPage117(deps, live, NOW);
    expect(source.meta).toMatchObject({ publishedBouquets: true, featuredReviewId: 'r1' });
    source = await savePage117(deps, live, source, { kind: 'featured', id: null }, NOW);
    await ackPending117(store);
    const cleared = await store.getRecord('pageMeta118', 'global');
    expect(cleared?.fields).toMatchObject({ publishedBouquets: true, featuredReviewId: null });
  });

  it('fusiona campos de metadatos de una reseña entre teléfonos y pregunta si ambos cambian el mismo campo', async () => {
    const { deps, store } = await setup({}, {
      page117: JSON.stringify({
        prices: 'off',
        reviews: [{ id: 'r1', key: KEY_A, alt: 'Reseña ficticia', visible: true }],
      }),
    });
    const baseMeta = {
      version: 1, publishedBouquets: true,
      reviews: JSON.stringify([{ id: 'r1', key: KEY_A, source: 'whatsapp', quote: 'Cita base', tag: 'Motivo base' }]),
    };
    await store.applyPullPage([record('pageMeta118', 'global', baseMeta, 1, 10)], {});
    const base = await loadPage117(deps, live, NOW);
    // Otro teléfono cambia solo la cita antes de que este guarde el cambio de red.
    await store.applyPullPage([
      record('pageMeta118', 'global', {
        ...baseMeta,
        reviews: JSON.stringify([{ id: 'r1', key: KEY_A, source: 'whatsapp', quote: 'Cita de la otra', tag: 'Motivo base' }]),
      }, 2, 11),
    ], {});
    const review = { id: 'r1', key: KEY_A, alt: 'Reseña ficticia', visible: true };
    await savePage117(deps, live, base, {
      kind: 'review', action: 'update', review,
      meta: { id: 'r1', key: KEY_A, source: 'instagram', quote: 'Cita base', tag: 'Motivo base' },
    }, NOW);
    const merged = await store.getRecord('pageMeta118', 'global');
    expect(JSON.parse(String(merged?.fields.reviews))).toEqual([
      { id: 'r1', key: KEY_A, source: 'instagram', quote: 'Cita de la otra', tag: 'Motivo base' },
    ]);
    expect(merged?.fields).toMatchObject({ publishedBouquets: true });
    await ackPending117(store);

    const current = await loadPage117(deps, live, NOW);
    await store.applyPullPage([
      record('pageMeta118', 'global', {
        version: 1, publishedBouquets: true,
        reviews: JSON.stringify([{ id: 'r1', key: KEY_A, source: 'instagram', quote: 'Cita del tercero', tag: 'Motivo base' }]),
      }, 3, 12),
    ], {});
    await expect(savePage117(deps, live, current, {
      kind: 'review', action: 'update', review,
      meta: { id: 'r1', key: KEY_A, source: 'instagram', quote: 'Cita mía', tag: 'Motivo base' },
    }, NOW)).rejects.toBeInstanceOf(PageConflictError117);
  });

  it('foto o 3D de un ramo que sigue oculto no vuelve Ramos autoritativo; solo decidir su visibilidad lo marca', async () => {
    const { deps, store } = await setup();
    let source = await loadPage117(deps, live, NOW);

    // Guardar foto de un ramo oculto no publica un catálogo vacío ni escribe un ajuste de respaldo.
    source = await savePage117(deps, live, source, {
      kind: 'model', id: 'r-luna', fields: { photoKey: KEY_A },
    }, NOW);
    expect(source.page.published).toBeUndefined();
    expect((await store.getRecord('setting', SETTING_ID))?.fields.page117).toBeUndefined();
    expect((await publicPage117(store)).published.bouquets).toBe(false);
    const photoPending = await ackPending117(store);
    expect(photoPending.map(({ entity }) => entity)).toEqual(['model']);
    source = await loadPage117(deps, live, NOW);

    // Guardar 3D y slug del mismo ramo oculto crea un borrador de medios, sin ajuste separado ni autoridad legacy.
    source = await savePage117(deps, live, source, {
      kind: 'model', id: 'r-luna', page: { slug: 'luna-publicada', glb: 'assets/3d-web-v2/luna-publicada.glb' },
    }, NOW);
    expect(source.bouquets[0]!.page).toEqual({
      visible: false, draft: true, slug: 'luna-publicada', glb: 'assets/3d-web-v2/luna-publicada.glb',
    });
    expect(source.page.published).toBeUndefined();
    expect((await store.getRecord('setting', SETTING_ID))?.fields.page117).toBeUndefined();
    expect((await publicPage117(store)).published.bouquets).toBe(false);
    const draftPending = await ackPending117(store);
    expect(draftPending.map(({ entity }) => entity)).toEqual(['model']);
    expect(JSON.parse(String(draftPending[0]?.fields.page117))).toEqual({
      visible: false, draft: true, slug: 'luna-publicada', glb: 'assets/3d-web-v2/luna-publicada.glb',
    });
    source = await loadPage117(deps, live, NOW);

    // Mostrar u ocultar sí es una decisión explícita de publicación y marca Ramos como autoritativo.
    source = await savePage117(deps, live, source, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW);
    expect(source.bouquets[0]!.page).toEqual({
      visible: true, slug: 'luna-publicada', glb: 'assets/3d-web-v2/luna-publicada.glb',
    });
    expect(source.page.published?.bouquets).toBe(true);
    source = await savePage117(deps, live, source, { kind: 'model', id: 'r-luna', page: { visible: false } }, NOW);
    expect(source.page.published?.bouquets).toBe(true);
    expect(source.bouquets[0]!.page).not.toHaveProperty('draft');

    // Después de una decisión explícita, otra edición conserva el estado autoritativo previo.
    source = await savePage117(deps, live, source, {
      kind: 'model', id: 'r-luna', fields: { description: 'Descripción ficticia nueva' },
    }, NOW);
    expect(source.bouquets[0]!.description).toBe('Descripción ficticia nueva');
    expect(source.page.published?.bouquets).toBe(true);
  });

  it('decidir oculto explícitamente quita la marca borrador y conserva el compañero CAS', async () => {
    const { deps, store } = await setup();
    let source = await loadPage117(deps, live, NOW);
    source = await savePage117(deps, live, source, {
      kind: 'model', id: 'r-luna', page: { slug: 'luna-oculta', glb: 'assets/3d-web-v2/luna-oculta.glb' },
    }, NOW);
    expect(source.bouquets[0]!.page).toMatchObject({ visible: false, draft: true });
    await ackPending117(store);
    source = await loadPage117(deps, live, NOW);

    source = await savePage117(deps, live, source, { kind: 'model', id: 'r-luna', page: { visible: false } }, NOW);
    const pending = await store.listPending();
    expect(pending).toHaveLength(1);
    expect(pending[0]?.op.pageVisibility117).toMatchObject({
      settingId: SETTING_ID,
      settingBaseRevision: 1,
      visible: false,
    });
    expect(JSON.parse(String(pending[0]?.op.fields.page117))).toEqual({
      visible: false, slug: 'luna-oculta', glb: 'assets/3d-web-v2/luna-oculta.glb',
    });
    expect(JSON.parse(String(pending[0]?.op.pageVisibility117?.fields.page117))).toEqual({
      prices: 'off', published: { bouquets: true },
    });
    expect(source.bouquets[0]!.page).toEqual({
      visible: false, slug: 'luna-oculta', glb: 'assets/3d-web-v2/luna-oculta.glb',
    });
    expect(source.page.published).toEqual({ bouquets: true });
    expect((await publicPage117(store)).published.bouquets).toBe(true);
  });

  it('3D inicial con ajuste obsoleto mantiene el respaldo sin escribir un ajuste separado', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    await store.applyPullPage(
      [record('setting', SETTING_ID, settingFields({ page117: JSON.stringify({ prices: 'all' }) }), 5, 10)],
      {},
    );
    const saved = await savePage117(deps, live, base, {
      kind: 'model', id: 'r-luna', page: { slug: 'luna-oculta', glb: 'assets/3d-web-v2/luna-oculta.glb' },
    }, NOW);
    expect(saved.bouquets[0]!.page).toEqual({
      visible: false, draft: true, slug: 'luna-oculta', glb: 'assets/3d-web-v2/luna-oculta.glb',
    });
    const setting = await store.getRecord('setting', SETTING_ID);
    expect(JSON.parse(String(setting?.fields.page117))).toEqual({ prices: 'all' });
    const pending = await store.listPending();
    expect(pending.map(({ op }) => op.entity)).toEqual(['model']);
    const page = await publicPage117(store);
    expect(page.published.bouquets).toBe(false);
    expect(page.bouquets).toEqual([]);
  });

  it('un oculto legado conserva su interpretación al editar 3D; una edición ajena a página no materializa page117', async () => {
    const legacyPage = { prices: 'off' };
    const legacy = await setup({ page117: JSON.stringify({ visible: false, slug: 'legado', glb: 'assets/3d-web-v2/legado.glb' }) }, {
      page117: JSON.stringify(legacyPage),
    });
    let source = await loadPage117(legacy.deps, live, NOW);
    source = await savePage117(legacy.deps, live, source, {
      kind: 'model', id: 'r-luna', page: { slug: 'legado-dos', glb: 'assets/3d-web-v2/legado-dos.glb' },
    }, NOW);
    expect(source.bouquets[0]!.page).toEqual({
      visible: false, slug: 'legado-dos', glb: 'assets/3d-web-v2/legado-dos.glb',
    });
    expect((await publicPage117(legacy.store)).published.bouquets).toBe(false);
    expect(JSON.parse(String((await legacy.store.getRecord('setting', SETTING_ID))?.fields.page117))).toEqual(legacyPage);
    expect((await legacy.store.listPending()).map(({ op }) => op.entity)).toEqual(['model']);

    const fresh = await setup();
    const base = await loadPage117(fresh.deps, live, NOW);
    await savePage117(fresh.deps, live, base, {
      kind: 'model', id: 'r-luna', fields: { description: 'Descripción ficticia nueva', photoKey: KEY_A },
    }, NOW);
    expect((await fresh.store.getRecord('model', 'r-luna'))?.fields.page117).toBeUndefined();
    expect((await fresh.store.getRecord('setting', SETTING_ID))?.fields.page117).toBeUndefined();
    expect((await publicPage117(fresh.store)).published.bouquets).toBe(false);
    const pending = await fresh.store.listPending();
    expect(pending).toHaveLength(1);
    expect(pending[0]?.op.fields).not.toHaveProperty('page117');
  });

  it('si el guardado local de la operación inicial falla, conserva el catálogo anterior sin marca pública ni cambios', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    const original = store.saveLocalMutation;
    const calls: Array<{ record: LocalRecord; op: Operation; companions: LocalRecord[] | undefined }> = [];
    store.saveLocalMutation = async (record, op, _meta, companions) => {
      calls.push({ record, op, companions });
      throw new Error('corte local');
    };
    await expect(savePage117(deps, live, base, {
      kind: 'model', id: 'r-luna', page: { visible: true, slug: 'luna-publicada' },
    }, NOW)).rejects.toThrow('corte local');
    store.saveLocalMutation = original;
    expect(calls).toHaveLength(1);
    expect(calls[0]?.record).toMatchObject({
      entity: 'model',
      id: 'r-luna',
      fields: { page117: JSON.stringify({ visible: true, slug: 'luna-publicada' }) },
    });
    expect(calls[0]?.op).toMatchObject({
      entity: 'model',
      entityId: 'r-luna',
      pageVisibility117: { settingId: SETTING_ID, settingBaseRevision: 1, visible: true },
    });
    expect(calls[0]?.companions).toEqual([
      expect.objectContaining({ entity: 'setting', id: SETTING_ID }),
      expect.objectContaining({ entity: 'pageMeta118', id: 'global', fields: expect.objectContaining({ publishedBouquets: true }) }),
    ]);
    expect(await store.listPending()).toEqual([]);
    expect(await store.listFailed()).toEqual([]);
    expect((await store.getRecord('setting', SETTING_ID))?.fields.page117).toBeUndefined();
    expect((await store.getRecord('model', 'r-luna'))?.fields.page117).toBeUndefined();
    const publicPage = await publicPage117(store);
    expect(publicPage.published.bouquets).toBe(false);
    expect(publicPage.bouquets).toEqual([]);
  });

  it('sin lote atómico el compañero guarda ramo y marca juntos; un conflicto del Worker restaura el estado canónico sin publicar vacío', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    hideAtomicBatch117(deps.store);
    await savePage117(deps, live, base, {
      kind: 'model', id: 'r-luna', page: { visible: true, slug: 'luna-publicada', glb: 'assets/3d-web-v2/luna-publicada.glb' },
    }, NOW);
    const pending = await store.listPending();
    expect(pending).toHaveLength(1);
    expect(pending[0]?.op.pageVisibility117).toMatchObject({ settingId: SETTING_ID, settingBaseRevision: 1 });
    const op = await ackPageVisibility117(store, (operation) => ({
      opId: operation.opId,
      status: 'conflict',
      reason: 'stale_revision',
      record: {
        entity: 'model', id: 'r-luna', revision: 1, lastOpId: null, updatedBy: 'ficticio', seq: 3, deleted: false,
        fields: modelFields(),
      },
    }));
    expect(await store.listPending()).toEqual([]);
    expect(await store.listFailed()).toEqual([]);
    expect(await store.listConflicts()).toMatchObject([{ opId: op.opId }]);
    const stored = await store.getRecord('model', 'r-luna');
    expect(readModelPage117(stored?.fields.page117)).toBeNull();
    expect((await store.getRecord('setting', SETTING_ID))?.fields.page117).toBeUndefined();
    const publicPage = await publicPage117(store);
    expect(publicPage.published.bouquets).toBe(false);
    expect(publicPage.bouquets).toEqual([]);
  });

  it('un ACK sin el ajuste canónico revierte el ramo y la marca y no se inventa éxito', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    await savePage117(deps, live, base, {
      kind: 'model', id: 'r-luna', page: { visible: true, slug: 'luna-publicada', glb: 'assets/3d-web-v2/luna-publicada.glb' },
    }, NOW);
    const op = await ackPageVisibility117(store, (operation, { model }) => ({
      opId: operation.opId,
      status: 'applied',
      record: remoteSnapshot117(model, operation),
      related: [],
    }));
    expect(await store.listPending()).toEqual([]);
    expect(await store.listFailed()).toMatchObject([{
      op: { opId: op.opId },
      reason: 'missing_page_visibility_ack',
    }]);
    const stored = await store.getRecord('model', 'r-luna');
    expect(readModelPage117(stored?.fields.page117)).toBeNull();
    expect((await store.getRecord('setting', SETTING_ID))?.fields.page117).toBeUndefined();
    expect((await store.getRecord('pageMeta118', 'global'))?.deleted).toBe(true);
    const publicPage = await publicPage117(store);
    expect(publicPage.published.bouquets).toBe(false);
    expect(publicPage.bouquets).toEqual([]);
  });

  it('tras un fallo con tombstone local, un nuevo intento crea pageMeta118 de nuevo y publica sin perdida', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    await savePage117(deps, live, base, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW);
    await ackPageVisibility117(store, (operation, { model }) => ({
      opId: operation.opId,
      status: 'applied',
      record: remoteSnapshot117(model, operation),
      related: [],
    }));
    expect((await store.getRecord('pageMeta118', 'global'))?.deleted).toBe(true);
    expect(await store.listFailed()).toHaveLength(1);
    expect(await store.listPending()).toEqual([]);

    const retryBase = await loadPage117(deps, live, NOW);
    expect(retryBase.bouquets[0]?.page.visible).toBe(false);
    const retried = await savePage117(deps, live, retryBase, { kind: 'model', id: 'r-luna', page: { visible: true } }, NOW);
    expect(retried.meta?.publishedBouquets).toBe(true);
    const pending = await store.listPending();
    expect(pending).toMatchObject([{ op: { pageVisibility117: { pageMeta: { create: true, baseRevision: 0 } } } }]);
    await ackPageVisibility117(store, (operation, { model, setting, pageMeta }) => ({
      opId: operation.opId,
      status: 'applied',
      record: remoteSnapshot117(model, operation),
      related: [remoteSnapshot117(setting, operation), remoteSnapshot117(pageMeta, operation)],
    }));
    expect((await store.getRecord('pageMeta118', 'global'))?.deleted).toBe(false);
    const page = await publicPage117(store);
    expect(page.published.bouquets).toBe(true);
    expect(page.bouquets.map((entry) => entry.id)).toEqual(['r-luna']);
  });

  it('conserva autoridad separada de Blog y Redes al quitar u ocultar el último de cada tipo', async () => {
    const { deps, store } = await setup();
    const base = await loadPage117(deps, live, NOW);
    const blog = { id: 'b1', kind: 'blog' as const, title: 'Entrada ficticia', date: '2026-12-18', visible: true };
    const withBlog = await savePage117(deps, live, base, { kind: 'post', action: 'add', post: blog }, NOW);
    expect(withBlog.page.published).toEqual({ blog: true });
    const hidden = await savePage117(deps, live, withBlog, { kind: 'post', action: 'visibility', id: 'b1', visible: false }, NOW);
    expect(hidden.page.published).toEqual({ blog: true });
    const removed = await savePage117(deps, live, hidden, { kind: 'post', action: 'remove', id: 'b1' }, NOW);
    expect(removed.posts).toEqual([]);
    expect(removed.page.published).toEqual({ blog: true });
    const stored = await store.getRecord('setting', SETTING_ID);
    expect(JSON.parse(String(stored?.fields.page117)).published).toEqual({ blog: true });
    const withRed = await savePage117(deps, live, removed, {
      kind: 'post',
      action: 'add',
      post: {
        id: 'r1', kind: 'red', title: 'Publicación ficticia', date: '2026-12-17',
        url: 'https://www.instagram.com/p/Ficticio1/', visible: true,
      },
    }, NOW);
    expect(withRed.page.published).toEqual({ blog: true, redes: true });
  });

  it('al crear el marcador sobre legado conserva las marcas ausentes y su lectura efectiva sin materializarlas', async () => {
    const reviews = [{ id: 'r1', key: KEY_A, alt: 'Reseña ficticia', visible: true }];
    const posts = [
      { id: 'r1', kind: 'red', title: 'Red ficticia', date: '2026-12-17', url: 'https://www.instagram.com/p/Ficticio1/', visible: true },
    ];
    const { deps, store } = await setup({ page117: JSON.stringify({ visible: true }) }, {
      page117: JSON.stringify({
        prices: 'off',
        reviews,
      }),
      pagePosts117: JSON.stringify(posts),
    });
    const base = await loadPage117(deps, live, NOW);
    await savePage117(deps, live, base, { kind: 'model', id: 'r-luna', page: { visible: false } }, NOW);
    const pending = await store.listPending();
    expect(pending).toHaveLength(1);
    expect(JSON.parse(String(pending[0]?.op.pageVisibility117?.fields.page117))).toEqual({
      prices: 'off', reviews, published: { bouquets: true },
    });
    const stored = await store.getRecord('setting', SETTING_ID);
    expect(JSON.parse(String(stored?.fields.page117))).toEqual({
      prices: 'off', reviews, published: { bouquets: true },
    });
    expect((await publicPage117(store)).published).toEqual({
      bouquets: true, reviews: true, blog: true, redes: true,
    });
  });

  it('una reseña o publicación sobre legado no materializa bouquets ni las otras marcas ausentes', async () => {
    const reviews = [{ id: 'r-legacy', key: KEY_A, alt: 'Reseña ficticia', visible: true }];
    const posts = [{ id: 'p-legacy', kind: 'blog' as const, title: 'Nota ficticia', date: '2026-11-13', visible: true }];
    const cases: Array<{ name: string; change: PageChange117; mark: Record<string, boolean> }> = [
      {
        name: 'reseña',
        change: { kind: 'review', action: 'visibility', id: 'r-legacy', visible: false },
        mark: { reviews: true },
      },
      {
        name: 'publicación',
        change: { kind: 'post', action: 'visibility', id: 'p-legacy', visible: false },
        mark: { blog: true },
      },
    ];
    for (const { name, change, mark } of cases) {
      const { deps, store } = await setup({ page117: JSON.stringify({ visible: false }) }, {
        page117: JSON.stringify({ prices: 'off', reviews }),
        pagePosts117: JSON.stringify(posts),
      });
      const base = await loadPage117(deps, live, NOW);
      await savePage117(deps, live, base, change, NOW);
      const stored = await store.getRecord('setting', SETTING_ID);
      expect(JSON.parse(String(stored?.fields.page117)).published, name).toEqual(mark);
      expect((await publicPage117(store)).published, name).toEqual({
        bouquets: false, reviews: true, blog: true, redes: true,
      });
    }
  });

  it('una edición normal de un ramo sobre legado no materializa bouquets ni agrega un ajuste ordinario', async () => {
    const reviews = [{ id: 'r-legacy', key: KEY_A, alt: 'Reseña ficticia', visible: true }];
    const posts = [{ id: 'p-legacy', kind: 'blog' as const, title: 'Nota ficticia', date: '2026-11-13', visible: true }];
    const legacyPage = { prices: 'off', reviews };
    const { deps, store } = await setup({ page117: JSON.stringify({ visible: false }) }, {
      page117: JSON.stringify(legacyPage),
      pagePosts117: JSON.stringify(posts),
    });
    const base = await loadPage117(deps, live, NOW);
    const saved = await savePage117(deps, live, base, {
      kind: 'model', id: 'r-luna', fields: { description: 'Descripción ficticia nueva' },
    }, NOW);
    expect(saved.bouquets[0]!.description).toBe('Descripción ficticia nueva');
    const stored = await store.getRecord('setting', SETTING_ID);
    expect(JSON.parse(String(stored?.fields.page117))).toEqual(legacyPage);
    expect((await publicPage117(store)).published).toEqual({
      bouquets: false, reviews: true, blog: true, redes: true,
    });
    expect((await store.listPending()).map(({ op }) => op.entity)).toEqual(['model']);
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
