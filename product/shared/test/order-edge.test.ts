import { describe, expect, it } from 'vitest';
import {
  compareDelivery, correctionStates, deliveriesOf, deliveryEvent, nextOrderState, orderBalance, orderQuoteSnapshot, recipeQuantity,
  ORDER_STATES, type DeliveryMode, type OrderState,
} from '../src/domain/order';

const MODES: DeliveryMode[] = ['recoleccion', 'envio'];

describe('pedidos: casos borde', () => {
  it('nextOrderState nunca avanza desde estados finales y respeta la modalidad', () => {
    for (const mode of MODES) {
      expect(nextOrderState('entregado', mode)).toBeUndefined();
      expect(nextOrderState('cancelado', mode)).toBeUndefined();
    }
    expect(nextOrderState('en_camino', 'recoleccion')).toBeUndefined();
    expect(nextOrderState('en_camino', 'envio')).toBe('entregado');
  });

  it('una cadena de avances termina siempre en entregado', () => {
    for (const mode of MODES) {
      let state: OrderState = 'pendiente_anticipo';
      const seen: OrderState[] = [state];
      for (let next = nextOrderState(state, mode); next; next = nextOrderState(state, mode)) {
        state = next;
        seen.push(state);
      }
      expect(state).toBe('entregado');
      expect(seen.includes('en_camino')).toBe(mode === 'envio');
    }
  });

  it('correctionStates: nada desde cancelado ni desde el primer estado; en_camino solo con envío', () => {
    expect(correctionStates('cancelado', 'envio')).toEqual([]);
    expect(correctionStates('pendiente_anticipo', 'envio')).toEqual([]);
    expect(correctionStates('entregado', 'recoleccion')).not.toContain('en_camino');
    expect(correctionStates('entregado', 'envio')).toContain('en_camino');
    expect(correctionStates('entregado', 'envio')).not.toContain('cancelado');
    expect(correctionStates('listo', 'envio')).toEqual(['pendiente_anticipo', 'confirmado', 'en_produccion']);
    expect(ORDER_STATES.at(-1)).toBe('cancelado');
  });

  it('orderBalance: pago de más es saldo negativo exacto y sin pagos es el total', () => {
    expect(orderBalance(0, [])).toBe(0n);
    expect(orderBalance(12345, [])).toBe(12345n);
    expect(orderBalance(100, [{ amountCents: 150 }])).toBe(-50n);
    expect(orderBalance(100, [{ amountCents: 150 }, { amountCents: -150 }])).toBe(100n);
  });

  it('deliveryEvent exige las tres marcas y limpia lo que no es texto', () => {
    expect(deliveryEvent({ deliveredAt: 'a', deliveryCapturedAt: 'b' })).toBeNull();
    expect(deliveryEvent({ deliveredAt: 'a', deliveryCapturedAt: 'b', deliveryCapturedBy: 'c', receiverName: 5, receiverRelation: null }))
      .toEqual({ deliveredAt: 'a', deliveryCapturedAt: 'b', deliveryCapturedBy: 'c', receiverName: null, receiverRelation: null });
  });

  it('deliveriesOf prefiere el historial y cae a la primera entrega', () => {
    expect(deliveriesOf({})).toEqual([]);
    const first = { deliveredAt: 'a', deliveryCapturedAt: 'b', deliveryCapturedBy: 'c' };
    expect(deliveriesOf(first)).toHaveLength(1);
    const history = JSON.stringify([{ deliveredAt: 'x' }, { deliveredAt: 'y' }]);
    expect(deliveriesOf({ ...first, deliveryHistory: history })).toHaveLength(2);
    expect(deliveriesOf({ deliveryHistory: '[]', ...first })).toEqual([]);
  });

  it('compareDelivery: fecha, luego turno (desconocido al final), luego hora (sin hora al final)', () => {
    const shifts = ['t1', 't2'];
    const at = (deliveryDate: string, shiftId?: string | null, deliveryTime?: string | null) => ({ deliveryDate, shiftId, deliveryTime });
    expect(compareDelivery(at('2026-12-01', 't2'), at('2026-12-02', 't1'), shifts)).toBeLessThan(0);
    expect(compareDelivery(at('2026-12-01', 't1'), at('2026-12-01', 't2'), shifts)).toBeLessThan(0);
    expect(compareDelivery(at('2026-12-01', null), at('2026-12-01', 'otro'), shifts)).toBe(0);
    expect(compareDelivery(at('2026-12-01', 't2'), at('2026-12-01', null), shifts)).toBeLessThan(0);
    expect(compareDelivery(at('2026-12-01', 't1', '09:00'), at('2026-12-01', 't1', null), shifts)).toBeLessThan(0);
    expect(compareDelivery(at('2026-12-01', 't1', ''), at('2026-12-01', 't1', undefined), shifts)).toBe(0);
    const sorted = [at('2026-12-01', 't2', '16:00'), at('2026-12-01', 't1', '12:00'), at('2026-11-30', null)].sort((a, b) => compareDelivery(a, b, shifts));
    expect(sorted.map((d) => d.deliveryDate + (d.shiftId ?? ''))).toEqual(['2026-11-30', '2026-12-01t1', '2026-12-01t2']);
  });

  it('recipeQuantity multiplica por unidades por paquete sin perder fracciones', () => {
    const line = { qty: '0.5', measure: 'paquete' as const, unitsPerPackage: 25, recipeUnit: 'tallo' };
    expect(recipeQuantity(line).quantity.toFixed(1)).toBe('12.5');
    expect(recipeQuantity({ ...line, measure: 'unidad' }).quantity.toFixed(1)).toBe('0.5');
    expect(recipeQuantity({ ...line, qty: '0' }).quantity.isZero()).toBe(true);
    expect(() => recipeQuantity({ ...line, qty: 'x' })).toThrow(RangeError);
  });

  it('orderQuoteSnapshot rellena con null lo ausente y renombra título y precio', () => {
    expect(orderQuoteSnapshot({})).toEqual({
      description: null, lines: null, clientId: null, modelId: null, variantId: null, imageKeys: null, itemsCents: null,
    });
    expect(orderQuoteSnapshot({ title: 'Ramo', finalPriceCents: 0 })).toMatchObject({ description: 'Ramo', itemsCents: 0 });
  });
});
