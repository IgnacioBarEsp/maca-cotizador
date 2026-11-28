import { describe, expect, it } from 'vitest';
import { canShareQuote, closeQuoteActions, confirmQuoteStatus, QUOTE_LINE_UNDO_MS, quoteTitleForClient, removeQuoteLine, restoreQuoteLine } from './actions';
import type { QuoteSnapshotLine } from '../../../shared/src/domain/quote';

describe('acciones sobre cotizaciones enviadas', () => {
  it.each(Object.keys(closeQuoteActions) as (keyof typeof closeQuoteActions)[])('solo permite confirmar %s sobre una enviada', (status) => {
    expect(confirmQuoteStatus(null, 'enviada')).toBeNull();
    expect(confirmQuoteStatus(status, 'enviada')).toBe(status);
    expect(confirmQuoteStatus(status, 'aceptada')).toBeNull();
    expect(closeQuoteActions[status].confirm).not.toBe(closeQuoteActions[status].label);
  });

  it('puede reenviar durante el último día local, y deja de compartir a medianoche', () => {
    const quote = { status: 'enviada', validUntil: '2026-11-30' } as const;
    expect(canShareQuote(quote, new Date('2026-12-01T05:59:59Z'))).toBe(true);
    expect(canShareQuote(quote, new Date('2026-12-01T06:00:00Z'))).toBe(false);
  });
});

it('restaura la línea quitada con su cantidad, su nota y la edición hecha en otra línea', () => {
  const rose: QuoteSnapshotLine = {
    type: 'material', materialId: 'rosa-ficticia', name: 'Rosa de prueba', kind: 'flor', recipeUnit: 'tallo',
    measure: 'unidad', qty: '12', packagePriceCents: 100, unitsPerPackage: 1, seasonApplied: false,
    applyFactor: true, note: 'Nota ficticia',
  };
  const paper = { ...rose, materialId: 'papel-ficticio', name: 'Papel de prueba', qty: '2' };
  const removed = removeQuoteLine([rose, paper], 0);
  expect(removeQuoteLine([rose], 0)).toBeNull();
  expect(removed).not.toBeNull();
  const edited = { ...paper, qty: '3' };
  expect(restoreQuoteLine([edited], removed!)).toEqual([rose, edited]);
  expect(QUOTE_LINE_UNDO_MS).toBeGreaterThanOrEqual(5000);
});

it('limpia el nombre para el cliente y rechaza uno vacío o demasiado largo', () => {
  expect(quoteTitleForClient('  Flores de prueba  ')).toBe('Flores de prueba');
  expect(quoteTitleForClient('   ')).toBeNull();
  expect(quoteTitleForClient('x'.repeat(120))).toHaveLength(120);
  expect(quoteTitleForClient('x'.repeat(121))).toBeNull();
});
