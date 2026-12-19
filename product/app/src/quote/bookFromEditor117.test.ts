// #597 · «Apartar pedido» desde el borrador: qué se escribe y cómo se deshace. Son dos escrituras en orden, las que el
// servidor admite (enviada sin respuesta y luego la respuesta; quitar la respuesta y luego el envío). Datos ficticios.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Fields } from '../../../shared/src/protocol/types';
import { pairedFields117, type Header117, type Origin117 } from '../../../shared/src/domain/paired-quote117';
import { answerFields117, confirmFields117, readSentFields117, undoFields117 } from '../../../shared/src/domain/sent-fields117';
import type { Pair117, Part117 } from '../../../shared/src/domain/quote-options117';
import type { Confirmation117 } from '../../../shared/src/domain/confirmation117';
import type { ReviewProps117 } from '../ui/reviewProps117';
import type { Review117 } from './review117';

// La revisión de una base ya enviada (marcada con `sent117`) dice `sent: true`, como readReview117.
const seen = vi.hoisted(() => ({ review: null as Review117 | null }));
vi.mock('./review117', () => ({
  readReview117: async (props: { base: Record<string, unknown> }) =>
    (seen.review !== null && props.base.sent117 != null ? { ...seen.review, sent: true } : seen.review),
}));

import { acceptFromEditor117, undoFromEditor117 } from './bookFromEditor117';

const NOW = '2026-12-19T10:00:00.000Z';
const KEY = '0123456789abcdef0123456789abcdef';

function review(patch: Partial<Review117> = {}): Review117 {
  return {
    version: 'v-1', percent: 50, terms: 'Términos ficticios', how: 'En el mensaje', folio: null,
    expiry: '2026-12-22', sent: false,
    parts: [
      { option: 'op-1', name: 'Ramo ficticio', size: 'Mediano', description: '', priceCents: 50000, attached: null, catalog: KEY, chosen: null, source: 'catalog' },
      { option: 'op-2', name: 'Ramo ficticio 2', size: 'Grande', description: '', priceCents: 80000, attached: null, catalog: null, chosen: null, source: 'none' },
    ],
    ...patch,
  };
}

type Action = Parameters<ReviewProps117['write']>[1];

function props(results: (Fields | null)[], records: unknown[] | null = [], later?: unknown[]) {
  const calls: { base: Fields; action: Action }[] = [];
  const write = vi.fn(async (base: Fields, action: Action) => {
    calls.push({ base, action });
    return results.length > 0 ? results.shift()! : null;
  });
  let reads = 0;
  const made = {
    proposal: 'propuesta-1',
    base: { revision: 1 } as Fields,
    port: {
      deps: { now: () => NOW, store: { listRecords: async () => (reads++ > 0 && later !== undefined ? later : records) } },
      current: () => true,
    },
    write,
  } as unknown as ReviewProps117;
  return { made, calls, write };
}

beforeEach(() => {
  seen.review = review();
});

const CHOICE = {
  version: 'v-1', percent: 50, terms: 'Términos ficticios', how: 'En el mensaje', folio: null,
  options: [
    { option: 'op-1', size: 'Mediano', source: 'catalog', key: KEY },
    { option: 'op-2', size: 'Grande', source: 'none', key: null },
  ],
};

describe('acceptFromEditor117', () => {
  it('anota la cotización enviada por otro medio y luego aceptada en la opción que se ve, en dos escrituras', async () => {
    const sent = { revision: 2, sent117: 'enviada' } as Fields;
    const accepted = { revision: 3, sent117: 'enviada' } as Fields;
    const { made, calls } = props([sent, accepted]);
    expect(await acceptFromEditor117(made, 'op-2', () => true)).toEqual({ kind: 'booked', base: accepted });
    expect(calls).toEqual([
      { base: made.base, action: { kind: 'confirm', choice: CHOICE, sentAt: NOW, validUntil: '2026-12-22' } },
      { base: sent, action: { kind: 'answer', answer: { kind: 'accepted', option: 'op-2', version: 'v-1', at: NOW } } },
    ]);
  });

  it('no escribe nada si la cotización ya salió, no se lee o la pantalla ya no está viva', async () => {
    for (const setup of [() => { seen.review = review({ sent: true }); }, () => { seen.review = null; }]) {
      setup();
      const { made, write } = props([{}]);
      expect(await acceptFromEditor117(made, 'op-1', () => true)).toEqual({ kind: 'draft' });
      expect(write).not.toHaveBeenCalled();
    }
    seen.review = review();
    const { made, write } = props([{}]);
    expect(await acceptFromEditor117(made, 'op-1', () => false)).toEqual({ kind: 'draft' });
    expect(write).not.toHaveBeenCalled();
  });

  it('no escribe nada si la opción no está en la cotización o una foto se eligió a mano', async () => {
    const { made, write } = props([{}]);
    expect(await acceptFromEditor117(made, 'op-9', () => true)).toEqual({ kind: 'draft' });
    seen.review = review({ parts: [{ ...review().parts[0]!, source: 'chosen', chosen: KEY, catalog: null }] });
    expect(await acceptFromEditor117(made, 'op-1', () => true)).toEqual({ kind: 'draft' });
    expect(write).not.toHaveBeenCalled();
  });

  it('si el envío no entra no queda nada anotado', async () => {
    const { made, calls } = props([null]);
    expect(await acceptFromEditor117(made, 'op-1', () => true)).toEqual({ kind: 'draft' });
    expect(calls.map((call) => call.action.kind)).toEqual(['confirm']);
  });

  it('si la aceptación no entra quita el envío; si tampoco puede, dice que quedó en Por responder', async () => {
    const sent = { revision: 2, sent117: 'enviada' } as Fields;
    const undone = props([sent, null, { revision: 3 } as Fields]);
    expect(await acceptFromEditor117(undone.made, 'op-1', () => true)).toEqual({ kind: 'draft', wrote: true });
    expect(undone.calls.map((call) => call.action.kind)).toEqual(['confirm', 'answer', 'undo']);
    expect(undone.calls[2]!.base).toBe(sent);
    const stuck = props([sent, null, null]);
    expect(await acceptFromEditor117(stuck.made, 'op-1', () => true)).toEqual({ kind: 'waiting' });
  });

  it('si la pantalla deja de estar viva tras el envío, no acepta e intenta quitar el envío', async () => {
    const sent = { revision: 2, sent117: 'enviada' } as Fields;
    let alive = 2;
    const live = () => alive-- > 0;
    const { made, calls } = props([sent, { revision: 3 } as Fields]);
    expect(await acceptFromEditor117(made, 'op-1', live)).toEqual({ kind: 'draft', wrote: true });
    expect(calls.map((call) => call.action.kind)).toEqual(['confirm', 'undo']);
    // La escritura real de la revisión también exige pantalla viva: si un bloqueo la rechaza, queda en «Por responder».
    alive = 2;
    const locked = props([sent, null]);
    expect(await acceptFromEditor117(locked.made, 'op-1', live)).toEqual({ kind: 'waiting' });
  });
});

describe('undoFromEditor117', () => {
  const latest = { revision: 3 } as Fields;
  const order = (patch: Record<string, unknown> = {}) => ({ entity: 'order', deleted: false, fields: { quoteId: 'propuesta-1' }, ...patch });

  it('quita la aceptación y luego el envío: vuelve a borrador', async () => {
    const cleared = { revision: 4 } as Fields;
    const { made, calls } = props([cleared, { revision: 5 } as Fields], [order({ fields: { quoteId: 'otra' } }), order({ deleted: true })]);
    expect(await undoFromEditor117(made, latest)).toBe('draft');
    expect(calls).toEqual([
      { base: latest, action: { kind: 'answer', answer: null } },
      { base: cleared, action: { kind: 'undo' } },
    ]);
  });

  it('con un pedido de esta cotización no deshace nada', async () => {
    const { made, write } = props([{}], [order()]);
    expect(await undoFromEditor117(made, latest)).toBe('booked');
    expect(write).not.toHaveBeenCalled();
  });

  it('sin lectura de registros o sin poder quitar la aceptación sigue en Falta apartar', async () => {
    const unread = props([{}], null);
    expect(await undoFromEditor117(unread.made, latest)).toBe('accepted');
    expect(unread.write).not.toHaveBeenCalled();
    const refused = props([null]);
    expect(await undoFromEditor117(refused.made, latest)).toBe('accepted');
  });

  it('si se quitó la aceptación pero no el envío, dice que quedó en Por responder', async () => {
    const { made } = props([{ revision: 4 } as Fields, null]);
    expect(await undoFromEditor117(made, latest)).toBe('waiting');
  });

  it('si el pedido se creó mientras se deshacía, lo dice en vez de «Falta apartar»', async () => {
    const { made } = props([null], [], [order()]);
    expect(await undoFromEditor117(made, latest)).toBe('booked');
  });
});

describe('las escrituras reales de apartar y deshacer (dominio compartido)', () => {
  const owner: Origin117 = { workshop: 'taller-ficticio', proposal: 'propuesta-1', session: 'scope-1' };
  const scope = { ...owner, option: 'b', revision: 0 };
  const part: Part117 = {
    id: 'b', model: null, size: null,
    recipe: {
      scope,
      rows: [{
        id: 'row-b',
        line: {
          type: 'material', measure: 'unidad', qty: '2', materialId: 'm1', name: 'Rosa', kind: 'flor',
          recipeUnit: 'pieza', packagePriceCents: 300, unitsPerPackage: 1, applyFactor: true,
          seasonApplied: false, note: '',
        },
      }],
    },
    intent: { kind: 'fixed', cents: 1560, source: 'typed', reason: '' },
    status: 'ready',
    description: 'Ramo ficticio',
    photoKey: null,
  };
  const pair: Pair117 = { scope, parts: [part], budget: 70000, factors: [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }] };
  const header: Header117 = { createdBy: 'uid-ficticio', createdAt: NOW, entry: 'presupuesto', useSeasonPrices: false };
  const choice: Confirmation117 = {
    version: 'v1', percent: 50, terms: 'Términos ficticios', how: 'En el mensaje', folio: null,
    options: [{ option: 'b', size: 'Único', source: 'none', key: null }],
  };

  it('las cuatro escrituras en orden dejan la cotización aceptada y luego el mismo borrador', () => {
    const draft = pairedFields117(pair, scope, header, { job: 'Encargo ficticio', channel: 'WhatsApp', names: [] });
    if (!draft) throw new Error('draft');
    const sent = confirmFields117(draft, owner, choice, NOW, '2026-12-22');
    expect(readSentFields117(sent!, owner)?.answer).toBeNull();
    const accepted = answerFields117(sent!, owner, { kind: 'accepted', option: 'b', version: 'v1', at: NOW });
    const read = readSentFields117(accepted!, owner);
    expect(accepted!.status).toBe('enviada');
    expect(read?.answer).toEqual({ version: 'v1', option: 'b', kind: 'accepted', at: NOW });
    expect(read?.confirmation.folio).toBeNull();

    const cleared = answerFields117(accepted!, owner, null);
    expect(readSentFields117(cleared!, owner)?.answer).toBeNull();
    const reopened = undoFields117(cleared!, owner);
    expect(reopened!.status).toBe('borrador');
    expect(reopened!.sent117).toBeNull();
    expect(reopened!.draft117).toBe(draft.draft117);
  });

  it('no se acepta una opción ajena ni se quita el envío de una cotización con respuesta', () => {
    const draft = pairedFields117(pair, scope, header, { job: '', channel: 'WhatsApp', names: [] });
    const sent = confirmFields117(draft!, owner, choice, NOW, '2026-12-22');
    expect(answerFields117(sent!, owner, { kind: 'accepted', option: 'otra', version: 'v1', at: NOW })).toBeNull();
    const accepted = answerFields117(sent!, owner, { kind: 'accepted', option: 'b', version: 'v1', at: NOW });
    expect(undoFields117(accepted!, owner)).toBeNull();
  });
});
