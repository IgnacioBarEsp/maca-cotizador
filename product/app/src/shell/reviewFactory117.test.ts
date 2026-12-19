import { describe, expect, it, vi } from 'vitest';

vi.mock('../quote/privatePhotos117', () => ({ privatePhotos117: () => ({}) }));
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { Permission } from '../../../shared/src/domain/accounts';
import { UnlinkedTransport } from '../sync/http-transport';
import type { CatalogDeps } from '../catalog/repository';
import type { Catalog117 } from '../quote/openEditor117';
import type { Port117 } from '../quote/saveEditor117';
import type { SessionApi } from './useSession';
import { reviewFactory117, sameReviewScope117 } from './reviewFactory117';

type Session117 = {
  dataScope: string;
  store: CatalogDeps['store'];
  engine: CatalogDeps['engine'];
  author: string;
  linkedCode: string | null;
  images: null;
  accounts: null;
};

function setup() {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'dev-1', deviceCode: 'D1' }, newId);
  const deps: CatalogDeps = { store, engine, author: 'uid-ficticio', now: () => '2026-12-18T12:00:00.000Z', newId };
  let session: Session117 | null = {
    dataScope: 'scope-1', store, engine, author: deps.author, linkedCode: 'D1', images: null, accounts: null,
  };
  const api = {
    get session() { return session; },
    change: async <T,>(work: (d: CatalogDeps) => Promise<T>, dataScope?: string): Promise<T | null> => {
      const live = session;
      if (!live) return null;
      if (dataScope !== undefined && dataScope !== live.dataScope) throw new Error('otra sesión');
      return await work({ store: live.store, engine: live.engine, author: live.author, now: deps.now, newId: deps.newId });
    },
  } as unknown as SessionApi;
  let portLive = true;
  const port: Port117 = { deps, current: () => portLive };
  const ctx = {
    key: 'ctx-1',
    data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' },
  } as unknown as Catalog117;
  let reviewCtx = ctx;
  let reviewPort = port;
  let permissions: Permission[] = ['catalogo', 'pedidos'];
  let blocked = false;
  const active = (): boolean => sameReviewScope117(reviewCtx, reviewPort, ctx, port);
  const factory = reviewFactory117(api, port, ctx, {
    can: permission => permission === null || permissions.includes(permission),
    session: () => session,
    blocked: () => blocked,
  });
  const props = factory('propuesta-1', {}, active, () => {});
  return {
    deps,
    api,
    props,
    setPortLive: (on: boolean) => { portLive = on; },
    setReviewCtx: (next: Catalog117) => { reviewCtx = next; },
    setPermissions: (next: Permission[]) => { permissions = next; },
    setBlocked: (on: boolean) => { blocked = on; },
    setSession: (next: Session117 | null) => { session = next; },
    start: { dataScope: 'scope-1', store, engine, author: deps.author, linkedCode: 'D1', images: null, accounts: null } as Session117,
  };
}

describe('reviewFactory117: apartar con guard estable', () => {
  it('un ctx nuevo con la misma sesión, store y taller no rechaza: reserva el folio y escribe', async () => {
    const s = setup();
    // Termina una sync: refresh crea otro catálogo y el port del ctx viejo deja de estar vigente.
    s.setPortLive(false);
    s.setReviewCtx({ key: 'ctx-2', data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' } } as unknown as Catalog117);
    expect(s.props.current()).toBe(true);

    const folio = await s.props.reserve('v1');
    expect(folio).toBe('D1-0001');

    const out = await s.props.mutate!(async (deps) => {
      expect(deps.store).toBe(s.deps.store);
      return 'listo';
    });
    expect(out).toBe('listo');
  });

  it('otro taller cierra la revisión', () => {
    const s = setup();
    s.setReviewCtx({ key: 'ctx-2', data: { workshop: 'otro-taller', sessionKey: 'scope-1' } } as unknown as Catalog117);
    expect(s.props.current()).toBe(false);
  });

  it('sesión cerrada o cambiada, bloqueo o permiso retirado rechaza antes de encolar', async () => {
    const s = setup();
    s.setBlocked(true);
    expect(s.props.current()).toBe(false);
    await expect(s.props.reserve('v1')).resolves.toBeNull();
    expect(await s.props.mutate!(async () => 'no')).toBeNull();
    s.setBlocked(false);

    s.setSession(null);
    expect(s.props.current()).toBe(false);
    await expect(s.props.reserve('v1')).resolves.toBeNull();
    s.setSession(s.start);

    for (const changed of [
      { ...s.start, store: new MemoryRecordStore() },
      { ...s.start, engine: new SyncEngine(new MemoryRecordStore(), new UnlinkedTransport(), { deviceId: 'x', deviceCode: 'D1' }, () => 'x') },
      { ...s.start, author: 'otra-cuenta' },
      { ...s.start, dataScope: 'scope-2' },
    ]) {
      s.setSession(changed);
      expect(s.props.current()).toBe(false);
      await expect(s.props.reserve('v1')).resolves.toBeNull();
      expect(await s.props.mutate!(async () => 'no')).toBeNull();
    }
    s.setSession(s.start);

    // Solo lectura conserva la revisión, pero no puede apartar un pedido sin «pedidos».
    s.setPermissions([]);
    expect(s.props.current()).toBe(true);
    expect(s.props.canWrite!('pedidos')).toBe(false);
    await expect(s.props.reserve('v1')).resolves.toBe('D1-0001');
    expect(await s.props.mutate!(async () => 'no')).toBeNull();
    s.setPermissions(['pedidos']);
    expect(s.props.canWrite!('pedidos')).toBe(true);
    expect(await s.props.mutate!(async () => 'listo')).toBe('listo');
  });
});
