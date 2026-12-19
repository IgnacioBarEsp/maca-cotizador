import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { UnlinkedTransport } from '../sync/http-transport';
import type { CatalogDeps } from '../catalog/repository';
import { loadDates547, saveDates547, type Calendar547 } from '../order/dateStore117';
import { DeliveryRefusedError } from '../../../shared/src/protocol/delivery-sync';
import { datesChange117, type DatesGuard117, type DatesSession117 } from './datesWrite117';

function makeDeps(): CatalogDeps {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId);
  return { store, engine, author: 'local', now: () => '2026-12-18T12:00:00.000Z', newId };
}

async function seed(d: CatalogDeps): Promise<void> {
  await d.store.applyPullPage(
    [
      {
        entity: 'setting',
        id: SETTING_ID,
        revision: 1,
        lastOpId: null,
        updatedBy: null,
        seq: 1,
        deleted: false,
        fields: { ...SEED_SETTINGS },
      },
    ],
    {},
  );
}

function clone547(c: Calendar547): Calendar547 {
  return {
    dates: {
      ...c.dates,
      annual: c.dates.annual.map((x) => ({ ...x })),
      peaks: c.dates.peaks.map((x) => ({ ...x })),
      promos: c.dates.promos.map((x) => ({ ...x })),
    },
    closed: [...c.closed],
  };
}

function sessionOf(deps: CatalogDeps, dataScope: string): DatesSession117 {
  return { store: deps.store, engine: deps.engine, author: deps.author, dataScope };
}

function fakeApi(deps: CatalogDeps, current: () => DatesSession117 | null): { change: (work: (d: CatalogDeps) => Promise<unknown>, dataScope?: string) => Promise<unknown> } {
  return {
    change: async (work, dataScope) => {
      const session = current();
      if (!session) return null;
      if (dataScope !== undefined && dataScope !== session.dataScope) throw new Error('otra sesión');
      return await work({ store: session.store, engine: session.engine, author: session.author, now: deps.now, newId: deps.newId });
    },
  };
}

const allow = () => true;

describe('datesWrite117: sesión estable de Dates117', () => {
  it('un ctx nuevo o una sync que termina entre los dos guardados no rechaza el segundo', async () => {
    const deps = makeDeps();
    await seed(deps);
    const start = sessionOf(deps, 'scope-1');
    let current: DatesSession117 | null = start;
    let ctx = { key: 'ctx-1' };
    let phase: 'lista' | 'cargando' = 'lista';
    let viewStale = false;
    const guard: DatesGuard117 = {
      start,
      current: () => current,
      allowed: allow,
      canEdit: () => true,
    };
    const api = fakeApi(deps, () => current);

    const base = await datesChange117(api as never, guard, (d, live) => loadDates547(d, live));
    expect(base).not.toBeNull();

    const withAnnual = clone547(base!);
    withAnnual.dates.annual.push({
      id: 'anual-ensayo', name: 'Ensayo anual', m: 5, d: 15, lead: 4, on: true, custom: true,
    });
    const first = await datesChange117(api as never, guard, (d, live) =>
      saveDates547(d, live, base!, withAnnual));
    expect(first).not.toBeNull();

    // Termina la sync detrás de la primera escritura: el refresh cambia el ctx y la vista se marca vieja.
    ctx = { key: 'ctx-2' };
    viewStale = true;
    phase = 'cargando';

    const withPeak = clone547(first!);
    withPeak.dates.peaks.push({
      id: 'peak-ensayo', name: 'Ensayo oferta', from: '2025-01-01', to: '2030-12-31',
    });
    const second = await datesChange117(api as never, guard, (d, live) =>
      saveDates547(d, live, first!, withPeak));
    expect(second).not.toBeNull();
    expect(second!.dates.annual.find((a) => a.id === 'anual-ensayo')).toBeTruthy();
    expect(second!.dates.peaks.find((p) => p.id === 'peak-ensayo')).toBeTruthy();
    expect(ctx.key).toBe('ctx-2');
    expect(phase).toBe('cargando');
    expect(viewStale).toBe(true);
  });

  it('una sesión cerrada o cambiada sí lo rechaza, y allowed/canEdit se leen al último valor', async () => {
    const deps = makeDeps();
    const start = sessionOf(deps, 'scope-1');
    let current: DatesSession117 | null = start;
    let allowed = true;
    let canEdit = true;
    const guard: DatesGuard117 = {
      start,
      current: () => current,
      allowed: () => allowed,
      canEdit: () => canEdit,
    };
    const api = fakeApi(deps, () => current);
    const writes: string[] = [];
    const work = async () => {
      writes.push('write');
      return true;
    };

    expect(await datesChange117(api as never, guard, work)).toBe(true);

    allowed = false;
    expect(await datesChange117(api as never, guard, work)).toBeNull();
    allowed = true;

    canEdit = false;
    expect(await datesChange117(api as never, guard, work)).toBeNull();
    canEdit = true;

    current = null;
    expect(await datesChange117(api as never, guard, work)).toBeNull();

    for (const changed of [
      { ...start, store: {} as never },
      { ...start, engine: {} as never },
      { ...start, author: 'otra-cuenta' },
      { ...start, dataScope: 'scope-2' },
    ]) {
      current = changed;
      expect(await datesChange117(api as never, guard, work)).toBeNull();
    }

    expect(writes).toEqual(['write']);
  });

  it('deja pasar el rechazo con su texto mientras la sesión sigue viva', async () => {
    const deps = makeDeps();
    const start = sessionOf(deps, 'scope-1');
    const guard: DatesGuard117 = {
      start,
      current: () => start,
      allowed: allow,
      canEdit: () => true,
    };
    const api = {
      change: async () => {
        throw new DeliveryRefusedError('Tienes 30 fechas propias; quita una para recuperar esta.');
      },
    };
    await expect(datesChange117(api as never, guard, async () => true))
      .rejects.toThrow('Tienes 30 fechas propias; quita una para recuperar esta.');
  });
});
