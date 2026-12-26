import { DeliveryRefusedError } from '../../../shared/src/protocol/delivery-sync';
import { act, createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import type { Permission } from '../../../shared/src/domain/accounts';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import type { CatalogDeps } from '../catalog/repository';
import type { SessionApi } from './useSession';
import type { Catalog117 } from '../quote/openEditor117';
import type { OrdersProps117 } from '../order/orderTypes117';
import type { QuoteDeskDiscard117Port, QuoteDeskDiscard117Runner } from '../ui/QuoteDesk117';
import { readAgenda117 } from '../order/agenda117';
import { loadCatalog, type MaterialInput, type ModelInput } from '../catalog/repository';
import { saveMaterial117 } from '../catalog/materials117';
import type { RecipeLine } from '../../../shared/src/domain/catalog';
import type { SheetRow117 } from '../catalog/sheet117';
import { fakeScreen } from '../ui/mountedDom';
import { PageConflictError117, PageStaleError117, PageValidationError117 } from '../page/myPageTypes117';
import { LANDING_URL_DEFAULT_117, landingUrl117 } from '../page/landingUrl117';
import { firstGiftDay, giftCalendar117 } from '../../../shared/src/domain/club-gift-day117';
import { localDate } from '../../../shared/src/domain/quote';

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
  clients: null as Props | null,
  dates: null as Props | null,
  purchases: null as Props | null,
  materials: null as Props | null,
  bouquets: null as Props | null,
  saveBouquet: null as Props | null,
  more: null as Props | null,
  frame: null as Props | null,
  myPage: null as Props | null,
  workshopSettings: null as Props | null,
  rules: null as Props | null,
  prefs: null as Props | null,
  account: null as Props | null,
  help: null as Props | null,
  helpReplay: null as Props | null,
  peoplePage: null as Props | null,
  notice: null as unknown,
  notices: null as Props | null,
  orderMounts: 0,
  clientMounts: 0,
  reset() {
    this.quoteDesk = null;
    this.orders = null;
    this.clients = null;
    this.dates = null;
    this.purchases = null;
    this.materials = null;
    this.bouquets = null;
    this.saveBouquet = null;
    this.more = null;
    this.frame = null;
    this.myPage = null;
    this.workshopSettings = null;
    this.rules = null;
    this.prefs = null;
    this.account = null;
    this.help = null;
    this.helpReplay = null;
    this.peoplePage = null;
    this.notices = null;
    this.orderMounts = 0;
    this.clientMounts = 0;
  },
}));

vi.mock('react-native', async () => {
  const { reactNativeDouble } = await import('../ui/system/testDoubles');
  return {
    ...reactNativeDouble,
    AppState: {
      currentState: 'active',
      addEventListener: vi.fn(() => ({ remove: vi.fn() })),
    },
    Platform: { OS: 'web' },
    Pressable: ({ children }: Props) => children ?? null,
    Text: ({ accessibilityRole, children }: Props) => {
      if (accessibilityRole === 'alert') ui.notice = children;
      return null;
    },
    View: ({ children }: Props) => children ?? null,
  };
});
vi.mock('react-native-reanimated', async () => {
  const { reanimatedDouble } = await import('../ui/system/testDoubles');
  return reanimatedDouble;
});
vi.mock('react-native-svg', async () => {
  const { svgDouble } = await import('../ui/system/testDoubles');
  return svgDouble;
});
vi.mock('lucide-react-native', async () => {
  const { LUCIDE_NAMES, lucideDouble } = await import('../ui/system/testDoubles');
  return lucideDouble(LUCIDE_NAMES);
});
vi.mock('react-native-safe-area-context', async () => {
  const React = await import('react');
  const zeroInsets = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 360, height: 800 };
  const Insets = React.createContext(zeroInsets);
  const Frame = React.createContext(frame);
  const passthrough = ({ children }: Props) => children ?? null;
  return {
    SafeAreaProvider: passthrough,
    SafeAreaView: passthrough,
    SafeAreaInsetsContext: Insets,
    SafeAreaFrameContext: Frame,
    SafeAreaConsumer: ({ children }: Props) => React.createElement(Insets.Consumer, null, children as any),
    useSafeAreaInsets: () => React.useContext(Insets),
    useSafeAreaFrame: () => React.useContext(Frame),
    withSafeAreaInsets: (Component: any) => (props: Props) => React.createElement(Component, { ...props, insets: zeroInsets }),
    initialWindowMetrics: { insets: zeroInsets, frame },
  };
});
vi.mock('expo-crypto', () => {
  let next = 0;
  return { randomUUID: () => `uuid-${++next}` };
});
vi.mock('./useCatalog117', () => ({ useCatalog117: () => ui.ctx }));
vi.mock('./useBouquetPhotos117', () => ({ useBouquetPhotos117: () => new Map() }));
vi.mock('../quote/privatePhotos117', () => ({ privatePhotos117: () => photos }));
vi.mock('../ui/kit', () => ({ Loading: () => null }));
vi.mock('../ui/QuoteDesk117', () => ({
  QuoteDesk117: (props: Props) => { ui.quoteDesk = props; return null; },
  createQuoteDeskDiscard117Port: (_options: {
    deps: () => CatalogDeps;
    live: () => boolean;
    run: QuoteDeskDiscard117Runner;
  }): QuoteDeskDiscard117Port => ({
    read: async (_ctx, quoteId) => ({
      quoteId, revision: 0, eligible: false, eligibleDiscard: false, eligibleRestore: false,
      reason: null, marker: null, pending: null,
    }),
    observe: async (_ctx, input) => ({
      status: 'rejected', action: input.action, quoteId: input.quoteId, discardId: input.discardId ?? null,
      opId: input.opId ?? null, marker: null, revision: null, fields: null, message: 'stub', reason: 'stub',
    }),
    discard: async (_ctx, input) => ({
      status: 'rejected', action: 'discard', quoteId: input.quoteId, discardId: input.discardId ?? null,
      opId: null, marker: null, revision: null, fields: null, message: 'stub', reason: 'stub',
    }),
    restore: async (_ctx, input) => ({
      status: 'rejected', action: 'restore', quoteId: input.quoteId, discardId: input.discardId ?? null,
      opId: null, marker: null, revision: null, fields: null, message: 'stub', reason: 'stub',
    }),
  }),
}));
vi.mock('../ui/WorkshopFrame117', () => ({ WorkshopFrame117: (props: Props) => { ui.frame = props; return props.children ?? null; } }));
vi.mock('../ui/Orders117', async () => {
  const React = await import('react');
  return { Orders117: (props: Props) => { ui.orders = props; React.useState(() => { ui.orderMounts += 1; return null; }); return null; } };
});
vi.mock('../ui/Dates117', () => ({ Dates117: (props: Props) => { ui.dates = props; return null; } }));
vi.mock('../ui/Purchases117', () => ({ Purchases117: (props: Props) => { ui.purchases = props; return null; } }));
vi.mock('../ui/More117', () => ({ More117: (props: Props) => { ui.more = props; return null; } }));
vi.mock('../ui/Sales117', () => ({ Sales117: () => null }));
vi.mock('../ui/WorkshopSettings117', () => ({ WorkshopSettings117: (props: Props) => { ui.workshopSettings = props; return null; } }));
vi.mock('../ui/Rules117', () => ({ Rules117: (props: Props) => { ui.rules = props; return null; } }));
vi.mock('../ui/Preferences117.web', () => ({ Preferences117: (props: Props) => { ui.prefs = props; return null; } }));
vi.mock('../ui/Account117.web', () => ({
  Account117: (props: Props) => { ui.account = props; return null; },
}));
vi.mock('../ui/Help117.web', () => ({
  Help117: (props: Props) => { ui.help = props; return null; },
  HelpReplay117: (props: Props) => { ui.helpReplay = props; return null; },
  findHelpSeasons117: () => [],
  findHelpShifts117: () => [],
  formatHelpShifts117: () => [],
  formatHelpSeasons117: () => [],
}));
vi.mock('../ui/People117', () => ({ People117: (props: Props) => { ui.peoplePage = props; return null; } }));
vi.mock('../ui/Clients117', async () => {
  const React = await import('react');
  return { Clients117: (props: Props) => { ui.clients = props; React.useState(() => { ui.clientMounts += 1; return null; }); return null; } };
});
vi.mock('../ui/Materials117', () => ({ Materials117: (props: Props) => { ui.materials = props; return null; } }));
vi.mock('../ui/MyPage117', () => ({ MyPage117: (props: Props) => { ui.myPage = props; return null; } }));
vi.mock('../ui/Bouquets117', () => ({
  Bouquets117: (props: Props) => { ui.bouquets = props; return null; },
  SaveBouquet117: (props: Props) => { ui.saveBouquet = props; return null; },
}));
vi.mock('../ui/Notices117', async () => {
  const actual = await vi.importActual<typeof import('../ui/Notices117')>('../ui/Notices117');
  const Notices117 = (props: Props) => { ui.notices = props; return null; };
  return { ...actual, Notices117, default: Notices117 };
});

import { ConnectedQuote117 } from './ConnectedQuote117';

const screen = fakeScreen(() => {});
const redraw = () => screen.redraw();

function addEventTarget(target: object): void {
  const host = target as {
    addEventListener?: (...args: any[]) => any;
    removeEventListener?: (...args: any[]) => any;
    dispatchEvent?: (...args: any[]) => any;
  };
  if (typeof host.addEventListener === 'function' && typeof host.removeEventListener === 'function') return;
  const events = new EventTarget();
  host.addEventListener = events.addEventListener.bind(events);
  host.removeEventListener = events.removeEventListener.bind(events);
  if (typeof host.dispatchEvent !== 'function') host.dispatchEvent = events.dispatchEvent.bind(events);
}

function ensureFakeEventTargets(): void {
  const globals = globalThis as unknown as Record<string, unknown>;
  for (const name of ['window', 'document']) {
    const target = globals[name];
    if (target !== null && typeof target === 'object') addEventTarget(target);
  }
}

const MORE_REVIEW_SELECTOR = '[data-testid="more-host"] [data-testid="more-review"]';

function fakeMoreFocusDocument() {
  const target = { focus: vi.fn() };
  const querySelector = vi.fn((selector: string) => selector === MORE_REVIEW_SELECTOR ? target : null);
  vi.stubGlobal('document', {
    activeElement: null,
    querySelector,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    visibilityState: 'visible',
  });
  return { target, querySelector };
}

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
  ensureFakeEventTargets();
  await screen.mount(() => {
    ensureFakeEventTargets();
    return createElement(ConnectedQuote117, { api, workshop: 'taller-ficticio' });
  });
  return {
    api,
    ctx,
    deps,
    store,
    engine,
    changes: () => changeCalls,
    setCtx: async (nextCtx: Catalog117) => {
      ui.ctx = nextCtx as unknown as Props;
      await redraw();
    },
    setPermissions: async (next: Permission[]) => {
      (api.account as { permissions: Permission[] }).permissions = next;
      await redraw();
    },
  };
}

const nextCtx = (key: string): Catalog117 => ({
  key,
  data: {
    workshop: 'taller-ficticio',
    sessionKey: 'scope-1',
    bouquets: [],
    supplies: new Map(),
    factors: [],
    season: false,
  },
} as unknown as Catalog117);

const materialInput117 = (patch: Partial<MaterialInput> = {}): MaterialInput => ({
  name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 25000,
  unitsPerPackage: 10, seasonPriceCents: null, applyFactor: true, synonyms: [],
  notes: '', active: true, ...patch,
});
const recipeLine117 = (materialId: string): RecipeLine => ({
  materialId, measure: 'unidad', qty: '1', alternatives: [],
});
const modelInput117 = (recipe: RecipeLine[]): ModelInput => ({
  name: 'Ramo ficticio', description: 'Prueba', recipe, variants: [], sizeName: null,
  photoKey: null, active: true,
});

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
  ensureFakeEventTargets();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('ConnectedQuote117: cableado de guardados y lecturas', () => {
  it('#597: al llegar desde el borrador por la barra avisa que quedó guardado; desde el editor sin guardar no navega', async () => {
    await makeWorld(['pedidos']);
    await act(async () => {
      ui.quoteDesk!.onHandoff({ input: { kind: 'navigation', target: 'agenda' }, state: { page: 'editor' } });
    });
    ui.notice = null;
    await redraw();
    expect(ui.orders).toBeNull();
    expect(ui.notice).toBe('Esta función aún no está disponible.');
    await act(async () => {
      ui.quoteDesk!.onHandoff({
        input: { kind: 'navigation', target: 'agenda' },
        state: { page: 'home' },
        notice117: 'Borrador guardado en Mis cotizaciones',
      });
    });
    ui.notice = null;
    await redraw();
    expect(ui.orders).not.toBeNull();
    expect(ui.notice).toBe('Borrador guardado en Mis cotizaciones');
  });

  it.each([
    ['con permiso de catálogo abre la hoja', ['catalogo'] as Permission[], true],
    ['sin permiso de catálogo no abre la hoja', [] as Permission[], false],
  ])('Guardar como ramo nuevo desde ⋮: %s', async (_name, permissions, allowed) => {
    await makeWorld(permissions);
    expect(ui.quoteDesk!.canSaveModel117).toBe(allowed);
    const state = {
      page: 'editor',
      binding: {
        pair: {
          scope: { proposal: 'propuesta-1', option: 'op-1', workshop: 'taller-ficticio', session: 'scope-1', revision: 0 },
          parts: [{ id: 'op-1', model: null, size: null, recipe: { rows: [] }, intent: { kind: 'auto' }, status: 'ready', description: '', photoKey: null }],
          budget: null,
        },
        typed: new Map(),
      },
      entry: 'cero', dialog: null, undo: null,
    };
    ui.notice = null;
    await act(async () => {
      ui.quoteDesk!.onHandoff({
        input: {
          kind: 'editor',
          event: { sessionKey: 'scope-1', workshop: 'taller-ficticio', proposal: 'propuesta-1', option: 'op-1', kind: 'newModel' },
        },
        state,
      });
    });
    await redraw();
    if (allowed) {
      expect(ui.saveBouquet).not.toBeNull();
      expect(ui.saveBouquet!.part.id).toBe('op-1');
      expect(ui.notice).toBeNull();
    } else {
      expect(ui.saveBouquet).toBeNull();
      expect(ui.notice).toBe('Esta función aún no está disponible.');
    }
  });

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
    expect(orders.canWrite!('pedidos')).toBe(true);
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
      phone: '+525550000123',
      channel: 'whatsapp',
      notes: '',
    });
    expect(saved).toMatchObject({ status: 'saved' });
    expect(await world.store.getRecord('client', (saved as { id: string }).id)).not.toBeNull();
  });

  it('Fechas recibe el rechazo del calendario con su texto y no el error genérico (#572)', async () => {
    const world = await makeWorld(['catalogo']);
    (world.api as unknown as { change: unknown }).change = async () => {
      throw new DeliveryRefusedError('Tienes 30 fechas propias; quita una para recuperar esta.');
    };
    await openMore();
    await frameOpen('dates');
    expect(ui.dates!.canEdit).toBe(true);
    await expect(ui.dates!.save({}, {})).rejects.toThrow('Tienes 30 fechas propias; quita una para recuperar esta.');
    await expect(ui.dates!.answer('pregunta-1', 'mine')).rejects.toThrow('Tienes 30 fechas propias; quita una para recuperar esta.');
  });

  it('Mi página recibe su conflicto, la revisión obsoleta y la validación con su tipo, no «No autorizado» (M4 de #565)', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    const world = await makeWorld(['catalogo']);
    let failure: unknown = null;
    (world.api as unknown as { change: unknown }).change = async () => { throw failure; };
    await openMore();
    await frameOpen('more');
    await act(async () => { ui.more!.onOpen('manage'); });
    await redraw();
    const page = ui.myPage!;
    expect(page.canEdit).toBe(true);
    const question = { field: 'name', label: 'Nombre público', theirs: 'Ramo del otro teléfono', mine: 'Ramo de este' };
    failure = new PageConflictError117(question);
    // El conflicto llega a MyPage117, que con él abre el diálogo «Elegir» (MyPage117.test.ts).
    const conflict = await page.save({}, { kind: 'prices', mode: 'off' }).catch((error: unknown) => error);
    expect(conflict).toBeInstanceOf(PageConflictError117);
    expect((conflict as PageConflictError117).question).toEqual(question);
    failure = new PageStaleError117();
    await expect(page.save({}, { kind: 'prices', mode: 'off' })).rejects.toBeInstanceOf(PageStaleError117);
    failure = new PageValidationError117('Escribe el nombre público del ramo.');
    await expect(page.save({}, { kind: 'prices', mode: 'off' })).rejects.toThrow('Escribe el nombre público del ramo.');
    // Cualquier otro error sigue siendo «No autorizado».
    failure = new Error('otra sesión');
    await expect(page.save({}, { kind: 'prices', mode: 'off' })).rejects.toThrow('No autorizado');
    // Sin permiso de catálogo el guard corta antes de encolar, aunque el trabajo fuera a lanzar un conflicto.
    failure = new PageConflictError117(question);
    await world.setPermissions(['pedidos']);
    await expect(page.save({}, { kind: 'prices', mode: 'off' })).rejects.toThrow('No autorizado');
  });

  it('«Ya revisé los costos de hoy» usa el material real y se niega sin permiso de catálogo', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    const world = await makeWorld(['catalogo']);
    await world.store.applyPullPage([
      {
        entity: 'material', id: 'm-rosa', revision: 1, lastOpId: null, updatedBy: null, seq: 2, deleted: false,
        fields: {
          name: 'Rosa ficticia', kind: 'flor', synonyms: '[]', recipeUnit: 'tallo',
          packagePriceCents: 30000, unitsPerPackage: 3, seasonPriceCents: null, applyFactor: true,
          active: true, notes: null, photoKey: null, costChecked117: null,
          createdBy: 'ficticio', createdAt: '2026-12-17T22:00:00Z',
        },
      },
      {
        entity: 'model', id: 'r-luna', revision: 1, lastOpId: null, updatedBy: null, seq: 3, deleted: false,
        fields: {
          name: 'Ramo Luna ficticio', description: 'Descripción ficticia', photoKey: null,
          recipe: JSON.stringify([{ materialId: 'm-rosa', measure: 'unidad', qty: '3', alternatives: [] }]),
          variants: '[]', sizeName: null, active: true, page117: JSON.stringify({ visible: true }),
          createdBy: 'ficticio', createdAt: '2026-12-17T22:00:00Z',
        },
      },
    ], {});
    await openMore();
    await frameOpen('more');
    await act(async () => { ui.more!.onOpen('manage'); });
    await redraw();
    const page = ui.myPage!;
    expect(page.canEdit).toBe(true);
    const base = await page.load();
    const before = (await world.store.getRecord('material', 'm-rosa'))!;
    const changesBefore = world.changes();
    await page.save(base, { kind: 'review-costs' });
    const after = (await world.store.getRecord('material', 'm-rosa'))!;
    expect(Object.keys(after.fields).filter((key) => after.fields[key] !== before.fields[key]))
      .toEqual(['costChecked117']);
    expect(typeof after.fields.costChecked117).toBe('string');
    expect(after.fields.costChecked117).not.toBeNull();
    expect(after.fields.packagePriceCents).toBe(30000);
    expect(world.changes()).toBe(changesBefore + 1);

    await world.setPermissions(['pedidos']);
    expect(ui.myPage!.canEdit).toBe(false);
    const deniedChanges = world.changes();
    const snapshot = await world.store.getRecord('material', 'm-rosa');
    await expect(ui.myPage!.save(base, { kind: 'review-costs' })).rejects.toThrow('No autorizado');
    expect(world.changes()).toBe(deniedChanges);
    expect(await world.store.getRecord('material', 'm-rosa')).toEqual(snapshot);
  });

  it('Mi página con P7 en pausa se lee pero guardar queda bloqueado sin ejecutar el callback del repositorio', async () => {
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'false');
    const world = await makeWorld(['catalogo']);
    const before = world.changes();
    await openMore();
    await frameOpen('more');
    await act(async () => { ui.more!.onOpen('manage'); });
    await redraw();
    const page = ui.myPage!;
    expect(page.canEdit).toBe(false);
    await expect(page.load()).resolves.not.toBeNull();
    await expect(page.save({}, { kind: 'prices', mode: 'off' })).rejects.toThrow('No autorizado');
    expect(world.changes()).toBe(before);
  });

  it('la vista previa de Mi página abre la landing pública, no la app (M5 de #565)', async () => {
    await makeWorld(['catalogo']);
    await openMore();
    await frameOpen('more');
    await act(async () => { ui.more!.onOpen('manage'); });
    await redraw();
    const open = vi.fn();
    vi.stubGlobal('window', { open });
    try {
      ui.myPage!.preview();
    } finally {
      vi.unstubAllGlobals();
    }
    expect(open).toHaveBeenCalledWith(landingUrl117(), '_blank', 'noopener,noreferrer');
    expect(open.mock.calls[0]?.[0]).not.toBe('/');
    expect(landingUrl117(undefined)).toBe(LANDING_URL_DEFAULT_117);
    expect(landingUrl117('https://maca.example/')).toBe('https://maca.example/');
    for (const bad of ['', 'http://maca.example/', 'javascript:alert(1)', 'no es url', 'https://u:p@maca.example/']) {
      expect(landingUrl117(bad), bad).toBe(LANDING_URL_DEFAULT_117);
    }
  });

  it('una colaboradora en solo lectura ve agenda, Fechas, Avisos y Compras', async () => {
    const world = await makeWorld([]);
    const quoteDesk = ui.quoteDesk!;

    const orders = await openAgenda();
    expect(orders.current()).toBe(true);
    expect(orders.canWrite!('pedidos')).toBe(false);
    await expect(readAgenda117(orders as unknown as OrdersProps117)).resolves.toEqual([]);

    await openMore();
    expect(ui.more).not.toBeNull();

    await frameOpen('dates');
    expect(ui.dates!.canEdit).toBe(false);
    let calendar: unknown = null;
    await act(async () => { calendar = await ui.dates!.load(); });
    expect(calendar).not.toBeNull();

    // #96: en web la campana abre Avisos. Con permisos de colaboradora sin pedidos,
    // datos que sí generarían avisos de administración o pedidos no deben exponerse.
    const api = world.api as unknown as {
      quoteData: { clients: unknown[]; quotes: Record<string, unknown>[] };
      people: Record<string, unknown>[];
    };
    api.quoteData = {
      clients: [],
      quotes: [{
        id: 'cotizacion-ajena',
        status: 'aceptada',
        title: 'Ramo ajeno',
        finalPriceCents: 120000,
        acceptedAt: '2026-12-19T18:00:00.000Z',
        createdAt: '2026-12-18T18:00:00.000Z',
        closedAt: null,
        lines: '[]',
        references: '[]',
      }],
    };
    api.people = [{
      uid: 'solicitud-ajena',
      name: 'Persona ajena',
      email: 'ajena@example.com',
      status: 'pendiente',
      role: 'colaboradora',
      permissions: [],
      requestedAt: '2026-12-20T10:00:00.000Z',
    }];
    await redraw();

    ui.dates = null;
    await frameOpen('more');
    await frameOpen('alerts');
    expect(ui.dates).toBeNull();
    expect(ui.notices).not.toBeNull();
    expect(ui.notices!.notices).toEqual([]);
    expect(ui.notices!.hiddenCount).toBe(0);
    expect(ui.frame!.alerts).toBe(0);
    expect(ui.frame!.late).toBe(0);

    await frameOpen('more');
    await act(async () => { ui.more!.onOpen('supply'); });
    await redraw();
    expect(ui.purchases).not.toBeNull();
    expect(ui.purchases!.canEdit).toBe(false);
    let source: unknown = null;
    await act(async () => { source = await ui.purchases!.load(); });
    expect(source).not.toBeNull();

    const fromMore = ui.purchases!;
    ui.more = null;
    ui.purchases = null;
    await act(async () => { fromMore.back(); });
    await redraw();
    expect(ui.more).not.toBeNull();
    expect(ui.purchases).toBeNull();

    await act(async () => { ui.more!.onOpen('workshopSettings'); });
    await redraw();
    expect(ui.workshopSettings).not.toBeNull();
    const settings = ui.workshopSettings!;
    await act(async () => { settings.onStock(); });
    await redraw();
    expect(ui.purchases).not.toBeNull();
    expect(ui.purchases!.canEdit).toBe(false);
    source = null;
    await act(async () => { source = await ui.purchases!.load(); });
    expect(source).not.toBeNull();

    const fromSettings = ui.purchases!;
    ui.workshopSettings = null;
    ui.more = null;
    ui.purchases = null;
    await act(async () => { fromSettings.back(); });
    await redraw();
    expect(ui.workshopSettings).not.toBeNull();
    expect(ui.more).toBeNull();
  });

  it.each([
    ['con permiso de catálogo edita', ['catalogo'] as Permission[], false],
    ['sin permiso de catálogo solo lee', [] as Permission[], true],
  ])('Ajustes del taller abre «Reglas y precios» de #549: %s y vuelve a Ajustes del taller', async (_name, permissions, readOnly) => {
    await makeWorld(permissions);
    await openMore();
    await act(async () => { ui.more!.onOpen('workshopSettings'); });
    await redraw();
    expect(ui.workshopSettings).not.toBeNull();
    expect(ui.rules).toBeNull();

    await act(async () => { ui.workshopSettings!.onRules(); });
    await redraw();
    await redraw();
    expect(ui.rules).not.toBeNull();
    expect(ui.rules!.readOnly).toBe(readOnly);
    expect(ui.rules!.valores).toBeDefined();

    ui.workshopSettings = null;
    ui.more = null;
    await act(async () => { ui.rules!.onBack(); });
    await redraw();
    await redraw();
    expect(ui.workshopSettings).not.toBeNull();
    expect(ui.more).toBeNull();
  });

  it('#651/#655: Ajustes del taller conserva Seguimiento de pedidos y abre el bloque del pedido', async () => {
    vi.stubEnv('EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED', 'true');
    await makeWorld(['catalogo', 'pedidos']);
    await openMore();
    await act(async () => { ui.more!.onOpen('workshopSettings'); });
    await redraw();
    const track = ui.workshopSettings?.track;
    expect(track).toBeDefined();
    expect(track!.canEditSetting).toBe(true);
    expect(track!.canEditOrders).toBe(true);
    expect(track!.orders).toEqual([]);
    const loaded = await track!.load();
    expect(loaded).toMatchObject({ on: false, recipientDays: 30, revision: 1 });
    await act(async () => { track!.openOrder('pedido-ficticio'); });
    await redraw();
    await redraw();
    expect(ui.orders).not.toBeNull();
    expect(ui.orders!.initialId).toBe('pedido-ficticio');
    expect(ui.orders!.followOpen).toBe(true);
  });

  it('Preferencias y Existencias abiertas desde Ajustes del taller vuelven a Ajustes del taller (m3)', async () => {
    await makeWorld(['catalogo']);
    await openMore();
    await act(async () => { ui.more!.onOpen('workshopSettings'); });
    await redraw();
    expect(ui.workshopSettings).not.toBeNull();

    await act(async () => { ui.workshopSettings!.onPreferences(); });
    await redraw();
    await redraw();
    expect(ui.prefs).not.toBeNull();

    ui.workshopSettings = null;
    ui.more = null;
    await act(async () => { ui.prefs!.onBack(); });
    await redraw();
    await redraw();
    expect(ui.workshopSettings).not.toBeNull();
    expect(ui.more).toBeNull();

    await act(async () => { ui.workshopSettings!.onStock(); });
    await redraw();
    await redraw();
    expect(ui.purchases).not.toBeNull();
    expect(ui.materials).toBeNull();
    let source: unknown = null;
    await act(async () => { source = await ui.purchases!.load(); });
    expect(source).not.toBeNull();

    const fromSettings = ui.purchases!;
    ui.workshopSettings = null;
    ui.more = null;
    ui.purchases = null;
    await act(async () => { fromSettings.back(); });
    await redraw();
    await redraw();
    expect(ui.workshopSettings).not.toBeNull();
    expect(ui.more).toBeNull();

    const settings = ui.workshopSettings!;
    ui.workshopSettings = null;
    ui.more = null;
    await act(async () => { settings.back(); });
    await redraw();
    expect(ui.more).not.toBeNull();
    const more = ui.more!;
    ui.more = null;
    ui.purchases = null;
    await act(async () => { more.onOpen('supply'); });
    await redraw();
    expect(ui.purchases).not.toBeNull();

    const fromMore = ui.purchases!;
    ui.more = null;
    ui.purchases = null;
    await act(async () => { fromMore.back(); });
    await redraw();
    expect(ui.more).not.toBeNull();
    expect(ui.purchases).toBeNull();
  });

  it('#603: el foco de regreso a Ajustes solo se arma al abrir Compras desde su botón', async () => {
    const world = await makeWorld(['catalogo']);

    // Volver de Compras abierto desde Más no arma foco para Ajustes.
    await openMore();
    await act(async () => { ui.more!.onOpen('supply'); });
    await redraw();
    expect(ui.purchases).not.toBeNull();
    const fromMore = ui.purchases!;
    ui.more = null;
    ui.purchases = null;
    await act(async () => { fromMore.back(); });
    await redraw();
    expect(ui.more).not.toBeNull();
    expect(ui.workshopSettings).toBeNull();

    // Entrada normal a Ajustes: sin señal.
    await act(async () => { ui.more!.onOpen('workshopSettings'); });
    await redraw();
    expect(ui.workshopSettings).not.toBeNull();
    expect(ui.workshopSettings!.focusStockSignal).toBe(0);

    const roundTripFromSettings = async (): Promise<number> => {
      const settings = ui.workshopSettings!;
      ui.workshopSettings = null;
      await act(async () => { settings.onStock(); });
      await redraw();
      expect(ui.purchases).not.toBeNull();
      expect(ui.workshopSettings).toBeNull();
      const purchases = ui.purchases!;
      ui.more = null;
      ui.purchases = null;
      await act(async () => { purchases.back(); });
      await redraw();
      expect(ui.workshopSettings).not.toBeNull();
      expect(ui.purchases).toBeNull();
      expect(ui.more).toBeNull();
      return ui.workshopSettings!.focusStockSignal as number;
    };

    const firstSignal = await roundTripFromSettings();
    expect(firstSignal).toBeGreaterThan(0);

    // La señal no cambia al repintar (p. ej. cambio de tema) mientras sigues en Ajustes.
    await redraw();
    expect(ui.workshopSettings!.focusStockSignal).toBe(firstSignal);

    // Visita repetida: nueva señal para volver a enfocar el disparador.
    const secondSignal = await roundTripFromSettings();
    expect(secondSignal).not.toBe(firstSignal);
    expect(secondSignal).toBeGreaterThan(firstSignal);

    // Saltar a Preferencias desde Ajustes y volver no deja señal pendiente.
    const settingsBeforePrefs = ui.workshopSettings!;
    ui.workshopSettings = null;
    await act(async () => { settingsBeforePrefs.onPreferences(); });
    await redraw();
    expect(ui.prefs).not.toBeNull();
    const prefs = ui.prefs!;
    ui.prefs = null;
    await act(async () => { prefs.onBack(); });
    await redraw();
    expect(ui.workshopSettings).not.toBeNull();
    expect(ui.workshopSettings!.focusStockSignal).toBe(0);

    // Saltar de Compras a Flores e insumos tampoco deja señal para Ajustes.
    const settingsBeforeStock = ui.workshopSettings!;
    ui.workshopSettings = null;
    await act(async () => { settingsBeforeStock.onStock(); });
    await redraw();
    expect(ui.purchases).not.toBeNull();
    const toStock = ui.purchases!;
    ui.purchases = null;
    await act(async () => { toStock.stock(); });
    await redraw();
    expect(ui.materials).not.toBeNull();
    const stock = ui.materials!;
    ui.materials = null;
    await act(async () => { stock.back(); });
    await redraw();
    expect(ui.more).not.toBeNull();

    const moreAfterStock = ui.more!;
    ui.more = null;
    await act(async () => { moreAfterStock.onOpen('workshopSettings'); });
    await redraw();
    expect(ui.workshopSettings).not.toBeNull();
    expect(ui.workshopSettings!.focusStockSignal).toBe(0);

    // Cambio de sesión: se descarta cualquier señal pendiente y la entrada normal no enfoca.
    const settingsForSession = ui.workshopSettings!;
    ui.workshopSettings = null;
    await act(async () => { settingsForSession.onStock(); });
    await redraw();
    expect(ui.purchases).not.toBeNull();
    ui.purchases = null;
    ui.more = null;
    const previousSession = world.api.session as unknown as Record<string, unknown>;
    (world.api as unknown as { session: Record<string, unknown> }).session = {
      ...previousSession,
      dataScope: 'scope-2',
    };
    await redraw();
    expect(ui.purchases).toBeNull();
    expect(ui.workshopSettings).toBeNull();

    await openMore();
    await act(async () => { ui.more!.onOpen('workshopSettings'); });
    await redraw();
    expect(ui.workshopSettings).not.toBeNull();
    expect(ui.workshopSettings!.focusStockSignal).toBe(0);
  });

  it('una colaboradora que abre Personas ve Mi cuenta con sus callbacks (#562)', async () => {
    await makeWorld([]);
    await openMore();
    await act(async () => { ui.more!.onOpen('people'); });
    await redraw();
    expect(ui.peoplePage).not.toBeNull();
    expect(ui.peoplePage!.admin).toBe(false);

    ui.more = null;
    await act(async () => { ui.peoplePage!.onAccount(); });
    await redraw();
    await redraw();
    expect(ui.account).not.toBeNull();
    expect(ui.account!.linked).toBe(true);
    expect(ui.account!.account).toMatchObject({ name: 'Prueba', role: 'colaboradora' });
    expect(ui.account!.onHelp).toBeTypeOf('function');
    expect(ui.workshopSettings).toBeNull();
    expect(ui.more).toBeNull();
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

  it('si se retira el permiso de pedidos, canWrite lo refleja tras el renderizado', async () => {
    const world = await makeWorld(['pedidos']);
    const orders = await openAgenda();
    expect(orders.canWrite!('pedidos')).toBe(true);
    await world.setPermissions([]);
    expect(ui.orders!.canWrite!('pedidos')).toBe(false);
  });

  it('un ctx nuevo no remonta Orders117 ni Clients117 y conserva su estado', async () => {
    const world = await makeWorld(['pedidos']);
    await openAgenda();
    expect(ui.orderMounts).toBe(1);
    await world.setCtx(nextCtx('ctx-2'));
    expect(ui.orderMounts).toBe(1);
    expect(ui.orders).not.toBeNull();

    await act(async () => { ui.frame!.onOpen('clients'); });
    await redraw();
    expect(ui.clientMounts).toBe(1);
    await world.setCtx(nextCtx('ctx-3'));
    expect(ui.clientMounts).toBe(1);
    expect(ui.orders).not.toBeNull();
  });

  it('material: guarda aunque un ctx nuevo llegue a mitad del guardado', async () => {
    const world = await makeWorld(['catalogo']);
    await openMore();
    await act(async () => { ui.more!.onOpen('stock'); });
    await redraw();
    const materials = ui.materials!;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    let entered!: () => void;
    const waiting = new Promise<void>((resolve) => { entered = resolve; });
    const original = world.engine.create.bind(world.engine);
    world.engine.create = (async (...args: Parameters<typeof original>) => {
      entered();
      await gate;
      return await original(...args);
    }) as typeof world.engine.create;

    const saving = materials.save(null, materialInput117({ name: 'Material Nuevo Ficticio' }), undefined);
    await waiting;
    await world.setCtx(nextCtx('ctx-2'));
    release();
    await expect(saving).resolves.toBeUndefined();
    expect((await loadCatalog(world.store)).materials.some((m) => m.name === 'Material Nuevo Ficticio')).toBe(true);
  });

  it('ramo: guarda aunque un ctx nuevo llegue a mitad del guardado', async () => {
    const world = await makeWorld(['catalogo']);
    await saveMaterial117(world.deps, () => true, null, materialInput117());
    const material = (await loadCatalog(world.store)).materials[0]!;
    await openMore();
    await act(async () => { ui.more!.onOpen('catalog'); });
    await redraw();
    const port = ui.bouquets!.port;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    let entered!: () => void;
    const waiting = new Promise<void>((resolve) => { entered = resolve; });
    const original = world.engine.create.bind(world.engine);
    world.engine.create = (async (...args: Parameters<typeof original>) => {
      entered();
      await gate;
      return await original(...args);
    }) as typeof world.engine.create;

    const saving = port.save(null, modelInput117([recipeLine117(material.id)]));
    await waiting;
    await world.setCtx(nextCtx('ctx-2'));
    release();
    const id = await saving;
    expect(id).toBeTruthy();
    expect((await loadCatalog(world.store)).models.map((m) => m.id)).toContain(id);
  });

  it('favorito: guarda aunque un ctx nuevo llegue a mitad del guardado', async () => {
    const world = await makeWorld(['catalogo']);
    await saveMaterial117(world.deps, () => true, null, materialInput117());
    const material = (await loadCatalog(world.store)).materials[0]!;
    await openMore();
    await act(async () => { ui.more!.onOpen('catalog'); });
    await redraw();
    const port = ui.bouquets!.port;
    const id = await port.save(null, modelInput117([recipeLine117(material.id)]));
    const base = (await loadCatalog(world.store)).models.find((m) => m.id === id)!;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    let entered!: () => void;
    const waiting = new Promise<void>((resolve) => { entered = resolve; });
    const original = world.engine.update.bind(world.engine);
    world.engine.update = (async (...args: Parameters<typeof original>) => {
      entered();
      await gate;
      return await original(...args);
    }) as typeof world.engine.update;

    const saving = port.favorite(base);
    await waiting;
    await world.setCtx(nextCtx('ctx-2'));
    release();
    await expect(saving).resolves.toBeUndefined();
    expect((await loadCatalog(world.store)).models.find((m) => m.id === id)?.favorite).toBe(true);
  });

  it('hoja: guarda, aplica y deshace aunque un ctx nuevo llegue a mitad de cada guardado', async () => {
    const world = await makeWorld(['catalogo']);
    await openMore();
    await act(async () => { ui.more!.onOpen('stock'); });
    await redraw();
    const sheet = ui.materials!.sheet!;
    const rows: SheetRow117[] = [{
      name: 'Flor Hoja Ficticia', unit: 'tallo', base: '1.00', kind: 'flor', skip: false,
    }];
    const pause = (original: (...args: any[]) => Promise<any>, key: 'sheetDraft117' | 'materialBatch117') => {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => { release = resolve; });
      let entered!: () => void;
      const waiting = new Promise<void>((resolve) => { entered = resolve; });
      (world.engine as any)[key] = (async (...args: any[]) => {
        entered();
        await gate;
        return await original(...args);
      }) as any;
      return { waiting, release };
    };

    const draftOrig = world.engine.sheetDraft117.bind(world.engine);
    const first = pause(draftOrig as any, 'sheetDraft117');
    const saving = sheet.save(rows);
    await first.waiting;
    await world.setCtx(nextCtx('ctx-2'));
    first.release();
    await expect(saving).resolves.toBeUndefined();

    const batchOrig = world.engine.materialBatch117.bind(world.engine);
    const second = pause(batchOrig as any, 'materialBatch117');
    const applying = sheet.apply(rows, []);
    await second.waiting;
    await world.setCtx(nextCtx('ctx-3'));
    second.release();
    const receipt = await applying;
    expect(receipt).toBeTruthy();

    const third = pause(batchOrig as any, 'materialBatch117');
    const undoing = sheet.undo(receipt);
    await third.waiting;
    await world.setCtx(nextCtx('ctx-4'));
    third.release();
    await expect(undoing).resolves.toBeUndefined();
    expect((await loadCatalog(world.store)).materials.find((m) => m.name === 'Flor Hoja Ficticia')?.active ?? false).toBe(false);
  });
  it('Club Florece web (#566): leer el jardín no pide permiso; canjear pide «pedidos» y sin él no escribe nada', async () => {
    // El Club cierra en una fecha fija: el reloj se queda dentro de su temporada.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-18T18:00:00Z') });
    const world = await makeWorld([]);
    await openMore();
    await frameOpen('clients');
    const club = ui.clients!.people.club;
    expect(club).toBeTruthy();
    const read = await club.load('cliente-ficticia-1');
    expect(read.count).toBe(0);
    expect(read.canRedeem).toBe(false);
    const today = localDate(new Date());
    const day = firstGiftDay(today, giftCalendar117({ ...SEED_SETTINGS }, today))!;
    const pickup = { date: day, time: '12:00', card: '' };
    const before = world.changes();
    await expect(club.redeem('cliente-ficticia-1', 1, pickup)).rejects.toThrow('No tienes permiso para pedidos y pagos');
    await expect(club.undo('cliente-ficticia-1', 'cf-cliente-ficticia-1-1')).rejects.toThrow('No tienes permiso para pedidos y pagos');
    expect(world.changes()).toBe(before);
    vi.stubEnv('EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED', 'true');
    await world.setPermissions(['pedidos']);
    expect(ui.clients!.people.club.canWrite()).toBe(true);
    await expect(ui.clients!.people.club.redeem('cliente-ficticia-1', 1, pickup)).rejects.toThrow('Revisa el jardín. No hay ocho sellos disponibles.');
    expect(await world.store.getMeta('clubFloreceRedemptions')).toBeNull();
  });

  it('Club Florece web (#566): con la pausa P7 el jardín se lee y canjear o deshacer no escriben', async () => {
    const world = await makeWorld(['pedidos']);
    await openMore();
    await frameOpen('clients');
    const club = ui.clients!.people.club;
    expect(club.canWrite()).toBe(false);
    const read = await club.load('cliente-ficticia-1');
    expect(read.count).toBe(0);
    expect(read.canRedeem).toBe(false);
    const today = localDate(new Date());
    const day = firstGiftDay(today, giftCalendar117({ ...SEED_SETTINGS }, today))!;
    const pickup = { date: day, time: '12:00', card: '' };
    const before = world.changes();
    await expect(club.redeem('cliente-ficticia-1', 1, pickup)).rejects.toThrow('No tienes permiso para pedidos y pagos');
    await expect(club.undo('cliente-ficticia-1', 'cf-cliente-ficticia-1-1')).rejects.toThrow('No tienes permiso para pedidos y pagos');
    expect(world.changes()).toBe(before);
    expect(await world.store.getMeta('clubFloreceRedemptions')).toBeNull();
  });

  it('#605: sin permiso de pedidos, la agenda y el detalle regulares conservan la lectura', async () => {
    await makeWorld([]);
    const agenda = await openAgenda();
    expect(agenda.reviewInbox).toBeUndefined();
    expect(agenda.onReviewBack).toBeUndefined();
    expect(agenda.canWrite!('pedidos')).toBe(false);
    await expect(readAgenda117(agenda as unknown as OrdersProps117)).resolves.toEqual([]);
    await expect(agenda.mutate(async () => 'no')).resolves.toBeNull();

    await frameOpen('clients');
    expect(ui.clients).not.toBeNull();
    await act(async () => { ui.clients!.order('pedido-ficticio'); });
    await redraw();
    expect(ui.orders).not.toBeNull();
    expect(ui.orders!.initialId).toBe('pedido-ficticio');
    expect(ui.orders!.reviewInbox).toBeUndefined();
    expect(ui.orders!.onReviewBack).toBeUndefined();
    expect(ui.orders!.canWrite!('pedidos')).toBe(false);
    await expect(readAgenda117(ui.orders as unknown as OrdersProps117)).resolves.toEqual([]);
  });

  it('#605: Más › Pagos por revisar abre la bandeja global y Volver regresa a Más', async () => {
    await makeWorld(['pedidos']);
    await openMore();
    await act(async () => { ui.more!.onOpen('review'); });
    await redraw();

    expect(ui.orders).not.toBeNull();
    expect(ui.orders!.reviewInbox).toBe(true);
    expect(ui.orders!.canWrite!('pedidos')).toBe(true);
    expect(ui.frame!.current).toBe('more');
    const reviewOrders = ui.orders!;
    ui.orders = null;
    ui.more = null;
    const dom = fakeMoreFocusDocument();
    await act(async () => { reviewOrders.onReviewBack(); });
    await redraw();
    expect(ui.more).not.toBeNull();
    expect(ui.orders).toBeNull();
    expect(ui.frame!.current).toBe('more');
    expect(dom.querySelector).toHaveBeenCalledWith(MORE_REVIEW_SELECTOR);
    expect(dom.target.focus).toHaveBeenCalledTimes(1);
  });

  it('#605: sin permiso de pedidos la bandeja desde Más se rechaza, mantiene el regreso y niega mutar', async () => {
    const world = await makeWorld([]);
    await openMore();
    await act(async () => { ui.more!.onOpen('review'); });
    await redraw();

    expect(ui.orders).not.toBeNull();
    expect(ui.orders!.reviewInbox).toBe(true);
    expect(ui.orders!.onReviewBack).toBeTypeOf('function');
    expect(ui.orders!.canWrite!('pedidos')).toBe(false);
    const calls = world.changes();
    const work = vi.fn(async () => 'no');
    const result = await ui.orders!.mutate(work);
    expect(result).toBeNull();
    expect(work).not.toHaveBeenCalled();
    expect(world.changes()).toBe(calls);

    const reviewOrders = ui.orders!;
    ui.orders = null;
    ui.more = null;
    const dom = fakeMoreFocusDocument();
    await act(async () => { reviewOrders.onReviewBack(); });
    await redraw();
    expect(ui.more).not.toBeNull();
    expect(dom.querySelector).toHaveBeenCalledWith(MORE_REVIEW_SELECTOR);
    expect(dom.target.focus).toHaveBeenCalledTimes(1);
  });

  it('#605: revocar pedidos oculta las acciones y cambiar de sesión cierra la bandeja global', async () => {
    const world = await makeWorld(['pedidos']);
    await openMore();
    await act(async () => { ui.more!.onOpen('review'); });
    await redraw();
    expect(ui.orders!.canWrite!('pedidos')).toBe(true);
    await world.setPermissions([]);
    expect(ui.orders!.canWrite!('pedidos')).toBe(false);

    ui.orders = null;
    ui.more = null;
    const previousSession = world.api.session as unknown as Record<string, unknown>;
    (world.api as unknown as { session: Record<string, unknown> }).session = {
      ...previousSession,
      dataScope: 'scope-2',
    };
    await redraw();
    expect(ui.orders).toBeNull();
    expect(ui.more).toBeNull();
  });

  it('#605: Pedidos › detalle conserva su propio regreso y no recibe el modo bandeja global', async () => {
    await makeWorld(['pedidos']);
    const orders = await openAgenda();
    expect(orders.reviewInbox).toBeUndefined();
    expect(orders.onReviewBack).toBeUndefined();
    expect(orders.canWrite!('pedidos')).toBe(true);
  });
});
