import { describe, expect, it } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import type { CatalogDeps } from '../catalog/repository';
import {
  writeChange117,
  writeLive117,
  type WriteGuard117,
  type WriteSession117,
} from './writeLive117';

function makeDeps(): CatalogDeps {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId);
  return { store, engine, author: 'local', now: () => '2026-12-18T12:00:00.000Z', newId };
}

function sessionOf(deps: CatalogDeps, dataScope: string): WriteSession117 {
  return { store: deps.store, engine: deps.engine, author: deps.author, dataScope };
}

function fakeApi(deps: CatalogDeps, current: () => WriteSession117 | null) {
  return {
    change: async (work: (d: CatalogDeps) => Promise<unknown>, dataScope?: string) => {
      const session = current();
      if (!session) return null;
      if (dataScope !== undefined && dataScope !== session.dataScope) throw new Error('otra sesión');
      return await work({
        store: session.store,
        engine: session.engine,
        author: session.author,
        now: deps.now,
        newId: deps.newId,
      });
    },
  };
}

describe('writeLive117: guard estable de escrituras web', () => {
  it('un ctx nuevo o una sync terminada a mitad no rechaza', async () => {
    const deps = makeDeps();
    const start = sessionOf(deps, 'scope-1');
    let current: WriteSession117 | null = start;
    let ctx = 'ctx-1';
    const guard: WriteGuard117 = {
      start,
      current: () => current,
      can: () => true,
      blocked: () => false,
    };
    const api = fakeApi(deps, () => current);

    const first = await writeChange117(api as never, guard, null, async (_d, live) => {
      expect(live()).toBe(true);
      return { ctx };
    });
    expect(first).toEqual({ ctx: 'ctx-1' });

    // Termina una sync detrás de la primera escritura: refresh crea un ctx nuevo.
    ctx = 'ctx-2';
    const second = await writeChange117(api as never, guard, null, async (_d, live) => {
      expect(live()).toBe(true);
      return { ctx };
    });
    expect(second).toEqual({ ctx: 'ctx-2' });
    expect(ctx).toBe('ctx-2');
  });

  it('una sesión cerrada o cambiada, o un permiso retirado, rechaza antes de encolar', async () => {
    const deps = makeDeps();
    const start = sessionOf(deps, 'scope-1');
    let current: WriteSession117 | null = start;
    let canWrite = true;
    let blocked = false;
    const guard: WriteGuard117 = {
      start,
      current: () => current,
      can: () => canWrite,
      blocked: () => blocked,
    };
    const api = fakeApi(deps, () => current);
    const writes: string[] = [];
    const work = async (_d: CatalogDeps, live: () => boolean) => {
      expect(live()).toBe(true);
      writes.push('write');
      return true;
    };

    expect(await writeChange117(api as never, guard, null, work)).toBe(true);

    canWrite = false;
    expect(await writeChange117(api as never, guard, null, work)).toBeNull();
    canWrite = true;

    blocked = true;
    expect(await writeChange117(api as never, guard, null, work)).toBeNull();
    expect(await writeLive117(guard, null)).toBe(false);
    blocked = false;

    current = null;
    expect(await writeChange117(api as never, guard, null, work)).toBeNull();

    for (const changed of [
      { ...start, store: {} as never },
      { ...start, engine: {} as never },
      { ...start, author: 'otra-cuenta' },
      { ...start, dataScope: 'scope-2' },
    ]) {
      current = changed;
      expect(writeLive117(guard, null, { store: deps.store, engine: deps.engine, author: deps.author })).toBe(false);
      expect(await writeChange117(api as never, guard, null, work)).toBeNull();
    }

    // Un permiso retirado entre abrir la operación y entrar a escribir tampoco encola.
    current = start;
    const apiOnce = {
      change: async (fn: (d: CatalogDeps) => Promise<unknown>, dataScope?: string) => {
        canWrite = false;
        return await fn({
          store: start.store,
          engine: start.engine,
          author: start.author,
          now: deps.now,
          newId: deps.newId,
        });
      },
    };
    expect(await writeChange117(apiOnce as never, guard, null, work)).toBeNull();
    expect(writes).toEqual(['write']);
    expect(writeLive117(guard, null)).toBe(false);
  });
});
