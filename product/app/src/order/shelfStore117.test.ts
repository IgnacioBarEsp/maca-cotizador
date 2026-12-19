import { describe, expect, it, vi } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import type { CatalogDeps } from '../catalog/repository';
import { loadPurchases117, savePurchases117 } from './shelfStore117';

function allow(): boolean {
  return true;
}

function makeDeps(author = 'local'): CatalogDeps {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const engine = new SyncEngine(
    store,
    new UnlinkedTransport(),
    { deviceId: 'local', deviceCode: 'L0' },
    newId,
  );
  return {
    store,
    engine,
    author,
    now: () => '2026-12-18T12:00:00.000Z',
    newId,
  };
}

async function seed(d: CatalogDeps, revision = 1): Promise<void> {
  await d.store.applyPullPage(
    [
      {
        entity: 'setting',
        id: SETTING_ID,
        revision,
        lastOpId: null,
        updatedBy: null,
        seq: revision,
        deleted: false,
        fields: { ...SEED_SETTINGS },
      },
    ],
    {},
  );
}

describe('shelfStore117', () => {
  it('persiste el modo y deja una sola operación pendiente con shelf117 y baseRevision 1', async () => {
    const d = makeDeps();
    await seed(d);

    const base = await loadPurchases117(d, allow);
    expect(base.raw).toBeNull();
    expect(base.stock.modes).toEqual([]);

    const saved = await savePurchases117(d, allow, base, {
      kind: 'mode',
      mode: 'Manual',
    });
    expect(typeof saved.raw).toBe('string');

    const reloaded = await loadPurchases117(d, allow);
    expect(reloaded.raw).toBe(saved.raw);
    expect(reloaded.stock.modes[reloaded.stock.modes.length - 1]?.[1]).toBe(
      'Manual',
    );

    const pending = await d.store.listPending();
    expect(pending).toHaveLength(1);
    const op = pending.at(-1)?.op;
    if (!op) throw new Error('missing pending operation');
    expect(op.baseRevision).toBe(1);
    expect(Object.keys(op.fields)).toEqual(['shelf117']);
    expect(typeof op.fields['shelf117']).toBe('string');
  });

  it('no encadena el inventario a un depósito global pendiente', async () => {
    const d = makeDeps();
    await seed(d);

    await d.engine.update('setting', SETTING_ID, { depositPercent: 40 });
    const stale = await loadPurchases117(d, allow);
    await savePurchases117(d, allow, stale, { kind: 'mode', mode: 'Manual' });

    const firstPending = await d.store.listPending();
    const firstShelfOp = firstPending.at(-1)?.op;
    if (!firstShelfOp) throw new Error('missing pending operation');
    expect(firstShelfOp.prevOpId).toBeNull();

    const refreshed = await loadPurchases117(d, allow);
    await savePurchases117(d, allow, refreshed, { kind: 'mode', mode: 'Al entregar' });

    const secondPending = await d.store.listPending();
    const secondShelfOp = secondPending.at(-1)?.op;
    if (!secondShelfOp) throw new Error('missing pending operation');
    expect(secondShelfOp.prevOpId).toBe(firstShelfOp.opId);
  });

  it('rechaza una base obsoleta cuando la revisión avanzó', async () => {
    const d = makeDeps();
    await seed(d);

    const base = await loadPurchases117(d, allow);
    await seed(d, 2);

    await expect(
      savePurchases117(d, allow, base, {
        kind: 'mode',
        mode: 'Manual',
      }),
    ).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(0);
  });

  it('rechaza cuando el guard current está revocado', async () => {
    const d = makeDeps();
    await seed(d);

    await expect(loadPurchases117(d, () => false)).rejects.toThrow();

    const base = await loadPurchases117(d, allow);
    await expect(
      savePurchases117(d, () => false, base, {
        kind: 'mode',
        mode: 'Manual',
      }),
    ).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(0);
  });

  it('no permite guardar sobre una carga por defecto sin ajuste', async () => {
    const d = makeDeps();

    const base = await loadPurchases117(d, allow);
    expect(base.raw).toBeNull();

    await expect(
      savePurchases117(d, allow, base, {
        kind: 'mode',
        mode: 'Manual',
      }),
    ).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(0);
  });

  it('rechaza una fuente de otro almacén aunque el contenido sea idéntico', async () => {
    const a = makeDeps('same-author');
    const b = makeDeps('same-author');
    await seed(a);
    await seed(b);

    const baseA = await loadPurchases117(a, allow);
    await expect(
      savePurchases117(b, allow, baseA, {
        kind: 'mode',
        mode: 'Manual',
      }),
    ).rejects.toThrow();
    expect(await b.store.listPending()).toHaveLength(0);
  });

  it('si el chequeo posterior a la cola cambia, devuelve lo guardado y no falla ni duplica', async () => {
    const d = makeDeps();
    await seed(d);

    const base = await loadPurchases117(d, allow);
    let live = true;
    const original = d.engine.update.bind(d.engine);
    d.engine.update = (async (...args: Parameters<typeof original>) => {
      const result = await original(...args);
      // La sync termina justo después de encolar la escritura.
      live = false;
      return result;
    }) as typeof d.engine.update;

    const saved = await savePurchases117(d, () => live, base, {
      kind: 'mode',
      mode: 'Manual',
    });
    expect(typeof saved.raw).toBe('string');
    expect(await d.store.listPending()).toHaveLength(1);
  });

  it('si falla la recarga tras guardar, la fuente devuelta no queda ligada a los records previos y puede guardar otra vez', async () => {
    const d = makeDeps();
    await seed(d);
    const base = await loadPurchases117(d, allow);
    const originalList = d.store.listRecords.bind(d.store);
    let failNext = false;
    d.store.listRecords = vi.fn(async () => {
      if (failNext) {
        failNext = false;
        throw new Error('recarga fallida');
      }
      return await originalList();
    }) as typeof d.store.listRecords;
    const originalUpdate = d.engine.update.bind(d.engine);
    d.engine.update = (async (...args: Parameters<typeof originalUpdate>) => {
      const result = await originalUpdate(...args);
      failNext = true;
      return result;
    }) as typeof d.engine.update;

    const saved = await savePurchases117(d, allow, base, { kind: 'mode', mode: 'Manual' });
    expect(saved.stock.modes.at(-1)?.[1]).toBe('Manual');
    expect(await d.store.listPending()).toHaveLength(1);
    failNext = false;

    const again = await savePurchases117(d, allow, saved, { kind: 'mode', mode: 'Al entregar' });
    expect(again.stock.modes.at(-1)?.[1]).toBe('Al entregar');
    expect(await d.store.listPending()).toHaveLength(2);
  });

  it('permite que solo una de dos escrituras simultáneas con la misma fuente prospere', async () => {
    const d = makeDeps();
    await seed(d);

    const base = await loadPurchases117(d, allow);
    const results = await Promise.allSettled([
      savePurchases117(d, allow, base, {
        kind: 'mode',
        mode: 'Manual',
      }),
      savePurchases117(d, allow, base, {
        kind: 'mode',
        mode: 'Al marcar listo',
      }),
    ]);

    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(await d.store.listPending()).toHaveLength(1);
  });
});
