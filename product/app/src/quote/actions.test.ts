import { describe, expect, it } from 'vitest';
import { canShareQuote, closeQuoteActions, confirmQuoteStatus, QUOTE_LINE_UNDO_MS, quoteTitleForClient, removeQuoteLine, restoreQuoteLine, trackRemoval, untrackRemoval } from './actions';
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

it('varios «Deshacer» en cualquier orden devuelven cada línea a su lugar (P-03)', () => {
  const line = (name: string): QuoteSnapshotLine => ({
    type: 'material', materialId: name, name, kind: 'flor', recipeUnit: 'tallo', measure: 'unidad', qty: '1',
    packagePriceCents: 100, unitsPerPackage: 1, seasonApplied: false, applyFactor: true, note: null,
  });
  const [zero, a, b, c] = ['Cero', 'A', 'B', 'C'].map(line) as [QuoteSnapshotLine, QuoteSnapshotLine, QuoteSnapshotLine, QuoteSnapshotLine];
  const names = (lines: QuoteSnapshotLine[]) => lines.map((item) => item.type === 'material' ? item.name : '');
  type Pending = ReturnType<typeof removeQuoteLine> & { id: number };
  const remove = (lines: QuoteSnapshotLine[], pending: Pending[], index: number, id: number) => ({
    lines: lines.filter((_, i) => i !== index), pending: trackRemoval(pending, { ...removeQuoteLine(lines, index)!, id }),
  });
  const undo = (state: { lines: QuoteSnapshotLine[]; pending: Pending[] }, id: number) => {
    const entry = state.pending.find((item) => item.id === id)!;
    return { lines: restoreQuoteLine(state.lines, entry), pending: untrackRemoval(state.pending, id, true) };
  };
  const start = [zero, a, b, c];
  // Quitar A y después la nueva línea 1 (B); también quitar B antes que A.
  const first = remove(start, [], 1, 1);
  const both = remove(first.lines, first.pending, 1, 2);
  const reversed = remove(remove(start, [], 2, 2).lines, remove(start, [], 2, 2).pending, 1, 1);
  for (const state of [both, reversed]) {
    expect(state.pending.map(({ id, index }) => [id, index])).toEqual([[1, 1], [2, 1]]);
    expect(names(undo(undo(state, 1), 2).lines)).toEqual(['Cero', 'A', 'B', 'C']);
    expect(names(undo(undo(state, 2), 1).lines)).toEqual(['Cero', 'A', 'B', 'C']);
  }
  // Al vencer, la fila se va sin mover a las demás.
  expect(untrackRemoval(both.pending, 1, false).map(({ id, index }) => [id, index])).toEqual([[2, 1]]);
});

it('limpia el nombre para el cliente y rechaza uno vacío o demasiado largo', () => {
  expect(quoteTitleForClient('  Flores de prueba  ')).toBe('Flores de prueba');
  expect(quoteTitleForClient('   ')).toBeNull();
  expect(quoteTitleForClient('x'.repeat(120))).toHaveLength(120);
  expect(quoteTitleForClient('x'.repeat(121))).toBeNull();
});
