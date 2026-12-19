import { describe, expect, it, vi } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { encodeBooking117 } from '../../../shared/src/domain/booking-fields117';
import { localDate } from '../../../shared/src/domain/quote';
import { paymentFields } from './payments';
import { UnlinkedTransport } from '../sync/http-transport';
import type { CatalogDeps } from '../catalog/repository';
import type { ReviewProps117 } from '../ui/reviewProps117';
import type { Catalog117 } from '../quote/openEditor117';
import type { Booked117 } from './book117';

const agreed = vi.hoisted(() => ({
  snapshot: { itemsCents: 1000, description: 'Ramo ficticio', lines: '[]', clientId: null, modelId: null, variantId: null, imageKeys: '[]', imageNotes: '{}' },
  folio: null, version: 'v1', option: 'a', answeredAt: '2026-01-01T10:00:00.000Z',
  name: 'Ramo ficticio', size: '', job: '', channel: 'WhatsApp', photoKey: null, percent: 50,
}));

vi.mock('../../../shared/src/domain/booking117', () => ({
  agreedOrder117: () => agreed,
  matchesAgreed117: () => true,
}));

import { reverseBook117 } from './book117';

const now = '2026-01-01T10:00:00.000Z';

async function seedStore(store: MemoryRecordStore, deps: CatalogDeps) {
  const booking = encodeBooking117({
    version: 'v1', option: 'a', answeredAt: now, job: '', buyer: 'Prueba ficticia',
    channel: 'WhatsApp', zone: '', shift: '', driver: '', surprise: false,
    paidAt: now, reason: '',
  })!;
  const initial = paymentFields({
    amountCents: 1000, method: 'efectivo', effectiveDate: localDate(new Date(now)), note: null,
  }, 'o1', deps.author, now);
  const records: LocalRecord[] = [
    {
      entity: 'setting', id: SETTING_ID, revision: 1, lastOpId: null, updatedBy: null, seq: 1,
      deleted: false, fields: { ...SEED_SETTINGS },
    },
    {
      entity: 'quote', id: 'q1', revision: 1, lastOpId: null, updatedBy: null, seq: 2,
      deleted: false, fields: { status: 'enviada' },
    },
    {
      entity: 'order', id: 'o1', revision: 1, lastOpId: null, updatedBy: null, seq: 3,
      deleted: false,
      fields: {
        quoteId: 'q1', createdAt: now, createdBy: deps.author, totalCents: 1000,
        folio: 'D1-0001', description: 'Ramo ficticio', deliveryDate: '2026-01-10',
        modality: 'recoleccion', deliveryTime: '12:00', origin: 'propio', state: 'confirmado',
        booking117: booking,
      },
    },
    {
      entity: 'payment', id: 'p1', revision: 1, lastOpId: null, updatedBy: null, seq: 4,
      deleted: false, fields: initial,
    },
  ];
  await store.applyPullPage(records, {});
}

describe('reverseBook117 después de encolar', () => {
  it('si la vista cambia al encolar la reversa, devuelve el pedido guardado y no falla', async () => {
    const store = new MemoryRecordStore();
    let next = 0;
    const newId = () => `rev-${++next}`;
    const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId);
    const deps: CatalogDeps = { store, engine, author: 'uid-ficticio', now: () => now, newId };
    await seedStore(store, deps);
    const originalAppend = engine.appendPayment.bind(engine);
    let current = true;
    engine.appendPayment = (async (...args: Parameters<typeof originalAppend>) => {
      const result = await originalAppend(...args);
      current = false;
      return result;
    }) as typeof engine.appendPayment;

    const props = {
      port: { deps, current: () => true },
      ctx: { key: 'ctx-1', data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' } } as unknown as Catalog117,
      proposal: 'q1',
      base: {},
      photos: {},
      night: false,
      big: false,
      current: () => current,
      reserve: async () => null,
      write: async () => null,
      mutate: async <T,>(work: (d: CatalogDeps, live?: () => boolean) => Promise<T>) => work(deps, () => true),
      close: () => {},
    } as unknown as ReviewProps117;
    const order: Booked117 = {
      id: 'o1', folio: 'D1-0001', name: 'Ramo ficticio', buyer: 'Prueba ficticia',
      day: '2026-01-10', delivery: 'Recoge en tienda · 12:00', total: 1000, paid: 1000, balance: 0,
      payment: {
        id: 'p1', orderId: 'o1', amountCents: 1000, method: 'efectivo',
        effectiveDate: localDate(new Date(now)), createdAt: now, createdBy: 'uid-ficticio', note: null, reverses: null,
      },
    };

    const after = await reverseBook117(props, order);

    expect(after.payment).toBeNull();
    expect(after.paid).toBe(0);
    expect(after.balance).toBe(1000);
    expect(await store.listPending()).toHaveLength(1);
  });
});
