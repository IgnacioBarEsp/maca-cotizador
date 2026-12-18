import { act, createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import type { Permission } from '../../../shared/src/domain/accounts';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import type { CatalogDeps } from '../catalog/repository';
import type { SessionApi } from './useSession';
import type { Catalog117 } from '../quote/openEditor117';
import type { OrdersProps117 } from '../order/orderTypes117';
import { readAgenda117 } from '../order/agenda117';
import { fakeScreen } from '../ui/mountedDom';

type Props = Record<string, any>;
const photos = vi.hoisted(() => ({
  pick: async () => ({ cancelled: true }),
  stage: () => '',
  preview: async () => null,
  prepare: () => new Map<string, string>(),
  retain() {},
  clear() {},
}));
const ui = vi.hoisted(() => ({
  ctx: null as Props | null,
  quoteDesk: null as Props | null,
  orders: null as Props | null,
  dates: null as Props | null,
  purchases: null as Props | null,
  more: null as Props | null,
  frame: null as Props | null,
  reset() {
    this.quoteDesk = null;
    this.orders = null;
    this.dates = null;
    this.purchases = null;
    this.more = null;
    this.frame = null;
  },
}));

vi.mock('react-native', () => ({
  Platform: { OS: 'web' },
  Pressable: ({ children }: Props) => children ?? null,
  Text: () => null,
  View: ({ children }: Props) => children ?? null,
}));
vi.mock('expo-crypto', () => {
  let next = 0;
  return { randomUUID: () => `uuid-${++next}` };
});
vi.mock('./useCatalog117', () => ({ useCatalog117: () => ui.ctx }));
vi.mock('./useBouquetPhotos117', () => ({ useBouquetPhotos117: () => new Map() }));
vi.mock('../quote/privatePhotos117', () => ({ privatePhotos117: () => photos }));
vi.mock('../ui/kit', () => ({ Loading: () => null }));
vi.mock('../ui/QuoteDesk117', () => ({ QuoteDesk117: (props: Props) => { ui.quoteDesk = props; return null; } }));
vi.mock('../ui/WorkshopFrame117', () => ({ WorkshopFrame117: (props: Props) => { ui.frame = props; return props.children ?? null; } }));
vi.mock('../ui/Orders117', () => ({ Orders117: (props: Props) => { ui.orders = props; return null; } }));
vi.mock('../ui/Dates117', () => ({ Dates117: (props: Props) => { ui.dates = props; return null; } }));
vi.mock('../ui/Purchases117', () => ({ Purchases117: (props: Props) => { ui.purchases = props; return null; } }));
vi.mock('../ui/More117', () => ({ More117: (props: Props) => { ui.more = props; return null; } }));
vi.mock('../ui/Sales117', () => ({ Sales117: () => null }));
vi.mock('../ui/Clients117', () => ({ Clients117: () => null }));
vi.mock('../ui/Materials117', () => ({ Materials117: () => null }));
vi.mock('../ui/Bouquets117', () => ({ Bouquets117: () => null, SaveBouquet117: () => null }));

import { ConnectedQuote117 } from './ConnectedQuote117';

const screen = fakeScreen(() => {});
const redraw = () => screen.redraw();

async function makeWorld(permissions: Permission[]) {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const engine = new SyncEngine(
    store,
    new UnlinkedTransport(),
    { deviceId: 'device-1', deviceCode: 'D1' },
    newId,
  );
  await store.applyPullPage(
    [{
      entity: 'setting',
      id: SETTING_ID,
      revision: 1,
      lastOpId: null,
      updatedBy: null,
      seq: 1,
      deleted: false,
      fields: { ...SEED_SETTINGS },
    }],
    {},
  );
  const deps: CatalogDeps = {
    store,
    engine,
    author: 'uid-ficticio',
    now: () => '2026-12-18T12:00:00.000Z',
    newId,
  };
  const session = {
    dataScope: 'scope-1',
    store,
    engine,
    linkedCode: 'D1',
    author: 'uid-ficticio',
    images: null,
    accounts: null,
  };
  const ctx = {
    key: 'ctx-1',
    data: {
      workshop: 'taller-ficticio',
      sessionKey: 'scope-1',
      bouquets: [],
      supplies: new Map(),
      factors: [],
      season: false,
    },
  } as unknown as Catalog117;
  let changeCalls = 0;
  const api = {
    session,
    account: {
      uid: 'uid-ficticio',
      name: 'Prueba',
      role: 'colaboradora',
      permissions,
      pending: 0,
    },
    phase: 'lista',
    viewStale: false,
    catalog: { models: [], materials: [], rawDates547: undefined },
    quoteData: { clients: [], quotes: [] },
    orderData: { orders: [], payments: [], unreadable: 0 },
    conflicts: [],
    failed: [],
    people: [],
    deliveryQuestions: [],
    pending: 0,
    change: async (work: (deps: CatalogDeps) => Promise<unknown>, dataScope?: string) => {
      changeCalls += 1;
      if (dataScope !== undefined && dataScope !== session.dataScope) throw new Error('otra sesión');
      return await work(deps);
    },
    reread: async () => true,
    sync: async () => {},
  } as unknown as SessionApi;
  ui.ctx = ctx;
  ui.reset();
  await screen.mount(() => createElement(ConnectedQuote117, { api, workshop: 'taller-ficticio' }));
  return {
    api,
    ctx,
    deps,
    store,
    changes: () => changeCalls,
    setCtx: async (nextCtx: Catalog117) => {
      ui.ctx = nextCtx as unknown as Props;
      await redraw();
    },
  };
}

async function openAgenda() {
  await act(async () => {
    ui.quoteDesk!.onHandoff({ input: { kind: 'navigation', target: 'agenda' }, state: { page: 'home' } });
  });
  await redraw();
  return ui.orders!;
}

async function openMore() {
  await act(async () => {
    ui.quoteDesk!.onHandoff({ input: { kind: 'navigation', target: 'more' }, state: { page: 'home' } });
  });
  await redraw();
  return ui.frame!;
}

async function frameOpen(target: string) {
  await act(async () => { ui.frame!.onOpen(target); });
  await redraw();
}

beforeEach(() => {
  ui.reset();
});

describe('ConnectedQuote117: cableado de guardados y lecturas', () => {
  it('una sync a mitad de un guardado de pedidos no rompe el cableado', async () => {
    const world = await makeWorld(['pedidos']);
    const orders = await openAgenda();
    expect(orders.current()).toBe(true);

    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const saving = orders.mutate(async (_deps: CatalogDeps, live?: () => boolean) => {
      await gate;
      expect(live?.()).toBe(true);
      return 'guardado';
    });
    await world.setCtx({
      key: 'ctx-2',
      data: {
        workshop: 'taller-ficticio',
        sessionKey: 'scope-1',
        bouquets: [],
        supplies: new Map(),
        factors: [],
        season: false,
      },
    } as unknown as Catalog117);
    release();
    await expect(saving).resolves.toBe('guardado');
  });

  it('una colaboradora con solo Pedidos y pagos cobra, entrega, cancela, aparta y guarda clienta', async () => {
    const world = await makeWorld(['pedidos']);
    const quoteDesk = ui.quoteDesk!;

    // Cobrar, entregar y cancelar pasan por mutate de pedidos/pagos.
    const orders = await openAgenda();
    expect(orders.current()).toBe(true);
    await expect(orders.mutate(async (_deps: CatalogDeps, live?: () => boolean) => {
      expect(live?.()).toBe(true);
      return 'cobro';
    })).resolves.toBe('cobro');

    // Apartar usa el mismo permiso de pedidos y escribe la cliente sin permiso extra.
    const review = quoteDesk.reviewFactory('propuesta-1', {}, () => true, () => {});
    await expect(review.reserve('v1')).resolves.toBe('D1-0001');
    await expect(review.mutate!(async (_deps: CatalogDeps, live?: () => boolean) => {
      expect(live?.()).toBe(true);
      return 'apartado';
    })).resolves.toBe('apartado');

    const saved = await quoteDesk.people!.save(null, {
      name: 'Clienta Ficticia',
      phone: '',
      channel: 'whatsapp',
      notes: '',
    });
    expect(saved).toMatchObject({ status: 'saved' });
    expect(await world.store.getRecord('client', (saved as { id: string }).id)).not.toBeNull();
  });

  it('una colaboradora en solo lectura ve agenda, Fechas, Alertas y Compras', async () => {
    await makeWorld([]);
    const quoteDesk = ui.quoteDesk!;

    const orders = await openAgenda();
    expect(orders.current()).toBe(true);
    await expect(readAgenda117(orders as unknown as OrdersProps117)).resolves.toEqual([]);

    await openMore();
    expect(ui.more).not.toBeNull();

    await frameOpen('dates');
    expect(ui.dates!.canEdit).toBe(false);
    let calendar: unknown = null;
    await act(async () => { calendar = await ui.dates!.load(); });
    expect(calendar).not.toBeNull();

    await frameOpen('more');
    await frameOpen('alerts');
    expect(ui.dates!.alertsOnly).toBe(true);
    calendar = null;
    await act(async () => { calendar = await ui.dates!.load(); });
    expect(calendar).not.toBeNull();

    await frameOpen('more');
    await act(async () => { ui.more!.onOpen('supply'); });
    await redraw();
    expect(ui.purchases).not.toBeNull();
    let source: unknown = null;
    await act(async () => { source = await ui.purchases!.load(); });
    expect(source).not.toBeNull();
  });

  it('con la fase bloqueada o frase el guardado se rechaza antes de encolar', async () => {
    const world = await makeWorld(['pedidos']);
    const orders = await openAgenda();
    const work = vi.fn(async () => 'no');
    for (const phase of ['bloqueada', 'frase'] as const) {
      world.api.phase = phase;
      await redraw();
      await expect(orders.mutate(work)).resolves.toBeNull();
      expect(work).not.toHaveBeenCalled();
    }
    expect(world.changes()).toBe(0);
  });
});
