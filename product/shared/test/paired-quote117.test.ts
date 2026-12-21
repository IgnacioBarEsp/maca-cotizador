import { describe, expect, it } from 'vitest';
import { encodeDraft117 } from '../src/domain/quote-draft117';
import type { Fields } from '../src/protocol/types';
import type { Scope117 } from '../src/domain/recipe-edit117';
import { reviewPair117 } from '../src/domain/quote-options117';
import type { Pair117, Part117 } from '../src/domain/quote-options117';
import { pairedFields117, readPaired117, withdrawDiscard117 } from '../src/domain/paired-quote117';
import { confirmFields117, matchesDraft117, readSentFields117, undoFields117 } from '../src/domain/sent-fields117';
import type { Confirmation117 } from '../src/domain/confirmation117';
import { transition117 } from '../src/domain/quote-details117';
import type { Header117, Origin117 } from '../src/domain/paired-quote117';
import { anonymizeFields, encodeDiscard117, hasDiscard117, readDiscard117, validateRecord, writesPersonalField } from '../src/domain/dictionary';
import { referenceImages } from '../src/protocol/retention';

const ISO = '2026-12-01T10:00:00.000Z';

const scope = (option: string): Scope117 => ({
  workshop: 'w',
  proposal: 'q',
  session: 's',
  option,
  revision: 0,
});

const makePart = (
  id: string,
  intent: Part117['intent'],
  model: string | null = `model-${id}`,
  size: string | null = `size-${id}`,
  photoKey: string | null = null,
  description = `description-${id}-private`,
  status: Part117['status'] = 'ready',
): Part117 => ({
  id,
  model,
  size,
  recipe: {
    scope: { workshop: 'w', proposal: 'q', session: 's', option: id, revision: 0 },
    rows: [
      {
        id: `row-${id}`,
        line: {
          type: 'material',
          measure: 'unidad',
          qty: '2',
          materialId: 'x',
          name: 'Rosa',
          kind: 'flor',
          recipeUnit: 'pieza',
          packagePriceCents: 200,
          unitsPerPackage: 1,
          applyFactor: true,
          seasonApplied: false,
          note: 'private-marker',
        },
      },
    ],
  },
  intent,
  status,
  description,
  photoKey,
});

const makePair = (parts: readonly Part117[], option = 'b'): Pair117 => ({
  scope: scope(option),
  parts,
  budget: 70000,
  factors: [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }],
});

const PART_A = makePart('a', { kind: 'auto' });
const PART_B = makePart('b', {
  kind: 'fixed',
  cents: 900,
  source: 'typed',
  reason: 'reason-private',
});
const PAIR = makePair([PART_A, PART_B]);

const OWNER: Origin117 = { workshop: 'w', proposal: 'q', session: 's' };
const HEADER: Header117 = {
  createdBy: 'synthetic-author',
  createdAt: ISO,
  entry: 'presupuesto',
  useSeasonPrices: false,
};
describe('paired quote 117 details', () => {
  const customA = makePart('a', { kind: 'auto' }, null, null);
  const customB = makePart('b', { kind: 'fixed', cents: 900, source: 'typed', reason: 'reason-private' }, null, null);
  const pair = makePair([customA, customB]);
  const details = {
    job: 'synthetic-job-117',
    channel: 'WhatsApp' as const,
    names: [{ option: 'a', name: 'Synthetic A' }, { option: 'b', name: 'Synthetic B' }],
  };
  const rejects = (d: typeof details) => expect(pairedFields117(pair, pair.scope, HEADER, d)).toBeNull();
  it('confirms, reads, undoes, and rejects invalid sent fields', () => {
    const base = pairedFields117(pair, pair.scope, HEADER, details);
    if (!base) throw new Error('expected draft');
    const confirmation: Confirmation117 = {
      version: 'v1',
      percent: 30,
      terms: 'synthetic-terms-117',
      how: 'En el mensaje',
      folio: 'D1-0001',
      options: [
        { option: 'a', size: '', source: 'none', key: null },
        { option: 'b', size: '', source: 'none', key: null },
      ],
    };
    const sentAt = '2026-12-10T18:00:00.000Z';
    const validUntil = '2026-12-17';
    const confirmed = confirmFields117(base, OWNER, confirmation, sentAt, validUntil);
    if (!confirmed) throw new Error('expected confirmation');
    expect(confirmed.status).toBe('enviada');
    expect(confirmed.shareImage).toBe(false);
    expect(confirmed.sentAt).toBe(sentAt);
    expect(confirmed.validUntil).toBe(validUntil);
    expect(confirmed.imageNotes).toBe('{}');
    expect(JSON.parse(String(confirmed.sent117))).toEqual(confirmation);
    expect(Array.isArray(JSON.parse(String(confirmed.imageKeys)))).toBe(true);

    const read = readSentFields117(confirmed, OWNER);
    expect(read).not.toBeNull();
    if (!read) throw new Error('expected sent read');
    expect(read.pair).toEqual({ ...pair, details });
    expect(read.confirmation).toEqual(confirmation);

    const undo = undoFields117(confirmed, OWNER);
    expect(undo).not.toBeNull();
    if (!undo) throw new Error('expected undo');
    expect(undo.sent117).toBeNull();
    expect(undo.sentAt).toBeNull();
    expect(undo.validUntil).toBeNull();
    expect(undo.status).toBe('borrador');
    expect(undo.imageKeys).toBe(confirmed.imageKeys);
    expect(undo.imageNotes).toBe('{}');
    expect(read.draft).toEqual(undo);
    expect(confirmFields117(undo, OWNER, confirmation, sentAt, validUntil)).not.toBeNull();
    expect(matchesDraft117(base, undo)).toBe(true);
    expect(matchesDraft117(base, { ...undo, imageNotes: '{"changed":true}' })).toBe(false);

    const FOREIGN: Origin117 = { ...OWNER, workshop: 'other' };
    expect(readSentFields117(confirmed, FOREIGN)).toBeNull();
    expect(undoFields117(confirmed, FOREIGN)).toBeNull();
    expect(confirmFields117(base, FOREIGN, confirmation, sentAt, validUntil)).toBeNull();

    const OTHER_SESSION: Origin117 = { ...OWNER, session: 'new-session' };
    const restored = readSentFields117(confirmed, OTHER_SESSION);
    expect(restored).not.toBeNull();
    if (!restored) throw new Error('expected restored fields');
    expect(restored.pair.scope.session).toBe(OTHER_SESSION.session);

    const wrongProposal: Origin117 = { ...OWNER, proposal: 'other-proposal' };
    expect(confirmFields117(base, wrongProposal, confirmation, sentAt, validUntil)).toBeNull();
    expect(confirmFields117(base, OWNER, confirmation, 'not-an-iso-date', validUntil)).toBeNull();
    expect(confirmFields117(base, OWNER, confirmation, sentAt, '2026-13-40')).toBeNull();

    const reordered: Confirmation117 = { ...confirmation, options: [...confirmation.options].reverse() };
    expect(confirmFields117(base, OWNER, reordered, sentAt, validUntil)).toBeNull();
    const badKey: Confirmation117 = {
      ...confirmation,
      options: [
        { option: 'a', size: '', source: 'attached', key: 'missing-private-key' },
        { option: 'b', size: '', source: 'none', key: null },
      ],
    };
    expect(confirmFields117(base, OWNER, badKey, sentAt, validUntil)).toBeNull();
    const extra = { ...confirmation, extra: 'server-only' } as unknown as Confirmation117;
    expect(confirmFields117(base, OWNER, extra, sentAt, validUntil)).toBeNull();
    const altered = { ...confirmed, imageKeys: JSON.stringify(['not-a-private-key']) };
    expect(readSentFields117(altered, OWNER)).toBeNull();
    expect(undoFields117(altered, OWNER)).toBeNull();
  });
  it('guards withdrawal transitions and roundtrips retained names', () => {
    const detailsB = { ...details, names: details.names.filter((n) => n.option === 'b'), withdrawn: 'a' };
    const detailsA = { ...details, names: details.names.filter((n) => n.option === 'a'), withdrawn: 'b' };
    const pairB = makePair([customB], 'b');
    const pairA = makePair([customA], 'a');
    const fieldsB = pairedFields117(pairB, pairB.scope, HEADER, detailsB);
    const fieldsA = pairedFields117(pairA, pairA.scope, HEADER, detailsA);
    expect(fieldsB).not.toBeNull();
    expect(fieldsA).not.toBeNull();
    expect(readPaired117(fieldsB!, OWNER)?.details).toEqual(detailsB);
    expect(readPaired117(fieldsA!, OWNER)?.details).toEqual(detailsA);
    expect(transition117(pair, pairB, detailsB)).toBe(true);
    expect(transition117(pair, pairA, detailsA)).toBe(true);
    expect(transition117(pair, pairB, { ...detailsB, withdrawn: 'generic' })).toBe(false);
    expect(transition117(pair, pairB, { ...detailsB, withdrawn: 'b' })).toBe(false);
    expect(transition117(pair, pair, { ...details, withdrawn: 'a' })).toBe(false);
    expect(transition117(null, pairB, detailsB)).toBe(false);
    expect(transition117(pair, pairB, { ...detailsB, withdrawn: ' ' })).toBe(false);
    expect(transition117(pair, pairB, { ...detailsB, withdrawn: ' a ' })).toBe(false);
  });

  it('roundtrips details and keeps plain drafts', () => {
    const fields = pairedFields117(pair, pair.scope, HEADER, details);
    if (!fields || typeof fields.draft117 !== 'string') throw new Error('expected fields');
    const read = readPaired117(fields, OWNER);
    expect(read?.scope.option).toBe('b');
    expect(read?.budget).toBe(70000);
    expect(read).toEqual({ ...pair, details });
    expect(fields.finalPriceCents).toBe(900);
    expect(fields.title).toBe('Cotización');
    const draft = fields.draft117;
    const outside = Object.entries(fields).filter(([k]) => k !== 'draft117').map(([, v]) => String(v)).join('\n');
    expect(outside.includes(details.job)).toBe(false);
    expect(JSON.parse(draft).details).toEqual(details);
    const legacyFields = pairedFields117(pair, pair.scope, HEADER);
    if (!legacyFields || typeof legacyFields.draft117 !== 'string') throw new Error('expected fields');
    expect(legacyFields.draft117).toBe(encodeDraft117(pair, pair.scope));
    const legacy = readPaired117(legacyFields, OWNER);
    expect(legacy).toEqual(pair);
    expect(legacy?.details).toBeUndefined();
  });

  it('rejects invalid details on read', () => {
    rejects({ ...details, names: [{ option: 'a', name: 'A' }, { option: 'a', name: 'A2' }] });
    rejects({ ...details, names: [{ option: 'b', name: 'B' }, { option: 'a', name: 'A' }] });
    rejects({ ...details, names: [{ option: 'a', name: 'A' }, { option: 'c', name: 'C' }] });
    expect(pairedFields117(PAIR, PAIR.scope, HEADER, details)).toBeNull();
    rejects({ ...details, job: `${'x'.repeat(59)}😀` });
    const channel = 'Email' as 'WhatsApp';
    rejects({ ...details, channel });
    rejects({ ...details, names: [{ option: 'a', name: '😀'.repeat(20000) }, { option: 'b', name: 'B' }] });
    rejects({ ...details, names: [{ option: 'a', name: '😀'.repeat(4096) }, { option: 'b', name: 'B' }] });
    rejects({ ...details, names: Object.assign([...details.names], { extra: 1 }) });
    rejects({ ...details, job: String.fromCharCode(0xd800) });
    const fields = pairedFields117(pair, pair.scope, HEADER, details);
    if (!fields || typeof fields.draft117 !== 'string') throw new Error('expected fields');
    const raw = fields.draft117;
    const parsed = JSON.parse(raw);
    parsed.details.extra = 'synthetic-extra';
    expect(readPaired117({ ...fields, draft117: JSON.stringify(parsed) }, OWNER)).toBeNull();
    const dup = { ...fields, draft117: raw.replace('"job":', '"job":"synthetic-job-117","job":') };
    expect(readPaired117(dup, OWNER)).toBeNull();
  });
});
const EXPECTED_KEYS = [
  'budgetCents',
  'costCents',
  'createdAt',
  'createdBy',
  'draft117',
  'effectiveFactor',
  'entry',
  'finalPriceCents',
  'lines',
  'modelId',
  'references',
  'shareImage',
  'status',
  'title',
  'useSeasonPrices',
  'variantId',
];

const fieldsOrFail = (value: Fields | null): Fields => {
  expect(value).not.toBeNull();
  return value ?? {};
};

const makeFields = (): Fields =>
  fieldsOrFail(pairedFields117(PAIR, scope('b'), HEADER));

const omit = (source: Fields, keys: readonly string[]): Fields => {
  const next: Fields = { ...source };
  for (const key of keys) delete next[key];
  return next;
};

describe('paired-quote117', () => {
  it('indexes selected-option photo keys, restores parts, and hides them from customers', () => {
    const keyA = 'a'.repeat(32);
    const keyB = 'b'.repeat(32);
    const partA = { ...PART_A, photoKey: keyA };
    const partB = { ...PART_B, photoKey: keyB };
    for (const parts of [[partA, partB], [partB, partA]] as const) {
      const pair = makePair(parts, 'b');
      const fields = pairedFields117(pair, scope('b'), HEADER)!;
      expect(fields.imageKeys).toBe(JSON.stringify(parts.map(part=>part.photoKey)));
      expect(fields.imageNotes).toBe('{}');
      expect(fields.finalPriceCents).toBe(900);
      expect(fields.shareImage).toBe(false);
      const restored = readPaired117(fields, OWNER)!;
      expect(restored.parts.find((p) => p.id === 'a')?.photoKey).toBe(keyA);
      expect(restored.parts.find((p) => p.id === 'b')?.photoKey).toBe(keyB);
      const customer = reviewPair117(pair, pair.scope, 'v1');
      expect(customer).not.toBeNull();
      const customerJson = JSON.stringify(customer);
      expect(customerJson).not.toContain(keyA);
      expect(customerJson).not.toContain(keyB);
      expect(customerJson).not.toContain('reason-private');
    }
    const shared = pairedFields117(
      makePair([{ ...PART_A, photoKey: keyA }, { ...PART_B, photoKey: keyA }], 'b'),
      scope('b'),
      HEADER,
    )!;
    expect(shared.imageKeys).toBe(JSON.stringify([keyA]));
    expect(referenceImages(shared)).toEqual([keyA]);
    const anonymized = anonymizeFields('quote', shared, new Date().toISOString());
    const anonymizedJson = JSON.stringify(anonymized);
    expect(anonymizedJson).not.toContain('draft117');
    expect(anonymizedJson).not.toContain('imageKeys');
    expect(anonymizedJson).not.toContain('imageNotes');
    expect(anonymizedJson).not.toContain(keyA);
    expect(referenceImages(anonymized)).toEqual([]);
  });

  it('rejects malformed paired image index fields', () => {
    const keyA = 'a'.repeat(32);
    const keyB = 'b'.repeat(32);
    const pair = makePair([
      { ...PART_A, photoKey: keyA },
      { ...PART_B, photoKey: keyB },
    ], 'b');
    const fields = pairedFields117(pair, scope('b'), HEADER)!;
    const { imageKeys, imageNotes, ...withoutImages } = fields;
    if (typeof imageKeys !== 'string' || typeof imageNotes !== 'string') throw new Error('image fields must be strings');
    expect(readPaired117({ ...fields, imageKeys: JSON.stringify([keyA, keyB, 'c'.repeat(32)]) }, OWNER)).toBeNull();
    expect(readPaired117({ ...fields, imageKeys: JSON.stringify([keyB, keyA]) }, OWNER)).toBeNull();
    expect(readPaired117({ ...fields, imageKeys: JSON.stringify([keyA]) }, OWNER)).toBeNull();
    expect(readPaired117({ ...fields, imageKeys: JSON.stringify([keyB]) }, OWNER)).toBeNull();
    expect(readPaired117({ ...withoutImages, imageNotes }, OWNER)).toBeNull();
    expect(readPaired117({ ...withoutImages, imageKeys }, OWNER)).toBeNull();
    expect(readPaired117(withoutImages, OWNER)).toBeNull();
    expect(readPaired117({ ...fields, imageNotes: '{"x":1}' }, OWNER)).toBeNull();
    expect(readPaired117(fields, { ...OWNER, workshop: 'other' })).toBeNull();
  });

  it('accepts legacy no-photo fields only with an empty index', () => {
    const legacy = makeFields();
    expect(readPaired117(legacy, OWNER)).not.toBeNull();
    expect(readPaired117({ ...legacy, imageKeys: '[]', imageNotes: '{}' }, OWNER)).not.toBeNull();
    expect(readPaired117({ ...legacy, imageKeys: JSON.stringify(['a'.repeat(32)]), imageNotes: '{}' }, OWNER)).toBeNull();
  });
  it('projects exact active b fields and restores the pair', () => {
    const fields = makeFields();

    expect(validateRecord('quote', fields)).toBeNull();
    expect(Object.keys(fields).sort()).toEqual(EXPECTED_KEYS);
    expect(fields.createdBy).toBe(HEADER.createdBy);
    expect(fields.createdAt).toBe(HEADER.createdAt);
    expect(fields.entry).toBe(HEADER.entry);
    expect(fields.useSeasonPrices).toBe(HEADER.useSeasonPrices);
    expect(fields.status).toBe('borrador');
    expect(fields.shareImage).toBe(false);
    expect(fields.title).toBe('Cotización');
    expect(fields.modelId).toBe('model-b');
    expect(fields.variantId).toBe('size-b');
    expect(fields.budgetCents).toBe(70000);
    expect(fields.costCents).toBe(400);
    expect(fields.finalPriceCents).toBe(900);
    expect(typeof fields.draft117).toBe('string');
    expect(typeof fields.lines).toBe('string');
    expect(typeof fields.references).toBe('string');

    const lines = fields.lines;
    if (typeof lines === 'string') {
      expect(lines).not.toContain('private-marker');
      expect(lines).not.toContain('"note"');
      expect(lines).toContain('Rosa');
    }

    for (const forbidden of ['note', 'description', 'finalReason', 'contact', 'photo']) {
      expect(forbidden in fields).toBe(false);
    }

    for (const key of ['createdBy', 'createdAt', 'entry', 'title', 'modelId', 'variantId', 'lines', 'references']) {
      const value = fields[key];
      if (typeof value === 'string') {
        expect(value).not.toContain('private-marker');
        expect(value).not.toContain('description-b-private');
        expect(value).not.toContain('reason-private');
      }
    }

    const restored = readPaired117(fields, OWNER);
    expect(restored).toEqual(PAIR);
    expect(restored?.parts.find((part) => part.id === 'a')?.intent).toEqual({ kind: 'auto' });
    expect(restored?.parts.find((part) => part.id === 'b')?.intent).toEqual({
      kind: 'fixed',
      cents: 900,
      source: 'typed',
      reason: 'reason-private',
    });
    const restoredS2 = readPaired117(fields, { ...OWNER, session: 's2' });
    expect(restoredS2).not.toBeNull();
    const sessions: string[] = [];
    const collectSessions = (value: unknown): void => {
      if (Array.isArray(value)) {
        value.forEach(collectSessions);
      } else if (value !== null && typeof value === 'object') {
        for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
          if (key === 'session' && typeof nested === 'string') sessions.push(nested);
          collectSessions(nested);
        }
      }
    };
    collectSessions(restoredS2);
    expect(sessions).toHaveLength(3);
    expect(sessions.every((session) => session === 's2')).toBe(true);
    expect(JSON.stringify(fields)).not.toContain('session');
  });

  it('rejects wrong workshop and proposal', () => {
    const fields = makeFields();
    const expected = scope('b');

    expect(pairedFields117(PAIR, { ...expected, workshop: 'w2' }, HEADER)).toBeNull();
    expect(pairedFields117(PAIR, { ...expected, proposal: 'q2' }, HEADER)).toBeNull();
    expect(readPaired117(fields, { ...OWNER, workshop: 'w2' })).toBeNull();
    expect(readPaired117(fields, { ...OWNER, proposal: 'q2' })).toBeNull();
  });

  it('rejects corrupted projection and extra fields', () => {
    const fields = makeFields();

    expect(readPaired117({ ...fields, modelId: 'model-x' }, OWNER)).toBeNull();
    expect(readPaired117({ ...fields, lines: '[]' }, OWNER)).toBeNull();

    const extra: Fields = { ...fields, extra: true };
    expect(validateRecord('quote', extra)).not.toBeNull();
    expect(readPaired117(extra, OWNER)).toBeNull();
  });

  it('rejects bad inactive amount, malformed attachments, missing presentation, oversized payload, and sent status', () => {
    const fields = makeFields();

    expect(readPaired117({ ...fields, finalPriceCents: 1040 }, OWNER)).toBeNull();

    const photoPair = makePair([
      makePart('a', { kind: 'auto' }, 'model-a', 'size-a', 'photo-key'),
      PART_B,
    ]);
    expect(pairedFields117(photoPair, scope('b'), HEADER)).toBeNull();

    expect(
      readPaired117(
        omit(fields, ['title', 'status', 'shareImage', 'modelId', 'variantId']),
        OWNER,
      ),
    ).toBeNull();
    expect(readPaired117({ ...fields, draft117: 'x'.repeat(1_000_000) }, OWNER)).toBeNull();
    expect(readPaired117({ ...fields, status: 'enviada' }, OWNER)).toBeNull();
  });

  it('rejects corrupt inactive price', () => {
    const fields = makeFields();
    const draft = fields.draft117;
    expect(typeof draft).toBe('string');
    if (typeof draft !== 'string') return;

    const parsed = JSON.parse(draft) as { parts?: { priceCents?: unknown }[] };
    const first = parsed.parts?.[0];
    expect(first).toBeDefined();
    if (first === undefined) return;
    expect(Number.isInteger(first.priceCents)).toBe(true);
    first.priceCents = Number(first.priceCents) + 1;

    expect(readPaired117({ ...fields, draft117: JSON.stringify(parsed) }, OWNER)).toBeNull();
  });

  it('anonymizes private draft without note leaks and blocks reinsertion', () => {
    const fields = makeFields();
    const anon = anonymizeFields('quote', { ...fields }, ISO);

    expect(anon).not.toHaveProperty('draft117');
    expect(anon.draft117).toBeUndefined();

    const text = JSON.stringify(anon);
    expect(text).not.toContain('private-marker');
    expect(text).not.toContain('description-b-private');
    expect(text).not.toContain('reason-private');

    expect(writesPersonalField('quote', anon)).toBe(false);

    const draft = fields.draft117;
    expect(typeof draft).toBe('string');
    if (typeof draft !== 'string') return;

    const reinserted: Fields = { ...anon, draft117: draft };
    expect(writesPersonalField('quote', reinserted)).toBe(true);
  });

  it('anonymizes a discarded draft without leaving the discard marker and keeps the tombstone valid', () => {
    const fields = makeFields();
    const marker = encodeDiscard117({ discardId: 'descarte-117', discardedAt: ISO });
    expect(marker).not.toBeNull();
    if (marker === null) return;
    const discarded: Fields = { ...fields, discard117: marker };
    expect(validateRecord('quote', discarded)).toBeNull();
    expect(hasDiscard117(discarded)).toBe(true);
    expect(withdrawDiscard117(discarded, OWNER)).not.toBeNull();

    const anon = anonymizeFields('quote', discarded, ISO);
    expect(anon).not.toHaveProperty('draft117');
    expect(anon).not.toHaveProperty('discard117');
    expect(hasDiscard117(anon)).toBe(false);
    expect(readDiscard117(anon)).toBeNull();
    expect(readPaired117(anon, OWNER)).toBeNull();
    expect(withdrawDiscard117(anon, OWNER)).toBeNull();
    expect(validateRecord('quote', anon)).toBeNull();
    expect(anon.anonymizedAt).toBe(ISO);
    expect(JSON.stringify(anon)).not.toContain('descarte-117');
    expect(JSON.stringify(anon)).not.toContain('draft117');
    expect(JSON.stringify(anon)).not.toContain('discard117');
    expect(writesPersonalField('quote', anon)).toBe(false);
    expect(writesPersonalField('quote', { ...anon, discard117: marker })).toBe(true);
    expect(anonymizeFields('quote', anon, '2027-02-01T09:00:00.000Z')).toEqual(anon);
  });
});
