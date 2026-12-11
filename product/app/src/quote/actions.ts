import { LIST_MAX_ITEMS, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { isExpired, type QuoteSnapshotLine, type QuoteStatus } from '../../../shared/src/domain/quote';
import type { QuoteRecord } from './repository';

/** What the client said. It is undone, never confirmed (P-06): the screen writes it when the florist moves on. */
export const quoteAnswers = {
  aceptada: { label: 'Ya aceptó', done: 'Marcaste que ya aceptó.' },
  rechazada: { label: 'No le interesó', done: 'Marcaste que no le interesó.' },
} as const;

export type QuoteAnswer = keyof typeof quoteAnswers;

/** Cancelling has no way back, so it keeps its question. */
export const cancelQuoteAction = {
  label: 'Cancelar cotización', question: '¿Cancelar esta cotización? Ya no podrás enviarla.', confirm: 'Sí, cancelar cotización',
} as const;

/** Asked only right after «No la mandé», which it undoes: the quote keeps the date and the validity that the client has. */
export const sentAfterAllAction = {
  label: 'Ya la mandé', question: '¿Sí la mandaste? Quedará como estaba.', confirm: 'Sí, la mandé',
} as const;

/** The main button changes its name in the same place, so a tap this soon after a change is the end of a double tap. */
export const STEP_SETTLE_MS = 400;
export const QUOTE_LINE_UNDO_MS = 5000;

export interface RemovedQuoteLine {
  index: number;
  line: QuoteSnapshotLine;
}

export function removeQuoteLine(lines: QuoteSnapshotLine[], index: number): RemovedQuoteLine | null {
  const line = lines[index];
  return lines.length > 1 && line ? { index, line } : null;
}

export function restoreQuoteLine(lines: QuoteSnapshotLine[], removed: RemovedQuoteLine): QuoteSnapshotLine[] {
  if (lines.length >= LIST_MAX_ITEMS) return lines;
  const index = Math.min(removed.index, lines.length);
  return [...lines.slice(0, index), removed.line, ...lines.slice(index)];
}

/**
 * Pending «Deshacer» rows in recipe order. Each index counts the lines left on screen, so removing a line before a
 * pending one moves it up, and several undos in any order put every line back where it was (P-03).
 */
export function trackRemoval<T extends RemovedQuoteLine>(pending: readonly T[], removed: T): T[] {
  const at = pending.filter((item) => item.index <= removed.index).length;
  const shifted = pending.map((item) => item.index > removed.index ? { ...item, index: item.index - 1 } : item);
  return [...shifted.slice(0, at), removed, ...shifted.slice(at)];
}

/** Drops a pending row; when its line came back, the rows after it move down one place. */
export function untrackRemoval<T extends RemovedQuoteLine & { id: number }>(pending: readonly T[], id: number, restored: boolean): T[] {
  const at = pending.findIndex((item) => item.id === id);
  const entry = pending[at];
  if (!entry) return [...pending];
  return pending.flatMap((item, position) => {
    if (position === at) return [];
    const after = item.index > entry.index || (item.index === entry.index && position > at);
    return restored && after ? [{ ...item, index: item.index + 1 }] : [item];
  });
}

export function quoteTitleForClient(input: string): string | null {
  const title = input.trim();
  return title.length > 0 && title.length <= SHORT_TEXT_MAX ? title : null;
}

export function canShareQuote(quote: Pick<QuoteRecord, 'status' | 'validUntil'>, now: Date): boolean {
  return quote.status === 'borrador' || (quote.status === 'enviada' && !isExpired(quote, now));
}
