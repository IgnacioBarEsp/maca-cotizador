import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import type { CatalogDeps } from '../catalog/repository';
import type { Catalog117 } from '../quote/openEditor117';
import type { ReviewProps117 } from '../ui/reviewProps117';
import type { Port117 } from '../quote/saveEditor117';
import { pairedFields117, type Header117, type Origin117 } from '../../../shared/src/domain/paired-quote117';
import { confirmFields117, answerFields117 } from '../../../shared/src/domain/sent-fields117';
import { startBook117 } from './bookingRules117';
import { submitBook117 } from './book117';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { saveClient, loadQuotes } from '../quote/repository';
import type { Pair117, Part117 } from '../../../shared/src/domain/quote-options117';
import type { Confirmation117 } from '../../../shared/src/domain/confirmation117';
import type { Fields } from '../../../shared/src/protocol/types';

const now = '2026-01-01T10:00:00.000Z';
const past = '2025-12-31T10:00';
const day = '2026-01-10';

function quoteFields(): Fields {
  const owner: Origin117 = { workshop: 'taller-ficticio', proposal: 'propuesta-1', session: 'scope-1' };
  const scope = { ...owner, option: 'b', revision: 0 };
  const part: Part117 = {
    id: 'b', model: null, size: null,
    recipe: {
      scope,
      rows: [{
        id: 'row-b',
        line: {
          type: 'material', measure: 'unidad', qty: '2', materialId: 'm1', name: 'Rosa', kind: 'flor',
          recipeUnit: 'pieza', packagePriceCents: 300, unitsPerPackage: 1, applyFactor: true,
          seasonApplied: false, note: 'nota privada',
        },
      }],
    },
    intent: { kind: 'fixed', cents: 1560, source: 'typed', reason: 'motivo privado' },
    status: 'ready',
    description: 'Ramo ficticio',
    photoKey: null,
  };
  const pair: Pair117 = {
    scope,
    parts: [part],
    budget: 70000,
    factors: [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }],
  };
  const header: Header117 = {
    createdBy: 'uid-ficticio', createdAt: now, entry: 'presupuesto', useSeasonPrices: false,
  };
  const draft = pairedFields117(pair, scope, header, {
    job: 'Encargo ficticio', channel: 'WhatsApp', names: [{ option: 'b', name: 'Ramo ficticio' }],
  });
  if (!draft) throw new Error('draft');
  const confirmation: Confirmation117 = {
    version: 'v1', percent: 50, terms: 'Términos ficticios', how: 'En el mensaje', folio: 'D1-0001',
    options: [{ option: 'b', size: '', source: 'none', key: null }],
  };
  const confirmed = confirmFields117(draft, owner, confirmation, '2025-12-20T18:00:00.000Z', '2025-12-27');
  if (!confirmed) throw new Error('confirmed');
  const answered = answerFields117(confirmed, owner, {
    version: 'v1', option: 'b', kind: 'accepted', at: '2025-12-21T10:00:00.000Z',
  });
  if (!answered) throw new Error('answered');
  return answered;
}

function setup(overrides: Fields = {}) {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'device-1', deviceCode: 'D1' }, newId);
  const deps: CatalogDeps = { store, engine, author: 'uid-ficticio', now: () => now, newId };
  const base = { ...quoteFields(), ...overrides };
  const portLive = { value: true };
  const port: Port117 = { deps, current: () => portLive.value };
  let allowed = true;
  const ctx = { key: 'ctx-1', data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' } } as unknown as Catalog117;
  const props: ReviewProps117 = {
    port, ctx, proposal: 'propuesta-1', base,
    photos: {} as ReviewProps117['photos'], night: false, big: false,
    current: () => portLive.value,
    canWrite: (permission) => permission !== 'pedidos' || allowed,
    reserve: async () => null,
    write: async () => null,
    mutate: async (work) => {
      if (!allowed) return null;
      return await work(deps, () => allowed && portLive.value);
    },
    close() {},
  };
  return {
    store, deps, props, base, newId,
    setAllowed: (value: boolean) => { allowed = value; },
    init: async () => {
      await store.applyPullPage([
        { entity: 'setting', id: SETTING_ID, revision: 1, lastOpId: null, updatedBy: null, seq: 1, deleted: false, fields: { ...SEED_SETTINGS } },
        { entity: 'quote', id: 'propuesta-1', revision: 1, lastOpId: null, updatedBy: null, seq: 2, deleted: false, fields: base },
      ], { ordersCapability: 'orders-v1' });
    },
  };
}

describe('submitBook117 con store real', () => {
  it('crea el pedido y su anticipo en el store real y devuelve lo guardado', async () => {
    const s = setup();
    await s.init();
    const a = {
      snapshot: { itemsCents: 1560 }, folio: 'D1-0001', version: 'v1', option: 'b',
      answeredAt: '2025-12-21T10:00:00.000Z', name: 'Ramo ficticio', size: '',
      job: 'Encargo ficticio', channel: 'WhatsApp', percent: 50, photoKey: null,
    };
    const rules = {
      delivery: {
        shifts: [{ id: 't1', label: 'Turno 1', weekdays: [0, 1, 2, 3, 4, 5, 6], start: '10:00', end: '18:00' }],
        zones: [{ id: 'z', name: 'Centro', suggestedCents: 0 }],
        noDeliveryDates: [],
      },
      leadHours: 24,
    };
    const form = { ...startBook117(a, rules, now), day, buyer: 'Clienta Ficticia', amt: '15.60', at: past };

    const result = await submitBook117(s.props, form);

    expect('saved' in result).toBe(true);
    if (!('saved' in result)) throw new Error('saved');
    expect(result.saved.folio).toBe('D1-0001');
    expect(result.saved.paid).toBe(1560);
    expect(result.saved.balance).toBe(0);
    const records = await s.store.listRecords();
    expect(records.some((record) => record.entity === 'order' && record.fields.quoteId === 'propuesta-1')).toBe(true);
    expect(records.some((record) => record.entity === 'payment' && record.fields.amountCents === 1560)).toBe(true);
    for (const record of records) {
      if (record.entity === 'order' || record.entity === 'payment') {
        expect(validateRecord(record.entity, record.fields)).toBeNull();
      }
    }
  });

  it('si se retira el permiso de pedidos a mitad, falla con el aviso de permiso y no crea nada', async () => {
    const s = setup();
    await s.init();
    const baseProps = s.props;
    const props: ReviewProps117 = {
      ...baseProps,
      mutate: async () => {
        s.setAllowed(false);
        return null;
      },
    };
    const a = {
      snapshot: { itemsCents: 1560 }, folio: 'D1-0001', version: 'v1', option: 'b',
      answeredAt: '2025-12-21T10:00:00.000Z', name: 'Ramo ficticio', size: '',
      job: 'Encargo ficticio', channel: 'WhatsApp', percent: 50, photoKey: null,
    };
    const rules = {
      delivery: {
        shifts: [{ id: 't1', label: 'Turno 1', weekdays: [0, 1, 2, 3, 4, 5, 6], start: '10:00', end: '18:00' }],
        zones: [{ id: 'z', name: 'Centro', suggestedCents: 0 }],
        noDeliveryDates: [],
      },
      leadHours: 24,
    };
    const form = { ...startBook117(a, rules, now), day, buyer: 'Clienta Ficticia', amt: '15.60', at: past };
    await expect(submitBook117(props, form)).rejects.toThrow('No tienes permiso para pedidos y pagos. Pide a una administradora que te lo active.');
    expect((await s.store.listRecords()).some((record) => record.entity === 'order')).toBe(false);
  });

  it('si la sesión cambia antes de escribir no deja pedido, pago ni cambio de cotización', async () => {
    const s = setup();
    await s.init();
    const beforeQuote = await s.store.getRecord('quote', 'propuesta-1');
    const props: ReviewProps117 = {
      ...s.props,
      mutate: async (work) => await work(s.deps, () => false),
    };
    const a = {
      snapshot: { itemsCents: 1560 }, folio: 'D1-0001', version: 'v1', option: 'b',
      answeredAt: '2025-12-21T10:00:00.000Z', name: 'Ramo ficticio', size: '',
      job: 'Encargo ficticio', channel: 'WhatsApp', percent: 50, photoKey: null,
    };
    const rules = {
      delivery: {
        shifts: [{ id: 't1', label: 'Turno 1', weekdays: [0, 1, 2, 3, 4, 5, 6], start: '10:00', end: '18:00' }],
        zones: [{ id: 'z', name: 'Centro', suggestedCents: 0 }], noDeliveryDates: [],
      },
      leadHours: 24,
    };
    const form = { ...startBook117(a, rules, now), day, buyer: 'Clienta Ficticia', amt: '15.60', at: past };
    await expect(submitBook117(props, form)).rejects.toThrow('sesión cambió');
    const records = await s.store.listRecords();
    expect(records.some((record) => record.entity === 'order' || record.entity === 'payment')).toBe(false);
    expect(await s.store.getRecord('quote', 'propuesta-1')).toEqual(beforeQuote);
    expect((await s.store.listPending()).filter((entry) => entry.op.entity === 'order' || entry.op.entity === 'payment')).toEqual([]);
  });

  it('valida antes de escribir y no deja pedido, pago ni cambio de cotización si el importe es inválido', async () => {
    const s = setup({ clientId: 'clienta-vieja' });
    await s.init();
    const newClient = await saveClient(s.deps, null, {
      name: 'Clienta Nueva Ficticia', phone: '5550000001', channel: 'facebook', notes: '',
    });
    if (newClient.status !== 'saved') throw new Error('clienta');
    const a = {
      snapshot: { itemsCents: 1560, clientId: 'clienta-vieja' }, folio: 'D1-0001', version: 'v1', option: 'b',
      answeredAt: '2025-12-21T10:00:00.000Z', name: 'Ramo ficticio', size: '',
      job: 'Encargo ficticio', channel: 'WhatsApp', percent: 50, photoKey: null,
    };
    const rules = {
      delivery: {
        shifts: [{ id: 't1', label: 'Turno 1', weekdays: [0, 1, 2, 3, 4, 5, 6], start: '10:00', end: '18:00' }],
        zones: [{ id: 'z', name: 'Centro', suggestedCents: 0 }],
        noDeliveryDates: [],
      },
      leadHours: 24,
    };
    const beforeQuote = await s.store.getRecord('quote', 'propuesta-1');
    const bad = {
      ...startBook117(a, rules, now),
      day, buyer: 'Clienta Nueva Ficticia', clientId: newClient.id,
      clientChannel: 'facebook' as const, channel: 'Mostrador' as const,
      amt: '99.00', at: past,
    };
    await expect(submitBook117(s.props, bad)).rejects.toThrow();
    const records = await s.store.listRecords();
    expect(records.some((record) => record.entity === 'order')).toBe(false);
    expect(records.some((record) => record.entity === 'payment')).toBe(false);
    expect(await s.store.getRecord('quote', 'propuesta-1')).toEqual(beforeQuote);
    const pending = await s.store.listPending();
    expect(pending.filter((entry) => entry.op.entity === 'order' || entry.op.entity === 'payment')).toEqual([]);
  });

  it('usa el id real de la clienta en el pedido y actualiza la cotización en el mismo lote', async () => {
    const s = setup({ clientId: 'clienta-vieja' });
    await s.init();
    const newClient = await saveClient(s.deps, null, {
      name: 'Clienta Nueva Ficticia', phone: '5550000001', channel: 'facebook', notes: '',
    });
    if (newClient.status !== 'saved') throw new Error('clienta');
    const a = {
      snapshot: { itemsCents: 1560, clientId: 'clienta-vieja' }, folio: 'D1-0001', version: 'v1', option: 'b',
      answeredAt: '2025-12-21T10:00:00.000Z', name: 'Ramo ficticio', size: '',
      job: 'Encargo ficticio', channel: 'WhatsApp', percent: 50, photoKey: null,
    };
    const rules = {
      delivery: {
        shifts: [{ id: 't1', label: 'Turno 1', weekdays: [0, 1, 2, 3, 4, 5, 6], start: '10:00', end: '18:00' }],
        zones: [{ id: 'z', name: 'Centro', suggestedCents: 0 }],
        noDeliveryDates: [],
      },
      leadHours: 24,
    };
    const form = {
      ...startBook117(a, rules, now),
      day, buyer: 'Clienta Nueva Ficticia', clientId: newClient.id,
      clientChannel: 'facebook' as const, channel: 'Mostrador' as const,
      hour: '16:00', phone: '5550000001',
      amt: '15.60', at: past,
    };
    const result = await submitBook117(s.props, form);
    expect('saved' in result).toBe(true);
    if (!('saved' in result)) throw new Error('saved');
    expect(result.saved.paid).toBe(1560);
    const records = await s.store.listRecords();
    const order = records.find((record) => record.entity === 'order')!;
    expect(order.fields.clientId).toBe(newClient.id);
    const quote = records.find((record) => record.entity === 'quote')!;
    expect(quote.fields.clientId).toBe(newClient.id);
    expect(quote.fields.draft117).toBe(s.base.draft117);
    const pending = await s.store.listPending();
    const orderOp = pending.find((entry) => entry.op.entity === 'order')!.op;
    expect(orderOp.bookingClient117).toMatchObject({ clientId: newClient.id });
    expect(orderOp.initialPayment?.fields.amountCents).toBe(1560);
    expect(records.some((record) => record.entity === 'payment')).toBe(true);
    for (const record of records) {
      if (record.entity === 'order' || record.entity === 'payment' || record.entity === 'client') {
        expect(validateRecord(record.entity, record.fields)).toBeNull();
      }
    }
    const book = await loadQuotes(s.store);
    expect(book.clients.filter((client) => client.name === 'Clienta Nueva Ficticia')).toHaveLength(1);
  });

  it('un reintento con la misma clienta ya guardada reutiliza su id y no crea otra ficha', async () => {
    const s = setup({ clientId: 'clienta-vieja' });
    await s.init();
    const newClient = await saveClient(s.deps, null, {
      name: 'Clienta Nueva Ficticia', phone: '5550000001', channel: 'facebook', notes: '',
    });
    if (newClient.status !== 'saved') throw new Error('clienta');
    const duplicate = await saveClient(s.deps, null, {
      name: 'Otra Ficticia', phone: '5550000001', channel: 'facebook', notes: '',
    });
    expect(duplicate).toMatchObject({ status: 'duplicate', client: { id: newClient.id } });
    const clients = (await loadQuotes(s.store)).clients.filter((client) => client.phone?.includes('5550000001'));
    expect(clients).toHaveLength(1);
  });
});
