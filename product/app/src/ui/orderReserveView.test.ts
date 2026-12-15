// Las cuentas de «Apartar» (#416, F3): datos ficticios, sin pantalla.
import { describe, expect, it } from 'vitest';
import { clockHint, deliveryInput, NEW_RESERVE, ordersPerDay, parseClock, reserveFooter, reserveSummary, type ReserveDraft } from './orderReserveView';

const draft = (change: Partial<ReserveDraft>): ReserveDraft => ({ ...NEW_RESERVE, date: '2026-12-19', ...change });
const NOW = new Date('2026-12-15T18:00:00Z');

describe('apartar, en números', () => {
  it('el envío de $80 se suma al saldo y conserva los $540 prometidos', () => {
    const received = draft({ modality: 'envio', shipping: '80', received: true, method: 'efectivo' });
    const summary = reserveSummary(received, 108000, 50);
    expect(summary).toEqual({ total: 116000, suggested: 54000, advance: 54000, balance: 62000 });
    expect(reserveFooter(summary)).toEqual({ label: 'Falta', figure: '$620.00', money: 'falta' });
    expect(reserveSummary({ ...received, modality: 'recoleccion' }, 108000, 50).total).toBe(108000);
  });

  it('sin recibir nada no hay importe, aunque ya se hubiera elegido uno', () => {
    expect(reserveSummary(draft({ received: false, mode: 'todo' }), 108000, 50)).toMatchObject({ advance: 0, balance: 108000 });
    expect(deliveryInput(draft({ received: false, method: 'efectivo' }), reserveSummary(draft({ received: false }), 108000, 50), NOW).payment).toBeUndefined();
  });

  it('todo pagado dice el total, nunca un saldo negativo', () => {
    const summary = reserveSummary(draft({ received: true, mode: 'otro', other: '1200' }), 108000, 50);
    expect(summary.balance).toBe(0);
    expect(reserveFooter(summary)).toEqual({ label: 'Pagado', figure: '$1,080.00', money: 'pagado' });
  });

  it('cambiar a tienda no guarda el domicilio que quedó escrito', () => {
    const changed = draft({ address: 'Calle Ficticia 12', refs: 'Portón', phone: '5550001234', shiftId: 'tarde', zoneId: 'centro', shipping: '80', received: false });
    const input = deliveryInput(changed, reserveSummary(changed, 108000, 50), NOW);
    expect(input).toMatchObject({ modality: 'recoleccion', shippingCents: 0, pickupByOther: false });
    for (const key of ['address', 'addressRefs', 'recipientPhone', 'shiftId', 'zoneId'] as const) expect(input[key]).toBeUndefined();
  });

  it('los cancelados no ocupan el día', () => {
    expect(ordersPerDay([{ state: 'listo', deliveryDate: '2026-12-19' }, { state: 'cancelado', deliveryDate: '2026-12-19' }])).toEqual({ '2026-12-19': 1 });
  });

  it('entiende la hora como se dice y no adivina si es de mañana o de tarde', () => {
    expect(['5:30 pm', '5 p. m.', '12 am', '12pm', '9:05', '17:30'].map(parseClock)).toEqual(['17:30', '17:00', '00:00', '12:00', '09:05', '17:30']);
    expect(['5', '13 pm', '25:00', '5:75 pm', 'tarde', ''].map(parseClock)).toEqual([null, null, null, null, null, null]);
    expect(clockHint('')).toBe('Por ejemplo, 5:30 pm');
    expect(clockHint('5:30 pm')).toMatch(/^A las 5:30/);
  });
});
