import { describe, expect, it } from 'vitest';
import type { AgendaItem117 } from './orderTypes117';
import type { OrderRecord } from './repository';
import type { Rules117 } from './bookingRules117';
import {
  WALL_MIN_WIDTH_118,
  WALL_THRESHOLDS_118,
  addWallDays118,
  buildWall118,
  canArchiveWall118,
  canCancelWall118,
  canMoveDelivery118,
  checkWallArchiveUndo118,
  checkWallUndoReceipt118,
  isWallMode118,
  normalizeWallAnchor118,
  planWallDelivery118,
  shiftWallWeek118,
  wallAdvancePlan118,
  wallDays118,
  wallStateInfo118,
} from './wall118';

const TODAY = '2026-12-21';

function row(over: Partial<AgendaItem117> = {}, patch: Partial<OrderRecord> = {}): AgendaItem117 {
  const state = patch.state ?? 'confirmado';
  const order: OrderRecord = {
    id: 'o1', quoteId: 'q1', clientId: 'c1', modelId: null, origin: 'propio', description: 'Ramo ficticio',
    folio: 'D1-0001', folioReview: false, itemsCents: 100000, shippingCents: 0, totalCents: 100000,
    state, stateHistory: [], modality: 'recoleccion', deliveryDate: TODAY, shiftId: null, deliveryTime: '12:00',
    createdAt: '2026-12-18T18:00:00.000Z', createdBy: 'u1', pending: false, practice: false, lines: [],
    fields: {
      state, stateHistory: '[]', address: 'Calle Ficticia 1', recipientName: 'Ana Ficticia', cardMessage: '',
      ...(state === 'entregado' ? {
        deliveredAt: '2026-12-21T16:00:00.000Z', deliveryCapturedAt: '2026-12-21T16:05:00.000Z',
        deliveryCapturedBy: 'u1', receiverName: 'Ana Ficticia', receiverRelation: null,
      } : {}),
    },
    ...patch,
  };
  return {
    order,
    meta: {
      buyer: 'Rosa Ficticia', channel: 'WhatsApp', job: 'Encargo ficticio', zone: 'Centro', shift: 'Mañana',
      driver: 'Repartidor Ficticio', option: '', receivedBy: '', answeredAt: '', reason: '', surprise: false, extras: [],
    } as unknown as AgendaItem117['meta'],
    payments: [], paid: 0, balance: 100000, turn: '12:00', stage: state, photoKey: null, blocked: false,
    ...over,
  };
}

function rules(over: Partial<Rules117> = {}): Rules117 {
  return {
    leadHours: 0,
    delivery: {
      shifts: [{ id: 's1', label: 'Mañana', start: '10:00', end: '14:00', weekdays: [0, 1, 2, 3, 4, 5, 6] }],
      zones: [{ id: 'z1', name: 'Centro', suggestedCents: 0 }],
      noDeliveryDates: [],
    },
    ...over,
  };
}

describe('proyección de pared F7 (#656, P-134)', () => {
  it('reserva los umbrales exactos del canon', () => {
    expect(WALL_THRESHOLDS_118).toEqual({
      cardDragStartPx: 6,
      touchVerticalCancel: true,
      wallPanStartPx: 10,
      edgeHoldMs: 700,
      edgeHotZonePx: 56,
      edgeScrollZonePx: 48,
      edgeScrollStepPx: 14,
      pullResistance: 0.35,
      pullFollow: 0.6,
      weekSwitchOverPx: 90,
      pullMaxPx: 170,
    });
    expect(WALL_MIN_WIDTH_118).toBe(1180);
  });

  it('pinta siete días consecutivos desde el ancla y nunca antes de hoy', () => {
    expect(wallDays118(TODAY, TODAY)).toEqual([
      '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27',
    ]);
    expect(normalizeWallAnchor118('2026-12-20', TODAY)).toBe(TODAY);
    expect(shiftWallWeek118(TODAY, -1, TODAY)).toBe(TODAY);
    expect(shiftWallWeek118(TODAY, 1, TODAY)).toBe('2026-12-28');
    expect(shiftWallWeek118('2026-12-28', -1, TODAY)).toBe(TODAY);
    expect(shiftWallWeek118('2026-12-28', -2, TODAY)).toBe(TODAY);
    expect(addWallDays118('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('antepone Atrasados solo en hoy, con activos vencidos, y no los arrastra fuera de su fecha', () => {
    const rows = [
      row({}, { id: 'late1', deliveryDate: '2026-12-20', folio: 'A-1', state: 'confirmado' }),
      row({}, { id: 'late2', deliveryDate: '2026-12-19', folio: 'A-2', state: 'listo' }),
      row({}, { id: 'done', deliveryDate: '2026-12-20', folio: 'A-3', state: 'entregado' }),
      row({}, { id: 'cancel', deliveryDate: '2026-12-20', folio: 'A-4', state: 'cancelado' }),
      row({}, { id: 'arch', deliveryDate: '2026-12-20', folio: 'A-5', archivedAt118: '2026-12-20T10:00:00.000Z' }),
      row({}, { id: 'bin', deliveryDate: '2026-12-20', folio: 'A-6', binnedAt117: '2026-12-20T10:00:00.000Z' }),
    ];
    const board = buildWall118(rows, TODAY, TODAY);
    expect(board.isToday).toBe(true);
    expect(board.late?.rows.map((entry) => entry.order.id)).toEqual(['late2', 'late1']);
    expect(board.late?.count).toBe(2);
    expect(board.days[0]?.day).toBe(TODAY);
    expect(board.days).toHaveLength(7);
    const future = buildWall118(rows, TODAY, '2026-12-28');
    expect(future.late).toBeNull();
    expect(future.isToday).toBe(false);
  });

  it('oculta cancelados, archivados y Papelera; ordena entregados al final y resume estados con dos o más', () => {
    const rows = [
      row({ balance: 0 }, { id: 'z', folio: 'F-3', deliveryDate: TODAY, state: 'entregado' }),
      row({ balance: 50000 }, { id: 'b', folio: 'F-2', deliveryDate: TODAY, state: 'en_produccion' }),
      row({ balance: 25000 }, { id: 'a', folio: 'F-1', deliveryDate: TODAY, state: 'en_produccion' }),
      row({}, { id: 'c', folio: 'F-4', deliveryDate: TODAY, state: 'cancelado' }),
      row({}, { id: 'd', folio: 'F-5', deliveryDate: TODAY, archivedAt118: '2026-12-20T10:00:00.000Z' }),
    ];
    const day = buildWall118(rows, TODAY, TODAY).days[0]!;
    expect(day.rows.map((entry) => entry.order.id)).toEqual(['a', 'b', 'z']);
    expect(day.count).toBe(3);
    expect(day.states).toEqual([
      { word: 'Armando', step: 1, count: 2 },
      { word: 'Entregado', step: 4, count: 1 },
    ]);
    expect(day.balanceDue).toBe(75000);
    expect(day.empty).toBe(false);
  });

  it('vacío, Libre y ancla conservada: Nada esta semana sin inventar filas', () => {
    const board = buildWall118([], TODAY, TODAY);
    expect(board.empty).toBe(true);
    expect(board.late).toBeNull();
    expect(board.days.every((day) => day.empty && day.count === 0 && day.rows.length === 0 && day.states.length === 0 && day.balanceDue === 0)).toBe(true);
    expect(board.totalRows).toBe(0);
  });

  it('elige pared solo desde 1180 px y sin búsqueda, filtro ni fecha activos', () => {
    expect(isWallMode118(1179, '', 'Todos los pedidos', '', 'Todos los pedidos')).toBe(false);
    expect(isWallMode118(1180, '', 'Todos los pedidos', '', 'Todos los pedidos')).toBe(true);
    expect(isWallMode118(1280, 'rosa', 'Todos los pedidos', '', 'Todos los pedidos')).toBe(false);
    expect(isWallMode118(1280, '   ', 'Todos los pedidos', '', 'Todos los pedidos')).toBe(true);
    expect(isWallMode118(1280, '', 'Por cobrar', '', 'Todos los pedidos')).toBe(false);
    expect(isWallMode118(1280, '', 'Todos los pedidos', '2026-12-22', 'Todos los pedidos')).toBe(false);
  });

  it('CAS de deshacer: exige mismo recibo lastOpId o revisi?n num?rica y falla cerrado sin ambos', () => {
    const base = { expectedDate: '2026-12-23', expectedRevision: 4 };
    const current = { date: '2026-12-23', revision: 4, lastOpId: 'op-1', deleted: false };
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, current)).toBe(true);
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, { ...current, lastOpId: null })).toBe(false);
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, { ...current, lastOpId: '' })).toBe(false);
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, { ...current, lastOpId: 'op-2' })).toBe(false);
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, { ...current, lastOpId: 'op-1', date: '2026-12-24' })).toBe(false);
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, { ...current, lastOpId: 'op-1', revision: 5 })).toBe(false);
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, { ...current, lastOpId: 'op-1', deleted: true })).toBe(false);
    expect(checkWallUndoReceipt118({ expectedDate: '2026-12-23', expectedRevision: 4 }, { ...current, lastOpId: null })).toBe(true);
    expect(checkWallUndoReceipt118({ expectedDate: '2026-12-23' }, { ...current, lastOpId: null })).toBe(false);
    expect(checkWallUndoReceipt118({ expectedDate: '2026-12-23', expectedRevision: 4 }, { ...current, revision: 3 })).toBe(false);
    expect(checkWallUndoReceipt118({ expectedDate: '2026-12-23', expectedRevision: 4 }, { ...current, lastOpId: 'cualquiera' })).toBe(true);
  });

  it('CAS de archivo: solo deshace si la marca sigue siendo la misma y no borrada', () => {
    const receipt = { expectedArchivedAt: '2026-12-21T18:00:00.000Z', expectedRevision: 2 };
    expect(checkWallArchiveUndo118(receipt, { archivedAt: '2026-12-21T18:00:00.000Z', revision: 2, deleted: false })).toBe(true);
    expect(checkWallArchiveUndo118(receipt, { archivedAt: '2026-12-21T18:00:01.000Z', revision: 2, deleted: false })).toBe(false);
    expect(checkWallArchiveUndo118(receipt, { archivedAt: '2026-12-21T18:00:00.000Z', revision: 3, deleted: false })).toBe(false);
    expect(checkWallArchiveUndo118(receipt, { archivedAt: '2026-12-21T18:00:00.000Z', revision: 2, deleted: true })).toBe(false);
    expect(checkWallArchiveUndo118(receipt, null)).toBe(false);
  });

  it('CAS de deshacer: exige mismo recibo lastOpId o revisión numérica y falla cerrado sin ambos', () => {
    const base = { expectedDate: '2026-12-23', expectedRevision: 4 };
    const current = { date: '2026-12-23', revision: 4, lastOpId: 'op-1', deleted: false };
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, current)).toBe(true);
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, { ...current, lastOpId: null })).toBe(false);
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, { ...current, lastOpId: '' })).toBe(false);
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, { ...current, lastOpId: 'op-2' })).toBe(false);
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, { ...current, lastOpId: 'op-1', date: '2026-12-24' })).toBe(false);
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, { ...current, lastOpId: 'op-1', revision: 5 })).toBe(false);
    expect(checkWallUndoReceipt118({ ...base, ackOpId: 'op-1' }, { ...current, lastOpId: 'op-1', deleted: true })).toBe(false);
    expect(checkWallUndoReceipt118({ expectedDate: '2026-12-23', expectedRevision: 4 }, { ...current, lastOpId: null })).toBe(true);
    expect(checkWallUndoReceipt118({ expectedDate: '2026-12-23' }, { ...current, lastOpId: null })).toBe(false);
    expect(checkWallUndoReceipt118({ expectedDate: '2026-12-23', expectedRevision: 4 }, { ...current, revision: 3 })).toBe(false);
    expect(checkWallUndoReceipt118({ expectedDate: '2026-12-23', expectedRevision: 4 }, { ...current, lastOpId: 'cualquiera' })).toBe(true);
  });

  it('CAS de archivo: solo deshace si la marca sigue siendo la misma y no borrada', () => {
    const receipt = { expectedArchivedAt: '2026-12-21T18:00:00.000Z', expectedRevision: 2 };
    expect(checkWallArchiveUndo118(receipt, { archivedAt: '2026-12-21T18:00:00.000Z', revision: 2, deleted: false })).toBe(true);
    expect(checkWallArchiveUndo118(receipt, { archivedAt: '2026-12-21T18:00:01.000Z', revision: 2, deleted: false })).toBe(false);
    expect(checkWallArchiveUndo118(receipt, { archivedAt: '2026-12-21T18:00:00.000Z', revision: 3, deleted: false })).toBe(false);
    expect(checkWallArchiveUndo118(receipt, { archivedAt: '2026-12-21T18:00:00.000Z', revision: 2, deleted: true })).toBe(false);
    expect(checkWallArchiveUndo118(receipt, null)).toBe(false);
  });

  it('traduce los seis estados a palabra, paso y leyenda', () => {
    expect(wallStateInfo118('confirmado')).toMatchObject({ word: 'Apartado', step: 0 });
    expect(wallStateInfo118('en_produccion')).toMatchObject({ word: 'Armando', step: 1 });
    expect(wallStateInfo118('listo')).toMatchObject({ word: 'Listo', step: 2 });
    expect(wallStateInfo118('en_camino')).toMatchObject({ word: 'En camino', step: 3 });
    expect(wallStateInfo118('entregado')).toMatchObject({ word: 'Entregado', step: 4 });
    expect(wallStateInfo118('cancelado')).toMatchObject({ word: 'Cancelado', step: 5 });
  });
});

describe('guardas de entrega, cesto y caja (#656 sobre #648)', () => {
  it('rechaza fechas pasadas, pedidos cerrados, bloqueados o esperando relectura', () => {
    expect(planWallDelivery118(row(), '2026-12-20', TODAY, rules(), '2026-12-21T18:00:00.000Z')).toEqual({ ok: false, reason: 'Ese día ya pasó.' });
    expect(planWallDelivery118(row({}, { state: 'cancelado' }), '2026-12-22', TODAY, rules(), '2026-12-21T18:00:00.000Z')).toEqual({ ok: false, reason: 'Este pedido ya está cerrado.' });
    expect(planWallDelivery118(row({}, { state: 'entregado' }), '2026-12-22', TODAY, rules(), '2026-12-21T18:00:00.000Z')).toEqual({ ok: false, reason: 'Este pedido ya está cerrado.' });
    expect(planWallDelivery118(row({ blocked: true }), '2026-12-22', TODAY, rules(), '2026-12-21T18:00:00.000Z')).toEqual({ ok: false, reason: 'Este pedido está bloqueado.' });
    expect(planWallDelivery118(row({ reloading: true }), '2026-12-22', TODAY, rules(), '2026-12-21T18:00:00.000Z')).toEqual({ ok: false, reason: 'Espera a que termine de guardarse este pedido.' });
    expect(planWallDelivery118(row(), TODAY, TODAY, rules(), '2026-12-21T18:00:00.000Z')).toEqual({ ok: false, reason: '' });
  });

  it('aplica reglas vigentes de #648 sin saltarse avisos: días sin envío, turno o zona', () => {
    const shipping = row({ balance: 104500 }, { modality: 'envio', shippingCents: 4500, totalCents: 104500 });
    const noDates = rules({ delivery: { shifts: [{ id: 's1', label: 'Mañana', start: '10:00', end: '14:00', weekdays: [0, 1, 2, 3, 4, 5, 6] }], zones: [{ id: 'z1', name: 'Centro', suggestedCents: 0 }], noDeliveryDates: ['2026-12-22'] } });
    expect(planWallDelivery118(shipping, '2026-12-22', TODAY, noDates, '2026-12-21T18:00:00.000Z')).toEqual({
      ok: false,
      reason: 'No hay envíos programados ese día. Cambia la entrega desde el pedido para escribir una excepción.',
    });
    const wrongZone = rules({ delivery: { shifts: [{ id: 's1', label: 'Mañana', start: '10:00', end: '14:00', weekdays: [0, 1, 2, 3, 4, 5, 6] }], zones: [{ id: 'z2', name: 'Norte', suggestedCents: 0 }], noDeliveryDates: [] } });
    const result = planWallDelivery118(shipping, '2026-12-22', TODAY, wrongZone, '2026-12-21T18:00:00.000Z');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain('zona de entrega');
  });

  it('la restauración de una fecha pasada solo se permite acotada a la fecha original verificada', () => {
    const item = row({}, { deliveryDate: '2026-12-23' });
    expect(planWallDelivery118(item, '2026-12-20', TODAY, rules(), '2026-12-21T18:00:00.000Z', {
      reason: 'Deshacer cambio de entrega', restorePast: { originalDate: '2026-12-20' },
    })).toMatchObject({ ok: true, day: '2026-12-20' });
    expect(planWallDelivery118(item, '2026-12-19', TODAY, rules(), '2026-12-21T18:00:00.000Z', {
      reason: 'Deshacer cambio de entrega', restorePast: { originalDate: '2026-12-20' },
    })).toEqual({ ok: false, reason: 'Ese día ya pasó.' });
    expect(planWallDelivery118(item, '2026-12-20', TODAY, rules(), '2026-12-21T18:00:00.000Z')).toEqual({
      ok: false, reason: 'Ese día ya pasó.',
    });
  });

  it('un día válido devuelve el mismo escritor editDelivery con solo la fecha cambiada y baseRevision', () => {
    const item = row();
    item.order.revision = 7;
    const plan = planWallDelivery118(item, '2026-12-22', TODAY, rules(), '2026-12-21T18:00:00.000Z');
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.action).toMatchObject({
      kind: 'editDelivery', day: '2026-12-22', baseRevision: 7, ship: false, pickup: '12:00',
      job: 'Encargo ficticio', dest: '', addr: '', zone: '', reason: '',
    });
    expect(plan.action).not.toHaveProperty('payments');
    expect(plan.action).not.toHaveProperty('totalCents');
    expect(plan.action).not.toHaveProperty('itemsCents');
  });

  it('cesto y caja solo aplican a activo cancelable o entregado', () => {
    expect(canCancelWall118(row())).toBe(true);
    expect(canMoveDelivery118(row())).toBe(true);
    expect(canCancelWall118(row({}, { state: 'entregado' }))).toBe(false);
    expect(canArchiveWall118(row({}, { state: 'entregado' }))).toBe(true);
    expect(canArchiveWall118(row())).toBe(false);
    expect(canCancelWall118(row({ blocked: true }))).toBe(false);
  });
});

describe('avanzar con reglas de comanda #648 (#656)', () => {
  it('prepara, marca listo o sale a ruta solo cuando no hay saldo pendiente', () => {
    expect(wallAdvancePlan118(row({ balance: 0 }, { state: 'confirmado' }))).toMatchObject({ kind: 'apply', action: 'prepare' });
    expect(wallAdvancePlan118(row({ balance: 0 }, { state: 'en_produccion' }))).toMatchObject({ kind: 'apply', action: 'ready' });
    expect(wallAdvancePlan118(row({ balance: 0 }, { state: 'listo', modality: 'envio' }))).toMatchObject({ kind: 'apply', action: 'route' });
  });

  it('con saldo positivo abre cobro existente según el paso y nunca cobra sola', () => {
    expect(wallAdvancePlan118(row({ balance: 50000 }, { state: 'confirmado' }))).toMatchObject({ kind: 'detail', mode: 'pay' });
    expect(wallAdvancePlan118(row({ balance: 50000 }, { state: 'listo' }))).toMatchObject({ kind: 'detail', mode: 'settle' });
    expect(wallAdvancePlan118(row({ balance: 50000 }, { state: 'en_camino', modality: 'envio' }))).toMatchObject({ kind: 'detail', mode: 'settle' });
    expect(wallAdvancePlan118(row({ balance: 0 }, { state: 'listo' }))).toMatchObject({ kind: 'detail', mode: 'deliver' });
    expect(wallAdvancePlan118(row({ balance: 0 }, { state: 'en_camino', modality: 'envio' }))).toMatchObject({ kind: 'detail', mode: 'deliver' });
  });

  it('cierra o bloquea sin ofrecer escritura y manda anticipo pendiente al detalle', () => {
    expect(wallAdvancePlan118(row({ blocked: true }))).toMatchObject({ kind: 'blocked' });
    expect(wallAdvancePlan118(row({}, { state: 'cancelado' }))).toMatchObject({ kind: 'closed' });
    expect(wallAdvancePlan118(row({}, { state: 'entregado' }))).toMatchObject({ kind: 'closed' });
    expect(wallAdvancePlan118(row({ balance: 50000 }, { state: 'pendiente_anticipo' as OrderRecord['state'] }))).toMatchObject({ kind: 'detail', mode: 'pay' });
  });
});
