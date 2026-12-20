import { describe, expect, it } from 'vitest';
import type { MaterialRecord } from '../catalog/repository';
import type { OrderRecord } from './repository';
import { FUTURE_TRIM_MS_541, changeStock541, purchases117 } from './purchases117';
import type { ShelfRow541, Source541, View541 } from './purchaseTypes117';
import type { Mode541, Stock541 } from '../../../shared/src/domain/shelf117';
import { encodeBooking117 } from '../../../shared/src/domain/booking-fields117';
import type { Extra545 } from '../../../shared/src/domain/additions117';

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
  presentationId?: string,
  presentationLabel?: string,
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
    ...(presentationId === undefined ? {} : { presentationId }),
    ...(presentationLabel === undefined ? {} : { presentationLabel }),
  };
}

function withPresentations(
  record: MaterialRecord,
  presentations: NonNullable<MaterialRecord['presentations']>,
): MaterialRecord {
  return { ...record, presentations } as MaterialRecord;
}

function presentation(
  id: string,
  label: string,
  unitsPerPackage: number,
  recipeUnit?: string,
): NonNullable<MaterialRecord['presentations']>[number] {
  return {
    id,
    label,
    unitsPerPackage,
    ...(recipeUnit === undefined ? {} : { recipeUnit }),
    packagePriceCents: 1000,
    active: true,
  };
}

function withBookingExtras(
  order: OrderRecord,
  extras: readonly Extra545[],
): OrderRecord {
  const encoded = encodeBooking117({
    version: '1',
    option: 'test',
    answeredAt: '2026-11-30T12:00:00.000Z',
    job: '',
    buyer: 'Prueba',
    channel: 'WhatsApp',
    zone: '',
    shift: '',
    driver: '',
    surprise: false,
    paidAt: null,
    reason: '',
    extras: [...extras],
  });
  if (encoded === null) throw new Error('Expected valid booking extras');
  return { ...order, fields: { ...order.fields, booking117: encoded } };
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

  it('separates two presentations of the same material and unit, keeping legacy balance on its own key', () => {
    const day = '2026-12-01';
    const order = makeOrder({
      id: 'o-presentations',
      deliveryDate: day,
      state: 'confirmado',
      lines: [
        orderLine('rosa', 'Rosa', 'tallo', '2', 'unidad', 10, 'p-chico', 'Mazo chico'),
        orderLine('rosa', 'Rosa', 'tallo', '1', 'paquete', 25, 'p-grande', 'Caja grande'),
      ],
    });
    const item = withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
      presentation('p-chico', 'Mazo chico', 10),
      presentation('p-grande', 'Caja grande', 25),
    ]);
    const stock = stockOf({
      counts: [
        [INITIAL_COUNT_AT, 'rosa|tallo', 500],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-chico', 300],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-grande', 1000],
      ],
    });

    const view = purchases117(
      sourceOf([order], [item], stock),
      { from: day, to: day },
    );

    expect(findRow(view, 'rosa|tallo')).toMatchObject({
      name: 'Rosa',
      unit: 'tallo',
      pack: 10,
      total: 500,
      held: 0,
      available: 500,
      required: 0,
      need: 0,
    });
    expect(findRow(view, 'rosa|tallo|p-chico')).toMatchObject({
      name: 'Rosa · Mazo chico',
      unit: 'tallo',
      pack: 10,
      total: 300,
      held: 0,
      available: 300,
      required: 200,
      need: 0,
    });
    expect(findRow(view, 'rosa|tallo|p-grande')).toMatchObject({
      name: 'Rosa · Caja grande',
      unit: 'tallo',
      pack: 25,
      total: 1000,
      held: 0,
      available: 1000,
      required: 2500,
      need: 1500,
    });
    expect(findRow(view, 'rosa|tallo|p-grande').orders).toEqual([
      { id: 'o-presentations', qty: 2500 },
    ]);
  });

  it('keeps an old order line in legacy and preserves presentation ID and label in extras', () => {
    const day = '2026-12-01';
    const legacyOrder = makeOrder({
      id: 'o-legacy',
      deliveryDate: day,
      state: 'confirmado',
      lines: [orderLine('rosa', 'Rosa', 'tallo', '2', 'unidad', 10)],
    });
    const extrasOrder = withBookingExtras(
      makeOrder({
        id: 'o-extras',
        deliveryDate: day,
        state: 'confirmado',
        lines: [],
      }),
      [
        {
          kind: 'model',
          id: 'm-extra',
          name: 'Ramo extra',
          size: 'Normal',
          price: 1000,
          lines: [
            {
              materialId: 'rosa',
              name: 'Rosa',
              recipeUnit: 'tallo',
              qty: '1',
              measure: 'paquete',
              unitsPerPackage: 12,
              presentationId: 'p-docena',
              presentationLabel: 'Docena',
            },
          ],
        },
      ],
    );
    const item = withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
      presentation('p-docena', 'Docena', 12),
      presentation('p-mazo', 'Mazo', 6),
    ]);
    const stock = stockOf({
      counts: [
        [INITIAL_COUNT_AT, 'rosa|tallo', 100],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-docena', 200],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-mazo', 50],
      ],
    });

    const view = purchases117(
      sourceOf([legacyOrder, extrasOrder], [item], stock),
      { from: day, to: day },
    );

    expect(findRow(view, 'rosa|tallo')).toMatchObject({
      name: 'Rosa',
      total: 100,
      required: 200,
      need: 100,
    });
    expect(findRow(view, 'rosa|tallo|p-docena')).toMatchObject({
      name: 'Rosa · Docena',
      unit: 'tallo',
      pack: 12,
      total: 200,
      required: 1200,
      need: 1000,
    });
    expect(findRow(view, 'rosa|tallo|p-mazo')).toMatchObject({
      name: 'Rosa · Mazo',
      total: 50,
      required: 0,
      need: 0,
    });
  });

  it('disambiguates same-label presentations with the commercial size and color qualifier, preferring active catalog', () => {
    const day = '2026-12-01';
    const archivedItem = {
      ...withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
        {
          ...presentation('p-rojo', 'Paquete', 10),
          size: 'Grande',
          colorId: 'rojo',
        },
        {
          ...presentation('p-azul', 'Paquete', 20),
          size: 'Chico',
          colorId: 'azul',
        },
      ]),
      active: false,
    } as MaterialRecord;
    const activeItem = {
      ...withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
        {
          ...presentation('p-rojo', 'Paquete', 10),
          size: 'Grande',
          colorId: 'rojo',
        },
        {
          ...presentation('p-azul', 'Paquete', 20),
          size: 'Chico',
          colorId: 'azul',
        },
      ]),
      colors: [
        { id: 'rojo', name: 'Rojo', active: true },
        { id: 'azul', name: 'Azul', active: true },
      ],
    } as unknown as MaterialRecord;
    const order = makeOrder({
      id: 'o-same-label',
      deliveryDate: day,
      state: 'confirmado',
      lines: [
        orderLine('rosa', 'Rosa', 'tallo', '1', 'unidad', 10, 'p-rojo', 'Paquete'),
        orderLine('rosa', 'Rosa', 'tallo', '2', 'unidad', 20, 'p-azul', 'Paquete'),
      ],
    });
    const stock = stockOf({
      counts: [
        [INITIAL_COUNT_AT, 'rosa|tallo|p-rojo', 100],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-azul', 200],
      ],
    });

    const view = purchases117(
      sourceOf([order], [archivedItem, activeItem], stock),
      { from: day, to: day },
    );

    expect(findRow(view, 'rosa|tallo|p-rojo')).toMatchObject({
      name: 'Rosa · Paquete · Grande · Rojo',
      unit: 'tallo',
      pack: 10,
      total: 100,
      required: 100,
      need: 0,
    });
    expect(findRow(view, 'rosa|tallo|p-azul')).toMatchObject({
      name: 'Rosa · Paquete · Chico · Azul',
      unit: 'tallo',
      pack: 20,
      total: 200,
      required: 200,
      need: 0,
    });
  });

  it('disambiguates same-looking presentations with case and accent differences while keeping visible labels and legacy keys', () => {
    const day = '2026-12-01';
    const item = {
      ...withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
        { ...presentation('p-mayus', 'PAQUETE', 10), packagePriceCents: 1000 },
        { ...presentation('p-min', 'Paquete', 10), packagePriceCents: 1000 },
        { ...presentation('p-acento', 'Café', 10), packagePriceCents: 1000 },
        { ...presentation('p-sin', 'Cafe', 10), packagePriceCents: 1000 },
      ]),
      colors: [],
    } as unknown as MaterialRecord;
    const stock = stockOf({
      counts: [
        [INITIAL_COUNT_AT, 'rosa|tallo', 50],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-mayus', 100],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-min', 200],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-acento', 300],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-sin', 400],
      ],
    });

    const view = purchases117(
      sourceOf([], [item], stock),
      { from: day, to: day },
    );

    expect(findRow(view, 'rosa|tallo')).toMatchObject({
      name: 'Rosa',
      total: 50,
    });
    expect(findRow(view, 'rosa|tallo|p-mayus')).toMatchObject({
      name: 'Rosa · PAQUETE · p-mayus',
      total: 100,
    });
    expect(findRow(view, 'rosa|tallo|p-min')).toMatchObject({
      name: 'Rosa · Paquete · p-min',
      total: 200,
    });
    expect(findRow(view, 'rosa|tallo|p-acento')).toMatchObject({
      name: 'Rosa · Café · p-acento',
      total: 300,
    });
    expect(findRow(view, 'rosa|tallo|p-sin')).toMatchObject({
      name: 'Rosa · Cafe · p-sin',
      total: 400,
    });
    expect(new Set(view.rows.map((row) => row.name)).size).toBe(view.rows.length);
  });

  it('uses snapshot size and color when the catalog presentation is missing', () => {
    const day = '2026-12-01';
    const line = {
      ...orderLine('rosa', 'Rosa', 'tallo', '1', 'paquete', 25, 'p-retirada', 'Paquete'),
      presentationSize: 'Grande',
      colorLabel: 'Rojo',
    } as unknown as OrderRecord['lines'][number];
    const order = makeOrder({
      id: 'o-missing-presentation',
      deliveryDate: day,
      state: 'confirmado',
      lines: [line],
    });
    const stock = stockOf({
      counts: [[INITIAL_COUNT_AT, 'rosa|tallo|p-retirada', 50]],
    });

    const view = purchases117(
      sourceOf([order], [material('rosa', 'Rosa', 'tallo', 10)], stock),
      { from: day, to: day },
    );

    expect(findRow(view, 'rosa|tallo|p-retirada')).toMatchObject({
      name: 'Rosa · Paquete · Grande · Rojo',
      unit: 'tallo',
      pack: 25,
      total: 50,
      required: 2500,
      need: 2450,
    });
  });

  it('falls back to pieces and cost when presentation qualifiers tie, and to stable ids when data is identical', () => {
    const day = '2026-12-01';
    const tiedItem = {
      ...withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
        { ...presentation('p-10', 'Paquete', 10), packagePriceCents: 1000 },
        { ...presentation('p-25', 'Paquete', 25), packagePriceCents: 2500 },
      ]),
      colors: [],
    } as unknown as MaterialRecord;
    const tiedOrder = makeOrder({
      id: 'o-tied',
      deliveryDate: day,
      state: 'confirmado',
      lines: [
        orderLine('rosa', 'Rosa', 'tallo', '1', 'paquete', 10, 'p-10', 'Paquete'),
        orderLine('rosa', 'Rosa', 'tallo', '1', 'paquete', 25, 'p-25', 'Paquete'),
      ],
    });
    const tiedStock = stockOf({
      counts: [
        [INITIAL_COUNT_AT, 'rosa|tallo|p-10', 0],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-25', 0],
      ],
    });

    const tiedView = purchases117(
      sourceOf([tiedOrder], [tiedItem], tiedStock),
      { from: day, to: day },
    );
    const tenth = findRow(tiedView, 'rosa|tallo|p-10');
    const twentyFifth = findRow(tiedView, 'rosa|tallo|p-25');
    expect(tenth.name).toBe('Rosa · Paquete · 10 piezas · costo $10');
    expect(twentyFifth.name).toBe('Rosa · Paquete · 25 piezas · costo $25');
    expect(tenth.name).not.toBe(twentyFifth.name);
    expect(tenth.required).toBe(1000);
    expect(twentyFifth.required).toBe(2500);

    const identicalItem = {
      ...withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
        { ...presentation('p-a', 'Paquete', 10), packagePriceCents: 1000 },
        { ...presentation('p-b', 'Paquete', 10), packagePriceCents: 1000 },
      ]),
      colors: [],
    } as unknown as MaterialRecord;
    const identicalOrder = makeOrder({
      id: 'o-identical',
      deliveryDate: day,
      state: 'confirmado',
      lines: [
        orderLine('rosa', 'Rosa', 'tallo', '1', 'unidad', 10, 'p-a', 'Paquete'),
        orderLine('rosa', 'Rosa', 'tallo', '1', 'unidad', 10, 'p-b', 'Paquete'),
      ],
    });
    const identicalStock = stockOf({
      counts: [
        [INITIAL_COUNT_AT, 'rosa|tallo|p-a', 0],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-b', 0],
      ],
    });

    const identicalView = purchases117(
      sourceOf([identicalOrder], [identicalItem], identicalStock),
      { from: day, to: day },
    );
    const first = findRow(identicalView, 'rosa|tallo|p-a');
    const second = findRow(identicalView, 'rosa|tallo|p-b');
    expect(first.name).toBe('Rosa · Paquete · p-a');
    expect(second.name).toBe('Rosa · Paquete · p-b');
    expect(first.name).not.toBe(second.name);
    expect(first.required).toBe(100);
    expect(second.required).toBe(100);
  });

  it('keeps a legacy base row beside two same-label presentations and preserves keys and reservations', () => {
    const day = '2026-12-01';
    const legacyOrder = makeOrder({
      id: 'o-legacy-base',
      deliveryDate: day,
      state: 'confirmado',
      lines: [orderLine('rosa', 'Rosa', 'tallo', '2', 'unidad', 10)],
    });
    const presentationOrder = makeOrder({
      id: 'o-legacy-presentations',
      deliveryDate: day,
      state: 'listo',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
      ],
      lines: [
        orderLine('rosa', 'Rosa', 'tallo', '10', 'unidad', 10, 'p-uno', 'Paquete'),
        orderLine('rosa', 'Rosa', 'tallo', '20', 'unidad', 20, 'p-dos', 'Paquete'),
      ],
    });
    const item = {
      ...withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
        { ...presentation('p-uno', 'Paquete', 10), size: 'Grande', colorId: 'rojo' },
        { ...presentation('p-dos', 'Paquete', 20), size: 'Chico', colorId: 'azul' },
      ]),
      colors: [
        { id: 'rojo', name: 'Rojo', active: true },
        { id: 'azul', name: 'Azul', active: true },
      ],
    } as unknown as MaterialRecord;
    const stock = stockOf({
      modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al entregar']],
      counts: [
        [INITIAL_COUNT_AT, 'rosa|tallo', 500],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-uno', 1500],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-dos', 2500],
      ],
    });

    const view = purchases117(
      sourceOf([legacyOrder, presentationOrder], [item], stock),
      { from: day, to: day },
    );

    expect(findRow(view, 'rosa|tallo')).toMatchObject({
      name: 'Rosa',
      unit: 'tallo',
      total: 500,
      required: 200,
      need: 0,
    });
    expect(findRow(view, 'rosa|tallo|p-uno')).toMatchObject({
      name: 'Rosa · Paquete · Grande · Rojo',
      unit: 'tallo',
      total: 1500,
      held: 1000,
      available: 500,
      required: 0,
      need: 0,
    });
    expect(findRow(view, 'rosa|tallo|p-dos')).toMatchObject({
      name: 'Rosa · Paquete · Chico · Azul',
      unit: 'tallo',
      total: 2500,
      held: 2000,
      available: 500,
      required: 0,
      need: 0,
    });
  });

  it('keeps holds and delivery discounts by presentation through the order stages', () => {
    const day = '2026-12-01';
    const readyOrder = makeOrder({
      id: 'o-ready-presentation',
      deliveryDate: day,
      state: 'listo',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T10:00:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rosa', 'Rosa', 'tallo', '4', 'unidad', 5, 'p-chico', 'Mazo chico')],
    });
    const deliveredOrder = makeOrder({
      id: 'o-delivered-presentation',
      deliveryDate: day,
      state: 'entregado',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T09:00:00.000Z', by: 'test' },
        { from: 'listo', to: 'en_camino', at: '2026-12-01T09:30:00.000Z', by: 'test' },
        { from: 'en_camino', to: 'entregado', at: '2026-12-01T10:30:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rosa', 'Rosa', 'tallo', '2', 'unidad', 10, 'p-grande', 'Caja grande')],
    });
    const item = withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
      presentation('p-chico', 'Mazo chico', 5),
      presentation('p-grande', 'Caja grande', 10),
    ]);
    const stock = stockOf({
      modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al entregar']],
      counts: [
        [INITIAL_COUNT_AT, 'rosa|tallo', 900],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-chico', 1000],
        [INITIAL_COUNT_AT, 'rosa|tallo|p-grande', 500],
      ],
    });

    const view = purchases117(
      sourceOf([readyOrder, deliveredOrder], [item], stock),
      { from: day, to: day },
    );

    expect(findRow(view, 'rosa|tallo')).toMatchObject({
      total: 900,
      held: 0,
      available: 900,
    });
    expect(findRow(view, 'rosa|tallo|p-chico')).toMatchObject({
      total: 1000,
      held: 400,
      available: 600,
      required: 0,
      need: 0,
    });
    expect(findRow(view, 'rosa|tallo|p-grande')).toMatchObject({
      total: 300,
      held: 0,
      available: 300,
      required: 0,
      need: 0,
    });
  });

  it('resuelve líneas congeladas y extras por alias al bucket canónico conservando unidad, cantidad y precio', () => {
    const day = '2026-12-01';
    const oldKey = 'rosa-old|tallo|p-old';
    const canonicalKey = 'rosa|tallo|p-nuevo';
    const frozen = {
      ...orderLine('rosa-old', 'Rosa vieja', 'tallo', '1', 'paquete', 10, 'p-old', 'Paquete viejo'),
      packagePriceCents: 1234,
    } as OrderRecord['lines'][number];
    const order = makeOrder({
      id: 'o-alias',
      deliveryDate: day,
      state: 'confirmado',
      lines: [frozen],
    });
    order.itemsCents = 1234;
    order.totalCents = 1234;
    const extrasOrder = withBookingExtras(
      makeOrder({ id: 'o-alias-extra', deliveryDate: day, state: 'confirmado', lines: [] }),
      [
        {
          kind: 'model',
          id: 'm-alias',
          name: 'Ramo alias',
          size: 'Normal',
          price: 1500,
          lines: [
            {
              materialId: 'rosa-old',
              name: 'Rosa vieja',
              recipeUnit: 'tallo',
              qty: '2',
              measure: 'unidad',
              unitsPerPackage: 10,
              presentationId: 'p-old',
              presentationLabel: 'Paquete viejo',
            },
          ],
        },
      ],
    );
    const item = withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
      presentation('p-nuevo', 'Caja nueva', 20),
    ]);
    const stock = stockOf({ counts: [[INITIAL_COUNT_AT, canonicalKey, 400]] });
    const base = sourceOf([order, extrasOrder], [item], stock);
    const view = purchases117(
      { ...base, stockAliases117: [[oldKey, canonicalKey]] } as Source541,
      { from: day, to: day },
    );

    expect(view.rows.map((row) => row.key).sort()).toEqual([
      'rosa|tallo',
      canonicalKey,
    ]);
    expect(findRow(view, 'rosa|tallo')).toMatchObject({
      name: 'Rosa',
      unit: 'tallo',
      pack: 10,
      total: 0,
      held: 0,
      available: 0,
      required: 0,
      need: 0,
    });
    expect(view.rows.filter((row) => row.required > 0).map((row) => row.key)).toEqual([
      canonicalKey,
    ]);
    expect(findRow(view, canonicalKey)).toMatchObject({
      name: 'Rosa · Caja nueva',
      unit: 'tallo',
      pack: 20,
      total: 400,
      required: 1200,
      need: 800,
    });
    expect(order.totalCents).toBe(1234);
    expect(order.lines[0]).toBe(frozen);
  });

  it('omite la fila de origen activa aliasada y prefiere metadatos del destino', () => {
    const day = '2026-12-01';
    const oldBaseKey = 'rosa-old|tallo';
    const oldKey = 'rosa-old|tallo|p-old';
    const canonicalBaseKey = 'rosa|tallo';
    const canonicalKey = 'rosa|tallo|p-nuevo';
    const order = makeOrder({
      id: 'o-alias-origin',
      deliveryDate: day,
      state: 'confirmado',
      lines: [orderLine('rosa-old', 'Rosa vieja', 'tallo', '5', 'unidad', 10, 'p-old', 'Paquete viejo')],
    });
    const oldItem = withPresentations(material('rosa-old', 'Rosa vieja', 'tallo', 10), [
      presentation('p-old', 'Paquete viejo', 10),
    ]);
    const destinationItem = withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
      { ...presentation('p-nuevo', 'Caja nueva', 20), active: false },
    ]);
    const stock = stockOf({ counts: [[INITIAL_COUNT_AT, canonicalKey, 400]] });
    const base = sourceOf([order], [oldItem, destinationItem], stock);
    const view = purchases117(
      {
        ...base,
        stockAliases117: [
          [oldBaseKey, canonicalBaseKey],
          [oldKey, canonicalKey],
        ],
      } as Source541,
      { from: day, to: day },
    );

    expect(view.rows.map((row) => row.key)).not.toContain(oldKey);
    expect(view.rows.map((row) => row.key).sort()).toEqual([
      canonicalBaseKey,
      canonicalKey,
    ]);
    expect(findRow(view, canonicalBaseKey)).toMatchObject({
      name: 'Rosa',
      pack: 10,
      total: 0,
      required: 0,
    });
    expect(findRow(view, canonicalKey)).toMatchObject({
      name: 'Rosa · Caja nueva',
      unit: 'tallo',
      pack: 20,
      total: 400,
      required: 500,
      need: 100,
    });
  });

  it('resuelve total y reserva con alias sin duplicar ni combinar el stock físico ambiguo', () => {
    const day = '2026-12-01';
    const oldKey = 'rosa-old|tallo|p-old';
    const canonicalKey = 'rosa|tallo|p-nuevo';
    const ready = makeOrder({
      id: 'o-alias-ready',
      deliveryDate: day,
      state: 'listo',
      stateHistory: [
        { from: 'en_produccion', to: 'listo', at: '2026-12-01T10:00:00.000Z', by: 'test' },
      ],
      lines: [orderLine('rosa-old', 'Rosa vieja', 'tallo', '4', 'unidad', 10, 'p-old', 'Paquete viejo')],
    });
    const item = withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
      presentation('p-nuevo', 'Caja nueva', 20),
    ]);
    const stock = stockOf({
      modes: [[MS('2026-12-01T08:00:00.000Z'), 'Al entregar']],
      counts: [
        [INITIAL_COUNT_AT, oldKey, 700],
        [INITIAL_COUNT_AT, canonicalKey, 1000],
      ],
    });
    const base = sourceOf([ready], [item], stock);
    const view = purchases117(
      { ...base, stockAliases117: [[oldKey, canonicalKey]] } as Source541,
      { from: day, to: day },
    );

    expect(findRow(view, canonicalKey)).toMatchObject({
      total: 1000,
      held: 400,
      available: 600,
      required: 0,
      need: 0,
    });
  });

  it('conserva, marca y desmarca compras equivalentes por alias sin duplicar ni reaparecer', () => {
    const day = '2026-12-01';
    const oldKey = 'rosa-old|tallo|p-old';
    const canonicalKey = 'rosa|tallo|p-nuevo';
    const order = makeOrder({
      id: 'o-alias-mark',
      deliveryDate: day,
      state: 'confirmado',
      lines: [orderLine('rosa-old', 'Rosa vieja', 'tallo', '5', 'unidad', 10, 'p-old', 'Paquete viejo')],
    });
    const legacyStock = stockOf({ counts: [[INITIAL_COUNT_AT, oldKey, 100]] });
    const legacy = sourceOf([order], [], legacyStock);
    const legacyRow = findRow(
      purchases117(legacy, { from: day, to: day }),
      oldKey,
    );
    const oldToken = legacyRow.token;

    const item = withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
      presentation('p-nuevo', 'Caja nueva', 20),
    ]);
    const stock = stockOf({
      counts: [[INITIAL_COUNT_AT, canonicalKey, 100]],
      bought: [oldToken],
    });
    const aliased = {
      ...sourceOf([order], [item], stock),
      stockAliases117: [[oldKey, canonicalKey]],
    } as Source541;
    const aliasedRow = findRow(
      purchases117(aliased, { from: day, to: day }),
      canonicalKey,
    );
    expect(aliasedRow.need).toBe(400);
    expect(aliasedRow.token).not.toBe(oldToken);
    expect(purchases117(aliased, { from: day, to: day }).bought).toEqual([
      aliasedRow.token,
    ]);

    const marked = changeStock541(
      aliased,
      { kind: 'mark', token: aliasedRow.token, on: true },
      MS('2026-12-01T12:00:00.000Z'),
    );
    expect(marked.bought).toEqual([aliasedRow.token]);

    const withMarked = { ...aliased, stock: marked } as Source541;
    const unmarked = changeStock541(
      withMarked,
      { kind: 'mark', token: aliasedRow.token, on: false },
      MS('2026-12-01T12:01:00.000Z'),
    );
    expect(unmarked.bought).toEqual([]);
    const afterUnmark = purchases117(
      { ...withMarked, stock: unmarked } as Source541,
      { from: day, to: day },
    );
    expect(afterUnmark.bought).toEqual([]);

    const reMarked = changeStock541(
      { ...withMarked, stock: unmarked } as Source541,
      { kind: 'mark', token: aliasedRow.token, on: true },
      MS('2026-12-01T12:02:00.000Z'),
    );
    expect(reMarked.bought).toEqual([aliasedRow.token]);
  });

  it('invalida la marca previa cuando un cambio posterior altera la lista o el need', () => {
    const day = '2026-12-01';
    const oldKey = 'rosa-old|tallo|p-old';
    const canonicalKey = 'rosa|tallo|p-nuevo';
    const order = makeOrder({
      id: 'o-alias-change',
      deliveryDate: day,
      state: 'confirmado',
      lines: [orderLine('rosa-old', 'Rosa vieja', 'tallo', '5', 'unidad', 10, 'p-old', 'Paquete viejo')],
    });
    const item = withPresentations(material('rosa', 'Rosa', 'tallo', 10), [
      presentation('p-nuevo', 'Caja nueva', 20),
    ]);
    const stock = stockOf({ counts: [[INITIAL_COUNT_AT, canonicalKey, 100]] });
    const base = {
      ...sourceOf([order], [item], stock),
      stockAliases117: [[oldKey, canonicalKey]],
    } as Source541;
    const before = findRow(purchases117(base, { from: day, to: day }), canonicalKey);
    const markedStock = changeStock541(
      base,
      { kind: 'mark', token: before.token, on: true },
      MS('2026-12-01T12:00:00.000Z'),
    );
    const countedStock = changeStock541(
      { ...base, stock: markedStock } as Source541,
      { kind: 'count', values: [{ key: canonicalKey, total: 250 }] },
      MS('2026-12-01T12:05:00.000Z'),
    );
    const after = purchases117(
      { ...base, stock: countedStock } as Source541,
      { from: day, to: day },
    );
    const afterRow = findRow(after, canonicalKey);
    expect(afterRow.total).toBe(250);
    expect(afterRow.need).toBe(250);
    expect(afterRow.token).not.toBe(before.token);
    expect(after.bought).toEqual([]);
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

    it('en HOLD un recuento legado conserva exactas y cronológicas las filas por presentación históricas y futuras', () => {
      const now = MS('2026-12-01T12:00:00.000Z');
      const future = now + FUTURE_TRIM_MS_541 + 60 * 60_000;
      const pChico = 'rose|tallo|p-chico';
      const pGrande = 'rose|tallo|p-grande';
      const base = sourceOf(
        [],
        [material('rose', 'Rosa', 'tallo', 10)],
        stockOf({
          counts: [
            [MS('2026-12-01T08:00:00.000Z'), 'rose|tallo', 50],
            [MS('2026-12-01T09:00:00.000Z'), pChico, 120],
            [MS('2026-12-01T09:01:00.000Z'), pChico, 180],
            [future, pGrande, 300],
          ],
        }),
      );

      const next = changeStock541(
        base,
        { kind: 'count', values: [{ key: 'rose|tallo', total: 75 }] },
        now,
        true,
      );

      expect(next.counts).toEqual([
        [MS('2026-12-01T09:00:00.000Z'), pChico, 120],
        [MS('2026-12-01T09:01:00.000Z'), pChico, 180],
        [now, 'rose|tallo', 75],
        [future, pGrande, 300],
      ]);
      expect(next.counts.filter(([, key]) => key === pChico)).toEqual([
        [MS('2026-12-01T09:00:00.000Z'), pChico, 120],
        [MS('2026-12-01T09:01:00.000Z'), pChico, 180],
      ]);
      expect(next.counts.filter(([, key]) => key === pGrande)).toEqual([
        [future, pGrande, 300],
      ]);
      expect(next.counts.map((entry) => entry[0])).toEqual(
        next.counts.map((entry) => entry[0]).slice().sort((a, b) => a - b),
      );
    });

    it('en HOLD un modo legado tampoco recorta las filas por presentación futuras', () => {
      const now = MS('2026-12-01T12:00:00.000Z');
      const future = now + FUTURE_TRIM_MS_541 + 60 * 60_000;
      const explicit = [
        [MS('2026-12-01T09:00:00.000Z'), 'rose|tallo|p-chico', 120] as [number, string, number],
        [MS('2026-12-01T09:01:00.000Z'), 'rose|tallo|p-chico', 180] as [number, string, number],
        [future, 'rose|tallo|p-grande', 300] as [number, string, number],
      ];
      const base = sourceOf(
        [],
        [material('rose', 'Rosa', 'tallo', 10)],
        stockOf({ counts: explicit }),
      );

      const next = changeStock541(base, { kind: 'mode', mode: 'Manual' }, now, true);

      expect(next.counts).toEqual(explicit);
      expect(next.modes).toEqual([[now, 'Manual']]);
    });

    it('en HOLD una presentación futura no arrastra el previous legado fuera de ventana y ordena al final', () => {
      const now = MS('2026-12-01T12:00:00.000Z');
      const future = now + FUTURE_TRIM_MS_541 + 60 * 60_000;
      const afterFuture = future + 60 * 60_000;
      const earlier = MS('2026-12-01T09:00:00.000Z');
      const pChico = 'rose|tallo|p-chico';
      const base = sourceOf(
        [],
        [material('rose', 'Rosa', 'tallo', 10), material('tul', 'Tul', 'm', 1)],
        stockOf({
          counts: [
            [earlier, 'tul|m', 5],
            [future, pChico, 120],
            [afterFuture, 'rose|tallo', 50],
          ],
        }),
      );

      const next = changeStock541(base, { kind: 'mode', mode: 'Manual' }, now, true);

      expect(next.counts).toEqual([
        [earlier, 'tul|m', 5],
        [now, 'rose|tallo', 50],
        [future, pChico, 120],
      ]);
      expect(next.counts.filter(([, key]) => key === pChico)).toEqual([
        [future, pChico, 120],
      ]);
      expect(next.counts.filter(([, key]) => key === 'rose|tallo')).toEqual([
        [now, 'rose|tallo', 50],
      ]);
      expect(next.modes).toEqual([[now + 1, 'Manual']]);
      expect(next.modes[0]?.[0]).toBeLessThanOrEqual(now + FUTURE_TRIM_MS_541);
    });

    it('en HOLD rechaza un recuento explícito de una presentación', () => {
      const now = MS('2026-12-01T12:00:00.000Z');
      const base = sourceOf(
        [],
        [material('rose', 'Rosa', 'tallo', 10)],
        stockOf({
          counts: [
            [MS('2026-12-01T09:00:00.000Z'), 'rose|tallo|p-chico', 120],
          ],
        }),
      );

      expect(() =>
        changeStock541(
          base,
          { kind: 'count', values: [{ key: 'rose|tallo|p-chico', total: 999 }] },
          now,
          true,
        ),
      ).toThrow();
    });

    it('sin HOLD mantiene el recorte por fecha y la compactación originales', () => {
      const now = MS('2026-12-01T12:00:00.000Z');
      const future = now + FUTURE_TRIM_MS_541 + 60 * 60_000;
      const pChico = 'rose|tallo|p-chico';
      const pGrande = 'rose|tallo|p-grande';
      const base = sourceOf(
        [],
        [material('rose', 'Rosa', 'tallo', 10)],
        stockOf({
          counts: [
            [MS('2026-12-01T08:00:00.000Z'), 'rose|tallo', 50],
            [MS('2026-12-01T09:00:00.000Z'), pChico, 120],
            [MS('2026-12-01T09:01:00.000Z'), pChico, 180],
            [future, pGrande, 300],
          ],
        }),
      );

      const next = changeStock541(
        base,
        { kind: 'count', values: [{ key: 'rose|tallo', total: 75 }] },
        now,
        false,
      );

      expect(next.counts).toEqual([
        [MS('2026-12-01T09:01:00.000Z'), pChico, 180],
        [now, pGrande, 300],
        [now + 1, 'rose|tallo', 75],
      ]);
    });
  });
});
