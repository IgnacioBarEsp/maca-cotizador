import { describe, expect, it } from 'vitest';
import type { MaterialRecord } from '../catalog/repository';
import type { OrderRecord } from './repository';
import { FUTURE_TRIM_MS_541, changeStock541, purchases117 } from './purchases117';
import type { ShelfRow541, Source541, View541 } from './purchaseTypes117';
import type { Mode541, Stock541 } from '../../../shared/src/domain/shelf117';

const MS = (iso: string): number => Date.parse(iso);

function material(id: string, name: string, unit: string, pack: number): MaterialRecord {
  const record = {
    id,
    materialId: id,
    name,
    unit,
    recipeUnit: unit,
    recipeUnits: [unit],
    pack,
    unitsPerPackage: pack,
    active: true,
  };
  return record as unknown as MaterialRecord;
}

function orderLine(
  materialId: string,
  name: string,
  recipeUnit: string,
  qty: string,
  measure: 'unidad' | 'paquete',
  unitsPerPackage: number,
): OrderRecord['lines'][number] {
  return {
    type: 'material',
    measure,
    qty,
    packagePriceCents: 0,
    unitsPerPackage,
    applyFactor: false,
    materialId,
    name,
    kind: 'flor',
    recipeUnit,
    seasonApplied: false,
  };
}

type OrderInput = {
  id: string;
  deliveryDate: string;
  state: OrderRecord['state'];
  stateHistory?: OrderRecord['stateHistory'];
  lines?: OrderRecord['lines'];
  practice?: boolean;
  folio?: string;
  description?: string;
};

function makeOrder(input: OrderInput): OrderRecord {
  return {
    id: input.id,
    quoteId: `quote-${input.id}`,
    clientId: null,
    modelId: null,
    origin: 'mostrador',
    description: input.description ?? `Pedido ${input.id}`,
    folio: input.folio ?? `F-${input.id}`,
    folioReview: false,
    itemsCents: 0,
    shippingCents: 0,
    totalCents: 0,
    state: input.state,
    stateHistory: input.stateHistory ?? [],
    modality: 'recoleccion',
    deliveryDate: input.deliveryDate,
    shiftId: null,
    deliveryTime: null,
    createdAt: '2026-11-30T12:00:00.000Z',
    createdBy: 'test',
    pending: false,
    practice: input.practice ?? false,
    lines: input.lines ?? [],
    fields: {} as unknown as OrderRecord['fields'],
  };
}

function stockOf(input: {
  modes?: [number, Mode541][];
  counts?: [number, string, number][];
  bought?: string[];
}): Stock541 {
  return {
    v: 1,
    modes: input.modes ?? [],
    counts: input.counts ?? [],
    bought: input.bought ?? [],
  };
}

function sourceOf(
  orders: readonly OrderRecord[],
  items: readonly MaterialRecord[],
  stock?: Stock541,
  raw: string | null = null,
): Source541 {
  return {
    orders,
    items,
    stock: stock ?? stockOf({}),
    raw,
  };
}

function withStock(source: Source541, stock: Stock541): Source541 {
  return {
    orders: source.orders,
    items: source.items,
    stock,
    raw: source.raw,
  };
}

function findRow(view: View541, key: string): ShelfRow541 {
  const row = view.rows.find((candidate) => candidate.key === key);
  if (!row) {
    throw new Error(`Expected shelf row ${key}`);
  }
  return row;
}

const INITIAL_COUNT_AT = MS('2026-11-30T00:00:00.000Z');

describe('purchases117', () => {
  it('groups units and packages by materialId|recipeUnit and includes both range boundaries', () => {
    const inRange = makeOrder({
      id: 'o-in',
      deliveryDate: '2026-12-01',
      state: 'confirmado',
      lines: [
        orderLine('rose', 'Rosa', 'tallo', '2.50', 'unidad', 10),
        orderLine('rose', 'Rosa', 'tallo', '1', 'paquete', 10),
      ],
    });
    const before = makeOrder({
      id: 'o-before',
      deliveryDate: '2026-11-30',
      state: 'confirmado',
      lines: [orderLine('rose', 'Rosa', 'tallo', '9', 'unidad', 10)],
    });
    const after = makeOrder({
      id: 'o-after',
      deliveryDate: '2026-12-02',
      state: 'confirmado',
      lines: [orderLine('rose', 'Rosa', 'tallo', '8', 'unidad', 10)],
    });
    const stock = stockOf({
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 0]],
    });

    const view = purchases117(
      sourceOf([before, inRange, after], [material('rose', 'Rosa', 'tallo', 10)], stock),
      { from: '2026-12-01', to: '2026-12-01' },
    );
    const row = findRow(view, 'rose|tallo');

    expect(view.mode).toBe('Al entregar');
    expect(row).toMatchObject({
      key: 'rose|tallo',
      name: 'Rosa',
      unit: 'tallo',
      pack: 10,
      total: 0,
      held: 0,
      available: 0,
      required: 1250,
      need: 1250,
    });
    expect(row.orders).toEqual([{ id: 'o-in', qty: 1250 }]);
  });

  it('keeps held stock separate from production need when an order is corrected', () => {
    const A = makeOrder({
      id: 'o-a',
      deliveryDate: '2026-12-01',
      state: 'entregado',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'entregado', at: '2026-12-01T11:00:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const B = makeOrder({
      id: 'o-b',
      deliveryDate: '2026-12-01',
      state: 'listo',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T10:00:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const Bcorrected = makeOrder({
      id: 'o-b',
      deliveryDate: '2026-12-01',
      state: 'en_produccion',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T10:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_produccion', at: '2026-12-01T12:00:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const stock = stockOf({
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 500]],
    });
    const catalog = [material('rose', 'Rosa', 'tallo', 10)];
    const range = { from: '2026-12-01', to: '2026-12-01' };

    const before = purchases117(sourceOf([A, B], catalog, stock), range);
    expect(findRow(before, 'rose|tallo')).toMatchObject({
      total: 100,
      held: 400,
      available: 0,
    });

    const after = purchases117(sourceOf([A, Bcorrected], catalog, stock), range);
    expect(findRow(after, 'rose|tallo')).toMatchObject({
      total: 100,
      held: 0,
      need: 300,
    });
  });
  it('deducts delivered stock globally for orders outside the selected range', () => {
    const deliveredOutside = makeOrder({
      id: 'o-outside-delivered',
      deliveryDate: '2026-12-01',
      state: 'entregado',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_camino', at: '2026-12-01T09:30:00.000Z', by: 'test' },
        { from: 'en_camino', to: 'entregado', at: '2026-12-01T10:00:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const inRange = makeOrder({
      id: 'o-current',
      deliveryDate: '2026-12-02',
      state: 'confirmado',
      lines: [orderLine('rose', 'Rosa', 'tallo', '10', 'unidad', 10)],
    });
    const stock = stockOf({
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 1000]],
    });

    const view = purchases117(
      sourceOf([deliveredOutside, inRange], [material('rose', 'Rosa', 'tallo', 10)], stock),
      { from: '2026-12-02', to: '2026-12-02' },
    );
    const row = findRow(view, 'rose|tallo');

    expect(row).toMatchObject({
      total: 600,
      held: 0,
      available: 600,
      required: 1000,
      need: 400,
    });
    expect(row.orders).toEqual([{ id: 'o-current', qty: 1000 }]);
  });

  it('excludes ready orders from required quantities', () => {
    const ready = makeOrder({
      id: 'o-ready',
      deliveryDate: '2026-12-01',
      state: 'listo',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '3', 'unidad', 10)],
    });
    const open = makeOrder({
      id: 'o-open',
      deliveryDate: '2026-12-01',
      state: 'confirmado',
      lines: [orderLine('rose', 'Rosa', 'tallo', '2', 'unidad', 10)],
    });
    const stock = stockOf({
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 0]],
    });

    const view = purchases117(
      sourceOf([ready, open], [material('rose', 'Rosa', 'tallo', 10)], stock),
      { from: '2026-12-01', to: '2026-12-01' },
    );
    const row = findRow(view, 'rose|tallo');

    expect(row).toMatchObject({
      total: 0,
      held: 300,
      available: 0,
      required: 200,
      need: 200,
    });
    expect(row.orders).toEqual([{ id: 'o-open', qty: 200 }]);
  });

  it('ignores pendiente_anticipo, practice, cancelled, and delivered orders for requirements', () => {
    const eligible = makeOrder({
      id: 'o-eligible',
      deliveryDate: '2026-12-01',
      state: 'confirmado',
      lines: [orderLine('rose', 'Rosa', 'tallo', '1', 'unidad', 10)],
    });
    const unpaid = makeOrder({
      id: 'o-unpaid',
      deliveryDate: '2026-12-01',
      state: 'pendiente_anticipo',
      lines: [orderLine('rose', 'Rosa', 'tallo', '2', 'unidad', 10)],
    });
    const practice = makeOrder({
      id: 'o-practice',
      deliveryDate: '2026-12-01',
      state: 'confirmado',
      practice: true,
      lines: [orderLine('rose', 'Rosa', 'tallo', '3', 'unidad', 10)],
    });
    const cancelled = makeOrder({
      id: 'o-cancelled',
      deliveryDate: '2026-12-01',
      state: 'cancelado',
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const delivered = makeOrder({
      id: 'o-delivered',
      deliveryDate: '2026-12-01',
      state: 'entregado',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_camino', at: '2026-12-01T09:30:00.000Z', by: 'test' },
        { from: 'en_camino', to: 'entregado', at: '2026-12-01T10:00:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '5', 'unidad', 10)],
    });
    const stock = stockOf({
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 0]],
    });

    const view = purchases117(
      sourceOf(
        [eligible, unpaid, practice, cancelled, delivered],
        [material('rose', 'Rosa', 'tallo', 10)],
        stock,
      ),
      { from: '2026-12-01', to: '2026-12-01' },
    );
    const row = findRow(view, 'rose|tallo');

    expect(row).toMatchObject({
      total: 0,
      held: 0,
      available: 0,
      required: 100,
      need: 100,
    });
    expect(row.orders).toEqual([{ id: 'o-eligible', qty: 100 }]);
  });

  it('keeps held at zero when a listo transition is corrected back to en_produccion with an earlier timestamp', () => {
    const corrected = makeOrder({
      id: 'o-corrected',
      deliveryDate: '2026-12-01',
      state: 'en_produccion',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T10:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_produccion', at: '2026-12-01T09:59:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const stock = stockOf({
      modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al marcar listo']],
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 500]],
    });
    const view = purchases117(
      sourceOf([corrected], [material('rose', 'Rosa', 'tallo', 10)], stock),
      { from: '2026-12-01', to: '2026-12-01' },
    );
    const row = findRow(view, 'rose|tallo');

    expect(row?.held).toBe(0);
    expect(row?.required).toBe(400);
    expect(corrected.state).toBe('en_produccion');
  });

  it('breaks exact listo ties by id and releases only the corrected order hold', () => {
    const orderE = makeOrder({
      id: 'E',
      deliveryDate: '2026-12-01',
      state: 'listo',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T10:00:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const orderF = makeOrder({
      id: 'F',
      deliveryDate: '2026-12-01',
      state: 'en_produccion',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T10:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_produccion', at: '2026-12-01T10:30:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const stock = stockOf({
      modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al marcar listo']],
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 500]],
    });

    const viewEF = purchases117(
      sourceOf([orderE, orderF], [material('rose', 'Rosa', 'tallo', 10)], stock),
      { from: '2026-12-01', to: '2026-12-01' },
    );
    const rowEF = findRow(viewEF, 'rose|tallo');
    expect(rowEF?.need).toBe(300);
    expect(rowEF?.total).toBe(100);
    expect(rowEF?.required).toBe(400);

    const viewFE = purchases117(
      sourceOf([orderF, orderE], [material('rose', 'Rosa', 'tallo', 10)], stock),
      { from: '2026-12-01', to: '2026-12-01' },
    );
    const rowFE = findRow(viewFE, 'rose|tallo');
    expect(rowFE?.need).toBe(300);
    expect(rowFE?.total).toBe(100);
    expect(rowFE?.required).toBe(400);
  });

  it('takes stock at listo under Al marcar listo and does not duplicate on en_camino', () => {
    const readyOrder = makeOrder({
      id: 'o-listo',
      deliveryDate: '2026-12-01',
      state: 'en_camino',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_camino', at: '2026-12-01T09:30:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const stock = stockOf({
      modes: [
        [MS('2026-12-01T08:00:00.000Z'), 'Al marcar listo'],
        [MS('2026-12-01T11:00:00.000Z'), 'Al entregar'],
      ],
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 1000]],
    });

    const view = purchases117(
      sourceOf([readyOrder], [material('rose', 'Rosa', 'tallo', 10)], stock),
      { from: '2026-12-01', to: '2026-12-01' },
    );
    const row = findRow(view, 'rose|tallo');

    expect(row).toMatchObject({
      total: 600,
      held: 0,
      available: 600,
      required: 0,
      need: 0,
    });
  });

  it('keeps an en_camino order locked to Al entregar when mode switches after listo', () => {
    const readyOrder = makeOrder({
      id: 'o-captured-entregar',
      deliveryDate: '2026-12-01',
      state: 'en_camino',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_camino', at: '2026-12-01T09:30:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const stock = stockOf({
      modes: [
        [MS('2026-12-01T08:00:00.000Z'), 'Al entregar'],
        [MS('2026-12-01T11:00:00.000Z'), 'Al marcar listo'],
      ],
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 1000]],
    });

    const view = purchases117(
      sourceOf([readyOrder], [material('rose', 'Rosa', 'tallo', 10)], stock),
      { from: '2026-12-01', to: '2026-12-01' },
    );
    const row = findRow(view, 'rose|tallo');

    expect(row).toMatchObject({
      total: 1000,
      held: 400,
      available: 600,
      required: 0,
      need: 0,
    });
  });

  it('takes stock on delivery under Al entregar and restores it with a reservation on delivery correction', () => {
    const delivered = makeOrder({
      id: 'o-delivered',
      deliveryDate: '2026-12-01',
      state: 'entregado',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_camino', at: '2026-12-01T09:30:00.000Z', by: 'test' },
        { from: 'en_camino', to: 'entregado', at: '2026-12-01T10:00:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '5', 'unidad', 10)],
    });
    const corrected = makeOrder({
      id: 'o-corrected',
      deliveryDate: '2026-12-01',
      state: 'en_camino',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_camino', at: '2026-12-01T09:30:00.000Z', by: 'test' },
        { from: 'en_camino', to: 'entregado', at: '2026-12-01T10:00:00.000Z', by: 'test' },
        { from: 'entregado', to: 'en_camino', at: '2026-12-01T10:30:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '5', 'unidad', 10)],
    });
    const stock = stockOf({
      modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al entregar']],
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 1000]],
    });

    const deliveredRow = findRow(
      purchases117(
        sourceOf([delivered], [material('rose', 'Rosa', 'tallo', 10)], stock),
        { from: '2026-12-01', to: '2026-12-01' },
      ),
      'rose|tallo',
    );
    expect(deliveredRow).toMatchObject({
      total: 500,
      held: 0,
      available: 500,
      required: 0,
      need: 0,
    });

    const correctedRow = findRow(
      purchases117(
        sourceOf([corrected], [material('rose', 'Rosa', 'tallo', 10)], stock),
        { from: '2026-12-01', to: '2026-12-01' },
      ),
      'rose|tallo',
    );
    expect(correctedRow).toMatchObject({
      total: 1000,
      held: 500,
      available: 500,
      required: 0,
      need: 0,
    });
  });

  it('returns held stock when an Al marcar listo order is corrected back to production', () => {
    const corrected = makeOrder({
      id: 'o-ready-corrected',
      deliveryDate: '2026-12-01',
      state: 'en_produccion',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_produccion', at: '2026-12-01T09:30:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const stock = stockOf({
      modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al marcar listo']],
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 1000]],
    });

    const row = findRow(
      purchases117(
        sourceOf([corrected], [material('rose', 'Rosa', 'tallo', 10)], stock),
        { from: '2026-12-01', to: '2026-12-01' },
      ),
      'rose|tallo',
    );

    expect(row).toMatchObject({
      total: 1000,
      held: 0,
      available: 1000,
      required: 400,
      need: 0,
    });
  });

  it('caps physical deduction at stock and returns only the taken amount on correction', () => {
    const taken = makeOrder({
      id: 'o-taken',
      deliveryDate: '2026-12-01',
      state: 'listo',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '10', 'unidad', 10)],
    });
    const corrected = makeOrder({
      id: 'o-taken-corrected',
      deliveryDate: '2026-12-01',
      state: 'en_produccion',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_produccion', at: '2026-12-01T09:30:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '10', 'unidad', 10)],
    });
    const stock = stockOf({
      modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al marcar listo']],
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 250]],
    });

    const takenRow = findRow(
      purchases117(
        sourceOf([taken], [material('rose', 'Rosa', 'tallo', 10)], stock),
        { from: '2026-12-01', to: '2026-12-01' },
      ),
      'rose|tallo',
    );
    expect(takenRow).toMatchObject({
      total: 0,
      held: 0,
      available: 0,
      required: 0,
      need: 0,
    });

    const correctedRow = findRow(
      purchases117(
        sourceOf([corrected], [material('rose', 'Rosa', 'tallo', 10)], stock),
        { from: '2026-12-01', to: '2026-12-01' },
      ),
      'rose|tallo',
    );
    expect(correctedRow).toMatchObject({
      total: 250,
      held: 0,
      available: 250,
      required: 1000,
      need: 750,
    });
  });

  it('does not restore stock when cancelled after listo in Al marcar listo mode', () => {
    const cancelledOrder = makeOrder({
      id: 'o-cancelled',
      deliveryDate: '2026-12-01',
      state: 'cancelado',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'cancelado', at: '2026-12-01T09:30:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const stock = stockOf({
      modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al marcar listo']],
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 500]],
    });

    const row = findRow(
      purchases117(
        sourceOf([cancelledOrder], [material('rose', 'Rosa', 'tallo', 10)], stock),
        { from: '2026-12-01', to: '2026-12-01' },
      ),
      'rose|tallo',
    );

    expect(row).toMatchObject({
      total: 100,
      held: 0,
      available: 100,
      required: 0,
      need: 0,
    });
  });

  it('does not take stock automatically in Manual mode', () => {
    const manualOrder = makeOrder({
      id: 'o-manual',
      deliveryDate: '2026-12-01',
      state: 'en_camino',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_camino', at: '2026-12-01T09:30:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rose', 'Rosa', 'tallo', '4', 'unidad', 10)],
    });
    const stock = stockOf({
      modes: [[MS('2026-12-01T08:00:00.000Z'), 'Manual']],
      counts: [[INITIAL_COUNT_AT, 'rose|tallo', 1000]],
    });

    const row = findRow(
      purchases117(
        sourceOf([manualOrder], [material('rose', 'Rosa', 'tallo', 10)], stock),
        { from: '2026-12-01', to: '2026-12-01' },
      ),
      'rose|tallo',
    );

    expect(row).toMatchObject({
      total: 1000,
      held: 0,
      available: 1000,
      required: 0,
      need: 0,
    });
  });

  it('marks need as bought reversibly without changing stock quantities', () => {
    const order = makeOrder({
      id: 'o-mark',
      deliveryDate: '2026-12-01',
      state: 'confirmado',
      lines: [orderLine('rose', 'Rosa', 'tallo', '5', 'unidad', 10)],
    });
    const base = sourceOf(
      [order],
      [material('rose', 'Rosa', 'tallo', 10)],
      stockOf({ counts: [[INITIAL_COUNT_AT, 'rose|tallo', 0]] }),
    );

    const initialRow = findRow(
      purchases117(base, { from: '2026-12-01', to: '2026-12-01' }),
      'rose|tallo',
    );
    const token = initialRow.token;
    expect(token).not.toBe('');
    expect(initialRow.need).toBe(500);

    const markedStock = changeStock541(
      base,
      { kind: 'mark', token, on: true },
      MS('2026-12-01T12:00:00.000Z'),
    );
    expect(markedStock.counts).toEqual(base.stock.counts);
    expect(markedStock.modes).toEqual(base.stock.modes);
    expect(markedStock.bought).toContain(token);

    const markedRow = findRow(
      purchases117(withStock(base, markedStock), { from: '2026-12-01', to: '2026-12-01' }),
      'rose|tallo',
    );
    expect(markedRow).toMatchObject({
      total: 0,
      held: 0,
      available: 0,
      required: 500,
      need: 500,
    });
    expect(markedRow.token).toBe(token);

    const unmarkedStock = changeStock541(
      withStock(base, markedStock),
      { kind: 'mark', token, on: false },
      MS('2026-12-01T12:01:00.000Z'),
    );
    expect(unmarkedStock.counts).toEqual(base.stock.counts);
    expect(unmarkedStock.modes).toEqual(base.stock.modes);
    expect(unmarkedStock.bought).not.toContain(token);

    const restoredRow = findRow(
      purchases117(withStock(base, unmarkedStock), { from: '2026-12-01', to: '2026-12-01' }),
      'rose|tallo',
    );
    expect(restoredRow.need).toBe(500);
  });

  it('requires a new mark when the computed need changes', () => {
    const order = makeOrder({
      id: 'o-mark-change',
      deliveryDate: '2026-12-01',
      state: 'confirmado',
      lines: [orderLine('rose', 'Rosa', 'tallo', '5', 'unidad', 10)],
    });
    const base = sourceOf(
      [order],
      [material('rose', 'Rosa', 'tallo', 10)],
      stockOf({ counts: [[INITIAL_COUNT_AT, 'rose|tallo', 0]] }),
    );

    const initialRow = findRow(
      purchases117(base, { from: '2026-12-01', to: '2026-12-01' }),
      'rose|tallo',
    );
    const oldToken = initialRow.token;

    const markedStock = changeStock541(
      base,
      { kind: 'mark', token: oldToken, on: true },
      MS('2026-12-01T12:00:00.000Z'),
    );
    const countedStock = changeStock541(
      withStock(base, markedStock),
      { kind: 'count', values: [{ key: 'rose|tallo', total: 200 }] },
      MS('2026-12-01T12:05:00.000Z'),
    );

    const changedRow = findRow(
      purchases117(withStock(base, countedStock), { from: '2026-12-01', to: '2026-12-01' }),
      'rose|tallo',
    );
    expect(changedRow.total).toBe(200);
    expect(changedRow.required).toBe(500);
    expect(changedRow.need).toBe(300);
    expect(changedRow.token).not.toBe(oldToken);

    const newToken = changedRow.token;
    const markedAgain = changeStock541(
      withStock(base, countedStock),
      { kind: 'mark', token: newToken, on: true },
      MS('2026-12-01T12:10:00.000Z'),
    );
    const markedAgainRow = findRow(
      purchases117(withStock(base, markedAgain), { from: '2026-12-01', to: '2026-12-01' }),
      'rose|tallo',
    );
    expect(markedAgainRow.total).toBe(200);
    expect(markedAgainRow.need).toBe(300);
    expect(markedAgain.bought).toContain(newToken);
  });
});

describe('changeStock541', () => {
  it('appends an integer timestamped mode and keeps quantities untouched', () => {
    const base = sourceOf(
      [],
      [],
      stockOf({
        modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al entregar']],
        counts: [[MS('2026-12-01T09:00:00.000Z'), 'rose|tallo', 450]],
        bought: ['0123456789abcdef'],
      }),
    );
    const at = MS('2026-12-01T10:00:00.000Z');

    const next = changeStock541(base, { kind: 'mode', mode: 'Al marcar listo' }, at);

    expect(next.v).toBe(1);
    expect(next.modes).toEqual([
      [MS('2026-12-01T08:00:00.000Z'), 'Al entregar'],
      [at, 'Al marcar listo'],
    ]);
    expect(next.counts).toEqual(base.stock.counts);
    expect(next.bought).toEqual(base.stock.bought);
  });

  it('appends ordered count tuples in hundredths', () => {
    const base = sourceOf(
      [],
      [material('b','B','u',1),material('a','A','u',1)],
      stockOf({
        modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al entregar']],
        counts: [[MS('2026-12-01T09:00:00.000Z'), 'rose|tallo', 100]],
        bought: ['0123456789abcdef'],
      }),
    );
    const at = MS('2026-12-01T10:00:00.000Z');

    const next = changeStock541(
      base,
      {
        kind: 'count',
        values: [
          { key: 'b|u', total: 300 },
          { key: 'a|u', total: 0 },
        ],
      },
      at,
    );

    expect(next.counts).toEqual([
      ...base.stock.counts,
      [at, 'b|u', 300],
      [at, 'a|u', 0],
    ]);
    expect(next.modes).toEqual(base.stock.modes);
    expect(next.bought).toEqual(base.stock.bought);
  });

  it('rejects negative count totals', () => {
    const base = sourceOf(
      [],
      [material('rose', 'Rose', 'tallo', 100)],
      stockOf({ counts: [[MS('2026-12-01T09:00:00.000Z'), 'rose|tallo', 100]] }),
    );

    expect(() =>
      changeStock541(
        base,
        { kind: 'count', values: [{ key: 'rose|tallo', total: -1 }] },
        MS('2026-12-01T10:00:00.000Z'),
      ),
    ).toThrow();
  });

  it('toggles bought tokens without changing counts or modes', () => {
    const base = sourceOf(
      [],
      [],
      stockOf({
        modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al entregar']],
        counts: [[MS('2026-12-01T09:00:00.000Z'), 'rose|tallo', 450]],
        bought: ['fedcba9876543210'],
      }),
    );

    const marked = changeStock541(
      base,
      { kind: 'mark', token: '0f1e2d3c4b5a6978', on: true },
      MS('2026-12-01T10:00:00.000Z'),
    );
    expect(marked.bought).toContain('0f1e2d3c4b5a6978');
    expect(marked.bought).toHaveLength(base.stock.bought.length + 1);
    expect(marked.counts).toEqual(base.stock.counts);
    expect(marked.modes).toEqual(base.stock.modes);

    const cleared = changeStock541(
      withStock(base, marked),
      { kind: 'mark', token: '0f1e2d3c4b5a6978', on: false },
      MS('2026-12-01T10:01:00.000Z'),
    );
    expect(cleared.bought).not.toContain('0f1e2d3c4b5a6978');
    expect(cleared.bought).toHaveLength(base.stock.bought.length);
    expect(cleared.counts).toEqual(base.stock.counts);
    expect(cleared.modes).toEqual(base.stock.modes);
  });

  describe('relojes distintos entre teléfonos (M3)', () => {
    it('una marca de Compras se guarda aunque el reloj vaya atrás del último recuento', () => {
      const base = sourceOf(
        [],
        [],
        stockOf({
          modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al entregar']],
          counts: [[MS('2026-12-01T12:00:00.000Z'), 'rose|tallo', 450]],
        }),
      );

      const marked = changeStock541(
        base,
        { kind: 'mark', token: '0f1e2d3c4b5a6978', on: true },
        MS('2026-12-01T11:00:00.000Z'),
      );

      expect(marked.bought).toContain('0f1e2d3c4b5a6978');
      expect(marked.counts).toEqual(base.stock.counts);
      expect(marked.modes).toEqual(base.stock.modes);
    });

    it('un recuento con el reloj atrasado queda justo después del último y no se rechaza', () => {
      const last = MS('2026-12-01T12:00:00.000Z');
      const base = sourceOf(
        [],
        [material('rose', 'Rosa', 'tallo', 10)],
        stockOf({ counts: [[last, 'rose|tallo', 100]] }),
      );

      const next = changeStock541(
        base,
        { kind: 'count', values: [{ key: 'rose|tallo', total: 300 }] },
        MS('2026-12-01T11:58:00.000Z'),
      );

      expect(next.counts.at(-1)).toEqual([last + 1, 'rose|tallo', 300]);
    });

    it('un modo con el reloj atrasado queda después del último movimiento', () => {
      const last = MS('2026-12-01T12:00:00.000Z');
      const base = sourceOf(
        [],
        [],
        stockOf({
          modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al entregar']],
          counts: [[last, 'rose|tallo', 100]],
        }),
      );

      const next = changeStock541(base, { kind: 'mode', mode: 'Manual' }, MS('2026-12-01T11:00:00.000Z'));

      expect(next.modes.at(-1)).toEqual([last + 1, 'Manual']);
    });

    it('un recuento «futuro» de un teléfono adelantado no bloquea al taller y se recorta a la hora actual', () => {
      const now = MS('2026-12-01T12:00:00.000Z');
      const future = now + FUTURE_TRIM_MS_541 + 60 * 60_000;
      const base = sourceOf(
        [],
        [material('rose', 'Rosa', 'tallo', 10), material('tul', 'Tul', 'm', 1)],
        stockOf({
          modes: [[future, 'Manual']],
          counts: [
            [MS('2026-12-01T09:00:00.000Z'), 'tul|m', 5],
            [future, 'rose|tallo', 900],
          ],
        }),
      );

      const counted = changeStock541(
        base,
        { kind: 'count', values: [{ key: 'rose|tallo', total: 200 }] },
        now,
      );

      // Sin entregas entre medio, el recuento recortado se compacta y queda el nuevo.
      expect(counted.counts).toEqual([
        [MS('2026-12-01T09:00:00.000Z'), 'tul|m', 5],
        [now + 1, 'rose|tallo', 200],
      ]);
      expect(counted.modes).toEqual([[now, 'Manual']]);
      expect(Math.max(...counted.counts.map((entry) => entry[0]))).toBeLessThanOrEqual(now + FUTURE_TRIM_MS_541);

      const moded = changeStock541(withStock(base, counted), { kind: 'mode', mode: 'Al entregar' }, now + 60_000);
      expect(moded.modes.at(-1)).toEqual([now + 60_000, 'Al entregar']);
    });

    it('un adelanto dentro del margen se respeta y lo nuevo va después', () => {
      const now = MS('2026-12-01T12:00:00.000Z');
      const ahead = now + 10 * 60_000;
      const base = sourceOf(
        [],
        [material('rose', 'Rosa', 'tallo', 10)],
        stockOf({ counts: [[ahead, 'rose|tallo', 100]] }),
      );

      const next = changeStock541(
        base,
        { kind: 'count', values: [{ key: 'rose|tallo', total: 50 }] },
        now,
      );

      expect(next.counts).toEqual([[ahead + 1, 'rose|tallo', 50]]);
    });

    it('lo nuevo sobre un piso futuro nunca pasa de la hora actual más el margen y 1 ms', () => {
      const now = MS('2026-12-01T12:00:00.000Z');
      const edge = now + FUTURE_TRIM_MS_541;
      const base = sourceOf(
        [],
        [material('rose', 'Rosa', 'tallo', 10)],
        stockOf({ counts: [[edge, 'rose|tallo', 100]] }),
      );

      const first = changeStock541(base, { kind: 'count', values: [{ key: 'rose|tallo', total: 50 }] }, now);
      expect(first.counts.at(-1)).toEqual([edge + 1, 'rose|tallo', 50]);

      let stock = first;
      for (let step = 0; step < 3; step += 1) {
        stock = changeStock541(withStock(base, stock), { kind: 'count', values: [{ key: 'rose|tallo', total: 40 - step }] }, now);
        expect(Math.max(...stock.counts.map((entry) => entry[0]))).toBeLessThanOrEqual(edge + 1);
        expect(stock.counts.at(-1)?.[2]).toBe(40 - step);
      }
    });
  });
});
