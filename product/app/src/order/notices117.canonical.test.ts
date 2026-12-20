import { describe, expect, it } from 'vitest';
import type { Answer117 } from '../../../shared/src/domain/answer117';
import type { Confirmation117 } from '../../../shared/src/domain/confirmation117';
import { pairedFields117, type Header117, type Origin117 } from '../../../shared/src/domain/paired-quote117';
import type { Pair117, Part117 } from '../../../shared/src/domain/quote-options117';
import type { Scope117 } from '../../../shared/src/domain/recipe-edit117';
import { answerFields117, confirmFields117 } from '../../../shared/src/domain/sent-fields117';
import type { Fields } from '../../../shared/src/protocol/types';
import { formatMoney } from '../catalog/format';
import { noticeQuoteCandidate117, workshopNotices117, type Notices117Input } from './notices117';

const WORKSHOP = 'taller-1';
const SESSION = 's1';
const AUTHOR = 'uid-florista';
const PROPOSAL = 'q-canonica';

function realQuote117(proposal: string, variant: { aFixedCents?: number; acceptedOption?: string } = {}) {
  const owner: Origin117 = { workshop: WORKSHOP, proposal, session: SESSION };
  const scope = (option: string): Scope117 => ({ ...owner, option, revision: 0 });
  const details = {
    job: 'synthetic-job-117',
    channel: 'WhatsApp' as const,
    names: [{ option: 'a', name: 'Synthetic A' }, { option: 'b', name: 'Synthetic B' }],
  };
  const makePart = (id: string, intent: Part117['intent']): Part117 => ({
    id,
    model: null,
    size: `size-${id}`,
    recipe: {
      scope: { ...owner, option: id, revision: 0 },
      rows: [{
        id: `row-${id}`,
        line: {
          type: 'material', measure: 'unidad', qty: '2', materialId: 'x', name: 'Rosa', kind: 'flor',
          recipeUnit: 'pieza', packagePriceCents: 200, unitsPerPackage: 1, applyFactor: true, seasonApplied: false,
        },
      }],
    },
    intent,
    status: 'ready',
    description: `description-${id}`,
    photoKey: null,
  });
  const pair: Pair117 = {
    scope: scope('b'),
    parts: [
      variant.aFixedCents === undefined
        ? makePart('a', { kind: 'auto' })
        : makePart('a', { kind: 'fixed', cents: variant.aFixedCents, source: 'typed', reason: 'reason-private-a' }),
      makePart('b', { kind: 'fixed', cents: 900, source: 'typed', reason: 'reason-private' }),
    ],
    budget: 70000,
    factors: [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }],
  };
  const header: Header117 = {
    createdBy: AUTHOR,
    createdAt: '2026-12-01T10:00:00.000Z',
    entry: 'presupuesto',
    useSeasonPrices: false,
  };
  const draft = pairedFields117(pair, pair.scope, header, details);
  if (!draft) throw new Error('expected draft117');
  const legacyDraft = pairedFields117(pair, pair.scope, header);
  if (!legacyDraft) throw new Error('expected legacy draft117');
  const confirmation: Confirmation117 = {
    version: 'v1',
    percent: 30,
    terms: 'synthetic-terms-117',
    how: 'En el mensaje',
    folio: 'D1-0001',
    options: [
      { option: 'a', size: 'size-a', source: 'none', key: null },
      { option: 'b', size: 'size-b', source: 'none', key: null },
    ],
  };
  const sent = confirmFields117(draft, owner, confirmation, '2026-12-10T18:00:00.000Z', '2026-12-17');
  if (!sent) throw new Error('expected sent117');
  const acceptedAnswer: Answer117 = { version: 'v1', option: variant.acceptedOption ?? 'b', kind: 'accepted', at: '2026-12-11T18:00:00.000Z' };
  const accepted = answerFields117(sent, owner, acceptedAnswer);
  if (!accepted) throw new Error('expected accepted117');
  const declined = answerFields117(sent, owner, { ...acceptedAnswer, kind: 'declined' });
  if (!declined) throw new Error('expected declined117');
  return { owner, draft, legacyDraft, sent, accepted, declined, acceptedAnswer, confirmation, details };
}

const baseInput = (quoteFields: ReadonlyMap<string, Fields>, overrides: Partial<Notices117Input> = {}): Notices117Input => ({
  workshop: WORKSHOP,
  sessionKey: SESSION,
  today: '2026-12-20',
  linkedCode: null,
  account: null,
  author: AUTHOR,
  orders: [],
  payments: [],
  quotes: [],
  quoteFields,
  materials: [],
  dates: null,
  people: [],
  ...overrides,
});

describe('Avisos v1.17 · lectores canónicos reales', () => {
  it('presenta como aceptada una enviada con answer.kind accepted y usa el borrador canónico para el precio', () => {
    const fixture = realQuote117(PROPOSAL);
    expect(fixture.accepted.status).toBe('enviada');
    expect(JSON.parse(String(fixture.accepted.answer117))).toMatchObject({ version: 'v1', option: 'b', kind: 'accepted' });

    const context = { workshop: WORKSHOP, sessionKey: SESSION, author: AUTHOR };
    const accepted = noticeQuoteCandidate117(PROPOSAL, fixture.accepted, context);
    expect(accepted?.status).toBe('aceptada');
    expect(accepted?.finalPriceCents).toBe(900);
    expect(accepted?.acceptedAt).toBe(fixture.acceptedAnswer.at);
    expect(accepted?.fields).toBe(fixture.accepted);

    const draft = noticeQuoteCandidate117(PROPOSAL, fixture.draft, context);
    expect(draft?.status).toBe('borrador');
    expect(draft?.finalPriceCents).toBe(900);
    const draftSchema = JSON.parse(String(fixture.draft.draft117));
    expect(draftSchema.details).toEqual(fixture.details);
    expect(confirmFields117(fixture.legacyDraft, fixture.owner, fixture.confirmation, '2026-12-10T18:00:00.000Z', '2026-12-17')).toBeNull();
    expect(confirmFields117(fixture.draft, fixture.owner, fixture.confirmation, '2026-12-10T18:00:00.000Z', '2027-12-17')).toBeNull();
  });

  it('acepta A con importe fijo distinto aunque B siga activa a 900 y conserva el precio del borrador B', () => {
    const fixture = realQuote117(PROPOSAL, { aFixedCents: 1400, acceptedOption: 'a' });
    const context = { workshop: WORKSHOP, sessionKey: SESSION, author: AUTHOR };
    const accepted = noticeQuoteCandidate117(PROPOSAL, fixture.accepted, context);
    expect(accepted?.status).toBe('aceptada');
    expect(accepted?.finalPriceCents).toBe(1400);

    const draft = noticeQuoteCandidate117(PROPOSAL, fixture.draft, context);
    expect(draft?.status).toBe('borrador');
    expect(draft?.finalPriceCents).toBe(900);
    expect(fixture.draft.finalPriceCents).toBe(900);
    const draftSchema = JSON.parse(String(fixture.draft.draft117));
    expect(draftSchema.details).toEqual(fixture.details);
    expect(noticeQuoteCandidate117(PROPOSAL, { ...fixture.draft, draft117: '{}' }, context)).toBeNull();
    expect(noticeQuoteCandidate117(PROPOSAL, { ...fixture.draft, status: 'cancelada' }, context)).toBeNull();
    expect(noticeQuoteCandidate117(PROPOSAL, { ...fixture.draft, finalPriceCents: 901 }, context)).toBeNull();
    expect(confirmFields117(fixture.legacyDraft, fixture.owner, fixture.confirmation, '2026-12-10T18:00:00.000Z', '2026-12-17')).toBeNull();
    expect(confirmFields117(fixture.draft, fixture.owner, fixture.confirmation, '2026-12-10T18:00:00.000Z', '2027-12-17')).toBeNull();

    const waiting = workshopNotices117(baseInput(new Map([[PROPOSAL, fixture.accepted]])))
      .filter((notice) => notice.kind === 'falta-apartar');
    expect(waiting).toHaveLength(1);
    expect(waiting[0]?.detail).toBe(`${formatMoney(1400)} · La clientela ya aceptó; aparta el pedido.`);
  });

  it('genera Falta apartar con el scope real y descarta registros ajenos o no aceptados', () => {
    const fixture = realQuote117(PROPOSAL);
    const acceptedMap = new Map([[PROPOSAL, fixture.accepted]]);
    const notices = workshopNotices117(baseInput(acceptedMap));
    const waiting = notices.filter((notice) => notice.kind === 'falta-apartar');
    expect(waiting.map((notice) => ({ id: notice.id, target: notice.target }))).toEqual([{
      id: `pedido:falta-apartar:${PROPOSAL}`,
      target: { kind: 'quotes', quoteId: PROPOSAL },
    }]);
    expect(waiting[0]?.detail).toBe(`${formatMoney(900)} · La clientela ya aceptó; aparta el pedido.`);

    const context = { workshop: WORKSHOP, sessionKey: SESSION, author: AUTHOR };
    expect(noticeQuoteCandidate117(PROPOSAL, fixture.accepted, { ...context, author: 'otra-uid' })).toBeNull();
    expect(noticeQuoteCandidate117(PROPOSAL, fixture.accepted, { ...context, workshop: 'otro-taller' })).toBeNull();
    expect(noticeQuoteCandidate117('q-ajena', fixture.accepted, context)).toBeNull();
    expect(workshopNotices117(baseInput(acceptedMap, { author: 'otra-uid' })).filter((notice) => notice.kind === 'falta-apartar')).toEqual([]);
    expect(workshopNotices117(baseInput(acceptedMap, { workshop: 'otro-taller' })).filter((notice) => notice.kind === 'falta-apartar')).toEqual([]);
    expect(workshopNotices117(baseInput(new Map([['q-ajena', fixture.accepted]]))).filter((notice) => notice.kind === 'falta-apartar')).toEqual([]);

    expect(noticeQuoteCandidate117(PROPOSAL, fixture.declined, context)).toBeNull();
    expect(noticeQuoteCandidate117(PROPOSAL, fixture.sent, context)).toBeNull();
    expect(noticeQuoteCandidate117(PROPOSAL, { ...fixture.accepted, status: 'aceptada' }, context)).toBeNull();
    expect(noticeQuoteCandidate117(PROPOSAL, { ...fixture.accepted, answer117: JSON.stringify({ accepted: true }) }, context)).toBeNull();
    expect(workshopNotices117(baseInput(new Map([[PROPOSAL, fixture.declined]]))).filter((notice) => notice.kind === 'falta-apartar')).toEqual([]);
    expect(workshopNotices117(baseInput(new Map([[PROPOSAL, fixture.sent]]))).filter((notice) => notice.kind === 'falta-apartar')).toEqual([]);
  });
});
