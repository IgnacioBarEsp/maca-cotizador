import { afterEach, describe, expect, it } from 'vitest';
import type { LocalRecord } from '../../../shared/src/protocol/store';
import { listDrafts117 } from './listDrafts117';
import {
  QUOTE_FILTERS_118,
  groupQuoteRows118,
  projectQuoteMarks118,
  quoteFilterCounts118,
  quoteMarks118WriterEnabled,
  quoteStatusText118,
  readQuoteBinEntries118,
  selectQuoteRows118,
  type QuoteRow118,
} from './marks118';

const AT = '2026-12-20T10:00:00.000Z';
const previous = process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED;
afterEach(() => {
  if (previous === undefined) delete process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED;
  else process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED = previous;
});

const row = (id: string, patch: Partial<QuoteRow118> = {}): QuoteRow118 => ({
  id, title: `Ramo ${id}`, detail: 'Clienta Ficticia', when: '20 dic 2026', search: `ramo ${id} clienta ficticia`,
  day: '2026-12-20', status: 'borrador', createdAt: AT, ...patch,
});

describe('v1.18 quote filters and projection', () => {
  it('uses exactly the six canon filters in order with no seventh', () => {
    expect(QUOTE_FILTERS_118).toEqual(['Todas', 'Esperan respuesta', 'Sin compartir', 'Vencidas', 'Apartadas', 'Archivadas']);
  });

  it('projects archived/Papelera marks and keeps discard as hide precedence without mutating quote', () => {
    const quote = {
      createdBy: 'u', createdAt: AT, entry: 'modelo', title: 'Ramo ficticio', lines: '[]', useSeasonPrices: false,
      costCents: 0, references: '[]', finalPriceCents: 100, effectiveFactor: '1.0000', status: 'enviada', shareImage: false,
    };
    const snapshot = JSON.stringify(quote);
    expect(projectQuoteMarks118(quote, { quoteId: 'q', archivedAt: AT, binnedAt: null })).toMatchObject({
      archived: true, binned: false, discarded: false, visible: true,
    });
    expect(projectQuoteMarks118(quote, { quoteId: 'q', archivedAt: AT, binnedAt: AT })).toMatchObject({
      archivedAt: AT, binnedAt: AT, binned: true, visible: false,
    });
    const marked = { ...quote, discard117: JSON.stringify({ version: 1, discardId: 'd1', discardedAt: AT }) };
    expect(projectQuoteMarks118(marked, { quoteId: 'q', archivedAt: AT, binnedAt: null })).toMatchObject({
      archivedAt: AT, discarded: true, visible: false,
    });
    expect(JSON.stringify(quote)).toBe(snapshot);
  });

  it('matches previous statuses, search without accents and exact filters without rewriting status', () => {
    const rows = [
      row('todas', { status: 'rechazada', answer: 'declined' }),
      row('cancelada', { status: 'cancelada' }),
      row('aceptada', { status: 'aceptada', answer: 'accepted' }),
      row('apartada', { status: 'aceptada', sent: true, answer: 'accepted', booked: true }),
      row('borrador', { status: 'borrador' }),
      row('espera', { status: 'enviada', sent: true, title: 'Ramo Ópalo', search: 'ramo ópalo LÍA' }),
      row('vencida', { status: 'enviada', sent: true, expired: true }),
      row('archivada', { status: 'borrador', archived: true }),
      row('papelera', { status: 'borrador', binned: true }),
      row('descartada', { status: 'borrador', discarded: true }),
    ];
    expect(selectQuoteRows118(rows, '', 'Todas').map((item) => item.id)).toEqual([
      'todas', 'cancelada', 'aceptada', 'apartada', 'borrador', 'espera', 'vencida',
    ]);
    expect(selectQuoteRows118(rows, '', 'Esperan respuesta').map((item) => item.id)).toEqual(['espera']);
    expect(selectQuoteRows118(rows, '', 'Sin compartir').map((item) => item.id)).toEqual(['borrador']);
    expect(selectQuoteRows118(rows, '', 'Vencidas').map((item) => item.id)).toEqual(['vencida']);
    expect(selectQuoteRows118(rows, '', 'Apartadas').map((item) => item.id)).toEqual(['apartada']);
    expect(selectQuoteRows118(rows, '', 'Archivadas').map((item) => item.id)).toEqual(['archivada']);
    // Search runs across all states, ignores case and accents, and keeps binned/discarded out.
    expect(selectQuoteRows118(rows, 'opalo lia', 'Todas').map((item) => item.id)).toEqual(['espera']);
    expect(selectQuoteRows118(rows, 'ramo', 'Sin compartir').map((item) => item.id)).toEqual(['borrador']);
    expect(quoteFilterCounts118(rows, '')).toEqual({
      Todas: 7, 'Esperan respuesta': 1, 'Sin compartir': 1, Vencidas: 1, Apartadas: 1, Archivadas: 1,
    });
    expect(rows.find((item) => item.id === 'aceptada')?.status).toBe('aceptada');
    expect(quoteStatusText118(row('archivada', { archived: true }))).toBe('Archivada');
    expect(quoteStatusText118(row('papelera', { binned: true }))).toBe('En Papelera');
    expect(quoteStatusText118(row('descartada', { discarded: true }))).toBe('Descartada');
  });

  it('groups rows into Esta semana and Antes preserving order', () => {
    const groups = groupQuoteRows118([
      row('reciente', { sortDay: '2026-12-20' }),
      row('limite', { sortDay: '2026-12-14' }),
      row('vieja', { sortDay: '2026-12-13' }),
    ], '2026-12-20');
    expect(groups.map((group) => [group.title, group.rows.map((item) => item.id)])).toEqual([
      ['Esta semana', ['reciente', 'limite']],
      ['Antes', ['vieja']],
    ]);
  });

  it('reads the single Más → Papelera entry kind quote and ignores orphan/private rows', () => {
    const quote = (id: string, fields: Record<string, unknown> = {}): LocalRecord => ({
      entity: 'quote', id, revision: 1, lastOpId: null, updatedBy: 'D1', seq: 1, deleted: false,
      fields: { title: `Ramo ${id}`, status: 'borrador', ...fields } as never,
    });
    const marks = (quoteId: string, fields: Record<string, unknown> = {}): LocalRecord => ({
      entity: 'quoteMarks118', id: quoteId, revision: 1, lastOpId: null, updatedBy: 'D1', seq: 2, deleted: false,
      fields: { createdBy: 'u', createdAt: AT, quoteId, binnedAt117: AT, archivedAt118: AT, ...fields } as never,
    });
    const entries = readQuoteBinEntries118([
      quote('ok'), marks('ok'),
      quote('archivada'), marks('archivada', { archivedAt118: AT }),
      quote('anonimizada', { anonymizedAt: AT }), marks('anonimizada'),
      quote('descartada', { discard117: JSON.stringify({ version: 1, discardId: 'd1', discardedAt: AT }) }), marks('descartada'),
      quote('borrada'), { ...marks('borrada'), deleted: true, fields: { quoteId: 'borrada', binnedAt117: AT } },
      marks('huerfana'),
    ]);
    expect(entries.map((entry) => [entry.kind, entry.id, entry.name, entry.since])).toEqual([
      ['quote', 'archivada', 'Ramo archivada', AT],
      ['quote', 'ok', 'Ramo ok', AT],
    ]);
  });

  it('keeps the v1.18 writer behind the exact rollout literal without hiding existing marks from readers', () => {
    for (const value of [undefined, '', 'false', 'TRUE', '1', 'true ']) {
      if (value === undefined) delete process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED;
      else process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED = value;
      expect(quoteMarks118WriterEnabled()).toBe(false);
    }
    process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED = 'true';
    expect(quoteMarks118WriterEnabled()).toBe(true);
    // Projection does not depend on the writer switch.
    expect(projectQuoteMarks118({}, { quoteId: 'q', archivedAt: AT, binnedAt: AT }).binned).toBe(true);
  });
});

describe('listDrafts117 with quoteMarks118 sidecar', () => {
  it('projects legacy states and hides binned/discarded rows while keeping archived ones', async () => {
    const quote = (id: string, patch: Record<string, unknown> = {}): LocalRecord => ({
      entity: 'quote', id, revision: 1, lastOpId: null, updatedBy: 'D1', seq: 1, deleted: false,
      fields: {
        createdBy: 'u', createdAt: AT, title: `Ramo ${id}`, status: 'borrador', finalPriceCents: 1200,
        validUntil: null, ...patch,
      } as never,
    });
    const marks = (quoteId: string, patch: Record<string, unknown> = {}): LocalRecord => ({
      entity: 'quoteMarks118', id: quoteId, revision: 1, lastOpId: null, updatedBy: 'D1', seq: 2, deleted: false,
      fields: { createdBy: 'u', createdAt: AT, quoteId, ...patch } as never,
    });
    const order = (id: string, quoteId: string, state: string): LocalRecord => ({
      entity: 'order', id, revision: 1, lastOpId: null, updatedBy: 'D1', seq: 3, deleted: false,
      fields: { quoteId, state } as never,
    });
    const records: LocalRecord[] = [
      quote('borrador'),
      quote('espera', { status: 'enviada', sentAt: AT, validUntil: '2099-12-31' }),
      quote('vencida', { status: 'enviada', sentAt: AT, validUntil: '2020-01-01' }),
      quote('aceptada', { status: 'aceptada', acceptedAt: AT }),
      quote('apartada', { status: 'aceptada', acceptedAt: AT }),
      quote('cancelada', { status: 'cancelada', acceptedAt: AT }),
      quote('archivada'), marks('archivada', { archivedAt118: AT }),
      quote('archivada-papelera'), marks('archivada-papelera', { archivedAt118: AT, binnedAt117: AT }),
      quote('papelera'), marks('papelera', { binnedAt117: AT }),
      quote('descartada', { discard117: JSON.stringify({ version: 1, discardId: 'd1', discardedAt: AT }) }),
      order('order-apartada', 'apartada', 'confirmado'),
      order('order-cancelada', 'cancelada', 'cancelado'),
      marks('huerfana', { binnedAt117: AT }),
    ];
    const deps = { store: { listRecords: async () => records }, author: 'uid-ficticio' };
    const ctx = { key: 'ctx', data: { workshop: 'w', sessionKey: 's', bouquets: [] } };
    const rows = await listDrafts117({ deps, current: () => true } as never, ctx as never);
    expect(rows).not.toBeNull();
    const byId = new Map((rows ?? []).map((item) => [item.id, item]));
    expect(byId.has('papelera')).toBe(false);
    expect(byId.has('archivada-papelera')).toBe(false);
    expect(byId.has('descartada')).toBe(false);
    expect(byId.get('archivada')?.archived).toBe(true);
    expect(byId.get('borrador')).toMatchObject({ status: 'borrador' });
    expect(byId.get('espera')).toMatchObject({ status: 'enviada', sent: true });
    expect(byId.get('espera')?.expired).toBeUndefined();
    expect(byId.get('vencida')).toMatchObject({ status: 'enviada', expired: true });
    expect(byId.get('apartada')).toMatchObject({ booked: true, answer: 'accepted' });
    expect(byId.get('cancelada')?.booked).toBeUndefined();
    expect(byId.get('aceptada')?.booked).toBeUndefined();
    const allRows = rows as unknown as QuoteRow118[];
    expect(selectQuoteRows118(allRows, '', 'Todas').map((item) => item.id)).toEqual(expect.arrayContaining([
      'borrador', 'espera', 'vencida', 'aceptada', 'apartada', 'cancelada',
    ]));
    expect(selectQuoteRows118(allRows, '', 'Archivadas').map((item) => item.id)).toEqual(['archivada']);
  });
});
