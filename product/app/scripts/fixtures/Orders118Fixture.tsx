import * as React from 'react';
import { Agenda117 } from '../../src/ui/Agenda117.web';
import { Booking117 } from '../../src/ui/Booking117.web';
import { OrderDetail117 } from '../../src/ui/OrderDetail117.web';
import { MisPedidos118 } from '../../src/ui/MisPedidos118.web';
import { Bin555 } from '../../src/ui/Bin555.web';
import type { BinEntry555, BinScreenPort555 } from '../../src/catalog/bin555';
import type { MisPedidosTab118 } from '../../src/order/misPedidos118';
import { answerStyle117 } from '../../src/ui/answerStyle117';
import { bookingStyle117 } from '../../src/ui/bookingStyle117';
import { agendaStyle117 } from '../../src/ui/agendaStyle117';
import { ordersStyle118 } from '../../src/ui/ordersStyle118';
import { wallStyle118 } from '../../src/ui/wallStyle118';
import { themeStyle117 } from '../../src/ui/themeStyle117';
import { usePrefs117Effect } from '../../src/ui/usePrefs117Effect';
import { PREFERENCES_KEY } from '../../src/platform/preferences-store';
import { Orders117 } from '../../src/ui/Orders117.web';
import { WorkshopFrame117 } from '../../src/ui/WorkshopFrame117';
import { AppLock } from '../../src/ui/sheet';
import { PinLock117 } from '../../src/ui/PinLock117.web';
import { applyShellInert117, clearPin117, createPin117 } from '../../src/ui/pinLock117';
import { applyOrder117 } from '../../src/order/actions117';
import { readAgenda117 } from '../../src/order/agenda117';
import { loadRules117 } from '../../src/ui/EditDelivery117.web';
import { planWallDelivery118 } from '../../src/order/wall118';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { UnlinkedTransport } from '../../src/sync/http-transport';
import { pairedFields117, type Header117, type Origin117 } from '../../../shared/src/domain/paired-quote117';
import type { Pair117, Part117 } from '../../../shared/src/domain/quote-options117';
import { privatePhotos117 } from '../../src/quote/privatePhotos117';
import { confirmFields117, answerFields117 } from '../../../shared/src/domain/sent-fields117';
import type { Confirmation117 } from '../../../shared/src/domain/confirmation117';
import type { Fields } from '../../../shared/src/protocol/types';
import type { AgendaItem117, OrdersProps117 } from '../../src/order/orderTypes117';
import type { ReviewProps117 } from '../../src/ui/reviewProps117';
import type { Catalog117 } from '../../src/quote/openEditor117';
import type { useOrders117 } from '../../src/ui/useOrders117';
import type { OrderRecord } from '../../src/order/repository';
import { paymentFields } from '../../src/order/payments';

const NOW = '2026-12-21T18:00:00.000Z';
const FIXED_CLOCK_118 = Date.parse(NOW);

// El fixture usa fechas sintéticas fijas (21 dic 2026). Fijar el reloj del navegador evita que el
// recorrido cambie de día si se ejecuta después de medianoche, sin tocar el reloj de la app real.
function freezeFixtureClock118(): void {
  if ((globalThis as { __macaFixtureClock118?: boolean }).__macaFixtureClock118) return;
  (globalThis as { __macaFixtureClock118?: boolean }).__macaFixtureClock118 = true;
  const RealDate = Date;
  function FixtureDate118(this: unknown, ...args: unknown[]): string | Date {
    if (!new.target) return new RealDate(FIXED_CLOCK_118).toString();
    return Reflect.construct(RealDate, args.length === 0 ? [FIXED_CLOCK_118] : args) as Date;
  }
  Object.assign(FixtureDate118, { now: () => FIXED_CLOCK_118, parse: RealDate.parse, UTC: RealDate.UTC });
  FixtureDate118.prototype = RealDate.prototype;
  globalThis.Date = FixtureDate118 as unknown as DateConstructor;
}
freezeFixtureClock118();

function makeQuoteFields(workshop: string, proposal: string): Fields {
  const owner: Origin117 = { workshop, proposal, session: 's' };
  const scope = { ...owner, option: 'b', revision: 0 };
  const part: Part117 = {
    id: 'b', model: null, size: 'Normal',
    recipe: {
      scope,
      rows: [{
        id: 'row-b',
        line: {
          type: 'material', measure: 'unidad', qty: '6', materialId: 'm1', name: 'Rosa ficticia', kind: 'flor',
          recipeUnit: 'tallo', packagePriceCents: 2000, unitsPerPackage: 1, applyFactor: true,
          seasonApplied: false, note: '',
        },
      }],
    },
    intent: { kind: 'fixed', cents: 100000, source: 'typed', reason: '' },
    status: 'ready', description: 'Ramo ficticio de muestra', photoKey: null,
  };
  const pair: Pair117 = {
    scope, parts: [part], budget: 120000,
    factors: [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }],
  };
  const header: Header117 = { createdBy: 'u1', createdAt: NOW, entry: 'presupuesto', useSeasonPrices: false };
  const draft = pairedFields117(pair, scope, header, {
    job: 'Encargo ficticio', channel: 'WhatsApp', names: [{ option: 'b', name: 'Ramo ficticio de muestra' }],
  });
  if (!draft) throw new Error('draft');
  const confirmation: Confirmation117 = {
    version: 'v1', percent: 50, terms: 'Términos ficticios', how: 'En el mensaje', folio: 'D1-0001',
    options: [{ option: 'b', size: 'Normal', source: 'none', key: null }],
  };
  const confirmed = confirmFields117(draft, owner, confirmation, '2026-12-20T18:00:00.000Z', '2026-12-27');
  if (!confirmed) throw new Error('confirmed');
  const answered = answerFields117(confirmed, owner, {
    version: 'v1', option: 'b', kind: 'accepted', at: '2026-12-20T19:00:00.000Z',
  });
  if (!answered) throw new Error('answered');
  return { ...answered, clientId: 'clienta-ficticia-1' };
}

function BookingFixture(): React.ReactElement {
  const [props, setProps] = React.useState<(ReviewProps117 & { back: () => void }) | null>(null);
  const store = React.useMemo(() => new MemoryRecordStore(), []);
  const photos = React.useMemo(() => privatePhotos117(store, null), [store]);
  const deps = React.useMemo(() => {
    let next = 0;
    const newId = () => `id-${++next}`;
    return {
      store,
      engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'device-ficticio', deviceCode: 'D1' }, newId),
      author: 'u1', now: () => NOW, newId,
    };
  }, [store]);
  React.useEffect(() => {
    let alive = true;
    void (async () => {
      const quote = makeQuoteFields('w', 'propuesta-ficticia');
      await store.applyPullPage([
        { entity: 'setting', id: SETTING_ID, revision: 1, lastOpId: null, updatedBy: null, seq: 1, deleted: false, fields: { ...SEED_SETTINGS } },
        { entity: 'client', id: 'clienta-ficticia-1', revision: 1, lastOpId: null, updatedBy: null, seq: 2, deleted: false, fields: { createdBy: 'u1', createdAt: NOW, name: 'Lía Ficticia', phone: '+525550000001', channel: 'whatsapp', notes: null } },
        { entity: 'quote', id: 'propuesta-ficticia', revision: 3, lastOpId: null, updatedBy: null, seq: 3, deleted: false, fields: quote },
      ], {});
      if (!alive) return;
      const ctx = { key: 'ctx', data: { workshop: 'w', sessionKey: 's', bouquets: [], supplies: new Map(), photos: new Map() } } as unknown as Catalog117;
      const props: ReviewProps117 = {
        port: { deps, current: () => true },
        ctx, proposal: 'propuesta-ficticia', base: quote,
        photos, night: false, big: false, current: () => true,
        reserve: async () => null, write: async () => null,
        mutate: async (work) => await work(deps, () => true),
        close() {},
      };
      setProps({ ...props, back() {} });
    })();
    return () => { alive = false; };
  }, [deps, photos, store]);
  if (!props) return <div data-testid="booking-loading">Cargando apartar…</div>;
  return <Booking117 {...props} />;
}

function agendaRows(): AgendaItem117[] {
  const states: OrderRecord['state'][] = ['confirmado', 'en_produccion', 'listo', 'en_camino', 'entregado', 'cancelado'];
  const days = ['2026-12-20', '2026-12-21', '2026-12-21', '2026-12-22', '2026-12-21', '2026-12-21'];
  return states.map((state, index) => {
    const order: OrderRecord = {
      id: `pedido-${index}`, quoteId: `q-${index}`, clientId: 'clienta-ficticia-1', modelId: null, origin: 'propio',
      description: 'Ramo ficticio de muestra', folio: `D1-000${index + 1}`, folioReview: false, itemsCents: 100000,
      shippingCents: index % 2 === 0 ? 0 : 4500, totalCents: index % 2 === 0 ? 100000 : 104500,
      state, stateHistory: [], modality: index % 2 === 0 ? 'recoleccion' : 'envio', deliveryDate: days[index] ?? '2026-12-21',
      shiftId: null, deliveryTime: index % 2 === 0 ? '12:00' : null, createdAt: NOW, createdBy: 'u1',
      pending: false, practice: false, lines: [], fields: { state, stateHistory: '[]' },
    };
    return {
      order,
      meta: {
        buyer: ['Lía Ficticia', 'Rosa Ficticia', 'Ana Ficticia', 'Marta Ficticia', 'Elena Ficticia', 'Sofía Ficticia'][index] ?? 'Clienta',
        channel: index % 2 === 0 ? 'WhatsApp' : 'Mostrador', job: 'Encargo ficticio', zone: index % 2 === 0 ? '' : 'Centro',
        shift: index % 2 === 0 ? '' : '16:00', driver: '', option: '', receivedBy: '', answeredAt: NOW, reason: '', surprise: false, extras: [],
      } as unknown as AgendaItem117['meta'],
      payments: [], paid: index === 0 ? 50000 : index === 4 ? 104500 : 0,
      balance: index === 0 ? 50000 : index === 4 ? 0 : 104500,
      turn: index % 2 === 0 ? '12:00' : '16:00', stage: state, photoKey: null, blocked: false,
    };
  });
}

function detailItem(cancelled: boolean): AgendaItem117 {
  const state: OrderRecord['state'] = cancelled ? 'cancelado' : 'listo';
  const fields: OrderRecord['fields'] = cancelled
    ? { state, stateHistory: JSON.stringify([{ from: 'confirmado', to: 'cancelado', at: NOW, by: 'u1' }]), cancelledAt: NOW, cancelOutcome: 'credito', cancelNote: 'Acuerdo ficticio' }
    : { state, stateHistory: '[]', recipientName: 'Ana Ficticia', recipientPhone: '+525550000009' };
  const order: OrderRecord = {
    id: 'pedido-ficticio', quoteId: 'q-1', clientId: 'clienta-ficticia-1', modelId: null, origin: 'propio',
    description: 'Ramo ficticio de muestra', folio: 'D1-0001', folioReview: false, itemsCents: 100000,
    shippingCents: 0, totalCents: 100000, state, stateHistory: cancelled ? [{ from: 'confirmado', to: 'cancelado', at: NOW, by: 'u1' }] : [],
    modality: 'recoleccion', deliveryDate: '2026-12-21', shiftId: null, deliveryTime: '12:00',
    createdAt: NOW, createdBy: 'u1', pending: false, practice: false, lines: [], fields,
  };
  return {
    order,
    meta: { buyer: 'Lía Ficticia', channel: 'WhatsApp', job: 'Encargo ficticio', zone: '', shift: '', driver: '', option: '', receivedBy: '', answeredAt: NOW, reason: '', surprise: false, extras: [] } as unknown as AgendaItem117['meta'],
    payments: cancelled
      ? [{ id: 'p1', orderId: order.id, amountCents: 40000, method: 'efectivo', effectiveDate: '2026-12-20', createdAt: NOW, createdBy: 'u1', note: null, reverses: null, replaces: null }]
      : [{ id: 'p1', orderId: order.id, amountCents: 50000, method: 'transferencia', effectiveDate: '2026-12-20', createdAt: NOW, createdBy: 'u1', note: null, reverses: null, replaces: null }],
    paid: cancelled ? 40000 : 50000, balance: cancelled ? 60000 : 50000,
    turn: '12:00', stage: state, photoKey: null, blocked: false,
  };
}

class ReceiptMemoryStore118 extends MemoryRecordStore {
  // Simula el acuse del servidor: la última op local queda como lastOpId del registro canónico (como en dispositivo vinculado).
  override async saveLocalMutation(
    record: Parameters<MemoryRecordStore['saveLocalMutation']>[0],
    op: Parameters<MemoryRecordStore['saveLocalMutation']>[1],
    meta: Parameters<MemoryRecordStore['saveLocalMutation']>[2] = {},
    companions: Parameters<MemoryRecordStore['saveLocalMutation']>[3] = [],
  ): Promise<number> {
    const seq = await super.saveLocalMutation(record, op, meta, companions);
    const current = await this.getRecord(record.entity, record.id);
    if (current && !current.deleted) {
      await this.applyPullPage([{ ...current, lastOpId: op.opId }], {});
    }
    return seq;
  }
}

function liveRecord(entity: 'order' | 'payment' | 'setting' | 'orderMarks118', id: string, fields: Fields): { entity: 'order' | 'payment' | 'setting' | 'orderMarks118'; id: string; revision: number; lastOpId: null; updatedBy: null; seq: number; deleted: false; fields: Fields } {
  return { entity, id, revision: 1, lastOpId: null, updatedBy: null, seq: 1, deleted: false, fields };
}

function livePlatformFields(patch: Fields = {}): Fields {
  return {
    origin: 'plataforma', originRef: 'P-2001', buyer: 'Rosa Ficticia', description: 'Ramo ficticio de muestra',
    folio: 'D1-0011', createdAt: NOW, createdBy: 'u1',
    lines: JSON.stringify([{ type: 'ajuste', label: 'Ramo ficticio de muestra', amountCents: 100000, applyFactor: false }]),
    itemsCents: 100000, shippingCents: 0, totalCents: 100000, modality: 'recoleccion', deliveryDate: '2026-12-21',
    deliveryTime: '12:00', state: 'confirmado', stateHistory: '[]', ...patch,
  };
}

/** Fixture vivo para la evidencia local de #656: usa los mismos escritores y guardas de #648 sobre un almacén en memoria. */
function ParedLive118({ night, still }: { night: boolean; still: boolean }): React.ReactElement {
  const [props, setProps] = React.useState<OrdersProps117 | null>(null);
  const [locked, setLocked] = React.useState(false);
  const surfaceRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    applyShellInert117(surfaceRef.current, locked);
  }, [locked]);
  React.useEffect(() => {
    let alive = true;
    void (async () => {
      const store = new ReceiptMemoryStore118();
      const delivered = livePlatformFields({
        originRef: 'P-2002', folio: 'D1-0012', buyer: 'Elena Ficticia', state: 'entregado',
        deliveredAt: '2026-12-21T16:00:00.000Z', deliveryCapturedAt: '2026-12-21T16:05:00.000Z',
        deliveryCapturedBy: 'u1', receiverName: 'Persona Ficticia',
        deliveryHistory: JSON.stringify([{
          deliveredAt: '2026-12-21T16:00:00.000Z', deliveryCapturedAt: '2026-12-21T16:05:00.000Z',
          deliveryCapturedBy: 'u1', receiverName: 'Persona Ficticia', receiverRelation: null,
        }]),
      });
      const records = [
        liveRecord('setting', SETTING_ID, { ...SEED_SETTINGS }),
        liveRecord('order', 'pared-1', livePlatformFields({ originRef: 'P-2001', folio: 'D1-0011' })),
        liveRecord('payment', 'pago-1', paymentFields({ amountCents: 40000, method: 'efectivo', effectiveDate: '2026-12-20' }, 'pared-1', 'u1', NOW)),
        liveRecord('order', 'pared-late', livePlatformFields({ originRef: 'P-2003', folio: 'D1-0013', buyer: 'Ana Ficticia', deliveryDate: '2026-12-20' })),
        liveRecord('order', 'pared-done', delivered),
        liveRecord('payment', 'pago-2', paymentFields({ amountCents: 100000, method: 'transferencia', effectiveDate: '2026-12-20' }, 'pared-done', 'u1', NOW)),
        liveRecord('order', 'pared-paid', livePlatformFields({ originRef: 'P-2004', folio: 'D1-0014', buyer: 'Marta Ficticia', deliveryDate: '2026-12-22' })),
        liveRecord('payment', 'pago-3', paymentFields({ amountCents: 100000, method: 'efectivo', effectiveDate: '2026-12-20' }, 'pared-paid', 'u1', NOW)),
      ];
      await store.applyPullPage(records, {});
      let nextId = 0;
      const deps = {
        store,
        engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, () => `live-${++nextId}`),
        author: 'u1', now: () => NOW, newId: () => `live-${++nextId}`,
      };
      const snapshot = async () => {
        const current = await store.listRecords();
        const orders = current.filter((record) => record.entity === 'order' && !record.deleted)
          .map((record) => ({
            id: record.id, state: record.fields.state, deliveryDate: record.fields.deliveryDate,
            totalCents: record.fields.totalCents, ruleOverrides: record.fields.ruleOverrides ?? null,
            revision: record.revision, lastOpId: record.lastOpId,
          }))
          .sort((a, b) => String(a.id).localeCompare(String(b.id)));
        const payments = current.filter((record) => record.entity === 'payment' && !record.deleted)
          .map((record) => ({ id: record.id, fields: record.fields }))
          .sort((a, b) => String(a.id).localeCompare(String(b.id)));
        const marks = current.filter((record) => record.entity === 'orderMarks118' && !record.deleted)
          .map((record) => ({ id: record.id, fields: record.fields }));
        return { orders, payments, marks };
      };
      let remoteId = 0;
      const remoteDeps = {
        store,
        engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'remoto', deviceCode: 'L0' }, () => `remoto-${++remoteId}`),
        author: 'otra-sesion', now: () => NOW, newId: () => `remoto-${++remoteId}`,
      };
      const common = {
        ctx: { data: { workshop: 'w', sessionKey: 's', bouquets: [], supplies: new Map(), photos: new Map() } } as unknown as Catalog117,
        photos: privatePhotos117(store, null),
        current: () => true,
        home: () => undefined,
        canWrite: () => true,
        isAdmin: true,
        recorder: 'Ana Ficticia',
        receivers: ['Ana Ficticia'],
      };
      const liveProps = {
        ...common,
        port: { deps, current: () => true },
        mutate: async <T,>(work: (runDeps: typeof deps, live?: () => boolean) => Promise<T>) => await work(deps, () => true),
      } as unknown as OrdersProps117;
      const remoteProps = {
        ...common,
        port: { deps: remoteDeps, current: () => true },
        mutate: async <T,>(work: (runDeps: typeof remoteDeps, live?: () => boolean) => Promise<T>) => await work(remoteDeps, () => true),
      } as unknown as OrdersProps117;
      const remoteChangeDelivery = async (orderId: string, deliveryDate: string) => {
        const row = (await readAgenda117(remoteProps)).find((entry) => entry.order.id === orderId);
        if (!row) throw new Error('Sin pedido');
        const rules = await loadRules117(remoteProps, row);
        const plan = planWallDelivery118(row, deliveryDate, '2026-12-21', rules, NOW);
        if (!plan.ok) throw new Error(plan.reason || 'No se pudo cambiar la entrega');
        const written = await applyOrder117(remoteProps, row, plan.action);
        if (!written || !('orderId' in written) || written.status !== 'pending') throw new Error('La otra sesión no pudo guardar');
        return await snapshot();
      };
      clearPin117();
      const pin = await createPin117('1234', '1234');
      if (!pin.ok) throw new Error(pin.error);
      if (alive) {
        (window as unknown as { __pared118?: unknown }).__pared118 = {
          snapshot,
          remoteChangeDelivery,
          lock: () => setLocked(true),
          pinReady: true,
        };
        setProps(liveProps);
      }
    })();
    return () => {
      alive = false;
      delete (window as unknown as { __pared118?: unknown }).__pared118;
      clearPin117();
    };
  }, []);
  if (props === null) return <div data-testid="pared-loading">Cargando pedidos…</div>;
  return (
    <AppLock locked={locked}>
      <style>{themeStyle117 + answerStyle117 + bookingStyle117 + agendaStyle117 + ordersStyle118 + wallStyle118}</style>
      <div ref={surfaceRef} className="answer117 orders118" data-testid="pared-live-shell" style={{ display: 'flex', flexDirection: 'column' }}>
        <WorkshopFrame117
          variant118
          current="agenda"
          onOpen={() => undefined}
          night={night}
          reducedMotion={still}
          textScale={1}
          accountName="Ana Ficticia"
          alerts={1}
          late={1}
        >
          <Orders117 {...props} />
        </WorkshopFrame117>
      </div>
      {locked ? <PinLock117 name="Ana Ficticia" onUnlock={() => setLocked(false)} onForgot={() => undefined} /> : null}
    </AppLock>
  );
}

export function Orders118Fixture({ Gate: _Gate }: { Gate: unknown }): React.ReactElement {
  void _Gate;
  const params = new URLSearchParams(window.location.search);
  const screen = params.get('screen') ?? 'agenda';
  const night = params.get('night') === '1';
  const still = params.get('still') === '1';
  React.useState(() => {
    try {
      const previous = localStorage.getItem(PREFERENCES_KEY);
      const raw = previous ? JSON.parse(previous) as Record<string, unknown> : {};
      const style = params.get('style');
      const change = params.get('change');
      const next: Record<string, unknown> = {
        ...raw,
        appearance: night ? 'night' : 'day',
        audio: false,
        vibration: false,
        reduceMotion: still,
        large: false,
        pin: false,
        presentationView: 'grouped',
      };
      delete next.agendaStyle;
      delete next.agendaPhoneStyle;
      delete next.tarjeta;
      delete next.agtel;
      delete next.postItChange;
      delete next.cambio;
      if (style && ['corcho', 'pizarra', 'kraft', 'libreta', 'casillas', 'foto'].includes(style)) next.agendaStyle = style;
      if (change && ['arranca', 'colorea', 'encima'].includes(change)) next.postItChange = change;
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next));
    } catch {
      // Sin localStorage el fixture sigue con Day/Corcho.
    }
    document.body.dataset.actions = '';
    return true;
  });
  usePrefs117Effect();
  React.useEffect(() => {
    document.body.classList.toggle('zoomed', params.get('scale') === '2');
    return () => {
      document.body.classList.remove('zoomed');
    };
  }, [params]);

  if (screen === 'pared-live') {
    return <ParedLive118 night={night} still={still} />;
  }

  if (screen === 'booking') {
    return <div className="orders118"><style>{themeStyle117}</style><BookingFixture /></div>;
  }
  const photoStore = privatePhotos117(new MemoryRecordStore(), null);
  const base = {
    port: {
      deps: {
        author: 'u1', now: () => NOW,
        store: {
          getRecord: async () => ({
            deleted: false,
            fields: {
              title: 'Ramo ficticio de muestra', status: 'aceptada', finalPriceCents: 100000,
              lines: JSON.stringify([{ type: 'ajuste', label: 'Ramo ficticio de muestra', amountCents: 100000, applyFactor: false }]),
            },
          }),
        },
      },
      current: () => true,
    },
    ctx: {}, photos: photoStore, current: () => true, mutate: async () => null, home() {}, recorder: 'Ana Ficticia',
    receivers: ['Ana Ficticia'], isAdmin: true, canWrite: () => true,
  } as unknown as OrdersProps117;
  if (screen === 'mis-pedidos' || screen === 'mis-archivados' || screen === 'mis-cancelados') {
    const tab: MisPedidosTab118 = screen === 'mis-archivados' ? 'archivados' : screen === 'mis-cancelados' ? 'cancelados' : 'entregados';
    const rows = agendaRows();
    const marks: Array<[string, Partial<AgendaItem117['order']>]> = [
      ['pedido-0', { state: 'confirmado' }],
      ['pedido-1', { state: 'en_produccion' }],
      ['pedido-2', { state: 'listo' }],
      ['pedido-3', { state: 'en_camino' }],
      ['pedido-4', { state: 'entregado', archivedAt118: null }],
      ['pedido-5', { state: 'cancelado', cancelledAt118: NOW }],
    ];
    void marks;
    const delivered = rows.filter((row) => row.order.state === 'entregado');
    const cancelled = rows.filter((row) => row.order.state === 'cancelado').map((row) => ({
      ...row,
      order: { ...row.order, cancelledAt118: NOW, fields: { ...row.order.fields, cancelledAt: NOW, cancelOutcome: 'credito' } },
    }));
    const archived = delivered.map((row) => ({
      ...row,
      order: { ...row.order, archivedAt118: NOW, fields: { ...row.order.fields } },
    }));
    const load = async () => [
      ...rows.filter((row) => row.order.state !== 'entregado' && row.order.state !== 'cancelado'),
      ...delivered,
      ...archived,
      ...cancelled,
    ];
    return (
      <div className="orders118">
        <style>{themeStyle117 + ordersStyle118}</style>
        <MisPedidos118 props={base} load={load} openOrder={() => undefined} admin initialTab={tab} />
      </div>
    );
  }
  if (screen === 'papelera') {
    const entry = (patch: Partial<BinEntry555>): BinEntry555 => ({
      kind: 'order', id: 'x', name: 'Ficticio', folio: null, recipient: null, since: NOW, retired: false,
      outcome: null, returnsTo: null, advanceAgain: false, refundCents: 0, refundReceipts: [],
      state: null, deliveryDate: null, ...patch,
    });
    const entries: BinEntry555[] = [
      entry({ kind: 'order', id: 'p1', name: 'Ramo ficticio de muestra', folio: 'D1-0001', recipient: 'LA-a Ficticia', binnedByMark: true, state: 'entregado', deliveryDate: '2026-12-21' }),
      entry({ kind: 'quote', id: 'q1', name: 'Ramo ficticio de la cotización', quoteStatus: 'enviada', binnedByMark: true, since: '2026-12-21T16:00:00.000Z' }),
      entry({ kind: 'client', id: 'c1', name: 'LA-a Ficticia', since: '2026-12-21T15:00:00.000Z' }),
      entry({ kind: 'model', id: 'm1', name: 'Ramo Luna ficticio', since: '2026-12-21T14:00:00.000Z' }),
      entry({ kind: 'material', id: 's1', name: 'Rosa ficticia', since: '2026-12-21T13:00:00.000Z' }),
    ];
    const port: BinScreenPort555 = {
      load: async () => entries,
      admin: true,
      restore: async () => ({ status: 'pending', opId: 'op-fixture' }),
      reactivate: async () => ({ status: 'pending', opId: 'op-fixture', returnsTo: 'confirmado' }),
      restoreState: async () => ({ status: 'pending', opId: 'op-fixture' }),
      reactivateState: async () => ({ status: 'pending', opId: 'op-fixture' }),
    };
    return (
      <div className="answer117 book117 orders117 orders118">
        <style>{themeStyle117}</style>
        <Bin555 port={port} snapshot="fixture" back={() => undefined} />
      </div>
    );
  }
  const props = base;
  const h = {
    rows: agendaRows(), selected: null, busy: false, error: '', notice: '', conflictId: '',
    open() {}, back() {}, refresh() {}, dismissNotice: async () => true,
    run: async () => true, runOn: async () => true, lastError: () => '', writeDeferred: async () => true,
  } as unknown as ReturnType<typeof useOrders117>;
  return (
    <div className="answer117 book117 orders117 orders118" data-testid="orders-shell">
      <style>{themeStyle117 + answerStyle117 + bookingStyle117 + agendaStyle117 + ordersStyle118 + wallStyle118}</style>
      {screen === 'comanda' ? <OrderDetail117 props={props} h={h} item={detailItem(false)} /> : null}
      {screen === 'cancel' ? <OrderDetail117 props={props} h={h} item={detailItem(true)} /> : null}
      {screen === 'agenda' ? <div className="wrap"><Agenda117 props={props} h={h} /></div> : null}
    </div>
  );
}
