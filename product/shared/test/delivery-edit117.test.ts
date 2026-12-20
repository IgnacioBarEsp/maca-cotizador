import { describe, expect, it } from 'vitest';
import { readDeliveryRules } from '../src/domain/delivery';
import { deliveryEditProblem117, isDeliveryEditFields117, prepareDeliveryEdit117 } from '../src/domain/delivery-edit117';
import { validateRecord } from '../src/domain/dictionary';
import { SEED_SETTINGS } from '../src/domain/seed';
import type { Fields } from '../src/protocol/types';

const at = '2026-12-20T18:00:00.000Z';
const by = 'uid-ficticio';
const rules = readDeliveryRules(SEED_SETTINGS);
const lines = JSON.stringify([{ type: 'ajuste', label: 'Envoltura ficticia', amountCents: 500, applyFactor: false }]);

function order(patch: Fields = {}): Fields {
  return {
    createdBy: by,
    createdAt: '2026-12-01T18:00:00.000Z',
    quoteId: 'quote-ficticia',
    folio: 'D1-0001',
    origin: 'propio',
    description: 'Ramo ficticio',
    lines,
    itemsCents: 10000,
    shippingCents: 5000,
    totalCents: 15000,
    modality: 'envio',
    deliveryDate: '2026-12-24',
    shiftId: 't1',
    zoneId: 'zona-ficticia',
    address: 'Calle ficticia 1',
    addressRefs: 'Portón azul',
    recipientName: 'Lía ficticia',
    cardMessage: 'Feliz día',
    deliveryTime: '12:00',
    state: 'confirmado',
    stateHistory: '[]',
    ...patch,
  };
}

describe('dominio de Editar entrega v1.17', () => {
  it('clasifica el contrato nuevo sin confundir un patch legado simple', () => {
    expect(isDeliveryEditFields117({ recipientName: 'Otra ficticia' })).toBe(false);
    expect(isDeliveryEditFields117({ cardMessage: 'Otra tarjeta', deliveryDate: '2026-12-24' })).toBe(false);
    expect(isDeliveryEditFields117({ booking117: 'reserva' })).toBe(true);
    expect(isDeliveryEditFields117({ deliveryJob117: null })).toBe(true);
    expect(isDeliveryEditFields117({
      deliveryDate: '2026-12-24', modality: 'envio', deliveryTime: null, shiftId: 't1', zoneId: 'zona-ficticia',
      address: 'Calle ficticia 1', addressRefs: null, recipientName: 'Lía ficticia', recipientPhone: null,
      cardMessage: null, deliveryMedium: null, ruleOverrides: '[]', state: 'listo',
      stateHistory: JSON.stringify([{ from: 'en_camino', to: 'listo', at, by }]),
    })).toBe(true);
    expect(isDeliveryEditFields117({
      deliveryDate: '2026-12-24', modality: 'envio', deliveryTime: null, shiftId: 't1', zoneId: 'zona-ficticia',
      address: 'Calle ficticia 1', addressRefs: null, recipientName: 'Lía ficticia', recipientPhone: null,
      cardMessage: null, deliveryMedium: null, ruleOverrides: '[]', state: 'listo',
    })).toBe(false);
  });

  it('conserva importe, cargo, receta y pagos al cambiar fecha y pasar a recolección con limpieza', () => {
    const original = order({
      state: 'en_camino',
      stateHistory: JSON.stringify([
        { from: 'confirmado', to: 'en_produccion', at, by },
        { from: 'en_produccion', to: 'listo', at, by },
        { from: 'listo', to: 'en_camino', at, by },
      ]),
    });
    expect(validateRecord('order', original)).toBeNull();
    const plan = prepareDeliveryEdit117(original, {
      day: '2026-12-24', ship: false, pickup: '13:30', card: 'Nueva tarjeta', job: 'Interno',
    }, { at, by, rules, leadHours: 48 });
    expect(plan.state).toBe('listo');
    expect(plan.stateChanged).toBe(true);
    expect(plan.patch).toMatchObject({
      deliveryDate: '2026-12-24', modality: 'recoleccion', deliveryTime: '13:30',
      address: null, addressRefs: null, shiftId: null, zoneId: null, recipientName: null,
      cardMessage: 'Nueva tarjeta', state: 'listo',
    });
    expect(plan.patch.shippingCents).toBeUndefined();
    expect(plan.patch.totalCents).toBeUndefined();
    expect(plan.patch.lines).toBeUndefined();
    expect(plan.next).toMatchObject({ itemsCents: 10000, shippingCents: 5000, totalCents: 15000, lines });
    expect(validateRecord('order', plan.next)).toBeNull();
    expect(plan.warnings).toEqual([]);
    expect(() => prepareDeliveryEdit117(original, {
      day: '2026-12-21', ship: false, pickup: '13:30',
    }, { at, by, rules, leadHours: 48 })).toThrow('motivo de la excepción');
    const withReason = prepareDeliveryEdit117(original, {
      day: '2026-12-21', ship: false, pickup: '13:30', reason: 'Acuerdo con clienta',
    }, { at, by, rules, leadHours: 48 });
    expect(withReason.next.ruleOverrides).toContain('Excepción · Acuerdo con clienta');
    expect(validateRecord('order', withReason.next)).toBeNull();
  });

  it('rechaza pedidos terminales, cambios de importe y datos de envío sin limpiar', () => {
    expect(() => prepareDeliveryEdit117(order({ state: 'cancelado' }), {
      day: '2026-12-26', ship: false, pickup: '12:00',
    }, { at, by, rules, leadHours: 0 })).toThrow('cerrado');
    const before = order({ state: 'listo', stateHistory: JSON.stringify([{ from: 'en_produccion', to: 'listo', at, by }]) });
    const after = { ...before, totalCents: 16000, shippingCents: 6000 };
    expect(deliveryEditProblem117(before, after)).toBe('immutable_field:shippingCents');
    const dirtyPickup = {
      ...before, modality: 'recoleccion', deliveryTime: '12:00',
    };
    expect(deliveryEditProblem117(before, dirtyPickup)).toBe('bad_fields:address:recoleccion');
    const terminal = { ...before, state: 'entregado' };
    expect(deliveryEditProblem117(terminal, { ...terminal, cardMessage: 'Otra' })).toBe('order_not_active');
  });

  it('valida reglas vigentes, motivo y traza exacta sin atajos', () => {
    const zones = [{ id: 'z1', name: 'Centro', suggestedCents: 0 }];
    const oldRules = { ...rules, zones };
    const freshRules = { ...oldRules, noDeliveryDates: ['2026-12-26'] };
    const base = order({ state: 'listo' });
    expect(base.booking117).toBeUndefined();
    expect(validateRecord('order', base)).toBeNull();
    const unrestricted = prepareDeliveryEdit117(base, {
      day: '2026-12-26', ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle 2', dest: 'Lía 2',
    }, { at, by, rules: oldRules, leadHours: 0 });
    const freshEnv = { rules: freshRules, leadHours: 0, at, by };
    expect(deliveryEditProblem117(base, unrestricted.next, freshEnv)).toBe('delivery_reason_required');

    const restricted = prepareDeliveryEdit117(base, {
      day: '2026-12-26', ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle 2', dest: 'Lía 2',
      reason: 'Acuerdo con clienta',
    }, { at, by, rules: freshRules, leadHours: 0 });
    expect(deliveryEditProblem117(base, restricted.next, freshEnv)).toBeNull();

    const overrides = JSON.parse(String(restricted.next.ruleOverrides)) as Fields[];
    const tamperedTrace = overrides.map((entry, index) => index === overrides.length - 1
      ? { ...entry, reason: 'Cambió la entrega a 2026-12-27 · Turno 1' } : entry);
    expect(deliveryEditProblem117(base, {
      ...restricted.next, ruleOverrides: JSON.stringify(tamperedTrace),
    }, freshEnv)).toBe('bad_fields:ruleOverrides:entrega');
    expect(deliveryEditProblem117(base, {
      ...restricted.next, ruleOverrides: JSON.stringify([overrides.at(-1)]),
    }, freshEnv)).toBe('bad_fields:ruleOverrides:entrega');

    const canonical = prepareDeliveryEdit117(base, {
      day: '2026-12-26', ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle 2', dest: 'Lía 2',
      reason: 'Acuerdo con clienta',
    }, { at, by, rules: { ...freshRules, zones: [{ id: 'z2', name: 'Norte', suggestedCents: 0 }] }, leadHours: 0 });
    expect(deliveryEditProblem117(base, { ...canonical.next, zoneId: 'z1' }, {
      rules: { ...freshRules, zones: [{ id: 'z2', name: 'Norte', suggestedCents: 0 }] }, leadHours: 0, at, by,
    })).toBe('bad_fields:zoneId:reglas');
  });

  it('conserva job, repartidor y sorpresa en campos aditivos legacy sin inventar booking117', () => {
    const env = { at, by, rules: { ...rules, zones: [{ id: 'z1', name: 'Centro', suggestedCents: 0 }] }, leadHours: 0 };
    const original = order({ state: 'confirmado' });
    expect(original.booking117).toBeUndefined();
    const plan = prepareDeliveryEdit117(original, {
      day: '2026-12-24', ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle 2', dest: 'Lía 2',
      driver: 'Ana Ficticia', job: 'Cumpleaños ficticio', surprise: true, card: 'Nueva tarjeta',
    }, env);
    expect(plan.next.booking117).toBeUndefined();
    expect(plan.next).toMatchObject({
      deliveryJob117: 'Cumpleaños ficticio', deliveryDriver117: 'Ana Ficticia', deliverySurprise117: true,
      deliveryShift117: 'Turno 1', deliveryZone117: 'Centro',
    });
    expect(validateRecord('order', plan.next)).toBeNull();

    const again = prepareDeliveryEdit117(plan.next, { day: '2026-12-24', ship: true, card: 'Otra tarjeta' }, env);
    expect(again.next).toMatchObject({
      deliveryJob117: 'Cumpleaños ficticio', deliveryDriver117: 'Ana Ficticia', deliverySurprise117: true,
    });
    expect(again.next.booking117).toBeUndefined();

    const pickup = prepareDeliveryEdit117(plan.next, {
      day: '2026-12-24', ship: false, pickup: '13:00',
    }, env);
    expect(pickup.next).toMatchObject({
      deliveryJob117: 'Cumpleaños ficticio', deliveryDriver117: null, deliverySurprise117: false,
      deliveryShift117: null, deliveryZone117: null,
    });
    expect(pickup.next.booking117).toBeUndefined();
    expect(validateRecord('order', pickup.next)).toBeNull();
  });

  it('mantiene el historial pickup al convertir a envío y solo suma el tramo nuevo', () => {
    const history = [
      { from: 'confirmado', to: 'en_produccion', at, by },
      { from: 'en_produccion', to: 'listo', at, by },
      { from: 'listo', to: 'entregado', at, by },
      { from: 'entregado', to: 'listo', at, by, reason: 'Devuelto a listo' },
    ];
    const before = order({
      modality: 'recoleccion', state: 'listo', deliveryDate: '2026-12-20', deliveryTime: '12:00',
      shiftId: null, zoneId: null, address: null, addressRefs: null, recipientName: null,
      recipientPhone: null, cardMessage: 'Feliz día', shippingCents: 0, totalCents: 10000,
      stateHistory: JSON.stringify(history),
    });
    expect(validateRecord('order', before)).toBeNull();
    const env = { at, by, rules: { ...rules, zones: [{ id: 'z1', name: 'Centro', suggestedCents: 0 }] }, leadHours: 0 };
    const plan = prepareDeliveryEdit117(before, {
      day: '2026-12-24', ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle 2', dest: 'Lía 2',
    }, env);
    expect(plan.state).toBe('listo');
    expect(plan.stateChanged).toBe(false);
    expect(plan.next.stateHistory).toBe(before.stateHistory);
    expect(validateRecord('order', plan.next)).toBeNull();

    const badLeg = {
      ...plan.next,
      state: 'entregado',
      stateHistory: JSON.stringify([...history, { from: 'listo', to: 'entregado', at, by }]),
    };
    expect(validateRecord('order', badLeg)).toBe('bad_fields:stateHistory:transicion');
    const rewritten = JSON.stringify(history.slice(0, -1));
    expect(deliveryEditProblem117(before, { ...plan.next, stateHistory: rewritten })).toBe('bad_fields:stateHistory:auditoria');
  });
});
