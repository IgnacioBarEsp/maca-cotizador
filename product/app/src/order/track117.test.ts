import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { storedNumbers } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { META, SyncEngine, type Transport } from '../../../shared/src/protocol/engine';
import { ORDERS_CAPABILITY, type Fields } from '../../../shared/src/protocol/types';
import type { CatalogDeps } from '../catalog/repository';
import type { QuoteDraft } from '../quote/repository';
import { IndexedDbRecordStore } from '../storage/indexeddb-store';
import { convertOrder, defaultDelivery, readOrder, type OrderRecord, type OrderSource } from './repository';
import {
  TRACK_CHANGED117,
  findTrackOrder117,
  loadTrackSetting117,
  orderTrack117,
  saveOrderTrack117,
  saveTrackNew117,
  trackExpired117,
  trackLink117,
  trackPhotos117,
  trackStateLabel117,
  trackViewLink117,
} from './track117';

const now = '2026-12-18T12:00:00.000Z';
const PHOTO_A = 'a'.repeat(32);
const PHOTO_B = 'b'.repeat(32);
const lines: QuoteDraft['lines'] = [{ type: 'ajuste', label: 'Envoltura ficticia', amountCents: 500, applyFactor: false }];
const draft: QuoteDraft = {
  ...storedNumbers(lines, [{ id: 'base', label: 'Base', multiplier: '2', isBase: true }], 500),
  title: 'Ramo ficticio', id: null, base: null, entry: 'modelo', status: 'borrador', lines,
  modelId: null, variantId: null, clientId: null, useSeasonPrices: false, finalReason: null, shareImage: false,
  finalPriceCents: 500, manualPriceReferenceCents: null, budgetCents: null,
};
const source: OrderSource = { kind: 'counter', id: 'quote-ficticia', draft };

const offline: Transport = {
  async push() {
    return { status: 200, body: { epoch: '', results: [] } };
  },
  async pull() {
    return { status: 200, body: { epoch: '', records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY] } };
  },
};

async function fixture(setting: Fields | null = { ...SEED_SETTINGS }) {
  const store = await IndexedDbRecordStore.open(`seguimiento-${crypto.randomUUID()}`, new IDBFactory());
  await store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
  if (setting) {
    await store.applyPullPage([{ entity: 'setting', id: SETTING_ID, fields: setting, revision: 3, lastOpId: null, updatedBy: null, seq: 1, deleted: false }], {});
  }
  const newId = () => crypto.randomUUID();
  const deps: CatalogDeps = { store, newId, now: () => now, author: 'uid-ficticio', engine: new SyncEngine(store, offline, { deviceId: 'dev-ficticio', deviceCode: 'D3' }, newId) };
  return deps;
}

async function storedOrder(deps: CatalogDeps, id: string): Promise<OrderRecord> {
  const order = readOrder(await deps.store.getRecord('order', id));
  if (!order) throw new Error('sin pedido');
  return order;
}

const live = () => true;

async function withTrackingWrites<T>(work: () => Promise<T>): Promise<T> {
  const previous = process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
  process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = 'true';
  try {
    return await work();
  } finally {
    if (previous === undefined) delete process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
    else process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = previous;
  }
}

describe('seguimiento del pedido en el dispositivo (#560)', () => {
  it('lee y guarda el switch del taller sobre la revisión leída', async () => {
    const deps = await fixture({ ...SEED_SETTINGS, retentionRecipientDays: 30 });
    const base = await loadTrackSetting117(deps, live);
    expect(base).toEqual({ on: false, recipientDays: 30, revision: 3 });
    await withTrackingWrites(async () => {
      const saved = await saveTrackNew117(deps, live, base, true);
      expect(saved.on).toBe(true);
      expect((await deps.store.getRecord('setting', SETTING_ID))?.fields.trackNew117).toBe(true);
      await expect(saveTrackNew117(deps, live, base, false)).rejects.toThrow('Los ajustes cambiaron');
    });
    await expect(loadTrackSetting117(deps, () => false)).rejects.toThrow('La sesión cambió');
  });

  it('enciende, cambia la foto y apaga un pedido; rechaza un pedido que cambió', () => withTrackingWrites(async () => {
    const deps = await fixture();
    await convertOrder(deps, 'pedido-1', source, defaultDelivery(new Date(now)));
    await deps.store.applyPullPage([
      { entity: 'quote', id: 'quote-ficticia', fields: { shareImage: true, sharePhotoKey: PHOTO_A }, revision: 1, lastOpId: null, updatedBy: null, seq: 10, deleted: false },
    ], {});
    const first = await storedOrder(deps, 'pedido-1');
    await saveOrderTrack117(deps, live, first, { on: true, photoKey: PHOTO_A });
    const second = await storedOrder(deps, 'pedido-1');
    expect(orderTrack117(second.fields, null, new Date(now))).toEqual({ on: true, photoKey: PHOTO_A, code: null, expired: false });
    await expect(saveOrderTrack117(deps, live, first, { on: false })).rejects.toThrow(TRACK_CHANGED117);
    await saveOrderTrack117(deps, live, second, { on: false, photoKey: PHOTO_A });
    expect((await storedOrder(deps, 'pedido-1')).fields.track117).toBe(`{"on":false,"photoKey":"${PHOTO_A}"}`);
    // A disallowed photo is never sent by the app.
    const third = await storedOrder(deps, 'pedido-1');
    await saveOrderTrack117(deps, live, third, { on: true, photoKey: PHOTO_B });
    expect((await storedOrder(deps, 'pedido-1')).fields.track117).toBe('{"on":true}');
  }));

  it('la foto del ramo nunca es una foto de referencia', async () => {
    const deps = await fixture();
    await deps.store.applyPullPage([
      { entity: 'model', id: 'ramo', fields: { photoKey: PHOTO_A }, revision: 1, lastOpId: null, updatedBy: null, seq: 2, deleted: false },
    ], {});
    const onlyModel = await trackPhotos117(deps, { modelId: 'ramo' });
    expect(onlyModel.bouquet).toBe(PHOTO_A);
    expect([...onlyModel.allowed]).toEqual([PHOTO_A]);
    await deps.store.applyPullPage([
      { entity: 'model', id: 'ramo', fields: { photoKey: PHOTO_A }, revision: 2, lastOpId: null, updatedBy: null, seq: 3, deleted: false },
      { entity: 'quote', id: 'cot', fields: { imageKeys: JSON.stringify([PHOTO_A]), shareImage: true, sharePhotoKey: PHOTO_B }, revision: 1, lastOpId: null, updatedBy: null, seq: 4, deleted: false },
    ], {});
    const reference = await trackPhotos117(deps, { modelId: 'ramo' });
    expect(reference.bouquet).toBeNull();
    expect([...reference.allowed]).toEqual([]);
    const shared = await trackPhotos117(deps, { modelId: 'ramo', quoteId: 'cot' });
    expect(shared.bouquet).toBe(PHOTO_B);
    expect([...shared.allowed]).toEqual([PHOTO_B]);
    expect((await trackPhotos117(deps, { modelId: 'ramo', imageKeys: JSON.stringify([PHOTO_A]) })).bouquet).toBeNull();
    expect((await trackPhotos117(deps, {})).bouquet).toBeNull();
  });

  it('el plazo termina con los datos retirados o pasado el plazo de Reglas y precios', () => {
    const at = new Date(now);
    expect(trackExpired117({ state: 'listo' }, null, at)).toBe(false);
    expect(trackExpired117({ state: 'listo', anonymizedAt: now }, 30, at)).toBe(true);
    expect(trackExpired117({ state: 'entregado', deliveredAt: '2026-12-10T12:00:00.000Z' }, 30, at)).toBe(false);
    expect(trackExpired117({ state: 'entregado', deliveredAt: '2026-11-01T12:00:00.000Z' }, 30, at)).toBe(true);
    expect(trackExpired117({ state: 'cancelado' }, 30, at)).toBe(true);
    expect(trackExpired117({ state: 'entregado', deliveredAt: '2026-12-10T12:00:00.000Z' }, null, at)).toBe(true);
    const late = JSON.stringify({ deliveredAt: { v: '2026-11-01T12:00:00.000Z', at: '2026-12-10T12:00:00.000Z' } });
    expect(trackExpired117({ state: 'entregado', deliveredAt: '2026-11-01T12:00:00.000Z' }, 30, at, late)).toBe(false);
    expect(orderTrack117({ state: 'entregado', deliveredAt: '2026-11-01T12:00:00.000Z' }, 30, at, late).expired).toBe(false);
    expect(orderTrack117({ state: 'entregado', deliveredAt: '2026-11-01T12:00:00.000Z' }, 30, at).expired).toBe(true);
  });

  it('nombra el estado como v1.17 y arma los enlaces con el código en el fragmento', async () => {
    expect(trackStateLabel117('entregado', 'recoleccion')).toBe('Recogido');
    expect(trackStateLabel117('entregado', 'envio')).toBe('Entregado');
    expect(trackStateLabel117('confirmado', 'envio')).toBe('Apartado');
    expect(trackStateLabel117('en_produccion', 'envio')).toBe('En preparación');
    expect(trackLink117('https://taller.example/', 'BCD1234567')).toBe('https://taller.example/seguimiento#acceso=BCD1234567');
    expect(trackViewLink117('https://taller.example', 'D3-0001', 'BCD1234567')).toBe('https://taller.example/seguimiento#acceso=BCD1234567&folio=D3-0001');
    expect(trackViewLink117('https://taller.example', null, null)).toBe('https://taller.example/seguimiento');
    const deps = await fixture();
    const order = await convertOrder(deps, 'pedido-1', source, defaultDelivery(new Date(now)));
    expect(findTrackOrder117(` ${order.folio.toLowerCase()} `, [order])?.id).toBe('pedido-1');
    expect(findTrackOrder117('D9-9999', [order])).toBeNull();
  });
});
