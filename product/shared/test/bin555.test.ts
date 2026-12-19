// Papelera del taller (#555). Datos ficticios.
import { describe, expect, it } from 'vitest';
import { activeDuplicate555, chargesAdvanceAgain555, foldText555, isBinned555, reactivationState555, refundablePayments555 } from '../src/domain/bin555';
import { validateRecord } from '../src/domain/dictionary';
import { changesBin555 } from '../src/protocol/types';

const by = 'uid-ficticio';
const at = '2026-11-21T18:00:00Z';
const history = (...steps: [string, string][]) => JSON.stringify(steps.map(([from, to]) => ({ from, to, at, by })));

const order = (patch: Record<string, unknown> = {}) => ({
  createdBy: by, createdAt: '2026-11-20T18:00:00Z', quoteId: 'q-1', folio: 'D3-0007', origin: 'propio',
  description: 'Ramo ficticio', lines: JSON.stringify([{ type: 'ajuste', label: 'Envoltura ficticia', amountCents: 500, applyFactor: false }]),
  itemsCents: 500, shippingCents: 0, totalCents: 500, modality: 'recoleccion', deliveryDate: '2026-12-01',
  state: 'cancelado', cancelledAt: at, cancelOutcome: 'ninguno',
  stateHistory: history(['pendiente_anticipo', 'confirmado'], ['confirmado', 'cancelado']),
  ...patch,
});

describe('bin555', () => {
  it('un pedido cancelado vuelve al estado que dejó, salvo con datos retirados', () => {
    expect(reactivationState555(order())).toBe('confirmado');
    expect(reactivationState555(order({ anonymizedAt: at }))).toBeNull();
    expect(reactivationState555(order({ state: 'confirmado' }))).toBeNull();
    expect(reactivationState555(order({ stateHistory: '[]' }))).toBeNull();
  });

  it('con reembolso vuelve a «Falta anticipo» para cobrar el anticipo otra vez; con crédito, al estado que dejó', () => {
    expect(reactivationState555(order({ cancelOutcome: 'reembolso' }))).toBe('pendiente_anticipo');
    expect(chargesAdvanceAgain555(order({ cancelOutcome: 'reembolso' }))).toBe(true);
    expect(reactivationState555(order({ cancelOutcome: 'credito' }))).toBe('confirmado');
    expect(chargesAdvanceAgain555(order({ cancelOutcome: 'credito' }))).toBe(false);
    const early = order({ cancelOutcome: 'reembolso', stateHistory: history(['pendiente_anticipo', 'cancelado']) });
    expect(reactivationState555(early)).toBe('pendiente_anticipo');
    expect(chargesAdvanceAgain555(early)).toBe(false);
  });

  it('el diccionario acepta la vuelta al estado anterior y rechaza otra', () => {
    const back = history(['pendiente_anticipo', 'confirmado'], ['confirmado', 'cancelado'], ['cancelado', 'confirmado']);
    expect(validateRecord('order', order({ state: 'confirmado', stateHistory: back }))).toBeNull();
    const other = history(['pendiente_anticipo', 'confirmado'], ['confirmado', 'cancelado'], ['cancelado', 'en_produccion']);
    expect(validateRecord('order', order({ state: 'en_produccion', stateHistory: other }))).toBe('bad_fields:stateHistory:transicion');
  });

  it('binnedAt117 es un instante opcional de cliente, ramo e insumo', () => {
    const client = { createdBy: by, createdAt: at, name: 'Clienta Ficticia', channel: 'whatsapp' };
    expect(validateRecord('client', { ...client, binnedAt117: at })).toBeNull();
    expect(validateRecord('client', { ...client, binnedAt117: 'ayer' })).toBe('bad_fields:binnedAt117:instante');
    expect(isBinned555({ binnedAt117: at })).toBe(true);
    expect(isBinned555({ binnedAt117: null })).toBe(false);
    expect(changesBin555('material', { binnedAt117: null })).toBe(true);
    expect(changesBin555('quote', { binnedAt117: at })).toBe(false);
  });

  it('el duplicado activo se busca por teléfono o, sin teléfono, por nombre', () => {
    const binned = { entity: 'client', id: 'c-1', fields: { name: 'Inés', phone: '3510000001', binnedAt117: at } };
    const samePhone = { entity: 'client', id: 'c-2', fields: { name: 'Otra', phone: '+523510000001' } };
    const sameNameOnly = { entity: 'client', id: 'c-3', fields: { name: 'inés' } };
    expect(activeDuplicate555(binned, [binned, samePhone])?.id).toBe('c-2');
    expect(activeDuplicate555(binned, [binned, sameNameOnly])).toBeNull();
    const noPhone = { entity: 'client', id: 'c-4', fields: { name: 'INÉS', binnedAt117: at } };
    expect(activeDuplicate555(noPhone, [noPhone, sameNameOnly])?.id).toBe('c-3');
    const copyInBin = { entity: 'client', id: 'c-5', fields: { name: 'Otra', phone: '3510000001', binnedAt117: at } };
    expect(activeDuplicate555(binned, [binned, copyInBin])).toBeNull();
    const supply = { entity: 'material', id: 'm-1', fields: { name: 'Rosa', binnedAt117: at } };
    expect(activeDuplicate555(supply, [supply, { entity: 'material', id: 'm-2', fields: { name: 'rosa', active: true } }])?.id).toBe('m-2');
    expect(activeDuplicate555(supply, [supply, { entity: 'material', id: 'm-3', fields: { name: 'rosa', active: false } }])).toBeNull();
    expect(foldText555('  Inés  Ficticia ')).toBe('ines ficticia');
  });

  it('reembolso: solo los pagos positivos que no tienen reversa ni reemplazo, de ese pedido (M2, vuelta 3)', () => {
    const payments = [
      { id: 'a', orderId: 'o', amountCents: 300 },
      { id: 'b', orderId: 'o', amountCents: 100 },
      { id: 'b-r', orderId: 'o', amountCents: -100, reverses: 'b' },
      { id: 'c', orderId: 'o', amountCents: 200 },
      { id: 'c-2', orderId: 'o', amountCents: 200, replaces: 'c' },
      { id: 'x', orderId: 'otro', amountCents: 500 },
    ];
    expect(refundablePayments555('o', payments).map((payment) => payment.id)).toEqual(['a', 'c-2']);
  });
});
