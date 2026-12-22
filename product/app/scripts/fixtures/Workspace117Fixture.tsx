import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { QuoteWorkspace117 } from '../../src/ui/QuoteWorkspace117';
import { workshopCatalog117, type Workshop117 } from '../../src/quote/workshopCatalog117';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { AppLock } from '../../src/ui/sheet';
import type { Handoff117 } from '../../src/quote/workspace117';
import { QuoteDesk117 } from '../../src/ui/QuoteDesk117';
import type { Port117 } from '../../src/quote/saveEditor117';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../../src/sync/http-transport';
import { reviewFactory117 } from '../../src/shell/reviewFactory117';
import type { SessionApi } from '../../src/shell/useSession';

type Fields = Record<string, string | boolean | number | null>;

const AUTHOR = 'synthetic-author';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

const HEAD: {
  job: string;
  clientName: string | null;
  channel: string;
  channels: readonly string[];
} = {
  job: '',
  clientName: null,
  channel: 'Instagram',
  channels: ['WhatsApp', 'Instagram', 'Mostrador', 'Teléfono'],
};

const ROOT_STYLE = { flex: 1 };

const record = (
  entity: LocalRecord['entity'],
  id: string,
  fields: Fields,
): LocalRecord => ({
  entity,
  id,
  revision: 0,
  lastOpId: null,
  updatedBy: null,
  seq: 0,
  deleted: false,
  fields: {
    createdBy: AUTHOR,
    createdAt: CREATED_AT,
    ...fields,
  },
});

const settingFields = (): Fields => ({
  factors: JSON.stringify([
    { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true },
    { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false },
    { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false },
  ]),
  depositPercent: 20,
  leadTimeHours: 24,
  shifts: JSON.stringify([
    { id: 'day', label: 'Day', start: '08:00', end: '18:00', weekdays: [1] },
  ]),
  cancelWindowHours: 24,
  settleBeforeShipping: true,
  retentionClientMonths: 12,
  retentionRecipientDays: 30,
  retentionOpenQuoteDays: 90,
});

const materialFields = (name: string, packagePriceCents: number): Fields => ({
  name,
  kind: 'flor',
  recipeUnit: 'pieza',
  packagePriceCents,
  unitsPerPackage: 1,
  applyFactor: true,
  active: true,
  synonyms: JSON.stringify([]),
  notes: 'synthetic-notes',
});

const modelFields = (
  name: string,
  recipe: readonly unknown[],
  variants: readonly unknown[],
): Fields => ({
  name,
  active: true,
  recipe: JSON.stringify(recipe),
  variants: JSON.stringify(variants),
});

const syntheticRecords = (): LocalRecord[] => [
  record('setting', 'global', settingFields()),
  record('material', 's1', materialFields('Rosa roja', 200)),
  record('material', 's2', materialFields('Lirio', 300)),
  record(
    'model',
    'a1',
    modelFields(
      'Aurora',
      [
        {
          materialId: 's1',
          measure: 'unidad',
          qty: '2',
          alternatives: [],
        },
      ],
      [{ id: 'g', label: 'Grande', multiplier: '3' }],
    ),
  ),
  record(
    'model',
    'b1',
    modelFields(
      'Brisa',
      [
        {
          materialId: 's2',
          measure: 'unidad',
          qty: '1',
          alternatives: [],
        },
      ],
      [],
    ),
  ),
];

const makeHost = (epoch: number, offline: boolean): Workshop117 => ({
  workshop: `w${epoch}`,
  session: `s${epoch}`,
  key: `k${epoch}`,
  dateLabel: 'Jueves, 17 de diciembre',
  save: offline ? 'offline' : 'local',
  season: false,
  feed: {
    today: [],
    drafts: [],
    waiting: [],
    review: [],
    pending: 0,
  },
  sales: [],
});

type LabParams = {
  night: boolean;
  textScale: number | undefined;
  offline: boolean;
};

type Live = {
  epoch: number;
  locked: boolean;
  gate: number;
};

const readParams = (): LabParams => {
  if (typeof window === 'undefined') {
    return { night: false, textScale: undefined, offline: false };
  }
  const query = new URLSearchParams(window.location.search);
  const rawScale = query.get('scale');
  const parsedScale = rawScale === null ? Number.NaN : Number(rawScale);
  return {
    night: query.get('night') === '1',
    textScale:
      Number.isFinite(parsedScale) && parsedScale > 0 ? parsedScale : undefined,
    offline: query.get('offline') === '1',
  };
};

const writeDataset = (
  epoch: number,
  count: number,
  last: string,
  workshop: string,
  parts: number,
  rev: number,
): void => {
  if (typeof document === 'undefined') return;
  const body = document.body;
  if (!body) return;
  const data = body.dataset;
  data.epoch = String(epoch);
  data.n = String(count);
  data.last = last;
  data.scope = workshop;
  data.parts = String(parts);
  data.rev = String(rev);
};

export function Workspace117Fixture({
  Gate,
}: {
  Gate?: unknown;
}): React.ReactElement {
  void Gate;

  const [params] = useState<LabParams>(readParams);
  const [epoch, setEpoch] = useState(0);
  const [cloneCount, setCloneCount] = useState(0);
  const [revision, setRevision] = useState(0);
  const [storage, setStorage] = useState(0);
  const [locked, setLocked] = useState(false);
  const [gate, setGate] = useState(0);
  const [latest, setLatest] = useState<Handoff117['state'] | null>(null);
  const [handoffCount, setHandoffCount] = useState(0);
  const [lastKind, setLastKind] = useState('');

  const records = useMemo(syntheticRecords, []);
  const catalog = useMemo(() => {
    const value = workshopCatalog117(records, {
      ...makeHost(epoch, params.offline),
      key: 'k' + epoch + '-' + revision,
    });
    if (value === null) throw Error('invalid synthetic catalog');
    if (revision > 0 && new URLSearchParams(window.location.search).get('drift') === '1') return {
      ...value,
      data: {
        ...value.data,
        factors: value.data.factors.map((f) => ({ ...f, label: f.label + '!' })),
      },
    };
    return value;
  }, [cloneCount, epoch, params.offline, records, revision]);

  const epochRef = useRef(epoch);
  const lockedRef = useRef(locked);
  const currentRef = useRef<Live | null>(null);
  const countRef = useRef(0);
  const previousRef = useRef<Handoff117['state'] | null>(null);
  const onSuspend = (previous: Handoff117['state']): void => {
    previousRef.current = previous;
    document.body.dataset.held = String(previous.binding?.pair.parts.length ?? 0);
    document.body.dataset.times = String(Number(document.body.dataset.times ?? 0) + 1);
  };
  const idRef = useRef(0);

  const live = useMemo<Live>(
    () => ({ epoch, locked, gate }),
    [epoch, locked, gate],
  );

  epochRef.current = epoch;
  lockedRef.current = locked;
  currentRef.current = live;

  const nextId = useCallback((): string => {
    idRef.current += 1;
    return `id-${idRef.current}`;
  }, []);

const query = new URLSearchParams(typeof window!=='undefined'?window.location.search:'');
const desk = query.get('desk')==='1';
const readFail = query.get('readFail')==='1';
const slow = query.get('slow')==='1';
const writeFail = query.get('writeFail')==='1';

  const port = useMemo<Port117>(() => {
    const store = new MemoryRecordStore();
    // #597 · Con ?review=1 la revisión lee el ajuste y los ramos del store, como en la entrada web.
    if (query.get('review') === '1') void store.applyPullPage(records.map((item) => ({ ...item, fields: { ...item.fields } })), {});
    if (writeFail) {
      store.saveLocalMutation = () => {
        throw Error('synthetic write failure');
      };
    }
    if (readFail) {
      store.listRecords = () => {
        throw Error('synthetic read failure');
      };
    }
    if (slow) {
      const originalGetRecord = store.getRecord.bind(store);
      store.getRecord = async (...args) => {
        await new Promise<void>((resolve) => setTimeout(resolve, 600));
        return originalGetRecord(...args);
      };
    }
    const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, nextId);
    const deps = { store, engine, author: AUTHOR, now: () => CREATED_AT, newId: nextId };
    return {
      deps,
      current: (ctx) => epochRef.current === epoch && !lockedRef.current && ctx.data.workshop === 'w' + epoch && ctx.data.sessionKey === 's' + epoch,
    };
  }, [epoch, nextId, readFail, records, slow, storage, writeFail]);
  // #597 · ?review=1 da al escritorio la fábrica de revisión, como en la entrada web: «Revisar mensaje» y «Apartar
  // pedido» abren sus pantallas. ?noOrders=1 quita el permiso de pedidos.
  const review = query.get('review') === '1';
  const noOrders = query.get('noOrders') === '1';
  const reviewFactory = useMemo(() => {
    if (!review) return undefined;
    const session = {
      dataScope: 's' + epoch, store: port.deps.store, engine: port.deps.engine, author: AUTHOR,
      linkedCode: null, images: null, accounts: null,
    };
    const api = {
      session,
      account: null,
      people: [],
      change: async <T,>(work: (deps: Port117['deps']) => Promise<T>, dataScope?: string): Promise<T> => {
        if (dataScope !== undefined && dataScope !== session.dataScope) throw Error('otra sesión');
        return await work(port.deps);
      },
    } as unknown as SessionApi;
    return reviewFactory117(api, port, catalog, { can: (permission) => !(noOrders && permission === 'pedidos') });
  }, [review, noOrders, port, catalog, epoch]);
  const promoDay = useMemo(() => ({ current: '2026-12-15' }), []);
  const promoOffers = useMemo(() => ({
    workshop: catalog.data.workshop,
    sessionKey: catalog.data.sessionKey,
    catalogKey: catalog.key,
    items: [
      { id: 'of1', name: 'Temporada', pct: '12.5', from: '2026-12-10', to: '2026-12-15' },
      { id: 'of2', name: 'Vencida', pct: '20', from: '2026-12-01', to: '2026-12-14' },
    ],
    today: () => promoDay.current,
  }), [catalog]);
  useEffect(() => {
    const onPromoDay = () => {
      promoDay.current = promoDay.current === '2026-12-15' ? '2026-12-16' : '2026-12-15';
    };
    const onPromoAlter = () => {
    const promo = promoOffers.items[0];
    if (promo) promo.pct = '20';
    };
    window.addEventListener('promo-day', onPromoDay);
    window.addEventListener('promo-alter', onPromoAlter);
    return () => {
      window.removeEventListener('promo-day', onPromoDay);
      window.removeEventListener('promo-alter', onPromoAlter);
    };
  }, [promoOffers]);
  const stablePort = useMemo(() => ({ ...port }), [port, cloneCount]);
  useEffect(() => {
    const onDeskStorage = () => setStorage((n) => n + 1);
    window.addEventListener('desk-storage', onDeskStorage);
    return () => window.removeEventListener('desk-storage', onDeskStorage);
  }, []);

  const onHandoff = useCallback(
    (handoff: Handoff117): void => {
      const current = currentRef.current;
      if (
        current === null ||
        current !== live ||
        current.locked ||
        current.epoch !== epochRef.current
      ) {
        return;
      }

      const nextCount = countRef.current + 1;
      countRef.current = nextCount;

      const input = handoff.input;
      const last = input.kind === 'editor' ? input.event.kind : input.kind;

      setHandoffCount(nextCount);
      setLastKind(last);
      setLatest(handoff.state);

      writeDataset(
        current.epoch,
        nextCount,
        last,
        handoff.state.ctx.data.workshop,
        handoff.state.binding?.pair.parts.length ?? 0,
        handoff.state.binding?.pair.scope.revision ?? 0,
      );
    },
    [live],
  );

  useEffect(() => {
    currentRef.current = live;
    return () => {
      if (currentRef.current === live) currentRef.current = null;
    };
  }, [live]);

  useEffect(() => {
    const state = latest;
    writeDataset(
      epoch,
      handoffCount,
      lastKind,
      state ? state.ctx.data.workshop : catalog.data.workshop,
      state?.binding?.pair.parts.length ?? 0,
      state?.binding?.pair.scope.revision ?? 0,
    );
  }, [catalog, epoch, handoffCount, lastKind, latest]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onLock = (): void => {
      if (lockedRef.current) return;
      lockedRef.current = true;
      currentRef.current = null;
      setLocked(true);
      setGate((value) => value + 1);
    };

    const onUnlock = (): void => {
      if (!lockedRef.current) return;
      lockedRef.current = false;
      currentRef.current = null;
      setLocked(false);
      setGate((value) => value + 1);
    };

    const onReset = (): void => {
      const next = epochRef.current + 1;
      epochRef.current = next;
      currentRef.current = null;
      countRef.current = 0;
      previousRef.current = null;
      setEpoch(next);
      setCloneCount(0);
      setRevision(0);
      setHandoffCount(0);
      setLastKind('');
      setLatest(null);
      document.body.dataset.held = '0';
      writeDataset(next, 0, '', `w${next}`, 0, 0);
    };

    const onClone = (): void => {
      setCloneCount((value) => value + 1);
    };
    const onRefresh = (): void => {
      setRevision((value) => value + 1);
    };

    window.addEventListener('workspace-lock', onLock);
    window.addEventListener('workspace-unlock', onUnlock);
    window.addEventListener('workspace-reset', onReset);
    window.addEventListener('workspace-clone', onClone);
    window.addEventListener('workspace-refresh', onRefresh);

    return () => {
      window.removeEventListener('workspace-lock', onLock);
      window.removeEventListener('workspace-unlock', onUnlock);
      window.removeEventListener('workspace-reset', onReset);
      window.removeEventListener('workspace-clone', onClone);
      window.removeEventListener('workspace-refresh', onRefresh);
    };
  }, []);

  return (
    <View style={ROOT_STYLE}>
      <AppLock locked={locked}>
        {desk ? (
          <QuoteDesk117
            ctx={catalog}
            night={params.night}
            textScale={params.textScale}
            accountName={null}
            alerts={0}
            late={0}
            reducedMotion={false}
            locked={locked}
            head={query.get('defaults') === '1' ? { ...HEAD, job: 'Evento', channel: 'WhatsApp' } : HEAD}
            nextId={nextId}
            onHandoff={onHandoff}
            onSuspend={onSuspend}
            port={stablePort}
            reviewFactory={reviewFactory}
            {...(review ? { canBook117: !noOrders } : {})}
            canSaveModel117={query.get('noCatalog') !== '1'}
            offers={query.get('promo') === '1' ? promoOffers : undefined}
          />
        ) : (
          <QuoteWorkspace117
            ctx={catalog}
            night={params.night}
            textScale={params.textScale}
            accountName={null}
            alerts={0}
            late={0}
            reducedMotion={false}
            locked={locked}
            head={HEAD}
            nextId={nextId}
            onHandoff={onHandoff}
            onSuspend={onSuspend}
          />
        )}
      </AppLock>
    </View>
  );
}
