import { describe, expect, it } from 'vitest';
import { splitItems545 } from './bundle117';
import { sales117, salesRows117 } from './sales117';
import { purchases117 } from './purchases117';
import { choices545, checkChoices545 } from './additions117';
import { encodeBooking117, readBooking117 } from '../../../shared/src/domain/booking-fields117';
import type { Booking117 } from '../../../shared/src/domain/booking-fields117';
import type { Extra545 } from '../../../shared/src/domain/additions117';
import type { Catalog117 } from '../quote/openEditor117';

import type { OrderRecord } from './repository';
import type { MaterialRecord } from '../catalog/repository';
const sameExtra: Extra545 = { kind: 'same' };

const modelExtra: Extra545 = {
  kind: 'model',
  id: 'otro-unico',
  name: 'Otro',
  size: 'Único',
  price: 2500,
  lines: [
    {
      materialId: 'rose',
      name: 'Rosa',
      recipeUnit: 'pieza',
      qty: '0.5',
      measure: 'paquete',
      unitsPerPackage: 10,
    },
  ],
};

const paidDetail: Extra545 = {
  kind: 'detail',
  name: 'Rosa',
  qty: 2,
  price: 125,
  free: false,
  materialId: 'rose',
  unit: 'pieza',
};

const giftDetail: Extra545 = {
  kind: 'detail',
  name: 'Rosa',
  qty: 1,
  price: 0,
  free: true,
  materialId: 'rose',
  unit: 'pieza',
};

const extras: Extra545[] = [sameExtra, modelExtra, paidDetail, giftDetail];

const roseLine = {
  type: 'material',
  measure: 'unidad',
  qty: '3',
  packagePriceCents: 0,
  unitsPerPackage: 10,
  applyFactor: false,
  materialId: 'rose',
  name: 'Rosa',
  kind: 'flor',
  recipeUnit: 'pieza',
  seasonApplied: false,
};

const roseMaterial = {
  id: 'rose',
  materialId: 'rose',
  name: 'Rosa',
  unit: 'pieza',
  recipeUnit: 'pieza',
  recipeUnits: ['pieza'],
  pack: 10,
  unitsPerPackage: 10,
  active: true,
};

const encodedBooking = encodeBooking117({
  version: '117',
  option: 'rosa-3',
  answeredAt: '2026-12-18T10:00:00.000Z',
  job: 'bundle-117',
  buyer: 'Prueba',
  channel: 'Mostrador',
  zone: 'Centro',
  shift: 'Mañana',
  driver: 'Nadie',
  surprise: false,
  paidAt: null,
  reason: '',
  extras,
} satisfies Booking117);

const stock = { v: 1 as const, modes: [], counts: [], bought: [] };

function makeOrder(state: string) {
  return {
    id: 'o-117',
    quoteId: 'q-117',
    clientId: null,
    modelId: null,
    origin: 'mostrador',
    description: 'Rosa',
    size: '3 pieza',
    folio: 'F-117',
    folioReview: false,
    itemsCents: 5870,
    shippingCents: 101,
    totalCents: 5971,
    state,
    stateHistory: [],
    modality: 'recoleccion',
    deliveryDate: '2026-12-18',
    shiftId: null,
    deliveryTime: null,
    createdAt: '2026-12-18T12:00:00.000Z',
    createdBy: 'test',
    pending: false,
    practice: false,
    lines: [roseLine],
    fields: { booking117: encodedBooking },
  };
}

describe('bundle117 regression', () => {
  it('splits bouquet, same, model and detail lines into total items', () => {
    const lines = splitItems545(5870, ' Rosa ', '3 pieza', extras);

    expect(lines).toEqual([
      { label: 'Rosa · 3 pieza', price: 1560, kind: 'original', free: false },
      { label: 'Rosa · 3 pieza', price: 1560, kind: 'same', free: false },
      { label: 'Otro · Único', price: 2500, kind: 'model', free: false },
      { label: '2 × Rosa', price: 250, kind: 'detail', free: false },
      { label: '1 × Rosa', price: 0, kind: 'detail', free: true },
    ]);
    expect(lines.reduce((sum, line) => sum + line.price, 0)).toBe(5870);

    const order = makeOrder('entregado');
    expect(
      readBooking117((order.fields as Record<string, unknown>)['booking117'])?.extras,
    ).toEqual(extras);
  });

  it('throws on a malformed nonintegral original base', () => {
    expect(() =>
      splitItems545(1001, 'Rosa', '3 pieza', [{ kind: 'same' }]),
    ).toThrow();
  });

  it('counts the order once and ranks prices without details or shipping', () => {
    const rows = salesRows117(
      [makeOrder('entregado') as unknown as OrderRecord],
      [],
      new Map([['o-117', '3 pieza']]),
    );

    expect(sales117(rows, '2026-12-18', '2026-12-18')).toMatchObject({
      kind: 'ok',
      count: 1,
      total: 5971,
      ranking: [
        { label: 'Rosa · 3 pieza', count: 2, total: 3120 },
        { label: 'Otro · Único', count: 1, total: 2500 },
      ],
    });
  });

  it('calculates required material for confirmed orders', () => {
    const report = purchases117(
      {
        orders: [makeOrder('confirmado') as unknown as OrderRecord],
        items: [roseMaterial as unknown as MaterialRecord],
        stock,
        raw: null,
      },
      { from: '2026-12-18', to: '2026-12-18' },
    );

    expect(report.rows.find((row) => row.key === 'rose|pieza')?.required).toBe(1400);
  });

  it('rejects stale model and detail sources against an empty catalog', () => {
    const emptyCtx = {data:{supplies:new Map(),bouquets:[]}} as unknown as Catalog117;

    expect(choices545(emptyCtx)).toEqual([]);
    expect(checkChoices545(emptyCtx, [])).toBe(true);
    expect(checkChoices545(emptyCtx, [modelExtra])).toBe(false);
    expect(checkChoices545(emptyCtx, [paidDetail])).toBe(false);
    expect(checkChoices545(emptyCtx, [giftDetail])).toBe(false);
  });
});
