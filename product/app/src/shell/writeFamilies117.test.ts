import { describe, expect, it } from 'vitest';
import type { Permission } from '../../../shared/src/domain/accounts';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import type { CatalogDeps } from '../catalog/repository';
import { loadCatalog, type MaterialInput, type ModelInput } from '../catalog/repository';
import type { RecipeLine } from '../../../shared/src/domain/catalog';
import { canWriteAccount117, writeChange117, writeLive117, type WriteGuard117, type WriteSession117 } from './writeLive117';
import { saveClient } from '../quote/repository';
import { saveMaterial117 } from '../catalog/materials117';
import { favorite117, saveBouquet117 } from '../catalog/bouquets117';
import { applySheet117, loadSheet117, saveSheet117, undoSheet117 } from '../catalog/sheetService117';
import type { SheetRow117 } from '../catalog/sheet117';
import { loadDates547 } from '../order/dateStore117';

const now = '2026-12-18T12:00:00.000Z';

async function world(permissions: Permission[]) {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId);
  await store.applyPullPage(
    [{
      entity: 'setting', id: SETTING_ID, revision: 1, lastOpId: null, updatedBy: null,
      seq: 1, deleted: false, fields: { ...SEED_SETTINGS },
    }],
    {},
  );
  const deps: CatalogDeps = { store, engine, author: 'uid-ficticio', now: () => now, newId };
  const session: WriteSession117 = { store, engine, author: 'uid-ficticio', dataScope: 'scope-1' };
  let current: WriteSession117 | null = { ...session };
  let ctxKey = 'ctx-1';
  const rights = { role: 'colaboradora' as const, permissions };
  const guard: WriteGuard117 = {
    start: session,
    current: () => current,
    can: permission => canWriteAccount117('D1', rights, permission),
    blocked: () => false,
  };
  let changes = 0;
  const api = {
    change: async <T,>(work: (deps: CatalogDeps) => Promise<T>, dataScope?: string): Promise<T | null> => {
      changes += 1;
      if (dataScope !== undefined && dataScope !== session.dataScope) throw new Error('otra sesión');
      // Un refresh de catálogo crea un ctx nuevo; la sesión, el store y el taller no cambian.
      ctxKey = `ctx-${changes + 1}`;
      return await work(deps);
    },
  };
  return {
    store,
    engine,
    deps,
    guard,
    api,
    changes: () => changes,
    refresh: () => { ctxKey = 'ctx-refresh'; },
    currentCtx: () => ctxKey,
    setCurrent: (nextSession: WriteSession117 | null) => { current = nextSession; },
  };
}

const materialInput = (patch: Partial<MaterialInput> = {}): MaterialInput => ({
  name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 25000,
  unitsPerPackage: 10, seasonPriceCents: null, applyFactor: true, synonyms: [],
  notes: '', active: true, ...patch,
});
const line = (materialId: string, qty: string): RecipeLine => ({
  materialId, measure: 'unidad', qty, alternatives: [],
});
const modelInput = (recipe: RecipeLine[]): ModelInput => ({
  name: 'Ramo ficticio', description: 'Prueba', recipe, variants: [], sizeName: null,
  photoKey: null, active: true,
});

describe('familias de guardados con guard estable', () => {
  it('cada familia pide su permiso: cotizar y clienta no piden extra; pedidos y catálogo son independientes', () => {
    const pedidos = { role: 'colaboradora' as const, permissions: ['pedidos'] as Permission[] };
    const catalogo = { role: 'colaboradora' as const, permissions: ['catalogo'] as Permission[] };
    const lectura = { role: 'colaboradora' as const, permissions: [] as Permission[] };
    expect(canWriteAccount117('D1', pedidos, null)).toBe(true);
    expect(canWriteAccount117('D1', pedidos, 'pedidos')).toBe(true);
    expect(canWriteAccount117('D1', pedidos, 'catalogo')).toBe(false);
    expect(canWriteAccount117('D1', catalogo, 'catalogo')).toBe(true);
    expect(canWriteAccount117('D1', catalogo, 'pedidos')).toBe(false);
    expect(canWriteAccount117('D1', lectura, null)).toBe(true);
    expect(canWriteAccount117('D1', lectura, 'pedidos')).toBe(false);
    expect(canWriteAccount117('D1', lectura, 'catalogo')).toBe(false);
  });

  it('cliente: sin permiso extra y respeta live antes de encolar', async () => {
    const w = await world([]);
    const input = { name: 'Lía Ficticia', phone: '(555) 000 0001', channel: 'whatsapp' as const, notes: '' };
    await expect(saveClient(w.deps, null, input, undefined, () => false)).rejects.toThrow();
    expect(await w.store.listPending()).toHaveLength(0);

    const result = await writeChange117(w.api, w.guard, null, async (deps, live) =>
      saveClient(deps, null, input, undefined, live));
    expect(result).toMatchObject({ status: 'saved' });
    expect(await w.store.listPending()).toHaveLength(1);
  });

  it('cliente: si live cambia después de encolar no informa fallo', async () => {
    const w = await world([]);
    let live = true;
    const original = w.engine.create.bind(w.engine);
    w.engine.create = (async (...args: Parameters<typeof original>) => {
      const result = await original(...args);
      live = false;
      return result;
    }) as typeof w.engine.create;
    const result = await saveClient(w.deps, null, {
      name: 'Lía Ficticia', phone: '(555) 000 0001', channel: 'whatsapp', notes: '',
    }, undefined, () => live);
    expect(result).toMatchObject({ status: 'saved' });
    expect(await w.store.listPending()).toHaveLength(1);
  });

  it('ramo: guarda con permiso de catálogo aunque llegue un ctx nuevo', async () => {
    const w = await world(['catalogo']);
    await saveMaterial117(w.deps, () => true, null, materialInput());
    const material = (await loadCatalog(w.store)).materials[0]!;
    const id = await writeChange117(w.api, w.guard, 'catalogo', async (deps, live) =>
      saveBouquet117(deps, () => live(), null, modelInput([line(material.id, '1')])));
    expect(id).toBeTruthy();
    expect((await loadCatalog(w.store)).models.map(m => m.id)).toContain(id);
  });

  it('favorito: guarda con permiso de catálogo aunque llegue un ctx nuevo', async () => {
    const w = await world(['catalogo']);
    await saveMaterial117(w.deps, () => true, null, materialInput());
    const material = (await loadCatalog(w.store)).materials[0]!;
    const id = await saveBouquet117(w.deps, () => true, null, modelInput([line(material.id, '1')]));
    const base = (await loadCatalog(w.store)).models.find(m => m.id === id)!;
    const ok = await writeChange117(w.api, w.guard, 'catalogo', async (deps, live) => {
      await favorite117(deps, () => live(), base);
      return true;
    });
    expect(ok).toBe(true);
    expect((await loadCatalog(w.store)).models.find(m => m.id === id)?.favorite).toBe(true);
  });

  it('hoja: guarda, aplica y deshace con permiso de catálogo aunque llegue un ctx nuevo', async () => {
    const w = await world(['catalogo']);
    const rows: SheetRow117[] = [{
      name: 'Flor Nueva Ficticia', unit: 'tallo', base: '1.00', kind: 'flor', skip: false,
    }];
    const saved = await writeChange117(w.api, w.guard, 'catalogo', async (deps, live) => {
      await saveSheet117(deps, () => live(), 'taller-ficticio', rows);
      return true;
    });
    expect(saved).toBe(true);
    expect(await loadSheet117(w.deps, () => true, 'taller-ficticio')).toEqual(rows);

    const receipt = await writeChange117(w.api, w.guard, 'catalogo', async (deps, live) =>
      applySheet117(deps, () => live(), 'taller-ficticio', rows, []));
    expect(receipt).toBeTruthy();
    expect((await loadCatalog(w.store)).materials.some(m => m.name === 'Flor Nueva Ficticia')).toBe(true);

    const undone = await writeChange117(w.api, w.guard, 'catalogo', async (deps, live) => {
      await undoSheet117(deps, () => live(), 'taller-ficticio', receipt!);
      return true;
    });
    expect(undone).toBe(true);
    expect((await loadCatalog(w.store)).materials.find(m => m.name === 'Flor Nueva Ficticia')?.active ?? false).toBe(false);
  });

  it('material: guarda con permiso de catálogo aunque llegue un ctx nuevo', async () => {
    const w = await world(['catalogo']);
    const ok = await writeChange117(w.api, w.guard, 'catalogo', async (deps, live) => {
      await saveMaterial117(deps, () => live(), null, materialInput({ name: 'Material Nuevo Ficticio' }));
      return true;
    });
    expect(ok).toBe(true);
    expect((await loadCatalog(w.store)).materials.some(m => m.name === 'Material Nuevo Ficticio')).toBe(true);
  });

  it('ramo, favorito, hoja y material no informan fallo si la sesión cambia después de encolar', async () => {
    const ramo = await world(['catalogo']);
    await saveMaterial117(ramo.deps, () => true, null, materialInput());
    const materialId = (await loadCatalog(ramo.store)).materials[0]!.id;
    const createModel = ramo.engine.create.bind(ramo.engine);
    ramo.engine.create = (async (...args: Parameters<typeof createModel>) => {
      const result = await createModel(...args);
      ramo.setCurrent(null);
      return result;
    }) as typeof createModel;
    const bouquetId = await writeChange117(ramo.api, ramo.guard, 'catalogo', async (deps, live) =>
      saveBouquet117(deps, () => live(), null, modelInput([line(materialId, '1')])));
    expect(bouquetId).toBeTruthy();
    expect(await ramo.store.listPending()).toHaveLength(2);

    const fav = await world(['catalogo']);
    await saveMaterial117(fav.deps, () => true, null, materialInput());
    const favMaterial = (await loadCatalog(fav.store)).materials[0]!.id;
    const favId = await saveBouquet117(fav.deps, () => true, null, modelInput([line(favMaterial, '1')]));
    const favBase = (await loadCatalog(fav.store)).models.find(m => m.id === favId)!;
    const updateModel = fav.engine.update.bind(fav.engine);
    fav.engine.update = (async (...args: Parameters<typeof updateModel>) => {
      const result = await updateModel(...args);
      fav.setCurrent(null);
      return result;
    }) as typeof updateModel;
    const favOk = await writeChange117(fav.api, fav.guard, 'catalogo', async (deps, live) => {
      await favorite117(deps, () => live(), favBase);
      return true;
    });
    expect(favOk).toBe(true);
    expect((await loadCatalog(fav.store)).models.find(m => m.id === favId)?.favorite).toBe(true);

    const sheet = await world(['catalogo']);
    const rows: SheetRow117[] = [{
      name: 'Flor Hoja Ficticia', unit: 'tallo', base: '1.00', kind: 'flor', skip: false,
    }];
    const sheetDraft = sheet.engine.sheetDraft117.bind(sheet.engine);
    sheet.engine.sheetDraft117 = (async (...args: Parameters<typeof sheetDraft>) => {
      const result = await sheetDraft(...args);
      sheet.setCurrent(null);
      return result;
    }) as typeof sheetDraft;
    const sheetSaved = await writeChange117(sheet.api, sheet.guard, 'catalogo', async (deps, live) => {
      await saveSheet117(deps, () => live(), 'taller-ficticio', rows);
      return true;
    });
    expect(sheetSaved).toBe(true);
    expect(await loadSheet117(sheet.deps, () => true, 'taller-ficticio')).toEqual(rows);

    const mat = await world(['catalogo']);
    const createMaterial = mat.engine.create.bind(mat.engine);
    mat.engine.create = (async (...args: Parameters<typeof createMaterial>) => {
      const result = await createMaterial(...args);
      mat.setCurrent(null);
      return result;
    }) as typeof createMaterial;
    const matOk = await writeChange117(mat.api, mat.guard, 'catalogo', async (deps, live) => {
      await saveMaterial117(deps, () => live(), null, materialInput({ name: 'Material Tarde Ficticio' }));
      return true;
    });
    expect(matOk).toBe(true);
    expect((await loadCatalog(mat.store)).materials.some(m => m.name === 'Material Tarde Ficticio')).toBe(true);
  });

  it('Fechas: la carga no pide permiso de escritura y sobrevive a un ctx nuevo', async () => {
    const w = await world([]);
    w.refresh();
    const calendar = await loadDates547(w.deps, () => writeLive117(w.guard, null));
    expect(calendar).not.toBeNull();
    expect(writeLive117(w.guard, 'catalogo')).toBe(false);
    expect(writeLive117(w.guard, null)).toBe(true);
  });
});
