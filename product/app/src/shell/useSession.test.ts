// useSession mounted with React and the real sync engine over fake IndexedDB (#233). The phone platform modules are
// stand-ins; the server is fictitious and every record is fictitious data.
import { REFRESH_FAILED } from './session-action';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { Operation, PushRequest, RemoteRecord } from '../../../shared/src/protocol/types';
import type { Reminder, ReminderIdentity } from '../order/notifications';

const state = vi.hoisted(() => ({
  transport: null as unknown,
  store: null as unknown,
  credential: 'credencial-ficticia' as string | null,
  maxSecurity: null as boolean | null,
  appState: new Set<(next: string) => void>(),
  unlocks: 0,
  scheduled: [] as { id: string; orderIds: string[] }[],
  // Each reminder plan reads the phone's scheduled notices first; a test can count the plans and hold them there.
  plans: 0,
  planGate: null as Promise<void> | null,
  // The account service (#262): what signing in returns and what linking does. By default there is no network.
  signIn: async (_email: string, _password: string) => '',
  linkDevice: async (..._args: unknown[]): Promise<unknown> => { throw new Error('sin red'); },
  /** What the server answers every push and pull with, when a test sets it (D-054). */
  answer: null as null | { status: number; body: unknown },
  DeviceRevokedError: class DeviceRevokedError extends Error {},
  SinAccesoError: class SinAccesoError extends Error {},
  requestAccess: async (..._args: unknown[]): Promise<'pendiente' | 'activa'> => 'pendiente',
}));

vi.mock('react-native', () => ({
  Platform: { OS: 'android', select: (options: Record<string, unknown>) => options.android ?? options.default },
  AppState: { currentState: 'active', addEventListener: (_event: string, listener: (next: string) => void) => {
    state.appState.add(listener);
    return { remove() { state.appState.delete(listener); } };
  } },
}));
vi.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));
vi.mock('../platform/lock', () => ({ lockSupported: false, unlock: async () => { state.unlocks += 1; return 'desbloqueado'; } }));
vi.mock('../platform/store', () => ({
  usesPassphrase: false,
  passphraseExists: async () => true,
  verifyPassphrase: async () => {},
  forgetLocalData: async () => {},
  openPlatformStore: async () => ({ store: state.store, freshDatabase: false }),
  // P-30: an install that already existed keeps «Máxima seguridad» on until it is turned off.
  readMaxSecurity: async (fresh: boolean) => state.maxSecurity ?? !fresh,
  writeMaxSecurity: async (on: boolean) => { state.maxSecurity = on; },
}));
vi.mock('../platform/vault', () => ({
  readCredential: async () => state.credential,
  saveCredential: async () => {},
  clearCredential: async () => {},
}));
vi.mock('../platform/share', () => ({ cleanShareCache: async () => {} }));
vi.mock('../sync/http-transport', () => ({
  HttpTransport: class {
    constructor() {
      return state.transport as object;
    }
  },
  UnlinkedTransport: class {
    async push() { throw new Error('sin red'); }
    async pull() { throw new Error('sin red'); }
  },
}));
vi.mock('../sync/identity', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../sync/identity')>();
  return {
    ...actual,
    DeviceRevokedError: state.DeviceRevokedError,
    linkDevice: (...args: unknown[]) => state.linkDevice(...args),
    signInWithPassword: (_key: string, email: string, password: string) => state.signIn(email, password),
    // P-21: the account calls of a linked device; these tests run without them (offline keeps the last known account).
    AccountClient: class {
      me() { return Promise.reject(new Error('sin red')); }
      people() { return Promise.reject(new Error('sin red')); }
      change() { return Promise.reject(new Error('sin red')); }
    },
    REQUEST_SENT: 'solicitud enviada',
    REQUEST_WAITS: 'Tu cuenta todavía espera a que una administradora la apruebe.',
    SignUpError: class extends Error { code?: string; },
    SinAccesoError: state.SinAccesoError,
    requestAccess: (...args: unknown[]) => state.requestAccess(...args),
  };
});
vi.mock('../web/web-platform', () => ({
  acquireSingleTabLock: () => {}, isIos: () => false, isStandalone: () => false,
  registerServiceWorker: async () => 'no-soportado', requestPersistence: async () => null,
}));
const unchanging = <T,>(value: T) => ({ subscribe: () => () => {}, getSnapshot: () => value, load: async () => true, save: async () => {} });
vi.mock('../platform/preferences', () => ({ phonePreferences: unchanging({ reminders: true, sounds: false }) }));
vi.mock('../platform/specialDates', () => ({ phoneSpecialDates: unchanging({ enabled: false, dates: [] }) }));
vi.mock('../platform/notifications', () => ({
  specialDateNotificationPlatform: { supported: false },
  orderNotificationPlatform: {
    supported: true,
    permission: async () => true,
    scheduled: async (): Promise<ReminderIdentity[]> => {
      state.plans += 1;
      if (state.planGate) await state.planGate;
      return state.scheduled.map((item) => ({ ...item }));
    },
    clear: async (ids: string[]) => {
      state.scheduled = state.scheduled.filter((item) => !ids.includes(item.id));
    },
    clearDelivered: async () => {},
    schedule: async (reminder: Reminder) => {
      state.scheduled.push({ id: reminder.id, orderIds: [...reminder.content.data.orderIds] });
    },
  },
}));

// 18:00 on 11 Dec 2026 in the shop (UTC-6).
const EVENING = new Date('2026-12-12T00:00:00.000Z');

function remoteOrder(id: string, deliveryDate: string, seq: number): RemoteRecord {
  return {
    entity: 'order', id, revision: 1, lastOpId: null, updatedBy: 'D9', seq, deleted: false,
    fields: {
      folio: `D9-000${seq}`, origin: 'plataforma', description: 'Ramo ficticio',
      lines: '[{"type":"ajuste","label":"Envoltura ficticia","amountCents":1500,"applyFactor":false}]',
      itemsCents: 1500, shippingCents: 0, totalCents: 1500, state: 'confirmado', stateHistory: '[]',
      modality: 'recoleccion', deliveryDate, createdBy: 'ficticia', createdAt: '2026-12-10T04:00:00Z',
    },
  };
}

// React's act queue is global: never start a second act while one is still pending, even across roots.
let pendingAct: Promise<void> | null = null;

async function mount(
  prepare?: (store: import('../../../shared/src/protocol/store').RecordStore) => Promise<void>,
  options: {
    factory?: IDBFactory;
    beforeRequest?: Promise<void>;
    push?: (request: PushRequest) => { status: number; body: unknown };
  } = {},
) {
  const { IndexedDbRecordStore } = await import('../storage/indexeddb-store');
  const { META } = await import('../../../shared/src/protocol/engine');
  const { ORDERS_CAPABILITY } = await import('../../../shared/src/protocol/types');
  const store = await IndexedDbRecordStore.open('sesion-ficticia', options.factory ?? new IDBFactory());
  await store.setMeta({ deviceId: 'dev-ficticio', deviceCode: 'D3', [META.ordersCapability]: ORDERS_CAPABILITY });
  if (prepare) await prepare(store);
  const listRecords = vi.spyOn(store, 'listRecords');
  // Only the hook's read of the session data asks for this key, so a test can make that read fail or wait.
  const reads = { onRead: null as null | (() => Promise<void>), count: 0 };
  const getMeta = store.getMeta.bind(store);
  vi.spyOn(store, 'getMeta').mockImplementation(async (key: string) => {
    if (key === 'storeSalesOpen') {
      reads.count += 1;
      const onRead = reads.onRead;
      reads.onRead = null;
      if (onRead) await onRead();
    }
    return getMeta(key);
  });
  state.store = store;
  state.maxSecurity = null;
  const server = { records: [] as RemoteRecord[], cursor: 0, pulls: 0 };
  state.transport = {
    async push(request: PushRequest) {
      if (options.beforeRequest) await options.beforeRequest;
      if (options.push) return options.push(request);
      if (state.answer) return state.answer;
      return { status: 200, body: { epoch: '', results: [] } };
    },
    async pull() {
      if (options.beforeRequest) await options.beforeRequest;
      server.pulls += 1;
      if (state.answer) return state.answer;
      const records = server.records.splice(0);
      return { status: 200, body: { epoch: '', records, nextCursor: server.cursor, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY] } };
    },
    async putImage() {
      return 'ok';
    },
  };

  const { useSession } = await import('./useSession');
  const React = await import('react');
  const act = ((callback: () => unknown) => {
    const call = () => Promise.resolve(React.act(callback as () => void));
    const start = pendingAct ? pendingAct.then(call) : call();
    const done = start.then(() => undefined, () => undefined);
    pendingAct = done;
    void done.then(() => { if (pendingAct === done) pendingAct = null; });
    return start;
  }) as typeof React.act;
  const clientModule: string = 'react-dom/client';
  const { createRoot } = (await import(clientModule)) as { createRoot(target: unknown): { render(node: ReactNode): void; unmount(): void } };
  const probe = { renders: 0, api: null as ReturnType<typeof useSession> | null };
  function Probe() {
    probe.renders += 1;
    probe.api = useSession();
    return null;
  }
  const root = createRoot(fakeNode(1, 'DIV'));
  await act(async () => root.render(React.createElement(Probe)));
  const idle = () => new Promise((resolve) => setTimeout(resolve, 2));
  const until = async (done: () => boolean) => {
    for (let round = 0; round < 400 && !done(); round += 1) await act(idle);
    expect(done()).toBe(true);
    for (let round = 0; round < 10; round += 1) await act(idle);
  };
  const poll = async () => {
    const pulls = server.pulls;
    await act(async () => {
      vi.advanceTimersByTime(12_000);
    });
    await until(() => server.pulls > pulls);
  };
  // Lets a reminder plan started by the last action finish before the page goes away, so it never writes after it.
  const settle = async () => {
    for (let round = 0; round < 50; round += 1) await act(idle);
  };
  return { probe, server, listRecords, reads, act, until, poll, settle, unmount: () => act(async () => root.unmount()) };
}

// The smallest DOM react-dom needs to mount a component that draws nothing.
const fakeDocument: Record<string, unknown> = { nodeType: 9, addEventListener() {}, removeEventListener() {} };
function fakeNode(nodeType: number, nodeName = ''): Record<string, unknown> {
  const node: Record<string, unknown> = {
    nodeType, nodeName, tagName: nodeName, style: {}, childNodes: [], ownerDocument: fakeDocument, parentNode: null,
    appendChild: (child: unknown) => child, insertBefore: (child: unknown) => child, removeChild: (child: unknown) => child,
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, removeAttribute() {},
  };
  return node;
}
fakeDocument.createElement = (tag: string) => fakeNode(1, tag.toUpperCase());
fakeDocument.createElementNS = (_ns: string, tag: string) => fakeNode(1, tag.toUpperCase());
fakeDocument.createTextNode = () => fakeNode(3);
fakeDocument.createComment = () => fakeNode(8);

beforeEach(() => {
  vi.stubEnv('EXPO_PUBLIC_API_URL', 'https://maca.example');
  vi.stubGlobal('__DEV__', true);
  state.answer = null;
  state.credential = 'credencial-ficticia';
  state.signIn = async () => '';
  state.linkDevice = async () => { throw new Error('sin red'); };
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'], now: EVENING });
  state.scheduled = [];
  state.plans = 0;
  state.planGate = null;
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, document: fakeDocument, window: { document: fakeDocument, HTMLIFrameElement: function FakeIframe() {} } });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.resetModules();
  for (const key of ['document', 'window', 'IS_REACT_ACT_ENVIRONMENT']) delete (globalThis as Record<string, unknown>)[key];
});
it('clears the mounted session when the post-logout snapshot read fails', async () => {
  vi.stubEnv('EXPO_PUBLIC_WORKSHOP_ID', 'test-117');
  vi.stubEnv('EXPO_PUBLIC_ENTRY_WORKSHOP', 'test-117');
  vi.stubEnv('EXPO_PUBLIC_API_URL', 'https://app.example.test');
  const { probe, reads, act, until, settle, unmount } = await mount();
  try {
    await until(() => probe.api?.phase === 'lista');
    await settle();
    const store = probe.api?.session?.store;
    expect(store).toBeDefined();
    if (!store) throw new Error('expected linked session store');

    const originalRestoreGuest = store.restoreGuest?.bind(store);
    let injectedFailures = 0;
    if (originalRestoreGuest) {
      store.restoreGuest = async (...args) => {
        const result = await originalRestoreGuest(...args);
        reads.onRead = async () => {
          injectedFailures += 1;
          throw new Error('test read');
        };
        return result;
      };
    }

    await act(async () => {
      await probe.api!.signOut();
    });

    expect(injectedFailures).toBe(1);
    expect(probe.api?.session).toBeNull();
    expect(probe.api?.phase).toBe('cargando');

    await settle();

    expect(await store.listRecords()).toEqual([]);
    expect(probe.api?.session).toBeNull();
    expect(probe.api?.catalog).toBeNull();
  } finally {
    await unmount();
  }
});

it('Minor 3: cerrar sesión borra las intenciones de pago diferido guardadas', async () => {
  const key = 'maca-deferred-payment-v1:u1\u0002taller';
  const fakeStorage = () => {
    const values = new Map<string, string>([
      [key, JSON.stringify([{ paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'void', at: '2026-12-18T18:00:00Z' }])],
      ['otra-llave', 'se queda'],
    ]);
    return {
      get length() { return values.size; },
      key: (index: number) => [...values.keys()][index] ?? null,
      getItem: (name: string) => values.get(name) ?? null,
      setItem: (name: string, value: string) => { values.set(name, String(value)); },
      removeItem: (name: string) => { values.delete(name); },
      clear: () => { values.clear(); },
      remaining: (name: string) => values.get(name) ?? null,
    };
  };
  const globals = globalThis as Record<string, unknown>;
  const previous = globals.localStorage;
  const storage = fakeStorage();
  globals.localStorage = storage;
  const { probe, act, until, settle, unmount } = await mount();
  try {
    await until(() => probe.api?.phase === 'lista');
    await settle();
    await act(async () => { await probe.api!.signOut(); });
    expect(storage.remaining(key)).toBeNull();
    expect(storage.remaining('otra-llave')).toBe('se queda');
  } finally {
    if (previous === undefined) delete globals.localStorage;
    else globals.localStorage = previous;
    await unmount();
  }
});
describe('native API configuration', () => {
  it.each([
    [undefined, true],
    ['http://maca.example', true],
    ['http://localhost.maca.example', true],
    ['http://localhost@host.example', true],
    ['http://127.0.0.1:8787', false],
    ['https://', true],
  ])('keeps credentials offline for %s (development: %s)', async (url, development) => {
    vi.stubEnv('EXPO_PUBLIC_API_URL', url);
    vi.stubGlobal('__DEV__', development);
    const signIn = vi.fn(async () => 'token-ficticio');
    state.signIn = signIn;
    const { probe, server, act, until, unmount } = await mount();
    try {
      await until(() => probe.api?.phase === 'lista');
      expect(probe.api?.session?.linkedCode).toBe('D3');
      expect(probe.api?.session?.accounts).toBeNull();
      expect(probe.api?.session?.images).toBeNull();
      await act(async () => {
        expect(await probe.api?.link('maca@example.com', 'clave-ficticia')).toBe(false);
      });
      expect(signIn).not.toHaveBeenCalled();
      expect(server.pulls).toBe(0);
    } finally {
      await unmount();
    }
  });

  it.each(['https://maca.example', 'http://localhost:8787', 'http://127.0.0.1:8787'])(
    'uses the API at %s in development',
    async (url) => {
      vi.stubEnv('EXPO_PUBLIC_API_URL', url);
      const { probe, until, unmount } = await mount();
      try {
        await until(() => probe.api?.phase === 'lista');
        expect(probe.api?.session?.accounts).not.toBeNull();
      } finally {
        await unmount();
      }
    },
  );
});

function gate() {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { held, release };
}

describe('useSession montado con el motor de sincronización real (#233)', () => {
  it('P-30: un teléfono que ya tenía MACA conserva «Máxima seguridad» y apagarla no toca los datos', async () => {
    const { probe, server, until, unmount } = await mount();
    server.records.push(remoteOrder('pedido-ficticio-9', '2026-12-12', 1));
    server.cursor = 1;
    await until(() => probe.api?.phase === 'lista' && probe.api.orderData?.orders.length === 1);
    expect(probe.api!.maxSecurity).toBe(true);
    await probe.api!.setMaxSecurity(false);
    await until(() => probe.api?.maxSecurity === false);
    expect(state.maxSecurity).toBe(false);
    expect(probe.api!.phase).toBe('lista');
    expect(probe.api!.orderData?.orders.map((order) => order.id)).toEqual(['pedido-ficticio-9']);
    await unmount();
  });

  it('P-30: el bloqueo de 5 minutos fuera de la app solo existe con «Máxima seguridad»', async () => {
    const { probe, until, act, unmount } = await mount();
    await until(() => probe.api?.phase === 'lista' && probe.api.maxSecurity);
    const awayFor = async (ms: number) => {
      await act(async () => { for (const listener of [...state.appState]) listener('background'); });
      vi.setSystemTime(new Date(Date.now() + ms));
      await act(async () => { for (const listener of [...state.appState]) listener('active'); });
    };
    const on = state.unlocks;
    await awayFor(6 * 60_000);
    await until(() => state.unlocks === on + 1 && probe.api?.phase === 'lista');

    await act(async () => { await probe.api!.setMaxSecurity(false); });
    await until(() => probe.api?.maxSecurity === false);
    const off = state.unlocks;
    await awayFor(6 * 60_000);
    expect(state.unlocks).toBe(off);
    expect(probe.api!.phase).toBe('lista');
    await unmount();
  });

  it('un sondeo de 12 s sin novedades no relee ni redibuja, pero la hora de la última sincronización avanza', async () => {
    const { probe, server, listRecords, until, poll, unmount } = await mount();
    server.records.push(remoteOrder('pedido-ficticio-1', '2026-12-12', 1));
    server.cursor = 1;
    await until(() => probe.api?.phase === 'lista' && probe.api.report?.state === 'synced' && probe.api.orderData?.orders.length === 1);
    const lastPull = probe.api!.lastPull;
    const firstTime = lastPull.get();
    expect(firstTime).not.toBeNull();
    const renders = probe.renders;
    const reads = listRecords.mock.calls.length;

    vi.setSystemTime(new Date(EVENING.getTime() + 12_000));
    await poll();
    expect(probe.renders).toBe(renders);
    expect(listRecords.mock.calls.length).toBe(reads);
    expect(Date.parse(lastPull.get()!)).toBeGreaterThan(Date.parse(firstTime!));

    // A download redraws, with the new order on screen.
    server.records.push(remoteOrder('pedido-ficticio-2', '2026-12-12', 2));
    server.cursor = 2;
    await poll();
    expect(probe.renders).toBeGreaterThan(renders);
    expect(probe.api!.orderData?.orders.map((order) => order.id).sort()).toEqual(['pedido-ficticio-1', 'pedido-ficticio-2']);
    await unmount();
  });

  it('al cambiar el día de la tienda se replanean los recordatorios aunque no haya nada que sincronizar', async () => {
    const { probe, server, until, poll, unmount } = await mount();
    // Delivered the day after tomorrow: outside the plan (today and tomorrow) until midnight.
    server.records.push(remoteOrder('pedido-pasado-manana', '2026-12-13', 1));
    server.cursor = 1;
    await until(() => probe.api?.report?.state === 'synced' && probe.api.reminderStatus === 'ready');
    expect(state.scheduled).toEqual([]);

    await poll();
    expect(state.scheduled).toEqual([]);

    // 00:05 on 12 Dec in the shop: the 13th is now tomorrow.
    vi.setSystemTime(new Date('2026-12-12T06:05:00.000Z'));
    await poll();
    await until(() => state.scheduled.length === 1);
    expect(state.scheduled[0]!.orderIds).toEqual(['pedido-pasado-manana']);
    await unmount();
  });

  it('una lectura que falla se repite en el siguiente sondeo, aunque no traiga novedades', async () => {
    const { probe, server, reads, act, until, poll, unmount } = await mount();
    server.records.push(remoteOrder('pedido-ficticio-1', '2026-12-12', 1));
    server.cursor = 1;
    await until(() => probe.api?.report?.state === 'synced' && probe.api.orderData?.orders.length === 1);

    // The order arrives, but reading it for the screens fails once.
    reads.onRead = async () => {
      throw new Error('lectura ficticia fallida');
    };
    server.records.push(remoteOrder('pedido-ficticio-2', '2026-12-12', 2));
    server.cursor = 2;
    await poll();
    expect(probe.api!.orderData?.orders.length).toBe(1);
    expect(probe.api!.message).toBe(REFRESH_FAILED);
    // Astra R2 (A): the view stays marked as not read again even when the notice goes (another screen clears it).
    expect(probe.api!.viewStale).toBe(true);
    await act(async () => probe.api!.setMessage(''));
    expect(probe.api!.viewStale).toBe(true);

    // The next poll brings nothing new, and still reads again and shows the order.
    await poll();
    expect(probe.api!.orderData?.orders.map((order) => order.id).sort()).toEqual(['pedido-ficticio-1', 'pedido-ficticio-2']);
    expect(probe.api!.message).toBe('');
    expect(probe.api!.viewStale).toBe(false);
    await unmount();
  });

  it('«Volver a leer el pedido» (R3, T): si la lectura falla sigue pendiente con su aviso; si funciona, lo quita', async () => {
    const { probe, server, reads, act, until, poll, unmount } = await mount();
    server.records.push(remoteOrder('pedido-ficticio-1', '2026-12-12', 1));
    server.cursor = 1;
    await until(() => probe.api?.report?.state === 'synced' && probe.api.orderData?.orders.length === 1);
    reads.onRead = async () => { throw new Error('lectura ficticia fallida'); };
    server.records.push(remoteOrder('pedido-ficticio-2', '2026-12-12', 2));
    server.cursor = 2;
    await poll();
    expect(probe.api!.viewStale).toBe(true);
    await act(async () => probe.api!.setMessage(''));

    // Falla otra vez: sigue pendiente y vuelve el aviso.
    reads.onRead = async () => { throw new Error('lectura ficticia fallida'); };
    let ok: boolean | undefined;
    await act(async () => { ok = await probe.api!.reread(); });
    expect(ok).toBe(false);
    expect(probe.api!.viewStale).toBe(true);
    expect(probe.api!.message).toBe(REFRESH_FAILED);
    expect(probe.api!.orderData?.orders.length).toBe(1);

    // Funciona: la vista se lee, el estado se apaga y el aviso se va.
    await act(async () => { ok = await probe.api!.reread(); });
    expect(ok).toBe(true);
    expect(probe.api!.viewStale).toBe(false);
    expect(probe.api!.message).toBe('');
    expect(probe.api!.orderData?.orders.length).toBe(2);
    await unmount();
  });

  it('un rechazo con texto para la florista sale de change() con su mensaje, no como null', async () => {
    const { DeliveryRefusedError } = await import('../../../shared/src/protocol/delivery-sync');
    const { probe, act, until, unmount } = await mount();
    try {
      await until(() => probe.api?.phase === 'lista');
      let caught: unknown;
      await act(async () => {
        try {
          await probe.api!.change(async () => {
            throw new DeliveryRefusedError('Tienes 30 fechas propias; quita una para recuperar esta.');
          });
        } catch (error) {
          caught = error;
        }
      });
      expect(caught).toBeInstanceOf(DeliveryRefusedError);
      expect((caught as Error).message).toBe('Tienes 30 fechas propias; quita una para recuperar esta.');
    } finally {
      await unmount();
    }
  });

  it('una lectura anterior que termina tarde no borra de la vista un pedido recién llegado', async () => {
    const { probe, server, reads, act, until, poll, unmount } = await mount();
    server.records.push(remoteOrder('pedido-ficticio-1', '2026-12-12', 1));
    server.cursor = 1;
    await until(() => probe.api?.report?.state === 'synced' && probe.api.orderData?.orders.length === 1);

    // A save starts a read that is held after it has the records (one order).
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const started = reads.count;
    reads.onRead = () => held;
    let saved: Promise<unknown> = Promise.resolve();
    await act(async () => {
      saved = probe.api!.change(async () => {});
    });
    await until(() => reads.count > started);

    // Meanwhile a poll brings a second order and shows it.
    server.records.push(remoteOrder('pedido-ficticio-2', '2026-12-12', 2));
    server.cursor = 2;
    await poll();
    await until(() => probe.api!.orderData?.orders.length === 2);

    // The older read ends last and must not take the new order off the screen.
    release();
    await act(async () => {
      await saved;
    });
    await until(() => true);
    expect(probe.api!.orderData?.orders.map((order) => order.id).sort()).toEqual(['pedido-ficticio-1', 'pedido-ficticio-2']);
    await unmount();
  });

  it('una lectura anterior que falla tarde no muestra el aviso de que no se pudo actualizar', async () => {
    const { probe, server, reads, act, until, poll, unmount } = await mount();
    server.records.push(remoteOrder('pedido-ficticio-1', '2026-12-12', 1));
    server.cursor = 1;
    await until(() => probe.api?.report?.state === 'synced' && probe.api.orderData?.orders.length === 1);

    const { held, release } = gate();
    const started = reads.count;
    reads.onRead = async () => {
      await held;
      throw new Error('lectura ficticia fallida');
    };
    let saved: Promise<unknown> = Promise.resolve();
    await act(async () => {
      saved = probe.api!.change(async () => {});
    });
    await until(() => reads.count > started);
    server.records.push(remoteOrder('pedido-ficticio-2', '2026-12-12', 2));
    server.cursor = 2;
    await poll();
    await until(() => probe.api!.orderData?.orders.length === 2);

    // The newer read already shows the data; the older one failing changes nothing on screen.
    release();
    await act(async () => {
      await saved;
    });
    await until(() => true);
    expect(probe.api!.message).toBe('');
    expect(probe.api!.orderData?.orders.length).toBe(2);
    await unmount();
  });

  it('con un plan de recordatorios en curso, los siguientes esperan como un solo plan', async () => {
    const { probe, server, act, until, unmount } = await mount();
    server.records.push(remoteOrder('pedido-ficticio-1', '2026-12-12', 1));
    server.cursor = 1;
    await until(() => probe.api?.report?.state === 'synced' && probe.api.reminderStatus === 'ready');
    const before = state.plans;

    // The first plan is held at the phone; three more saves ask for a plan while it runs.
    const { held, release } = gate();
    state.planGate = held;
    await act(async () => {
      await probe.api!.change(async () => {});
    });
    await until(() => state.plans === before + 1);
    for (let save = 0; save < 3; save += 1) {
      await act(async () => {
        await probe.api!.change(async () => {});
      });
      await until(() => true);
    }
    expect(state.plans).toBe(before + 1);

    state.planGate = null;
    release();
    await until(() => state.plans === before + 2);
    await until(() => true);
    expect(state.plans).toBe(before + 2);
    await unmount();
  });

  it('al desmontar, el envío programado tras guardar no se queda vivo', async () => {
    const { probe, server, act, until, unmount } = await mount();
    server.records.push(remoteOrder('pedido-ficticio-1', '2026-12-12', 1));
    server.cursor = 1;
    await until(() => probe.api?.report?.state === 'synced');
    const pulls = server.pulls;

    // A save schedules a push 400 ms later; the screen closes first.
    await act(async () => {
      await probe.api!.change(async () => {});
    });
    await unmount();
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(server.pulls).toBe(pulls);
  });

  it('m1: si el dataScope cambia después de encolar, el guardado no se informa como fallo', async () => {
    const { probe, act, until, unmount } = await mount();
    await until(() => probe.api?.phase === 'lista' && probe.api.session !== null);
    const scope = probe.api!.session!.dataScope;
    let result: unknown;
    await act(async () => {
      result = await probe.api!.change(async () => {
        await probe.api!.forgetPassphrase();
        return 'guardado';
      }, scope);
    });
    expect(result).toBe('guardado');
    expect(probe.api!.message).not.toMatch(/no se pudo guardar/i);
    await unmount();
  });

  it('si el reloj vuelve atrás el mismo día, se replanea el aviso que ya había pasado', async () => {
    // 10:00 on 11 Dec in the shop: the notice of an order due today at the default shift (08:30) has passed.
    vi.setSystemTime(new Date('2026-12-11T16:00:00.000Z'));
    const { probe, server, until, poll, unmount } = await mount();
    server.records.push(remoteOrder('pedido-de-hoy', '2026-12-11', 1));
    server.cursor = 1;
    await until(() => probe.api?.report?.state === 'synced' && probe.api.reminderStatus === 'ready');
    expect(state.scheduled).toEqual([]);

    // The phone's clock is corrected back to 08:00 the same day: the 08:30 notice is due again.
    vi.setSystemTime(new Date('2026-12-11T14:00:00.000Z'));
    await poll();
    await until(() => state.scheduled.length === 1);
    expect(state.scheduled[0]!.orderIds).toEqual(['pedido-de-hoy']);
    await unmount();
  });
});

// A token as the account service returns it: only its claims are read on the phone. Fictitious accounts (D-031).
const token = (uid: string, email: string) => `cabecera.${btoa(JSON.stringify({ sub: uid, email }))}.firma`;
const ANA_DEVICE = '11111111-2222-4333-8444-555555555555';
const BETY_DEVICE = '66666666-7777-4888-9999-000000000000';

/**
 * Ana's phone was linked before #262, so it never saved her e-mail. Bety signed in with «Dejar pendiente y entrar»: Ana's
 * unsent client waits aside with no e-mail, and Bety is inside with nothing of her own unsent (revisión nube 262b, M1).
 */
async function parkedWithoutEmail(store: import('../../../shared/src/protocol/store').RecordStore) {
  await parkedAnas(store);
}

/** The same, with what this version saves: Ana's e-mail, and a record a server restore took from her account (D-056). */
async function parkedWithEmail(store: import('../../../shared/src/protocol/store').RecordStore) {
  const { META } = await import('../../../shared/src/protocol/engine');
  const { EMAIL_META } = await import('./accountLink');
  await parkedAnas(store, {
    [EMAIL_META]: 'ana.ficticia@ejemplo.com',
    [META.recovered]: JSON.stringify([{ entity: 'client', id: 'clienta-perdida', deleted: false, fields: { name: 'Clienta perdida ficticia', phone: '5550000001' } }]),
  });
}

async function parkedAnas(store: import('../../../shared/src/protocol/store').RecordStore, saved: Record<string, string> = {}) {
  const { META, SyncEngine } = await import('../../../shared/src/protocol/engine');
  const { switchAccount, UID_META } = await import('./accountLink');
  await store.setMeta({ deviceId: ANA_DEVICE, deviceCode: 'D7', [UID_META]: 'uid-ana', [META.epoch]: 'e1', installId: 'instalacion-ficticia', ...saved });
  const local = { push: async () => { throw new Error('sin red'); }, pull: async () => { throw new Error('sin red'); } };
  const engine = new SyncEngine(store, local as never, { deviceId: ANA_DEVICE, deviceCode: 'D7' }, () => 'op-clienta-ficticia');
  await engine.create('client', 'clienta-ficticia', { name: 'Clienta Ficticia' });
  await switchAccount(store, {
    park: true, enteringUid: 'uid-bety', restore: false, credential: 'credencial-bety',
    deviceMeta: { installId: 'instalacion-ficticia', deviceId: BETY_DEVICE, deviceCode: 'E2', [UID_META]: 'uid-bety', [META.epoch]: 'e1' },
  }, { clearCredential: async () => undefined, saveCredential: async () => undefined, newId: () => 'cambio-ficticio', now: () => '2026-12-11T12:00:00.000Z' });
}

describe('#262 lo apartado de un teléfono vinculado antes de esta versión, sin correo guardado (revisión nube, M1)', () => {
  beforeEach(() => {
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY = 'clave-de-api-ficticia';
  });
  afterEach(() => {
    delete process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  });

  it('la fila pide el correo, y con el correo y la contraseña de su dueña se borra aunque otra cuenta esté dentro', async () => {
    const { probe, act, until, settle, unmount } = await mount(parkedWithoutEmail);
    await until(() => probe.api?.phase === 'lista' && probe.api.parked.length === 1);
    expect(probe.api!.parked[0]).toMatchObject({ uid: 'uid-ana', account: null, needsEmail: true });
    const signIns: string[] = [];
    state.signIn = async (email) => {
      signIns.push(email);
      return token('uid-ana', email);
    };
    let erased = false;
    await act(async () => {
      erased = await probe.api!.discardParked('uid-ana', 'clave-ficticia', '  ana.ficticia@ejemplo.com ');
    });
    expect(erased).toBe(true);
    expect(signIns).toEqual(['ana.ficticia@ejemplo.com']);
    await until(() => probe.api!.parked.length === 0);
    await settle();
    await unmount();
  });

  it('con el correo de otra cuenta no se borra nada, y lo dice', async () => {
    const { probe, act, until, settle, unmount } = await mount(parkedWithoutEmail);
    await until(() => probe.api?.phase === 'lista' && probe.api.parked.length === 1);
    state.signIn = async (email) => token('uid-carla', email);
    let erased = true;
    await act(async () => {
      erased = await probe.api!.discardParked('uid-ana', 'clave-ficticia', 'carla.ficticia@ejemplo.com');
    });
    expect(erased).toBe(false);
    expect(probe.api!.message).toBe('Ese correo es de otra cuenta. No se borró nada.');
    expect(probe.api!.parked).toHaveLength(1);
    await settle();
    await unmount();
  });

  it('«Entrar con esa cuenta» con el correo escrito entra como el dispositivo apartado, y con otra cuenta no vincula nada', async () => {
    const { probe, act, until, settle, unmount } = await mount(parkedWithoutEmail);
    await until(() => probe.api?.phase === 'lista' && probe.api.parked.length === 1);
    const links: unknown[][] = [];
    state.linkDevice = async (...args) => {
      links.push(args);
      throw new Error('sin red');
    };

    state.signIn = async (email) => token('uid-carla', email);
    let entered = true;
    await act(async () => {
      entered = await probe.api!.signInParked('uid-ana', 'clave-ficticia', { email: 'carla.ficticia@ejemplo.com' });
    });
    expect(entered).toBe(false);
    expect(links).toEqual([]);
    expect(probe.api!.message).toBe('Ese correo es de otra cuenta. No se cambió nada.');

    state.signIn = async (email) => token('uid-ana', email);
    await act(async () => {
      await probe.api!.signInParked('uid-ana', 'clave-ficticia', { email: 'ana.ficticia@ejemplo.com' });
    });
    // Its own device again, so the server takes what waits as Ana's. Without network nothing changes on the phone.
    expect(links).toHaveLength(1);
    expect(links[0]![2]).toMatchObject({ relinkDeviceId: ANA_DEVICE, installId: 'instalacion-ficticia' });
    expect(probe.api!.parked).toHaveLength(1);
    await settle();
    await unmount();
  });
});
it('limpia la sesión enlazada si la revocación coincide con un fallo de lectura del aside', async () => {
  let count = 0;
  state.answer = { status: 401, body: { error: 'device_revoked', revoked: 'account' } };
  const { probe, until, settle, unmount } = await mount(async store => {
    await parkedWithEmail(store);
    const originalWipe = store.wipe.bind(store);
    store.wipe = async (...args) => {
      const result = await originalWipe(...args);
      store.getAside = async () => {
        count += 1;
        throw new Error('simulated read');
      };
      return result;
    };
  });
  try {
    await until(() => count > 0);
    await settle();
    expect(probe.api?.session).toBeNull();
    expect(probe.api?.catalog).toBeNull();
    expect(probe.api?.phase).toBe('cargando');
  } finally {
    await unmount();
  }
});
describe('#262 decisiones delegadas D-054, D-056 y Q1 de la rerevisión, con la sesión montada', () => {
  beforeEach(() => {
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY = 'clave-de-api-ficticia';
  });
  afterEach(() => {
    delete process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  });

  it('D-056: con Bety dentro no se ve nada de lo que la restauración le quitó a Ana; su fila solo dice cuánto', async () => {
    const { probe, until, settle, unmount } = await mount(parkedWithEmail);
    await until(() => probe.api?.phase === 'lista' && probe.api.parked.length === 1);
    expect(probe.api!.recovered).toEqual([]);
    expect(probe.api!.parked[0]!.unsent).toBe('1 clienta y 1 cosa perdida al restaurar');
    await settle();
    await unmount();
  });

  it('D-054: si la cuenta de Bety sale del allowlist se borra lo suyo, y lo apartado de Ana se conserva', async () => {
    state.answer = { status: 401, body: { error: 'device_revoked', revoked: 'account' } };
    const { probe, until, settle, unmount } = await mount(parkedWithEmail);
    await until(() => probe.api?.phase === 'lista' && probe.api.report?.state === 'revoked');
    await until(() => probe.api!.session?.linkedCode === null);
    const { ACCOUNT_REMOVED, ACCOUNT_REMOVED_ASIDE } = await import('./useSession');
    expect(probe.api!.message).toBe(`${ACCOUNT_REMOVED}${ACCOUNT_REMOVED_ASIDE}`);
    expect(probe.api!.sinAcceso).toBe(true);
    expect(probe.api!.parked.map((entry) => entry.uid)).toEqual(['uid-ana']);
    await settle();
    await unmount();
  });

  it('#557 m4: si la cuenta de Bety se borró desde otro teléfono, no se pide devolver el acceso', async () => {
    state.answer = { status: 401, body: { error: 'device_revoked', revoked: 'account', reason: 'deleted' } };
    const { probe, until, settle, unmount } = await mount(parkedWithEmail);
    await until(() => probe.api?.phase === 'lista' && probe.api.report?.state === 'revoked');
    await until(() => probe.api!.session?.linkedCode === null);
    const { ACCOUNT_DELETED_ELSEWHERE, ACCOUNT_REMOVED_ASIDE } = await import('./useSession');
    expect(ACCOUNT_DELETED_ELSEWHERE).toBe('Tu cuenta se borró. Puedes crear una nueva o seguir sin cuenta.');
    const { accountDeletedMessage117 } = await import('./useSession');
    expect(accountDeletedMessage117({ allowGuest: false })).toBe('Tu cuenta se borró. Puedes crear una nueva.');
    expect(accountDeletedMessage117({ allowGuest: true })).toBe(ACCOUNT_DELETED_ELSEWHERE);
    expect(accountDeletedMessage117(null)).toBe(ACCOUNT_DELETED_ELSEWHERE);
    expect(probe.api!.message).toBe(`${ACCOUNT_DELETED_ELSEWHERE}${ACCOUNT_REMOVED_ASIDE}`);
    expect(probe.api!.message).not.toMatch(/devuelva|devuelvan/);
    expect(probe.api!.sinAcceso).toBe(false);
    expect(probe.api!.parked.map((entry) => entry.uid)).toEqual(['uid-ana']);
    await settle();
    await unmount();
  });

  it('entrar con una cuenta sin_acceso deja el estado para SinAcceso117 y «Cerrar sesión» cierra sesión de verdad', async () => {
    const { probe, act, until, settle, unmount } = await mount();
    await until(() => probe.api?.phase === 'lista' && probe.api.session !== null);
    state.signIn = async () => token('uid-ana', 'ana.ficticia@ejemplo.test');
    state.linkDevice = async () => { throw new state.SinAccesoError(); };
    let entered = true;
    await act(async () => {
      entered = await probe.api!.link('ana.ficticia@ejemplo.test', 'clave-ficticia');
    });
    await until(() => probe.api?.sinAcceso === true);
    expect(entered).toBe(false);
    expect(probe.api!.sinAcceso).toBe(true);
    let signedOut = false;
    await act(async () => {
      signedOut = await probe.api!.signOut();
    });
    await settle();
    expect(signedOut).toBe(true);
    expect(probe.api!.sinAcceso).toBe(false);
    expect(probe.api!.accountNote).toContain('Cerraste sesión');
    await unmount();
  });

  it('D-053 sigue: si se revoca el teléfono se borra todo, lo apartado incluido', async () => {
    state.answer = { status: 401, body: { error: 'device_revoked' } };
    const { probe, until, settle, unmount } = await mount(parkedWithEmail);
    await until(() => probe.api?.phase === 'lista' && probe.api.report?.state === 'revoked');
    await until(() => probe.api!.session?.linkedCode === null);
    expect(probe.api!.message).toBe('Este teléfono se desconectó de tu cuenta y se borró lo guardado en él.');
    expect(probe.api!.parked).toEqual([]);
    await settle();
    await unmount();
  });

  it('D-054: si el dispositivo apartado de Ana fue revocado, se borra lo apartado, entra con un dispositivo nuevo y se le dice', async () => {
    const { probe, act, until, settle, unmount } = await mount(parkedWithEmail);
    await until(() => probe.api?.phase === 'lista' && probe.api.parked.length === 1);
    const links: unknown[][] = [];
    state.linkDevice = async (...args) => {
      links.push(args);
      if ((args[2] as { relinkDeviceId?: string }).relinkDeviceId) throw new state.DeviceRevokedError('device_revoked');
      return { deviceId: 'dev-ana-nuevo', deviceCode: 'D9', uid: 'uid-ana', credential: 'credencial-ana-nueva', epoch: 'e1', folioHighWater: 0, protocolVersion: 1 };
    };
    state.signIn = async (email) => token('uid-ana', email);
    let entered = false;
    await act(async () => {
      entered = await probe.api!.signInParked('uid-ana', 'clave-ficticia');
    });
    expect(entered).toBe(true);
    expect(links.map((args) => (args[2] as { relinkDeviceId?: string }).relinkDeviceId ?? null)).toEqual([ANA_DEVICE, null]);
    const { ASIDE_REVOKED } = await import('./useSession');
    expect(probe.api!.message).toBe(ASIDE_REVOKED);
    await until(() => probe.api!.session?.linkedCode === 'D9');
    expect(probe.api!.parked).toEqual([]);
    expect(probe.api!.recovered).toEqual([]);
    expect(probe.api!.pending).toBe(0);
    await settle();
    await unmount();
  });

  it('Q1: con el correo guardado y otra cuenta detrás, no dice «Ese correo» sino que la cuenta ya no es la misma', async () => {
    const { probe, act, until, settle, unmount } = await mount(parkedWithEmail);
    await until(() => probe.api?.phase === 'lista' && probe.api.parked.length === 1);
    const links: unknown[][] = [];
    state.linkDevice = async (...args) => {
      links.push(args);
      throw new Error('sin red');
    };
    state.signIn = async (email) => token('uid-ana-recreada', email);
    await act(async () => {
      await probe.api!.signInParked('uid-ana', 'clave-ficticia');
    });
    expect(links).toEqual([]);
    expect(probe.api!.message).toBe('Esa cuenta ya no es la que dejó esto aquí. No se cambió nada.');
    await act(async () => {
      await probe.api!.discardParked('uid-ana', 'clave-ficticia');
    });
    expect(probe.api!.message).toBe('Esa cuenta ya no es la que dejó esto aquí. No se borró nada.');
    expect(probe.api!.parked).toHaveLength(1);
    await settle();
    await unmount();
  });
});

/** Ana's work waits aside and Bety is inside with a change of her own, so «Dejar pendiente y entrar» keeps it aside too. */
async function parkedWithBetysWork(store: import('../../../shared/src/protocol/store').RecordStore) {
  const { SyncEngine } = await import('../../../shared/src/protocol/engine');
  await parkedWithEmail(store);
  const local = { push: async () => { throw new Error('sin red'); }, pull: async () => { throw new Error('sin red'); } };
  const engine = new SyncEngine(store, local as never, { deviceId: BETY_DEVICE, deviceCode: 'E2' }, () => 'op-clienta-de-bety');
  await engine.create('client', 'clienta-de-bety', { name: 'Clienta de Bety ficticia' });
}

/** Bety inside, Ana aside, and the same record lost to a restore in both lists: a write in the wrong list shows (m1). */
async function bothLostTheSame(store: import('../../../shared/src/protocol/store').RecordStore) {
  const { META } = await import('../../../shared/src/protocol/engine');
  await parkedWithEmail(store);
  await store.setMeta({ [META.recovered]: JSON.stringify([{ entity: 'client', id: 'clienta-perdida', deleted: false, fields: { name: 'Clienta perdida de Bety' } }]) });
}

/** Ana's own device again, as the server answers a relink of a device that was never revoked. */
const anaRelinked = { deviceId: ANA_DEVICE, deviceCode: 'D7', uid: 'uid-ana', credential: 'credencial-ana-2', epoch: 'e1', folioHighWater: 0, protocolVersion: 1 };

describe('#262 rerevisión 2 de 262b: el borrado diferido de lo perdido y el dispositivo apartado revocado', () => {
  beforeEach(() => {
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY = 'clave-de-api-ficticia';
  });
  afterEach(() => {
    delete process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  });

  it('m1: «Borrar …» de lo perdido tocado con Bety dentro no borra nada de la lista de Ana si Ana entra antes de salir de la pantalla', async () => {
    const { probe, act, until, settle, unmount } = await mount(bothLostTheSame);
    await until(() => probe.api?.phase === 'lista' && probe.api.parked.length === 1 && probe.api.recovered.length === 1);
    // Bety taps «Borrar …»: the write waits until she leaves the screen, with the account of the tap.
    const tapScope = probe.api!.session!.dataScope;
    state.signIn = async (email) => token('uid-ana', email);
    state.linkDevice = async () => anaRelinked;
    await act(async () => {
      await probe.api!.signInParked('uid-ana', 'clave-ficticia');
    });
    await until(() => probe.api!.session?.linkedCode === 'D7' && probe.api!.recovered.length === 1);
    expect(probe.api!.session!.dataScope).not.toBe(tapScope);
    // She leaves «Tu cuenta» with Ana inside: the deferred write must not land in Ana's list.
    await act(async () => {
      await probe.api!.dismissRecovered('client', 'clienta-perdida', tapScope).catch(() => false);
    });
    await settle();
    expect(probe.api!.recovered).toHaveLength(1);
    // The same tap in Ana's own account still erases it.
    await act(async () => {
      await probe.api!.dismissRecovered('client', 'clienta-perdida', probe.api!.session!.dataScope);
    });
    await until(() => probe.api!.recovered.length === 0);
    await settle();
    await unmount();
  });

  it('m2: si el segundo vínculo falla, no se borra lo apartado de Ana', async () => {
    const { probe, act, until, settle, unmount } = await mount(parkedWithEmail);
    await until(() => probe.api?.phase === 'lista' && probe.api.parked.length === 1);
    const links: unknown[][] = [];
    state.linkDevice = async (...args) => {
      links.push(args);
      if ((args[2] as { relinkDeviceId?: string }).relinkDeviceId) throw new state.DeviceRevokedError('device_revoked');
      throw new Error('sin red');
    };
    state.signIn = async (email) => token('uid-ana', email);
    let entered = true;
    await act(async () => {
      entered = await probe.api!.signInParked('uid-ana', 'clave-ficticia');
    });
    expect(entered).toBe(false);
    expect(links).toHaveLength(2);
    expect(probe.api!.parked.map((entry) => entry.uid)).toEqual(['uid-ana']);
    await settle();
    await unmount();
  });

  it('m2: si el cambio de cuenta falla tras el segundo vínculo, lo apartado de Ana sigue y «No se borró nada» es verdad', async () => {
    const { probe, act, until, settle, unmount } = await mount(parkedWithBetysWork);
    await until(() => probe.api?.phase === 'lista' && probe.api.parked.length === 1 && probe.api.pending === 1);
    const store = state.store as import('../../../shared/src/protocol/store').RecordStore;
    // The copy of Bety's change cannot be read back: the switch stops before anything is erased (COPY_FAILED).
    const setAside = store.setAside.bind(store);
    vi.spyOn(store, 'setAside').mockImplementation(async (value) => {
      const aside = value ? JSON.parse(value) as { parked: { uid: string; ops: unknown[] }[]; switching: unknown } : null;
      if (aside?.switching) for (const entry of aside.parked) if (entry.uid === 'uid-bety') entry.ops = [];
      return setAside(aside ? JSON.stringify(aside) : null);
    });
    state.linkDevice = async (...args) => {
      if ((args[2] as { relinkDeviceId?: string }).relinkDeviceId) throw new state.DeviceRevokedError('device_revoked');
      return { deviceId: 'dev-ana-nuevo', deviceCode: 'D9', uid: 'uid-ana', credential: 'credencial-ana-nueva', epoch: 'e1', folioHighWater: 0, protocolVersion: 1 };
    };
    state.signIn = async (email) => token('uid-ana', email);
    let entered = true;
    await act(async () => {
      entered = await probe.api!.signInParked('uid-ana', 'clave-ficticia', { keepUnsent: true });
    });
    expect(entered).toBe(false);
    const { COPY_FAILED } = await import('./accountLink');
    expect(probe.api!.message).toBe(COPY_FAILED);
    await until(() => probe.api!.session?.linkedCode === 'E2');
    expect(probe.api!.parked.map((entry) => entry.uid)).toEqual(['uid-ana']);
    expect(probe.api!.pending).toBe(1);
    await settle();
    await unmount();
  });
});

describe('#562 Sin acceso tras recarga: la marca local exacta habilita solo el borrado de la misma cuenta y taller', () => {
  const key = 'maca-cuenta-vinculada-117';
  let previousStorage: unknown;

  function fakeStorage() {
    const values = new Map<string, string>();
    return {
      get length() { return values.size; },
      key: (index: number) => [...values.keys()][index] ?? null,
      getItem: (name: string) => values.get(name) ?? null,
      setItem: (name: string, value: string) => { values.set(name, String(value)); },
      removeItem: (name: string) => { values.delete(name); },
      clear: () => { values.clear(); },
      remaining: (name: string) => values.get(name) ?? null,
    };
  }

  beforeEach(() => {
    previousStorage = (globalThis as Record<string, unknown>).localStorage;
    (globalThis as Record<string, unknown>).localStorage = fakeStorage();
    vi.stubEnv('EXPO_PUBLIC_FIREBASE_API_KEY', 'clave-de-api-ficticia');
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_ID', 'taller-uno');
    vi.stubEnv('EXPO_PUBLIC_ENTRY_WORKSHOP', 'taller-uno');
    vi.stubEnv('EXPO_PUBLIC_API_URL', 'https://maca.example');
  });

  afterEach(() => {
    if (previousStorage === undefined) delete (globalThis as Record<string, unknown>).localStorage;
    else (globalThis as Record<string, unknown>).localStorage = previousStorage;
  });

  async function markLinkedOnPhone(uid = 'uid-ana') {
    const first = await mount(async (store) => {
      const { UID_META } = await import('./accountLink');
      await store.setMeta({ [UID_META]: uid });
    });
    try {
      await first.until(() => first.probe.api?.phase === 'lista' && first.probe.api.session !== null);
    } finally {
      await first.settle();
      await first.unmount();
    }
  }

  async function enterSinAcceso(uid: string, email = 'ana.ficticia@ejemplo.com') {
    const mounted = await mount();
    try {
      await mounted.until(() => mounted.probe.api?.phase === 'lista' && mounted.probe.api.session !== null);
      await mounted.settle();
      state.signIn = async () => token(uid, email);
      state.linkDevice = async () => { throw new state.SinAccesoError(); };
      await mounted.act(async () => {
        await mounted.probe.api!.link(email, 'clave-ficticia');
      });
      await mounted.until(() => mounted.probe.api?.sinAcceso === true);
      return mounted;
    } catch (error) {
      await mounted.settle();
      await mounted.unmount();
      throw error;
    }
  }

  async function checkSinAcceso(uid: string, canDelete: boolean, email = 'ana.ficticia@ejemplo.com') {
    const mounted = await enterSinAcceso(uid, email);
    try {
      expect(mounted.probe.api!.sinAccesoCanDelete).toBe(canDelete);
    } finally {
      await mounted.settle();
      await mounted.unmount();
    }
  }

  function storedValue(): string | null {
    return (globalThis as unknown as { localStorage: { getItem(key: string): string | null } }).localStorage.getItem(key);
  }

  it('la misma cuenta vinculada antes de recargar conserva su flujo de borrar', async () => {
    await markLinkedOnPhone('uid-ana');
    expect(JSON.parse(storedValue() ?? '{}')).toEqual({ 'taller-uno': ['uid-ana'] });
    await checkSinAcceso('uid-ana', true);
  });

  it('acepta la entrada local previa con un único UID por taller sin credenciales ni PII', async () => {
    const { rememberLinkedAccount117, linkedAccountAllowed117 } = await import('./useSession');
    const storage = (globalThis as unknown as { localStorage: { setItem(name: string, value: string): void } }).localStorage;
    storage.setItem(key, JSON.stringify({ 'taller-uno': 'uid-ana' }));
    const raw = storedValue();
    expect(raw).not.toContain('credencial');
    expect(raw).not.toContain('ejemplo.com');
    expect(linkedAccountAllowed117('uid-ana')).toBe(true);
    expect(linkedAccountAllowed117('uid-nueva')).toBe(false);
    rememberLinkedAccount117('uid-bety');
    expect(JSON.parse(storedValue() ?? '{}')).toEqual({ 'taller-uno': ['uid-ana', 'uid-bety'] });
    expect(linkedAccountAllowed117('uid-ana')).toBe(true);
    expect(linkedAccountAllowed117('uid-bety')).toBe(true);
    expect(linkedAccountAllowed117('uid-nueva')).toBe(false);
  });

  it('A→B→A tras recarga: vincular B conserva la marca legítima de A y ambas habilitan borrar', async () => {
    const { rememberLinkedAccount117, linkedAccountAllowed117 } = await import('./useSession');
    rememberLinkedAccount117('uid-ana');
    rememberLinkedAccount117('uid-bety');
    rememberLinkedAccount117('uid-ana');
    const raw = storedValue();
    expect(JSON.parse(raw ?? '{}')).toEqual({ 'taller-uno': ['uid-ana', 'uid-bety'] });
    expect(raw).not.toContain('credencial');
    expect(raw).not.toContain('ejemplo.com');
    expect(linkedAccountAllowed117('uid-ana')).toBe(true);
    expect(linkedAccountAllowed117('uid-bety')).toBe(true);
    expect(linkedAccountAllowed117('uid-carlos')).toBe(false);
    expect(linkedAccountAllowed117('uid-ana', 'taller-dos')).toBe(false);
  });

  it('borrar la cuenta A limpia solo su marca y conserva la de B', async () => {
    const { rememberLinkedAccount117, forgetLinkedAccount117, linkedAccountAllowed117 } = await import('./useSession');
    rememberLinkedAccount117('uid-ana');
    rememberLinkedAccount117('uid-bety');
    forgetLinkedAccount117('uid-ana');
    expect(JSON.parse(storedValue() ?? '{}')).toEqual({ 'taller-uno': ['uid-bety'] });
    expect(linkedAccountAllowed117('uid-ana')).toBe(false);
    expect(linkedAccountAllowed117('uid-bety')).toBe(true);
  });

  it('otro UID en el mismo taller no recibe el flujo de borrar', async () => {
    const { rememberLinkedAccount117 } = await import('./useSession');
    rememberLinkedAccount117('uid-ana');
    await checkSinAcceso('uid-bety', false, 'bety.ficticia@ejemplo.com');
  });

  it('la misma cuenta en otro taller no recibe el flujo de borrar', async () => {
    const { rememberLinkedAccount117 } = await import('./useSession');
    rememberLinkedAccount117('uid-ana');
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_ID', 'taller-dos');
    vi.stubEnv('EXPO_PUBLIC_ENTRY_WORKSHOP', 'taller-dos');
    await checkSinAcceso('uid-ana', false);
  });
});

describe('#594: estados de la entrada v1.17 con la sesión montada', () => {
  beforeEach(() => {
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY = 'clave-de-api-ficticia';
  });
  afterEach(() => {
    delete process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  });

  it('credencial ausente: la sesión enlazada pide la contraseña otra vez y conserva lo pendiente', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_ID', 'test-117');
    vi.stubEnv('EXPO_PUBLIC_ENTRY_WORKSHOP', 'test-117');
    state.credential = null;
    const { probe, until, settle, unmount } = await mount();
    try {
      await until(() => probe.api?.phase === 'lista' && probe.api.session !== null);
      await settle();
      const { entryNotice117, showsEntry117 } = await import('./entryPolicy117');
      const policy = { allowGuest: false };
      expect(probe.api!.session!.linkedCode).toBe('D3');
      expect(probe.api!.session!.hasCredential?.()).toBe(false);
      expect(showsEntry117(policy, probe.api!)).toBe(true);
      expect(entryNotice117(policy, probe.api!.session, probe.api!.report)).toBe('Escribe otra vez tu contraseña para seguir. Lo pendiente se conserva.');
    } finally {
      await unmount();
    }
  });

  it('revocación: el reporte revocado acompaña a la sesión que lo produjo y la entrada lo explica', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_ID', 'test-117');
    vi.stubEnv('EXPO_PUBLIC_ENTRY_WORKSHOP', 'test-117');
    state.answer = { status: 401, body: { error: 'device_revoked' } };
    const { probe, until, settle, unmount } = await mount();
    try {
      await until(() => probe.api?.phase === 'lista' && probe.api.report?.state === 'revoked');
      await until(() => probe.api!.session?.linkedCode === null);
      const { entryNotice117, showsEntry117 } = await import('./entryPolicy117');
      const policy = { allowGuest: false };
      expect(showsEntry117(policy, probe.api!)).toBe(true);
      expect(entryNotice117(policy, probe.api!.session, probe.api!.report)).toBe('Este teléfono se desconectó de la cuenta. Entra otra vez con tu cuenta.');
      await settle();
    } finally {
      await unmount();
    }
  });

  it('cambio de cuenta: con pendientes de la cuenta original no manda al taller, oculta identidades y no descarta nada', async () => {
    const { probe, act, until, settle, unmount } = await mount(parkedWithBetysWork);
    try {
      await until(() => probe.api?.phase === 'lista' && probe.api.parked.length === 1 && probe.api.pending === 1);
      state.signIn = async (email) => token('uid-carla', email);
      const failures: string[] = [];
      let entered = true;
      await act(async () => {
        entered = await probe.api!.link('carla.ficticia@ejemplo.com', 'clave-ficticia', { onEntryFailure: (message) => failures.push(message) });
      });
      expect(entered).toBe(false);
      const { OTHER_ACCOUNT_ENTRY } = await import('./useSession');
      expect(failures).toEqual([OTHER_ACCOUNT_ENTRY]);
      expect(failures[0]).toMatch(/cuenta original/i);
      expect(failures[0]).not.toMatch(/taller/i);
      expect(failures[0]).not.toContain('@');
      expect(failures[0]).not.toMatch(/ana|bety/i);
      expect(probe.api!.pending).toBe(1);
      expect(probe.api!.parked.map((entry) => entry.uid)).toEqual(['uid-ana']);
      expect(probe.api!.session?.linkedCode).toBe('E2');
      expect(probe.api!.switchPrompt).toBeNull();
      await settle();
    } finally {
      await unmount();
    }
  });

  it('snapshot viejo: el reporte de la cuenta anterior no retiene a la cuenta nueva', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_ID', 'test-117');
    vi.stubEnv('EXPO_PUBLIC_ENTRY_WORKSHOP', 'test-117');
    state.answer = { status: 401, body: { error: 'device_revoked' } };
    const { probe, act, until, settle, unmount } = await mount();
    try {
      await until(() => probe.api?.phase === 'lista' && probe.api.report?.state === 'revoked');
      await until(() => probe.api!.session?.linkedCode === null);
      const { showsEntry117 } = await import('./entryPolicy117');
      const policy = { allowGuest: false };
      expect(probe.api!.report?.state).toBe('revoked');
      expect(showsEntry117(policy, probe.api!)).toBe(true);

      state.answer = null;
      state.signIn = async (email) => token('uid-carla', email);
      state.linkDevice = async () => ({ deviceId: 'dev-carla', deviceCode: 'E5', uid: 'uid-carla', credential: 'credencial-carla', epoch: 'e1', folioHighWater: 0, protocolVersion: 1 });
      let entered = false;
      await act(async () => {
        entered = await probe.api!.link('carla.ficticia@ejemplo.com', 'clave-ficticia');
      });
      expect(entered).toBe(true);
      await until(() => probe.api!.session?.linkedCode === 'E5');
      expect(probe.api!.report?.state).not.toBe('revoked');
      expect(showsEntry117(policy, probe.api!)).toBe(false);
      await settle();
    } finally {
      await unmount();
    }
  });

  it('regresión #594: 426 -> cortar -> rehidratar -> 200 conserva la cola y bloquea el taller antes de sincronizar', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_ID', 'test-117');
    vi.stubEnv('EXPO_PUBLIC_ENTRY_WORKSHOP', 'test-117');
    const { META } = await import('../../../shared/src/protocol/engine');
    const factory = new IDBFactory();
    const first = await mount(undefined, { factory });
    let store: import('../../../shared/src/protocol/store').RecordStore | null = null;
    let pendingBefore: import('../../../shared/src/protocol/store').PendingOp[] = [];
    try {
      await first.until(() => first.probe.api?.phase === 'lista' && first.probe.api.report?.state === 'synced');
      store = first.probe.api!.session!.store;
      await first.act(async () => {
        await first.probe.api!.session!.engine.create('client', 'clienta-594', { name: 'Clienta ficticia' });
      });
      pendingBefore = await store.listPending();
      expect(pendingBefore).toHaveLength(1);
      state.answer = { status: 426, body: { error: 'protocol_unsupported', minProtocolVersion: 4 } };
      await first.act(async () => {
        await first.probe.api!.sync();
      });
      await first.until(() => first.probe.api?.report?.state === 'update_required');
      expect(await store.listPending()).toEqual(pendingBefore);
      const raw = await store.getMeta(META.updateRequired117);
      expect(JSON.parse(raw!)).toEqual({ deviceId: 'dev-ficticio', deviceCode: 'D3', minProtocolVersion: 4 });
      expect(raw).not.toMatch(/credencial|token|@/);
      await first.settle();
    } finally {
      await first.unmount();
    }
    (store as unknown as { close?: () => void } | null)?.close?.();

    // Rehidratar con el JS ya aparentemente compatible: sin respuesta del servidor la entrada sigue bloqueando.
    const { held, release } = gate();
    const sent: Operation[] = [];
    state.answer = null;
    const second = await mount(undefined, {
      factory,
      beforeRequest: held,
      push: (request) => ({
        status: 200,
        body: {
          epoch: '',
          results: request.ops.map((op) => {
            sent.push(op);
            return {
              opId: op.opId, status: 'applied',
              record: { entity: op.entity, id: op.entityId, revision: 1, lastOpId: op.opId, updatedBy: 'D3', seq: 1, deleted: false, fields: { ...op.fields } },
            };
          }),
        },
      }),
    });
    try {
      await second.until(() => second.probe.api?.phase === 'lista' && second.probe.api.session?.linkedCode === 'D3');
      expect(second.probe.api?.report?.state).toBe('update_required');
      const { showsEntry117, entryNotice117, UPDATE_REQUIRED_117 } = await import('./entryPolicy117');
      const policy = { allowGuest: false };
      expect(showsEntry117(policy, second.probe.api!)).toBe(true);
      expect(entryNotice117(policy, second.probe.api!.session, second.probe.api!.report)).toBe(UPDATE_REQUIRED_117);
      expect(await second.probe.api!.session!.store.listPending()).toEqual(pendingBefore);
      expect(sent).toEqual([]);

      release();
      await second.until(() => second.probe.api?.report?.state === 'synced');
      expect(showsEntry117(policy, second.probe.api!)).toBe(false);
      expect(sent).toHaveLength(1);
      expect(sent[0]).toMatchObject({ entity: 'client', entityId: 'clienta-594', fields: { name: 'Clienta ficticia' } });
      expect(await second.probe.api!.session!.store.listPending()).toEqual([]);
      expect(await second.probe.api!.session!.store.getMeta(META.updateRequired117)).toBeNull();
      await second.settle();
    } finally {
      release();
      await second.unmount();
    }
  });
});
