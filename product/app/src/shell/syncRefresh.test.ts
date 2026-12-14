import { describe, expect, it, vi } from 'vitest';
import type { SyncReport } from '../../../shared/src/protocol/engine';
import { createLastPullStore, remindersNeedReplan, syncChangedView, type SyncPass } from './syncRefresh';

const quiet: SyncReport = { state: 'synced', pushed: 0, conflicts: 0, gone: 0, failed: 0, pulled: 0, pending: 0, epochChanged: false };
const pass = (report: Partial<SyncReport> = {}, rest: Partial<Omit<SyncPass, 'report'>> = {}): SyncPass => ({
  report: { ...quiet, ...report },
  shown: quiet,
  ordersBefore: true,
  ordersAfter: true,
  photos: { uploaded: 0, rejected: 0 },
  ...rest,
});

describe('sondeo de 12 s sin cambios (#233)', () => {
  it('un sondeo sin nada nuevo no relee ni redibuja', () => {
    expect(syncChangedView(pass())).toBe(false);
    expect(syncChangedView(pass({}, { photos: null }))).toBe(false);
    expect(syncChangedView(pass({ state: 'offline' }, { shown: { ...quiet, state: 'offline' }, photos: null }))).toBe(false);
  });

  it.each<[string, Partial<SyncReport>]>([
    ['envíos', { pushed: 1 }],
    ['descargas', { pulled: 3 }],
    ['conflictos', { conflicts: 1 }],
    ['fallos', { failed: 1 }],
    ['registros que el servidor ya no tiene', { gone: 1 }],
    ['cambio de época', { epochChanged: true }],
    ['otro estado de sincronización', { state: 'offline' }],
    ['otra cantidad de cambios pendientes', { pending: 2 }],
  ])('sí refresca con %s', (_name, report) => {
    expect(syncChangedView(pass(report))).toBe(true);
  });

  it('sí refresca cuando cambia el permiso de pedidos, en cualquier sentido', () => {
    expect(syncChangedView(pass({}, { ordersBefore: true, ordersAfter: false }))).toBe(true);
    expect(syncChangedView(pass({}, { ordersBefore: false, ordersAfter: true }))).toBe(true);
  });

  it('sí refresca cuando se subió o se rechazó una foto', () => {
    expect(syncChangedView(pass({}, { photos: { uploaded: 1, rejected: 0 } }))).toBe(true);
    expect(syncChangedView(pass({}, { photos: { uploaded: 0, rejected: 1 } }))).toBe(true);
  });

  it('sí refresca cuando reintentó una escritura de turnos de una pasada anterior, aunque no llegue nada (re-revisión de Q1, m-2)', () => {
    // El reintento pudo dejar una pregunta o quitar un aviso de conflicto sin mandar ni bajar nada.
    expect(syncChangedView(pass({}, { retriedDelivery: true }))).toBe(true);
    expect(syncChangedView(pass({}, { retriedDelivery: false }))).toBe(false);
  });

  it('la primera sincronización de la sesión siempre dibuja', () => {
    expect(syncChangedView(pass({}, { shown: null }))).toBe(true);
  });
});

describe('hora de la última sincronización', () => {
  it('avisa solo a quien la sigue y solo cuando cambia', () => {
    const store = createLastPullStore();
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    expect(store.get()).toBeNull();
    store.set('2026-12-11T12:00:00.000Z');
    store.set('2026-12-11T12:00:00.000Z');
    expect(listener).toHaveBeenCalledTimes(1);
    store.set('2026-12-11T12:00:12.000Z');
    expect(store.get()).toBe('2026-12-11T12:00:12.000Z');
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
    store.set(null);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe('con el motor real y un servidor ficticio', async () => {
  const { IDBFactory } = await import('fake-indexeddb');
  const { META, SyncEngine } = await import('../../../shared/src/protocol/engine');
  const { ORDERS_CAPABILITY } = await import('../../../shared/src/protocol/types');
  const { IndexedDbRecordStore } = await import('../storage/indexeddb-store');
  type Pull = { records: unknown[]; capabilities: string[] };

  async function setup() {
    const server: Pull = { records: [], capabilities: [ORDERS_CAPABILITY] };
    let cursor = 0;
    const transport = {
      async push(request: { ops: { opId: string; entity: string; entityId: string; fields: Record<string, unknown> }[] }) {
        const results = request.ops.map((op) => ({
          opId: op.opId, status: 'applied',
          record: { entity: op.entity, id: op.entityId, fields: op.fields, revision: 1, lastOpId: op.opId, updatedBy: 'D3', seq: ++cursor, deleted: false },
        }));
        return { status: 200, body: { epoch: '', results } };
      },
      async pull() {
        const records = server.records.splice(0);
        return { status: 200, body: { epoch: '', records, nextCursor: cursor, hasMore: false, folioHighWater: 0, capabilities: server.capabilities } };
      },
    };
    const store = await IndexedDbRecordStore.open(`sondeo-${crypto.randomUUID()}`, new IDBFactory());
    await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
    const engine = new SyncEngine(store, transport as never, { deviceId: 'dev-ficticio', deviceCode: 'D3' }, () => crypto.randomUUID());
    let shown: SyncReport | null = null;
    const poll = async () => {
      const ordersBefore = await engine.ordersEnabled();
      const report = await engine.sync();
      const changed = syncChangedView({ report, shown, ordersBefore, ordersAfter: await engine.ordersEnabled(), photos: null });
      if (changed) shown = report;
      return { changed, lastPullAt: await store.getMeta(META.lastPullAt) };
    };
    return { server, store, engine, poll, next: () => ++cursor };
  }

  it('el segundo sondeo sin novedades no redibuja, pero la hora avanza', async () => {
    const { poll } = await setup();
    const first = await poll();
    expect(first.changed).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await poll();
    expect(second.changed).toBe(false);
    expect(second.lastPullAt).not.toBeNull();
    expect(Date.parse(second.lastPullAt!)).toBeGreaterThan(Date.parse(first.lastPullAt!));
  });

  it('redibuja con una descarga, un envío o un cambio de permiso de pedidos', async () => {
    const { server, engine, poll, next } = await setup();
    await poll();
    server.records.push({ entity: 'client', id: 'clienta-ficticia', fields: { name: 'Clienta ficticia' }, revision: 1, lastOpId: null, updatedBy: 'D9', seq: next(), deleted: false });
    expect((await poll()).changed).toBe(true);
    expect((await poll()).changed).toBe(false);
    await engine.create('client', 'otra-clienta', { name: 'Otra clienta ficticia' });
    expect((await poll()).changed).toBe(true);
    expect((await poll()).changed).toBe(false);
    server.capabilities = [];
    expect((await poll()).changed).toBe(true);
    expect((await poll()).changed).toBe(false);
  });
});

describe('cuándo replanear los recordatorios', () => {
  // Planned at 20:00 on 11 Dec in the shop (UTC-6).
  const plan = { day: '2026-12-11', at: Date.parse('2026-12-12T02:00:00Z') };

  it('replanea cuando cambia el día de la tienda o nunca se planeó', () => {
    expect(remindersNeedReplan(plan, new Date('2026-12-12T05:59:00Z'))).toBe(false);
    expect(remindersNeedReplan(plan, new Date('2026-12-12T06:01:00Z'))).toBe(true);
    expect(remindersNeedReplan(null, new Date('2026-12-12T05:59:00Z'))).toBe(true);
  });

  it('replanea cuando el reloj vuelve a una hora anterior a la del último plan, el mismo día', () => {
    expect(remindersNeedReplan(plan, new Date('2026-12-12T01:59:00Z'))).toBe(true);
    expect(remindersNeedReplan(plan, new Date('2026-12-12T02:00:00Z'))).toBe(false);
  });
});
