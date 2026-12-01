import { describe, expect, it } from 'vitest';
import { compareDelivery, orderBalance, orderLabel, orderTransition, recipeQuantity } from '../src/domain/order';

describe('order domain', () => {
  it('separates shipping from pickup and keeps cancellation terminal', () => {
    expect(orderLabel('listo', 'recoleccion')).toBe('Listo para recoger');
    expect(orderLabel('listo', 'envio')).toBe('Listo, falta enviarlo');
    expect(orderTransition('listo', 'entregado', 'recoleccion')).toBe('forward');
    expect(orderTransition('listo', 'entregado', 'envio')).toBeNull();
    expect(orderTransition('listo', 'en_camino', 'recoleccion')).toBeNull();
    expect(orderTransition('entregado', 'listo', 'envio')).toBe('correction');
    expect(orderTransition('entregado', 'cancelado', 'envio')).toBeNull();
    expect(orderTransition('cancelado', 'listo', 'envio')).toBeNull();
  });

  it('derives the remaining balance and keeps positive, zero and excess payments', () => {
    const payments = [{ amountCents: 750 }, { amountCents: 550 }, { amountCents: -550 }];
    expect(orderBalance(1000, payments.slice(0, 2))).toBe(-300n);
    expect(orderBalance(1300, payments.slice(0, 2))).toBe(0n);
    expect(orderBalance(1000, payments)).toBe(250n);
    expect(orderBalance(1, Array.from({ length: 2 }, () => ({ amountCents: Number.MAX_SAFE_INTEGER }))))
      .toBe(-18_014_398_509_481_981n);
  });

  it('orders dates, configured shifts and local times', () => {
    const early = { deliveryDate: '2026-11-30', shiftId: 'uno', deliveryTime: '11:00' };
    expect(compareDelivery(early, { ...early, deliveryDate: '2026-12-01' }, ['uno'])).toBeLessThan(0);
    expect(compareDelivery(early, { ...early, shiftId: 'dos' }, ['uno', 'dos'])).toBeLessThan(0);
    expect(compareDelivery(early, { ...early, deliveryTime: '11:30' }, ['uno'])).toBeLessThan(0);
  });

  it('uses the frozen package size and preserves incomparable recipe units', () => {
    const a = recipeQuantity({ qty: '0.125', measure: 'paquete', unitsPerPackage: 12, recipeUnit: 'tallo' });
    const b = recipeQuantity({ qty: '0.25', measure: 'unidad', unitsPerPackage: 40, recipeUnit: 'tallo' });
    expect(a.quantity.add(b.quantity)).toEqual(recipeQuantity({ qty: '1.75', measure: 'unidad', unitsPerPackage: 1, recipeUnit: 'tallo' }).quantity);
    expect(recipeQuantity({ qty: '1', measure: 'unidad', unitsPerPackage: 1, recipeUnit: 'pieza' }).unit).not.toBe(a.unit);
  });
});
