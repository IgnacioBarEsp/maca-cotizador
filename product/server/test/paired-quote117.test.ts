import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { pairedFields117, readPaired117 } from '../../shared/src/domain/paired-quote117';
import { anonymizeFields } from '../../shared/src/domain/dictionary';
import { localDate } from '../../shared/src/domain/quote'; import type { Pair117, Part117 } from '../../shared/src/domain/quote-options117';
import { PROTOCOL_VERSION, type Fields, type Operation } from '../../shared/src/protocol/types';
import { answerFields117, confirmFields117, undoFields117 } from '../../shared/src/domain/sent-fields117';
import type { Confirmation117 } from '../../shared/src/domain/confirmation117';
import { agreedOrder117 } from '../../shared/src/domain/booking117';
import { encodeBooking117, readBooking117 } from '../../shared/src/domain/booking-fields117';
import {
  counterSaleOrderFields117,
  counterSalePaymentFields117,
  counterSaleQuoteAfter117,
  readCounterSaleMarker117,
} from '../../shared/src/domain/counter-quote117';
import { QueryBudget } from '../src/db-budget';
import { FUTURE_DATE_MARGIN_MS, push } from '../src/sync';
import { retentionPage,retentionCutoffs } from '../src/retention';
import { clientFields, deviceOf, newClient, serverRecord } from './helpers';

type Device = Parameters<typeof push>[1];
type Header = Parameters<typeof pairedFields117>[2];
type Scope = Parameters<typeof pairedFields117>[1];
type Origin = Parameters<typeof readPaired117>[1];
type Database = Parameters<typeof push>[0];

const EXPECTED_KEYS = [
  'createdBy',
  'createdAt',
  'entry',
  'useSeasonPrices',
  'status',
  'shareImage',
  'title',
  'draft117',
  'modelId',
  'variantId',
  'budgetCents',
  'lines',
  'references',
  'costCents',
  'finalPriceCents',
  'effectiveFactor',
].sort();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const fieldsOf = (raw: string): Fields => {
  const value: unknown = JSON.parse(raw);
  if (!isRecord(value)) throw new Error('stored fields must be object');
  const out: Fields = {};
  for (const [key, entry] of Object.entries(value)) {
    if (
      entry === null ||
      typeof entry === 'string' ||
      typeof entry === 'number' ||
      typeof entry === 'boolean'
    ) {
      out[key] = entry;
    } else {
      throw new Error('stored fields must be primitive');
    }
  }
  return out;
};

const makeHeader = (createdBy: string, createdAt: string): Header => ({
  createdBy,
  createdAt,
  entry: 'modelo',
  useSeasonPrices: false,
});

const makePart = (id: string, scope: Pair117['scope'], cents: number): Part117 => ({
  id,
  model: null,
  size: null,
  recipe: {
    scope: { ...scope, option: id },
    rows: [
      {
        id: 'row',
        line: {
          type: 'material',
          measure: 'unidad',
          qty: '2',
          materialId: 'm',
          name: 'Rosa',
          kind: 'flor',
          recipeUnit: 'pieza',
          packagePriceCents: 200,
          unitsPerPackage: 1,
          applyFactor: true,
          seasonApplied: false,
        },
      },
    ],
  },
  intent: { kind: 'fixed', source: 'typed', cents, reason: 'synthetic' },
  status: 'ready',
  description: 'test',
  photoKey: null,
});

const makePair = (
  proposal: string,
  aCents = 900,
  bCents = 950,
  revision = 0,
  workshop = 'w',
): Pair117 => {
  const scope = {
    workshop,
    proposal,
    session: 's',
    option: 'b',
    revision,
  } satisfies Pair117['scope'];
  return {
    scope,
    parts: [makePart('a', scope, aCents), makePart('b', scope, bCents)],
    budget: null,
    factors: [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }],
  };
};

const mustFields = (pair: Pair117, expected: Scope, header: Header): Fields => {
  const fields = pairedFields117(pair, expected, header);
  if (fields === null) throw new Error('expected paired fields');
  return fields;
};

const origin = (proposal: string): Origin => ({ workshop: 'w', proposal, session: 's' });

const operation = (
  device: Device,
  proposal: string,
  kind: 'create' | 'update',
  fields: Fields,
  baseRevision: number,
): Operation => ({
  opId: crypto.randomUUID(),
  deviceId: device.id,
  entity: 'quote',
  entityId: proposal,
  kind,
  fields,
  baseRevision,
  prevOpId: null,
  protocolVersion: PROTOCOL_VERSION,
});

const sendResult = async (database: Database, device: Device, op: Operation, now?: number) =>
  (await push(database, device, [op], new QueryBudget(), now)).results[0];

const send = async (database: Database, device: Device, op: Operation, now?: number) =>
  (await sendResult(database, device, op, now))?.status;

const initializeWorkshopMeta117 = async (id = 'w'): Promise<void> => {
  await env.DB.prepare(
    "INSERT OR REPLACE INTO meta (key, value) VALUES ('workshop_id', ?)",
  ).bind(id).run();
};

/** Runs a committed concurrent write once, right before the batch of the operation under test. */
function withConcurrentWrite(base: Database, concurrent: () => Promise<unknown>): Database {
  let fired = false;
  const DB = new Proxy(base.DB, {
    get(target, property) {
      if (property === 'batch') {
        return async (statements: D1PreparedStatement[]) => {
          if (!fired) {
            fired = true;
            await concurrent();
          }
          return target.batch(statements);
        };
      }
      const value = Reflect.get(target, property, target) as unknown;
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
    },
  });
  return { ...base, DB } as Database;
}

const readStored = async (proposal: string) => {
  const record = await serverRecord('quote', proposal);
  if (record === null) throw new Error('expected stored quote');
  return { revision: record.revision, fields: fieldsOf(record.fields) };
};

const draftObject = (fields: Fields): Record<string, unknown> => {
  const raw = fields.draft117;
  if (typeof raw !== 'string') throw new Error('expected draft117 string');
  const parsed: unknown = JSON.parse(raw);
  if (!isRecord(parsed)) throw new Error('expected draft object');
  return parsed;
};

const corruptSecondOption = (fields: Fields): Fields => {
  const draft = draftObject(fields);
  const parts: unknown = draft.parts;
  if (!Array.isArray(parts)) throw new Error('expected parts');
  const first: unknown = parts[0];
  if (!isRecord(first)) throw new Error('expected first option');
  first.photoKey = 'synthetic-attachment';
  return { ...fields, draft117: JSON.stringify(draft) };
};

const corruptInactiveId = (fields: Fields): Fields => {
  const draft = draftObject(fields);
  const parts: unknown = draft.parts;
  if (!Array.isArray(parts)) throw new Error('expected parts');
  const first: unknown = parts[0];
  if (!isRecord(first)) throw new Error('expected first option');
  first.id = 'synthetic-option';
  return { ...fields, draft117: JSON.stringify(draft) };
};

describe('paired quote 117', () => {
  it('enforces existing client links and explicit clearing', async () => {
    const a = await newClient(), d = deviceOf(a), scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const p = crypto.randomUUID(), at = new Date().toISOString(), h = makeHeader(d.uid, at);
    const pair0 = makePair(p), f0 = mustFields(pair0, pair0.scope, h);
    expect(await send(scoped, d, operation(d, p, 'create', { ...f0, clientId: crypto.randomUUID() }, 0))).toBe('invalid');
    const link = crypto.randomUUID();
    expect(await send(scoped, d, { ...operation(d, link, 'create', clientFields(a), 0), entity: 'client' })).toBe('applied');
    expect(await send(scoped, d, operation(d, p, 'create', { ...f0, clientId: link }, 0))).toBe('applied');
    const r1 = await readStored(p);
    expect(r1.fields.clientId).toBe(link);
    expect(readPaired117(r1.fields, origin(p))).toEqual(pair0);
    expect(f0).not.toHaveProperty('clientId');
    const pair1 = makePair(p, 1500, 1700, 1), f1 = mustFields(pair1, pair1.scope, h);
    expect(await send(scoped, d, operation(d, p, 'update', { ...f1, clientId: 'bad' }, 1))).toBe('invalid');
    expect(await send(scoped, d, operation(d, p, 'update', f1, 1))).toBe('invalid');
    const r2 = await readStored(p);
    expect(r2.revision).toBe(1); expect(r2.fields.clientId).toBe(link);
    expect(await send(scoped, d, operation(d, p, 'update', { ...f1, clientId: null }, 1))).toBe('applied');
    const r3 = await readStored(p);
    expect(r3.revision).toBe(2); expect(r3.fields.clientId ?? null).toBeNull();
    expect(r3.fields.draft117).toEqual(f1.draft117);
    expect(readPaired117(r3.fields, origin(p))).toEqual(makePair(p, 1500, 1700, 0));
  });
  it('retains shared image after withdrawal already synced by two devices', async () => {
    const a = await newClient();
    const b = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const sharedKey = crypto.randomUUID().replace(/-/g, '');
    const retiredKey = crypto.randomUUID().replace(/-/g, '');
    const first = crypto.randomUUID();
    const second = crypto.randomUUID();
    const header = makeHeader(device.uid, new Date().toISOString());
    const firstPair = makePair(first);
    const firstAttached = {
      ...firstPair,
      parts: firstPair.parts.map((part, index) => ({
        ...part,
        photoKey: index === 0 ? sharedKey : retiredKey,
      })),
    };
    const firstFields = mustFields(firstAttached, firstAttached.scope, header);
    const secondPair = makePair(second);
    const secondAttached = {
      ...secondPair,
      parts: secondPair.parts.map((part, index) => ({
        ...part,
        photoKey: index === 0 ? sharedKey : null,
      })),
    };
    const secondFields = {
      ...mustFields(secondAttached, secondAttached.scope, header),
      imageKeys: JSON.stringify([sharedKey]),
      imageNotes: '{}',
    };
    expect(await send(scoped, device, operation(device, first, 'create', firstFields, 0))).toBe('applied');
    expect(await send(scoped, device, operation(device, second, 'create', secondFields, 0))).toBe('applied');
    await a.engine.sync();
    await b.engine.sync();
    const stale = await newClient();
    await stale.engine.sync();
    await stale.store.setMeta({ ['img:' + retiredKey]: 'image' });
    await stale.engine.update('quote', first, firstFields);
    await env.KV.put('img:' + sharedKey, 'image');
    await env.KV.put('img:' + retiredKey, 'image');
    for (const c of [a, b]) {
      await c.store.setMeta({ ['img:' + sharedKey]: 'image', ['img:' + retiredKey]: 'image' });
      expect(await c.store.getRecord('quote', first)).toBeTruthy();
      expect(await c.store.getRecord('quote', second)).toBeTruthy();
    }
    const cleared = {
      ...firstAttached,
      parts: firstAttached.parts.map((part) => ({ ...part, photoKey: null })),
    };
    const clearFields = {
      ...mustFields(cleared, cleared.scope, header),
      imageKeys: '[]',
      imageNotes: '{}',
    };
    expect(await send(scoped, device, operation(device, first, 'update', clearFields, 1))).toBe('applied');
    await a.engine.sync();
    await b.engine.sync();
    expect((await stale.engine.sync()).conflicts).toBe(1);
    const staleConflicts = await stale.store.listConflicts();
    expect(staleConflicts).toHaveLength(1);
    expect(JSON.stringify(staleConflicts[0]?.op)).toContain(retiredKey);
    expect(await stale.store.getMeta('img:' + retiredKey)).toBe('image');
    for (const c of [a, b]) {
      expect(await c.store.getMeta('img:' + retiredKey)).toBeNull();
      expect(await c.store.getMeta('img:' + sharedKey)).toBe('image');
    }
    await retentionPage(env, 'client', retentionCutoffs({ clientMonths: 24, recipientDays: 30, openQuoteDays: 90 }, new Date()), 0, new Date().toISOString());
    expect(await env.KV.get('img:' + retiredKey)).toBeNull();
    expect(await env.KV.get('img:' + sharedKey)).toBe('image');
  });
  it('keeps private option attachments consistent through create, conflicts, and explicit clear', async () => {
    const a = await newClient();
    const b = await newClient();
    const device = deviceOf(a);
    const other = deviceOf(b);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const proposal = crypto.randomUUID();
    const header = makeHeader(device.uid, new Date().toISOString());
    const pair = makePair(proposal);
    const keys = pair.parts.map((_, index) => (index + 1).toString(16).padStart(32, '0'));
    const attached = {
      ...pair,
      parts: pair.parts.map((part, index) => ({ ...part, photoKey: keys[index]! })),
    };
    const fields = mustFields(attached, attached.scope, header);

    expect(fields.imageKeys).toBe(JSON.stringify(keys));
    expect(fields.imageNotes).toBe('{}');
    expect(fields.shareImage).toBe(false);
    expect(fields).toHaveProperty('draft117');

    const createOp = operation(device, proposal, 'create', fields, 0);
    expect(await send(scoped, device, createOp)).toBe('applied');
    expect(await send(scoped, device, createOp)).toBe('duplicate');
    expect(
      await send(scoped, other, operation(other, proposal, 'update', fields, 0)),
    ).toBe('conflict');

    const mismatched = { ...fields, imageKeys: JSON.stringify(keys.slice(0, -1)) };
    expect(
      await send(scoped, device, operation(device, proposal, 'update', mismatched, 1)),
    ).toBe('invalid');

    const omitted = { ...fields };
    delete (omitted as Partial<Fields>).imageKeys;
    delete (omitted as Partial<Fields>).imageNotes;
    expect(
      await send(scoped, device, operation(device, proposal, 'update', omitted, 1)),
    ).toBe('invalid');

    const cleared = {
      ...attached,
      parts: attached.parts.map((part) => ({ ...part, photoKey: null })),
    };
    const clearFields = {
      ...mustFields(cleared, cleared.scope, header),
      imageKeys: '[]',
      imageNotes: '{}',
    };
    const clearOp = operation(device, proposal, 'update', clearFields, 1);
    expect(await send(scoped, device, clearOp)).toBe('applied');
    expect(await send(scoped, device, clearOp)).toBe('duplicate');
    expect(
      await send(scoped, other, operation(other, proposal, 'update', fields, 1)),
    ).toBe('conflict');
    const stored = await readStored(proposal);
    expect(stored.revision).toBe(2);
    expect(stored.fields).toHaveProperty('draft117');
    expect(stored.fields.imageKeys).toBe('[]');
    expect(stored.fields.imageNotes).toBe('{}');
    expect(
      readPaired117(stored.fields, origin(proposal))?.parts.map((part) => part.photoKey),
    ).toEqual([null, null]);
    const anonymized = anonymizeFields('quote', fields, new Date().toISOString());
    expect(anonymized).not.toHaveProperty('draft117');
    expect(anonymized).not.toHaveProperty('imageKeys');
    expect(anonymized).not.toHaveProperty('imageNotes');
    for (const key of keys) expect(JSON.stringify(anonymized)).not.toContain(key);
  });
  it('persists sent confirmation, rejects mutation and folio reuse, and fully undoes', async () => {
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const proposal = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const header = makeHeader(device.uid, createdAt);

    const pair = makePair(proposal);
    const keys = pair.parts.map((_, index) => (index + 1).toString(16).padStart(32, '0'));
    const attached = {
      ...pair,
      parts: pair.parts.map((part, index) => ({ ...part, photoKey: keys[index]! })),
    };
    const draft = pairedFields117(attached, attached.scope, header, {
      job: 'Synthetic',
      channel: 'Instagram',
      names: [{ option: 'a', name: 'A' }, { option: 'b', name: 'B' }],
    })!;
    expect(await send(scoped, device, operation(device, proposal, 'create', draft, 0))).toBe('applied');

    const now = Date.now();
    const sentAt = new Date(now).toISOString();
    const validUntil = new Date(now + 7 * 86_400_000).toISOString().slice(0, 10);
    const confirmation: Confirmation117 = {
      version: 'v1',
      percent: 50,
      terms: 'Synthetic terms',
      how: 'En el mensaje',
      folio: `${device.code}-0017`,
      options: [
        { option: 'a', size: '', source: 'chosen', key: 'c'.repeat(32) },
        { option: 'b', size: '', source: 'chosen', key: 'd'.repeat(32) },
      ],
    };
    const confirmed = confirmFields117(draft, origin(proposal), confirmation, sentAt, validUntil);
    if (confirmed === null) throw new Error('expected confirmed fields');
    const confirmOp = operation(device, proposal, 'update', confirmed, 1);
    expect(await send(scoped, device, confirmOp)).toBe('applied');
    expect(await send(scoped, device, confirmOp)).toBe('duplicate');

    const r1 = await readStored(proposal);
    expect(r1.revision).toBe(2);
    expect(r1.fields).toEqual(confirmed);
    expect(JSON.parse(String(r1.fields['imageKeys']))).toHaveLength(4);

    const mutated: Fields = { ...r1.fields, sentAt: new Date(now + 1).toISOString() };
    expect(await send(scoped, device, operation(device, proposal, 'update', mutated, 2))).toBe('invalid');
    expect((await readStored(proposal)).revision).toBe(2);

    const undone = undoFields117(r1.fields, origin(proposal));
    if (undone === null) throw new Error('expected undone fields');
    expect(await send(scoped, device, operation(device, proposal, 'update', undone, 2))).toBe('applied');
    const r2 = await readStored(proposal);
    expect(r2.revision).toBe(3);
    expect(r2.fields).toEqual(undone);
    expect(r2.fields['status']).toBe('borrador');
    expect(r2.fields['sent117']).toBeNull();
    expect(r2.fields['sentAt']).toBeNull();
    expect(r2.fields['validUntil']).toBeNull();
    expect(r2.fields['imageNotes']).toBe('{}');
    expect(JSON.parse(String(r2.fields['imageKeys']))).toHaveLength(2);

    const reused = confirmFields117(r2.fields, origin(proposal), confirmation, new Date(now + 2).toISOString(), validUntil);
    if (reused === null) throw new Error('expected reused fields');
    expect(await send(scoped, device, operation(device, proposal, 'update', reused, 3))).toBe('invalid');
    expect((await readStored(proposal)).revision).toBe(3);
    const reusedNewFolio = confirmFields117(r2.fields, origin(proposal), { ...confirmation, folio: `${device.code}-0018` }, new Date(now + 3).toISOString(), validUntil);
    if (reusedNewFolio === null) throw new Error('expected reused new folio fields');
    expect(await send(scoped, device, operation(device, proposal, 'update', reusedNewFolio, 3))).toBe('invalid');
    expect((await readStored(proposal)).revision).toBe(3);
  });

  it.each([
    { reserved: true, bundle: false },
    { reserved: false, bundle: false },
    { reserved: true, bundle: true },
  ])('orders accepted paired quotes with booking, payment and folio guards $reserved $bundle', async ({ reserved, bundle }) => {
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const proposal = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const header = makeHeader(device.uid, createdAt);

    const pair = makePair(proposal);
    const keys = pair.parts.map((_, index) => (index + 1).toString(16).padStart(32, '0'));
    const activePair: Pair117 = {
      ...pair,
      scope: { ...pair.scope, option: 'a' },
    };
    const attached = {
      ...activePair,
      parts: activePair.parts.map((part, index) => ({ ...part, photoKey: keys[index]! })),
    };
    const draft = pairedFields117(attached, attached.scope, header, {
      job: 'Synthetic',
      channel: 'Instagram',
      names: [{ option: 'a', name: 'A' }, { option: 'b', name: 'B' }],
    })!;
    expect(await send(scoped, device, operation(device, proposal, 'create', draft, 0))).toBe('applied');

    const now = Date.now();
    const sentAt = new Date(now).toISOString();
    const validUntil = new Date(now + 7 * 86_400_000).toISOString().slice(0, 10);
    const folio = `${device.code}-0017`;
    const confirmation: Confirmation117 = {
      version: 'v1',
      percent: 50,
      terms: 'Synthetic terms',
      how: 'En el mensaje',
      folio: reserved ? folio : null,
      options: [
        { option: 'a', size: '', source: 'chosen', key: 'c'.repeat(32) },
        { option: 'b', size: '', source: 'chosen', key: 'd'.repeat(32) },
      ],
    };
    const confirmed = confirmFields117(draft, origin(proposal), confirmation, sentAt, validUntil);
    if (confirmed === null) throw new Error('expected confirmed fields');
    expect(await send(scoped, device, operation(device, proposal, 'update', confirmed, 1))).toBe('applied');

    const r1 = await readStored(proposal);
    const atB = new Date(now + 1000).toISOString();
    const acceptedB = answerFields117(r1.fields, origin(proposal), {
      kind: 'accepted',
      option: 'b',
      at: atB,
      version: 'v1',
    });
    if (acceptedB === null) throw new Error('expected accepted b');
    expect(await send(scoped, device, operation(device, proposal, 'update', acceptedB, 2))).toBe('applied');

    const r2 = await readStored(proposal);
    const agreed = agreedOrder117(r2.fields, origin(proposal));
    if (agreed === null) throw new Error('expected agreed order');
    expect(agreed.option).toBe('b');
    expect(agreed.folio).toBe(confirmation.folio);
    const agreedItemsCents = Number(agreed.snapshot.itemsCents);
    expect(agreedItemsCents).not.toBe(Number(confirmed.finalPriceCents));
    expect(agreed.snapshot.imageKeys).toBe(JSON.stringify([keys[1]]));
    expect(agreedItemsCents).toBeGreaterThan(0);
    expect(agreed.snapshot).toHaveProperty('itemsCents');
    expect(agreed.snapshot).toHaveProperty('lines');
    expect(agreed.snapshot).toHaveProperty('description');
    expect(agreed.snapshot).toHaveProperty('clientId');
    expect(agreed.snapshot).toHaveProperty('variantId');
    expect(agreed.snapshot).toHaveProperty('modelId');
    expect(agreed.snapshot).toHaveProperty('imageKeys');
    expect(agreed.snapshot).toHaveProperty('imageNotes');

    const orderNow = new Date(now + 2000).toISOString();
    const deliveryDate = new Date(now + 86_400_000).toISOString().slice(0, 10);
    const totalCents = bundle ? agreedItemsCents * 2 + 600 : agreedItemsCents;
    const booking = {
      version: agreed.version,
      option: agreed.option,
      answeredAt: agreed.answeredAt,
      job: 'Synthetic',
      buyer: agreed.name.trim() || 'Synthetic Buyer',
      ...(bundle ? { extras: [{ kind: 'same' as const }, { kind: 'detail' as const, name: 'Tarjeta', qty: 2, price: 300, free: false, materialId: null, unit: 'pieza' }] } : {}),
      channel: 'Instagram' as const,
      zone: '',
      shift: '',
      driver: '',
      surprise: false,
      paidAt: sentAt,
      reason: 'Synthetic',
    };
    const booking117 = encodeBooking117(booking);
    if (booking117 === null) throw new Error('expected booking');
    const tamperedBooking = encodeBooking117({ ...booking, option: 'a' });
    if (tamperedBooking === null) throw new Error('expected tampered booking');
    const futurePaidAt = new Date(Date.now() + 86_400_000).toISOString();
    const futureBooking = encodeBooking117({ ...booking, paidAt: futurePaidAt });
    if (futureBooking === null) throw new Error('expected future booking');
    // M1: a phone clock a few minutes ahead still books; one past the margin does not.
    // The server is given this test's own clock (`now`) below, so the ahead and
    // past-margin cases do not depend on when the suite runs. Near the shop's
    // midnight (05:58-06:00 UTC) the ahead payment falls on the next local day,
    // which the server accepts within FUTURE_DATE_MARGIN_MS.
    const aheadPaidAt = new Date(now + 2 * 60_000).toISOString();
    const aheadBooking = encodeBooking117({ ...booking, paidAt: aheadPaidAt });
    if (aheadBooking === null) throw new Error('expected ahead booking');
    const pastMarginPaidAt = new Date(now + FUTURE_DATE_MARGIN_MS + 60 * 60_000).toISOString();
    const pastMarginBooking = encodeBooking117({ ...booking, paidAt: pastMarginPaidAt });
    if (pastMarginBooking === null) throw new Error('expected past-margin booking');

    const orderFieldsFor = (
      bookingValue = booking117,
      folioValue = folio,
      overrides: Partial<Fields> = {},
    ): Fields => ({
      ...agreed.snapshot,
      itemsCents: totalCents,
      createdAt: orderNow,
      createdBy: device.uid,
      quoteId: proposal,
      origin: 'propio',
      folio: folioValue,
      booking117: bookingValue,
      shippingCents: 0,
      totalCents,
      modality: 'recoleccion',
      deliveryDate,
      deliveryTime: '12:00',
      state: 'confirmado',
      stateHistory: '[]',
      ruleOverrides: JSON.stringify([{rule:'anticipo',reason:'Synthetic',at:orderNow,by:device.uid}]),
      ...overrides,
    });
    const paymentEffectiveDate = localDate(new Date(sentAt));
    const earlierPaymentDate = (() => {
      const date = new Date(sentAt);
      date.setDate(date.getDate() - 1);
      return localDate(date);
    })();
    const paymentFor = (
      id: string,
      payId: string,
      amountCents = 1,
      effectiveDate = paymentEffectiveDate,
    ): NonNullable<Operation['initialPayment']> => ({
      id: payId,
      fields: {
        orderId: id,
        amountCents,
        method: 'efectivo',
        effectiveDate,
        createdBy: device.uid,
        createdAt: orderNow,
        reverses: null,
        note: null,
      },
    });
    const orderOperation = (
      id: string,
      fields: Fields,
      initialPayment: NonNullable<Operation['initialPayment']>,
    ): Operation => ({
      opId: crypto.randomUUID(),
      deviceId: device.id,
      entity: 'order',
      entityId: id,
      kind: 'create',
      fields,
      baseRevision: 0,
      prevOpId: null,
      protocolVersion: PROTOCOL_VERSION,
      initialPayment,
    });
    const linkedOrder = () =>
      env.DB.prepare('SELECT order_id FROM order_quote WHERE quote_id = ?').bind(proposal).first<{ order_id: string }>();
    const folioRow = () =>
      env.DB.prepare('SELECT order_id FROM folios WHERE folio = ?').bind(folio).first<{ order_id: string }>();

    const orderId = crypto.randomUUID();
    const paymentId = crypto.randomUUID();
    const orderFields = orderFieldsFor();
    const orderPayment = paymentFor(orderId, paymentId);
    const wrongScope = { ...env, isolatedWorkshop: { id: 'w-other' } };

    expect(await send(scoped, device, orderOperation(orderId, orderFieldsFor(booking117, folio, {
      itemsCents: totalCents + 1,
      totalCents: totalCents + 1,
    }), orderPayment))).toBe('invalid');
    expect(await send(scoped, device, orderOperation(orderId, orderFields, paymentFor(orderId, paymentId, 1, earlierPaymentDate)))).toBe('invalid');
    expect(await send(scoped, device, orderOperation(orderId, orderFieldsFor(futureBooking), orderPayment))).toBe('invalid');
    expect(await send(scoped, device, orderOperation(orderId, orderFieldsFor(pastMarginBooking),
      paymentFor(orderId, paymentId, 1, localDate(new Date(pastMarginPaidAt)))), now)).toBe('invalid');
    expect(await send(scoped, device, orderOperation(orderId, orderFieldsFor(tamperedBooking), orderPayment))).toBe('invalid');
    if (reserved) {
      expect(await send(scoped, device, orderOperation(orderId, orderFieldsFor(booking117, `${device.code}-9999`), orderPayment))).toBe('invalid');
    }

    expect(await send(scoped, device, orderOperation(orderId, orderFields, paymentFor(orderId, paymentId, totalCents + 1)))).toBe('invalid');
    expect(await send(wrongScope, device, orderOperation(orderId, orderFields, orderPayment))).toBe('invalid');
    expect(await send(scoped, device, orderOperation(orderId, orderFieldsFor(booking117, folio, {
      shippingCents: 1,
      totalCents: totalCents + 1,
    }), orderPayment))).toBe('invalid');

    expect(await serverRecord('order', orderId)).toBeNull();
    expect(await serverRecord('payment', paymentId)).toBeNull();
    expect(await linkedOrder()).toBeNull();
    expect((await folioRow())?.order_id ?? null).toBe(reserved ? 'quote117:' + JSON.stringify([proposal, confirmation.version]) : null);
    expect((await readStored(proposal)).revision).toBe(3);

    if (bundle) {
      expect(await send(scoped, device, orderOperation(orderId, orderFieldsFor(booking117, folio, {
        itemsCents: agreedItemsCents,
        totalCents,
      }), orderPayment))).toBe('invalid');
    }

    const validOp = orderOperation(orderId, orderFieldsFor(aheadBooking),
      paymentFor(orderId, paymentId, 1, localDate(new Date(aheadPaidAt))));
    expect(await send(scoped, device, validOp, now)).toBe('applied');
    expect(await send(scoped, device, validOp, now)).toBe('duplicate');
    expect(await serverRecord('order', orderId)).not.toBeNull();
    if (bundle) {
      const storedOrder = await serverRecord('order', orderId);
      if (storedOrder === null) throw new Error('expected stored order');
      const storedFields = JSON.parse(String(storedOrder.fields)) as Record<string, unknown>;
      expect(storedFields.itemsCents).toBe(totalCents);
      expect(storedFields.totalCents).toBe(totalCents);
      expect(storedFields.booking117).toStrictEqual(aheadBooking);
    }
    expect(await serverRecord('payment', paymentId)).not.toBeNull();
    expect((await linkedOrder())?.order_id).toBe(orderId);
    expect((await folioRow())?.order_id).toBe(orderId);

    const linkedQuote = await readStored(proposal);
    const cleared = answerFields117(acceptedB, origin(proposal), null);
    if (cleared === null) throw new Error('expected cleared answer');
    expect(await send(scoped, device, operation(device, proposal, 'update', cleared, linkedQuote.revision))).toBe('invalid');
    expect((await readStored(proposal)).revision).toBe(linkedQuote.revision);

    const wrongOrderId = crypto.randomUUID();
    const wrongPaymentId = crypto.randomUUID();
    expect(await send(wrongScope, device, orderOperation(wrongOrderId, orderFieldsFor(), paymentFor(wrongOrderId, wrongPaymentId)))).toBe('invalid');
    expect(await serverRecord('order', wrongOrderId)).toBeNull();
    expect(await serverRecord('payment', wrongPaymentId)).toBeNull();
    expect((await linkedOrder())?.order_id).toBe(orderId);
    expect((await folioRow())?.order_id).toBe(orderId);

    const secondOrderId = crypto.randomUUID();
    const secondPaymentId = crypto.randomUUID();
    expect(await send(scoped, device, orderOperation(secondOrderId, orderFieldsFor(), paymentFor(secondOrderId, secondPaymentId)))).toBe('conflict');
    expect(await serverRecord('order', secondOrderId)).toBeNull();
    expect(await serverRecord('payment', secondPaymentId)).toBeNull();
    expect(await serverRecord('payment', paymentId)).not.toBeNull();
    expect((await linkedOrder())?.order_id).toBe(orderId);
    expect((await folioRow())?.order_id).toBe(orderId);
  });

  it('answers paired confirmations privately and enforces transitions', async () => {
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const proposal = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const header = makeHeader(device.uid, createdAt);

    const pair = makePair(proposal);
    const draft = pairedFields117(pair, pair.scope, header, {
      job: 'Synthetic',
      channel: 'Instagram',
      names: [{ option: 'a', name: 'A' }, { option: 'b', name: 'B' }],
    })!;
    expect(await send(scoped, device, operation(device, proposal, 'create', draft, 0))).toBe('applied');

    const now = Date.now();
    const sentAt = new Date(now).toISOString();
    const validUntil = new Date(now + 7 * 86_400_000).toISOString().slice(0, 10);
    const confirmation: Confirmation117 = {
      version: 'v1',
      percent: 50,
      terms: 'Synthetic terms',
      how: 'En el mensaje',
      folio: null,
      options: [
        { option: 'a', size: '', source: 'none', key: null },
        { option: 'b', size: '', source: 'none', key: null },
      ],
    };
    const confirmed = confirmFields117(draft, origin(proposal), confirmation, sentAt, validUntil);
    if (confirmed === null) throw new Error('expected confirmed fields');
    expect(await send(scoped, device, operation(device, proposal, 'update', confirmed, 1))).toBe('applied');

    const r1 = await readStored(proposal);
    expect(r1.revision).toBe(2);
    expect(r1.fields).toEqual(confirmed);
    expect(r1.fields).not.toHaveProperty('answer117');

    const atB = new Date(now + 1000).toISOString();
    expect(answerFields117(r1.fields, origin(proposal), {
      kind: 'accepted',
      option: 'a',
      at: atB,
      version: 'v2',
    })).toBeNull();
    expect(answerFields117(r1.fields, origin(proposal), {
      kind: 'accepted',
      option: 'z',
      at: atB,
      version: 'v1',
    })).toBeNull();
    expect(answerFields117(r1.fields, origin(proposal), {
      kind: 'accepted',
      option: 'a',
      at: new Date(now - 1000).toISOString(),
      version: 'v1',
    })).toBeNull();

    const acceptedB = answerFields117(r1.fields, origin(proposal), {
      kind: 'accepted',
      option: 'b',
      at: atB,
      version: 'v1',
    });
    if (acceptedB === null) throw new Error('expected accepted b');
    const mutated = { ...acceptedB, terms: 'Mutated' };
    expect(await send(scoped, device, operation(device, proposal, 'update', mutated, 2))).toBe('invalid');
    expect((await readStored(proposal)).revision).toBe(2);
    const otherTerms = { ...acceptedB, sent117: JSON.stringify({ ...confirmation, terms: 'Other valid terms' }) };
    expect(await send(scoped, device, operation(device, proposal, 'update', otherTerms, 2))).toBe('invalid');
    const otherPrice = { ...acceptedB, finalPriceCents: Number(acceptedB.finalPriceCents) + 1 };
    expect(await send(scoped, device, operation(device, proposal, 'update', otherPrice, 2))).toBe('invalid');
    const futureAnswer = { ...acceptedB, answer117: JSON.stringify({ version: 'v1', option: 'b', kind: 'accepted', at: '2099-01-01T00:00:00.000Z' }) };
    expect(await send(scoped, device, operation(device, proposal, 'update', futureAnswer, 2))).toBe('invalid');
    const changedValidUntil = { ...acceptedB, validUntil: new Date(new Date(validUntil).getTime() + 86_400_000).toISOString().slice(0, 10) };
    expect(await send(scoped, device, operation(device, proposal, 'update', changedValidUntil, 2))).toBe('invalid');
    const wrongVersion = { ...acceptedB, answer117: JSON.stringify({ version: 'v2', option: 'b', kind: 'accepted', at: atB }) };
    expect(await send(scoped, device, operation(device, proposal, 'update', wrongVersion, 2))).toBe('invalid');
    const unknownOption = { ...acceptedB, answer117: JSON.stringify({ version: 'v1', option: 'c', kind: 'accepted', at: atB }) };
    expect(await send(scoped, device, operation(device, proposal, 'update', unknownOption, 2))).toBe('invalid');
    expect((await readStored(proposal)).revision).toBe(2);
    const acceptOp = operation(device, proposal, 'update', acceptedB, 2);
    expect(await send(scoped, device, acceptOp)).toBe('applied');
    expect(await send(scoped, device, acceptOp)).toBe('duplicate');
    const r2 = await readStored(proposal);
    expect(r2.revision).toBe(3);
    expect(r2.fields).toEqual(acceptedB);
    expect({ ...r1.fields, answer117: r2.fields['answer117'] }).toEqual(r2.fields);
    expect(r2.fields['answer117']).toBe(JSON.stringify({
      version: 'v1',
      option: 'b',
      kind: 'accepted',
      at: atB,
    }));
    const declinedAfterAccepted = { ...r2.fields, answer117: JSON.stringify({ version: 'v1', option: 'b', kind: 'declined', at: new Date(now + 1500).toISOString() }) };
    expect(await send(scoped, device, operation(device, proposal, 'update', declinedAfterAccepted, 3))).toBe('invalid');
    expect((await readStored(proposal)).revision).toBe(3);
    expect(answerFields117(r2.fields, origin(proposal), {
      kind: 'declined',
      option: 'b',
      at: new Date(now + 1500).toISOString(),
      version: 'v1',
    })).toBeNull();
    expect(undoFields117(r2.fields, origin(proposal))).toBeNull();

    const atA = new Date(now + 2000).toISOString();
    const switched = answerFields117(r2.fields, origin(proposal), {
      kind: 'accepted',
      option: 'a',
      at: atA,
      version: 'v1',
    });
    if (switched === null) throw new Error('expected switched answer');
    expect(await send(scoped, device, operation(device, proposal, 'update', switched, 3))).toBe('applied');
    const r3 = await readStored(proposal);
    expect(r3.revision).toBe(4);
    expect(r3.fields).toEqual(switched);
    expect(r3.fields['answer117']).toBe(JSON.stringify({
      version: 'v1',
      option: 'a',
      kind: 'accepted',
      at: atA,
    }));

    const clearedAccepted = answerFields117(r3.fields, origin(proposal), null);
    if (clearedAccepted === null) throw new Error('expected cleared accepted');
    expect(await send(scoped, device, operation(device, proposal, 'update', clearedAccepted, 4))).toBe('applied');
    const r4 = await readStored(proposal);
    expect(r4.revision).toBe(5);
    expect(r4.fields).toEqual(clearedAccepted);
    expect(r4.fields['answer117']).toBeNull();
    expect(r4.fields['status']).toBe('enviada');

    const atDeclined = new Date(now + 3000).toISOString();
    const declined = answerFields117(r4.fields, origin(proposal), {
      kind: 'declined',
      option: 'a',
      at: atDeclined,
      version: 'v1',
    });
    if (declined === null) throw new Error('expected declined');
    expect(await send(scoped, device, operation(device, proposal, 'update', declined, 5))).toBe('applied');
    const r5 = await readStored(proposal);
    expect(r5.revision).toBe(6);
    expect(r5.fields).toEqual(declined);
    expect(r5.fields['answer117']).toBe(JSON.stringify({
      version: 'v1',
      option: 'a',
      kind: 'declined',
      at: atDeclined,
    }));

    const clearedDeclined = answerFields117(r5.fields, origin(proposal), null);
    if (clearedDeclined === null) throw new Error('expected cleared declined');
    expect(await send(scoped, device, operation(device, proposal, 'update', clearedDeclined, 6))).toBe('applied');
    const r6 = await readStored(proposal);
    expect(r6.revision).toBe(7);
    expect(r6.fields).toEqual(clearedDeclined);
    expect(r6.fields['answer117']).toBeNull();
    expect(r6.fields['status']).toBe('enviada');

    const undone = undoFields117(r6.fields, origin(proposal));
    if (undone === null) throw new Error('expected undone fields');
    expect(undone['answer117']).toBeNull();
    expect(await send(scoped, device, operation(device, proposal, 'update', undone, 7))).toBe('applied');
    const r7 = await readStored(proposal);
    expect(r7.revision).toBe(8);
    expect(r7.fields).toEqual(undone);
    expect(r7.fields['answer117']).toBeNull();
    expect(r7.fields['status']).toBe('borrador');
  });
  it('#597: booking from the draft needs send then answer, and answer null then undo; one combined op is invalid', async () => {
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const proposal = crypto.randomUUID();
    const header = makeHeader(device.uid, new Date().toISOString());
    const pair = makePair(proposal);
    const draft = pairedFields117(pair, pair.scope, header, { job: 'Synthetic', channel: 'WhatsApp', names: [] })!;
    expect(await send(scoped, device, operation(device, proposal, 'create', draft, 0))).toBe('applied');

    const now = Date.now();
    const confirmation: Confirmation117 = {
      version: 'v1', percent: 50, terms: 'Synthetic terms', how: 'En el mensaje', folio: null,
      options: [{ option: 'a', size: '', source: 'none', key: null }, { option: 'b', size: '', source: 'none', key: null }],
    };
    const sent = confirmFields117(draft, origin(proposal), confirmation, new Date(now).toISOString(), new Date(now + 3 * 86_400_000).toISOString().slice(0, 10))!;
    const accepted = answerFields117(sent, origin(proposal), { kind: 'accepted', option: 'b', version: 'v1', at: new Date(now + 1000).toISOString() })!;
    // Enviada y aceptada en una sola operación: el servidor la rechaza y nada cambia.
    expect(await send(scoped, device, operation(device, proposal, 'update', accepted, 1))).toBe('invalid');
    expect((await readStored(proposal)).revision).toBe(1);

    // Lo que escribe «Apartar pedido» del borrador: el envío y luego la aceptación.
    expect(await send(scoped, device, operation(device, proposal, 'update', sent, 1))).toBe('applied');
    expect(await send(scoped, device, operation(device, proposal, 'update', accepted, 2))).toBe('applied');
    expect((await readStored(proposal)).fields).toEqual(accepted);

    // Volver a borrador en una sola operación también se rechaza.
    const cleared = answerFields117(accepted, origin(proposal), null)!;
    const reopened = undoFields117(cleared, origin(proposal))!;
    expect(await send(scoped, device, operation(device, proposal, 'update', reopened, 3))).toBe('invalid');

    // Lo que escribe «Volver» en Apartar: quitar la respuesta y luego el envío.
    expect(await send(scoped, device, operation(device, proposal, 'update', cleared, 3))).toBe('applied');
    expect(await send(scoped, device, operation(device, proposal, 'update', reopened, 4))).toBe('applied');
    const stored = await readStored(proposal);
    expect(stored.fields['status']).toBe('borrador');
    expect(stored.fields['draft117']).toBe(draft['draft117']);

    // La forma real de la cola: las dos operaciones en un mismo envío, con la misma revisión y la segunda encadenada.
    const queued = crypto.randomUUID();
    const pair2 = makePair(queued);
    const draft2 = pairedFields117(pair2, pair2.scope, header, { job: 'Synthetic', channel: 'WhatsApp', names: [] })!;
    expect(await send(scoped, device, operation(device, queued, 'create', draft2, 0))).toBe('applied');
    const sent2 = confirmFields117(draft2, origin(queued), confirmation, new Date(now).toISOString(), new Date(now + 3 * 86_400_000).toISOString().slice(0, 10))!;
    const accepted2 = answerFields117(sent2, origin(queued), { kind: 'accepted', option: 'a', version: 'v1', at: new Date(now + 1000).toISOString() })!;
    const chain = (fields: Fields, baseRevision: number, prev: Operation | null): Operation => ({
      ...operation(device, queued, 'update', fields, baseRevision),
      prevOpId: prev?.opId ?? null,
    });
    const send2 = chain(sent2, 1, null);
    const accept2 = chain(accepted2, 1, send2);
    const booked = await push(scoped, device, [send2, accept2], new QueryBudget());
    expect(booked.results.map((result) => result.status)).toEqual(['applied', 'applied']);
    expect((await readStored(queued)).fields).toEqual(accepted2);
    const cleared2 = answerFields117(accepted2, origin(queued), null)!;
    const reopened2 = undoFields117(cleared2, origin(queued))!;
    const clear2 = chain(cleared2, 3, null);
    const reopen2 = chain(reopened2, 3, clear2);
    const back = await push(scoped, device, [clear2, reopen2], new QueryBudget());
    expect(back.results.map((result) => result.status)).toEqual(['applied', 'applied']);
    expect((await readStored(queued)).fields['status']).toBe('borrador');
  });
  it('persists paired projections, replays, updates both options, and conflicts stale devices', async () => {
    const a = await newClient();
    const b = await newClient();
    const device = deviceOf(a);
    const other = deviceOf(b);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const proposal = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const header = makeHeader(device.uid, createdAt);

    const pair0 = makePair(proposal);
    const fields0 = mustFields(pair0, pair0.scope, header);

    expect(Object.keys(fields0).sort()).toEqual(EXPECTED_KEYS);
    expect(fields0).toMatchObject({
      createdBy: device.uid,
      createdAt,
      entry: 'modelo',
      useSeasonPrices: false,
      status: 'borrador',
      shareImage: false,
      title: 'Cotización',
      modelId: null,
      variantId: null,
      budgetCents: null,
    });
    expect(fields0.draft117).toEqual(expect.any(String));
    expect(typeof fields0.lines).toBe('string');
    expect(typeof fields0.references).toBe('string');
    expect(fields0).not.toHaveProperty('finalReason');
    expect(fields0).not.toHaveProperty('note');
    expect(fields0).not.toHaveProperty('contact');
    expect(fields0).not.toHaveProperty('photo');
    expect(fields0).not.toHaveProperty('description');
    expect(readPaired117(fields0, origin(proposal))).toEqual(pair0);

    const createOp = operation(device, proposal, 'create', fields0, 0);
    expect(await send(scoped, device, createOp)).toBe('applied');
    expect(await send(scoped, device, createOp)).toBe('duplicate');

    const r1 = await readStored(proposal);
    expect(r1.revision).toBe(1);
    expect(readPaired117(r1.fields, origin(proposal))).toEqual(pair0);

    const pair1 = makePair(proposal, 1500, 1700, 1);
    const fields1 = mustFields(pair1, pair1.scope, header);
    expect(fields1.createdBy).toBe(device.uid);
    expect(fields1.createdAt).toBe(createdAt);
    expect(await send(scoped, device, operation(device, proposal, 'update', fields1, 1))).toBe(
      'applied',
    );

    const r2 = await readStored(proposal);
    expect(r2.revision).toBe(2);
    expect(r2.fields.createdBy).toBe(device.uid);
    expect(r2.fields.createdAt).toBe(createdAt);
    const restored = readPaired117(r2.fields, origin(proposal));
    expect(restored).not.toBeNull();
    if (restored === null) throw new Error('expected restored pair');
    expect(restored.parts[0]?.intent).toMatchObject({ cents: 1500 });
    expect(restored.parts[1]?.intent).toMatchObject({ cents: 1700 });

    const stalePair = makePair(proposal, 1800, 2000, 1);
    const staleFields = mustFields(stalePair, stalePair.scope, header);
    expect(
      await send(scoped, other, operation(other, proposal, 'update', staleFields, 1)),
    ).toBe('conflict');

    const r3 = await readStored(proposal);
    expect(r3.revision).toBe(2);
    expect(r3.fields.createdBy).toBe(device.uid);
    expect(r3.fields.createdAt).toBe(createdAt);
    expect(r3.fields.finalPriceCents).toBe(r2.fields.finalPriceCents);
    expect(readPaired117(r3.fields, origin(proposal))?.parts[0]?.intent).toMatchObject({
      cents: 1500,
    });
    expect(readPaired117(r3.fields, origin(proposal))?.parts[1]?.intent).toMatchObject({
      cents: 1700,
    });
  });
  it('preserves and protects quote details extensions on create, update, and anonymization', async () => {
    const a = await newClient();
    const b = await newClient();
    const device = deviceOf(a);
    const other = deviceOf(b);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const proposal = crypto.randomUUID();
    const header = makeHeader(device.uid, new Date().toISOString());
    const details0 = {
      job: 'j1',
      channel: 'WhatsApp',
      names: [{ option: 'a', name: 'Ana' }, { option: 'b', name: 'Beto' }],
    } as const;
    const details1 = { ...details0, job: 'j2' };
    const pair0 = makePair(proposal);
    const fields0 = pairedFields117(pair0, pair0.scope, header, details0);
    if (fields0 === null) throw new Error('expected detailed fields');
    const create = operation(device, proposal, 'create', fields0, 0);
    expect(await send(scoped, device, create)).toBe('applied');
    expect(await send(scoped, device, create)).toBe('duplicate');
    const r1 = await readStored(proposal);
    expect(readPaired117(r1.fields, origin(proposal))?.details).toEqual(details0);
    const restored0 = readPaired117(r1.fields, origin(proposal));
    expect(restored0).toEqual({ ...pair0, details: details0 });
    expect(restored0?.parts[0]?.model).toBeNull();
    expect(restored0?.parts[1]?.model).toBeNull();
    const pair1 = makePair(proposal, 900, 950, 1);
    const fields1 = pairedFields117(pair1, pair1.scope, header, details1);
    if (fields1 === null) throw new Error('expected detailed fields');
    expect(await send(scoped, device, operation(device, proposal, 'update', fields1, 1))).toBe('applied');
    expect(await send(scoped, other, operation(other, proposal, 'update', fields1, 1))).toBe('conflict');
    const pair2 = makePair(proposal, 900, 950, 2);
    expect(await send(scoped, device, operation(device, proposal, 'update', mustFields(pair2, pair2.scope, header), 2))).toBe('invalid');
    const r2 = await readStored(proposal);
    expect(r2.revision).toBe(2);
    const restored2 = readPaired117(r2.fields, origin(proposal));
    expect(restored2?.details).toEqual(details1);
    expect(restored2?.parts.map((part) => part.id)).toEqual(pair1.parts.map((part) => part.id));
    expect(restored2?.scope.option).toBe(pair1.scope.option);
    expect(restored2?.scope.revision).toBe(0);
    const anon = anonymizeFields('quote', r2.fields, new Date().toISOString());
    expect('details' in anon).toBe(false);
    expect('draft117' in anon).toBe(false);
    expect(JSON.stringify(anon)).not.toContain('details');
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'quote' AND id = ?").bind(JSON.stringify(anon), proposal).run();
    const fields2 = pairedFields117(pair2, pair2.scope, header, details1);
    if (fields2 === null) throw new Error('expected detailed fields');
    const result = (await push(scoped, device, [operation(device, proposal, 'update', fields2, 2)], new QueryBudget())).results[0];
    expect(result).toMatchObject({ status: 'invalid', reason: 'anonymized' });
  });
  it('accepts one exact withdrawal marker for option removal and rejects invalid reuse and create', async () => {
    const a = await newClient();
    const b = await newClient();
    const device = deviceOf(a);
    const other = deviceOf(b);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const proposal = crypto.randomUUID();
    const header = makeHeader(device.uid, new Date().toISOString());
    const details = { job: '1', channel: 'Instagram', names: [] } as const;
    const pair = makePair(proposal);
    const fields = pairedFields117(pair, pair.scope, header, details);
    if (fields === null) throw new Error('expected detailed fields');
    expect(await send(scoped, device, operation(device, proposal, 'create', fields, 0))).toBe('applied');
    const smaller: Pair117 = { ...pair, scope: { ...pair.scope, option: 'a' }, parts: [pair.parts[0]!] };
    const removed = { ...details, withdrawn: 'b' } as const;
    const wrong = pairedFields117(smaller, smaller.scope, header, { ...details, withdrawn: 'x' });
    if (wrong === null) throw new Error('expected detailed fields');
    expect(await send(scoped, device, operation(device, proposal, 'update', wrong, 1))).toBe('invalid');
    expect((await readStored(proposal)).revision).toBe(1);
    const fieldsB = pairedFields117(smaller, smaller.scope, header, removed);
    if (fieldsB === null) throw new Error('expected detailed fields');
    const removeB = operation(device, proposal, 'update', fieldsB, 1);
    expect(await send(scoped, device, removeB)).toBe('applied');
    expect(await send(scoped, device, removeB)).toBe('duplicate');
    expect(await send(scoped, other, operation(other, proposal, 'update', fieldsB, 1))).toBe('conflict');
    const r2 = await readStored(proposal);
    expect(r2.revision).toBe(2);
    const restored = readPaired117(r2.fields, origin(proposal));
    expect(restored?.parts.map((part) => part.id)).toEqual(['a']);
    expect(restored?.scope.option).toBe('a');
    expect(restored?.details).toEqual(removed);
    expect(await send(scoped, device, operation(device, proposal, 'update', fieldsB, 2))).toBe('invalid');
    expect((await readStored(proposal)).revision).toBe(2);
    const next = pairedFields117(smaller, smaller.scope, header, { ...details, job: '2' });
    if (next === null) throw new Error('expected detailed fields');
    expect(await send(scoped, device, operation(device, proposal, 'update', next, 2))).toBe('applied');
    const r3 = await readStored(proposal);
    expect(r3.revision).toBe(3);
    const after = readPaired117(r3.fields, origin(proposal));
    expect(after?.parts.map((part) => part.id)).toEqual(['a']);
    expect(after?.details).toEqual({ ...details, job: '2' });
    const fresh = crypto.randomUUID();
    const both = makePair(fresh);
    const badPair: Pair117 = { ...both, scope: { ...both.scope, option: 'a' }, parts: [both.parts[0]!] };
    const badFields = pairedFields117(badPair, badPair.scope, header, removed);
    if (badFields === null) throw new Error('expected detailed fields');
    expect(await send(scoped, device, operation(device, fresh, 'create', badFields, 0))).toBe('invalid');
  });
  it('rejects unauthorized, malformed, repriced, and corrupted creates without persistence', async () => {
    const a = await newClient();
    const b = await newClient();
    const device = deviceOf(a);
    const other = deviceOf(b);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const createdAt = new Date().toISOString();
    const header = makeHeader(device.uid, createdAt);

    const reject = async (
      proposal: string,
      fields: Fields,
      database: Database = scoped,
      author: Device = device,
    ) => {
      expect(await send(database, author, operation(author, proposal, 'create', fields, 0))).toBe(
        'invalid',
      );
      expect(await serverRecord('quote', proposal)).toBeNull();
    };

    const missingIsolation = crypto.randomUUID();
    const missingPair = makePair(missingIsolation);
    await reject(
      missingIsolation,
      mustFields(missingPair, missingPair.scope, header),
      env,
    );

    const wrongWorkshop = crypto.randomUUID();
    const wrongWorkshopPair = makePair(wrongWorkshop, 900, 950, 0, 'x');
    await reject(
      wrongWorkshop,
      mustFields(wrongWorkshopPair, wrongWorkshopPair.scope, header),
    );

    const ownerProposal = crypto.randomUUID();
    const entityProposal = crypto.randomUUID();
    const ownerPair = makePair(ownerProposal);
    await reject(
      entityProposal,
      mustFields(ownerPair, ownerPair.scope, header),
    );
    expect(await serverRecord('quote', ownerProposal)).toBeNull();

    const wrongAuthor = crypto.randomUUID();
    const wrongAuthorPair = makePair(wrongAuthor);
    await reject(
      wrongAuthor,
      mustFields(wrongAuthorPair, wrongAuthorPair.scope, makeHeader(other.uid, createdAt)),
    );

    const malformed = crypto.randomUUID();
    const malformedPair = makePair(malformed);
    const malformedFields = { ...mustFields(malformedPair, malformedPair.scope, header), lines: '{bad' };
    await reject(malformed, malformedFields);

    const repriced = crypto.randomUUID();
    const repricedPair = makePair(repriced);
    const repricedFields = mustFields(repricedPair, repricedPair.scope, header);
    await reject(repriced, {
      ...repricedFields,
      finalPriceCents: Number(repricedFields.finalPriceCents) + 1,
    });

    const secondCorrupt = crypto.randomUUID();
    const secondPair = makePair(secondCorrupt);
    await reject(
      secondCorrupt,
      corruptSecondOption(mustFields(secondPair, secondPair.scope, header)),
    );
  });

  it('round-trips only fully reviewable, attachment-free presentations', () => {
    const proposal = crypto.randomUUID();
    const header = makeHeader('synthetic-uid', '2026-01-01T00:00:00.000Z');
    const pair = makePair(proposal);
    const fields = mustFields(pair, pair.scope, header);

    expect(readPaired117(fields, origin(proposal))).toEqual(pair);
    expect(readPaired117(fields, { ...origin(proposal), workshop: 'x' })).toBeNull();
    expect(readPaired117(fields, { ...origin(proposal), proposal: crypto.randomUUID() })).toBeNull();
    const rebound = readPaired117(fields, { ...origin(proposal), session: 'x' });
    expect(rebound).not.toBeNull();
    if (rebound === null) throw new Error('expected rebound pair');
    expect(rebound.scope.session).toBe('x');
    expect(rebound.parts[0]?.recipe.scope.session).toBe('x');
    expect(rebound.parts[1]?.recipe.scope.session).toBe('x');
    expect(pairedFields117(pair, { ...pair.scope, option: 'a' }, header)).toBeNull();
    expect(
      readPaired117({ ...fields, finalPriceCents: Number(fields.finalPriceCents) + 1 }, origin(proposal)),
    ).toBeNull();
    expect(readPaired117({ ...fields, draft117: '{bad' }, origin(proposal))).toBeNull();

    const first = pair.parts[0];
    const second = pair.parts[1];
    if (first === undefined || second === undefined) throw new Error('expected two options');

    const missingPresentation: Part117 = { ...second, recipe: { ...second.recipe, rows: second.recipe.rows.map((row) => ({ ...row, line: { ...row.line, presentationMissing: true as const } })) } };
    expect(
      pairedFields117({ ...pair, parts: [first, missingPresentation] }, pair.scope, header),
    ).toBeNull();

    const attached: Part117 = { ...second, photoKey: 'synthetic-photo' };
    expect(pairedFields117({ ...pair, parts: [first, attached] }, pair.scope, header)).toBeNull();
  });

  it('rejects legacy downgrade, null draft, status tamper, and corrupt draft at current revision without version change', async () => {
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const proposal = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const header = makeHeader(device.uid, createdAt);

    const pair = makePair(proposal);
    const fields = mustFields(pair, pair.scope, header);
    expect(await send(scoped, device, operation(device, proposal, 'create', fields, 0))).toBe(
      'applied',
    );

    const before = await readStored(proposal);
    expect(before.revision).toBe(1);

    const nextPair = makePair(proposal, 1600, 1800, 1);
    const nextFields = mustFields(nextPair, nextPair.scope, header);

    expect(
      await send(scoped, device, operation(device, proposal, 'update', { title: 'Solo título' }, 1)),
    ).toBe('invalid');

    expect(
      await send(
        scoped,
        device,
        operation(device, proposal, 'update', { ...nextFields, draft117: null }, 1),
      ),
    ).toBe('invalid');

    expect(
      await send(
        scoped,
        device,
        operation(device, proposal, 'update', { ...nextFields, status: 'archivado' }, 1),
      ),
    ).toBe('invalid');

    expect(
      await send(
        scoped,
        device,
        operation(device, proposal, 'update', { ...nextFields, draft117: '{corrupt' }, 1),
      ),
    ).toBe('invalid');
    expect(
      await send(
        scoped,
        device,
        { ...operation(device, proposal, 'update', {}, 0), kind: 'delete' },
      ),
    ).toBe('invalid');

    const onlyActiveFields = mustFields(
      { ...nextPair, parts: pair.parts.slice(1) },
      nextPair.scope,
      header,
    );
    expect(
      await send(scoped, device, operation(device, proposal, 'update', onlyActiveFields, 1)),
    ).toBe('invalid');

    const changedInactiveFields = corruptInactiveId(nextFields);
    expect(
      await send(
        scoped,
        device,
        operation(device, proposal, 'update', changedInactiveFields, 1),
      ),
    ).toBe('invalid');

    const otherScoped = { ...env, isolatedWorkshop: { id: 'x' } };
    const otherPair = makePair(proposal, 1600, 1800, 1, 'x');
    const otherFields = mustFields(otherPair, otherPair.scope, header);
    expect(
      await send(
        otherScoped,
        device,
        operation(device, proposal, 'update', otherFields, 1),
      ),
    ).toBe('invalid');

    expect(
      await send(
        scoped,
        device,
        operation(device, proposal, 'update', { draft117: fields.draft117! }, 1),
      ),
    ).toBe('invalid');

    const after = await readStored(proposal);
    expect(after.revision).toBe(1);
    expect(after.fields).toEqual(before.fields);

    const anon = anonymizeFields('quote', after.fields, new Date().toISOString());
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'quote' AND id = ?").bind(JSON.stringify(anon), proposal).run();
    const result = (await push(scoped, device, [operation(device, proposal, 'update', nextFields, 1)], new QueryBudget())).results[0];
    expect(result).toMatchObject({ status: 'invalid', reason: 'anonymized' });
    const retained = await readStored(proposal);
    expect(retained.fields).toEqual(JSON.parse(JSON.stringify(anon)));
    expect(retained.fields).not.toHaveProperty('draft117');
  });

  it('discards and restores the exact paired draft with repeat-safe writes', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const enabled = { ...scoped, QUOTE_DRAFT_DISCARD117_ENABLED: 'true' };
    const proposal = crypto.randomUUID();
    const discardAt = new Date().toISOString();
    const header = makeHeader(device.uid, discardAt);
    const details = {
      job: 'Synthetic',
      channel: 'Instagram',
      names: [{ option: 'a', name: 'A' }, { option: 'b', name: 'B' }],
    } as const;
    const pair = makePair(proposal);
    const keys = pair.parts.map((_, index) => (index + 1).toString(16).padStart(32, '0'));
    const attached: Pair117 = {
      ...pair,
      parts: pair.parts.map((part, index) => ({ ...part, photoKey: keys[index]! })),
    };
    const fields = pairedFields117(attached, attached.scope, header, details)!;
    expect(await send(enabled, device, operation(device, proposal, 'create', fields, 0))).toBe('applied');

    const marker = JSON.stringify({ version: 1, discardId: 'descarte-1', discardedAt: discardAt });
    const discardOp = {
      ...operation(device, proposal, 'update', { discard117: marker }, 1),
      discardId: 'descarte-1',
    };
    expect(await sendResult(enabled, device, discardOp)).toMatchObject({ status: 'applied' });
    expect(await send(enabled, device, discardOp)).toBe('duplicate');
    const marked = await readStored(proposal);
    expect(marked.revision).toBe(2);
    expect(marked.fields).toEqual({ ...fields, discard117: marker });
    expect(readPaired117(marked.fields, origin(proposal))).toBeNull();

    const wrongRevision = await push(
      enabled,
      device,
      [{ ...operation(device, proposal, 'update', { discard117: null }, 1), discardId: 'descarte-1' }],
      new QueryBudget(),
    );
    expect(wrongRevision.results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    const wrongId = await push(
      enabled,
      device,
      [{ ...operation(device, proposal, 'update', { discard117: null }, 2), discardId: 'descarte-otro' }],
      new QueryBudget(),
    );
    expect(wrongId.results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:discard117:discardId' });
    expect(await readStored(proposal)).toEqual(marked);

    const restoreOp = {
      ...operation(device, proposal, 'update', { discard117: null }, 2),
      discardId: 'descarte-1',
    };
    expect(await send(enabled, device, restoreOp)).toBe('applied');
    expect(await send(enabled, device, restoreOp)).toBe('duplicate');
    const restored = await readStored(proposal);
    expect(restored.revision).toBe(3);
    expect(restored.fields).toEqual(fields);
    const pairAfter = readPaired117(restored.fields, origin(proposal));
    expect(pairAfter).toEqual({ ...attached, details });
    expect(pairAfter?.scope.proposal).toBe(proposal);
    expect(pairAfter?.parts.map((part) => part.id)).toEqual(['a', 'b']);
    expect(pairAfter?.parts.map((part) => part.recipe)).toEqual(pair.parts.map((part) => part.recipe));
    expect(pairAfter?.parts.map((part) => part.photoKey)).toEqual(keys);
    expect(restored.fields.imageKeys).toBe(JSON.stringify(keys));
    expect(restored.fields.imageNotes).toBe('{}');
  });

  it('guards discard permission, author and exact revision against concurrent changes', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const b = await newClient();
    const c = await newClient();
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const enabled = { ...scoped, QUOTE_DRAFT_DISCARD117_ENABLED: 'true' };
    const at = new Date().toISOString();
    const marker = (id: string) => JSON.stringify({ version: 1, discardId: id, discardedAt: at });

    const ownProposal = crypto.randomUUID();
    const ownPair = makePair(ownProposal);
    const ownFields = mustFields(ownPair, ownPair.scope, makeHeader(a.link.uid, at));
    expect(await send(enabled, deviceOf(a), operation(deviceOf(a), ownProposal, 'create', ownFields, 0))).toBe('applied');

    const otherOp = {
      ...operation(deviceOf(b), ownProposal, 'update', { discard117: marker('ajeno') }, 1),
      discardId: 'ajeno',
    };
    const other = await push(enabled, deviceOf(b), [otherOp], new QueryBudget());
    expect(other.results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:discard117:estado' });
    expect(await readStored(ownProposal)).toEqual({ revision: 1, fields: ownFields });

    const pendingProposal = crypto.randomUUID();
    const pendingPair = makePair(pendingProposal);
    const pendingFields = mustFields(pendingPair, pendingPair.scope, makeHeader(c.link.uid, at));
    expect(await send(enabled, deviceOf(c), operation(deviceOf(c), pendingProposal, 'create', pendingFields, 0))).toBe('applied');
    await env.DB.prepare("UPDATE accounts SET status = 'pendiente' WHERE uid = ?").bind(c.link.uid).run();
    const pendingOp = {
      ...operation(deviceOf(c), pendingProposal, 'update', { discard117: marker('pendiente') }, 1),
      discardId: 'pendiente',
    };
    const pending = await push(enabled, deviceOf(c), [pendingOp], new QueryBudget());
    expect(pending.results[0]).toMatchObject({ status: 'invalid', reason: 'sin_permiso', record: null });
    expect(await readStored(pendingProposal)).toEqual({ revision: 1, fields: pendingFields });
    await env.DB.prepare("UPDATE accounts SET status = 'activa', role = 'colaboradora', permissions = '[]' WHERE uid = ?")
      .bind(c.link.uid).run();
    const collaborator = { ...deviceOf(c), role: 'colaboradora' as const };
    expect(await sendResult(enabled, collaborator, pendingOp)).toMatchObject({ status: 'applied' });

    const nextPair = makePair(ownProposal, 1500, 1700, 1);
    const nextFields = mustFields(nextPair, nextPair.scope, makeHeader(a.link.uid, at));
    expect(await send(enabled, deviceOf(a), operation(deviceOf(a), ownProposal, 'update', nextFields, 1))).toBe('applied');
    const staleOp = {
      ...operation(deviceOf(a), ownProposal, 'update', { discard117: marker('tarde') }, 1),
      discardId: 'tarde',
    };
    const stale = await push(enabled, deviceOf(a), [staleOp], new QueryBudget());
    expect(stale.results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(await readStored(ownProposal)).toEqual({ revision: 2, fields: nextFields });
  });

  it('keeps the draft intact while the discard flag is paused and replays applied writes', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const enabled = { ...scoped, QUOTE_DRAFT_DISCARD117_ENABLED: 'true' };
    const proposal = crypto.randomUUID();
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at);
    const pair = makePair(proposal);
    const fields = mustFields(pair, pair.scope, header);
    expect(await send(enabled, device, operation(device, proposal, 'create', fields, 0))).toBe('applied');
    const marker = JSON.stringify({ version: 1, discardId: 'descarte-pausa', discardedAt: at });
    const discardOp = {
      ...operation(device, proposal, 'update', { discard117: marker }, 1),
      discardId: 'descarte-pausa',
    };
    for (const flag of [undefined, 'false', 'TRUE'] as const) {
      const held = flag === undefined ? scoped : { ...scoped, QUOTE_DRAFT_DISCARD117_ENABLED: flag };
      const paused = await push(held, device, [discardOp], new QueryBudget());
      expect(paused.results[0]).toMatchObject({ status: 'invalid', reason: 'quote_draft_discard_disabled' });
      expect(await readStored(proposal)).toMatchObject({ revision: 1, fields });
    }
    expect(await sendResult(enabled, device, discardOp)).toMatchObject({ status: 'applied' });
    expect(await send(scoped, device, discardOp)).toBe('duplicate');
    const marked = await readStored(proposal);
    expect(marked).toEqual({ revision: 2, fields: { ...fields, discard117: marker } });
    const restoreOp = {
      ...operation(device, proposal, 'update', { discard117: null }, 2),
      discardId: 'descarte-pausa',
    };
    const pausedRestore = await push(scoped, device, [restoreOp], new QueryBudget());
    expect(pausedRestore.results[0]).toMatchObject({ status: 'invalid', reason: 'quote_draft_discard_disabled' });
    expect(await readStored(proposal)).toEqual(marked);
    expect(await send(enabled, device, restoreOp)).toBe('applied');
    expect(await send(scoped, device, restoreOp)).toBe('duplicate');
    expect(await readStored(proposal)).toEqual({ revision: 3, fields });
  });

  it('never discards a draft reserved by an order or a sent quote with reserved folio', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const enabled = { ...scoped, QUOTE_DRAFT_DISCARD117_ENABLED: 'true' };
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at);

    const reservedProposal = crypto.randomUUID();
    const reservedPair = makePair(reservedProposal);
    const reservedFields = mustFields(reservedPair, reservedPair.scope, header);
    expect(await send(enabled, device, operation(device, reservedProposal, 'create', reservedFields, 0))).toBe('applied');
    const orderId = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO order_quote (quote_id, order_id) VALUES (?, ?)').bind(reservedProposal, orderId).run();
    const reservedDiscard = {
      ...operation(device, reservedProposal, 'update', {
        discard117: JSON.stringify({ version: 1, discardId: 'reservado', discardedAt: at }),
      }, 1),
      discardId: 'reservado',
    };
    const reserved = await push(enabled, device, [reservedDiscard], new QueryBudget());
    expect(reserved.results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:discard117:estado' });
    expect(await readStored(reservedProposal)).toMatchObject({ revision: 1, fields: reservedFields });
    expect(await env.DB.prepare('SELECT order_id FROM order_quote WHERE quote_id = ?').bind(reservedProposal).first())
      .toEqual({ order_id: orderId });

    const sentProposal = crypto.randomUUID();
    const sentPair = makePair(sentProposal);
    const sentKeys = sentPair.parts.map((_, index) => (index + 1).toString(16).padStart(32, '0'));
    const sentAttached: Pair117 = {
      ...sentPair,
      parts: sentPair.parts.map((part, index) => ({ ...part, photoKey: sentKeys[index]! })),
    };
    const sentDraft = pairedFields117(sentAttached, sentAttached.scope, header, {
      job: 'Synthetic',
      channel: 'Instagram',
      names: [{ option: 'a', name: 'A' }, { option: 'b', name: 'B' }],
    })!;
    expect(await send(enabled, device, operation(device, sentProposal, 'create', sentDraft, 0))).toBe('applied');
    const now = Date.now();
    const sentAt = new Date(now).toISOString();
    const validUntil = new Date(now + 7 * 86_400_000).toISOString().slice(0, 10);
    const folio = `${device.code}-0017`;
    const confirmation: Confirmation117 = {
      version: 'v1',
      percent: 50,
      terms: 'Synthetic terms',
      how: 'En el mensaje',
      folio,
      options: [
        { option: 'a', size: '', source: 'chosen', key: 'c'.repeat(32) },
        { option: 'b', size: '', source: 'chosen', key: 'd'.repeat(32) },
      ],
    };
    const confirmed = confirmFields117(sentDraft, origin(sentProposal), confirmation, sentAt, validUntil);
    if (confirmed === null) throw new Error('expected confirmed fields');
    expect(await send(enabled, device, operation(device, sentProposal, 'update', confirmed, 1))).toBe('applied');
    const reservationId = 'quote117:' + JSON.stringify([sentProposal, confirmation.version]);
    const folioRow = () => env.DB.prepare('SELECT order_id FROM folios WHERE folio = ?').bind(folio).first<{ order_id: string }>();
    expect((await folioRow())?.order_id).toBe(reservationId);
    const sentDiscard = {
      ...operation(device, sentProposal, 'update', {
        discard117: JSON.stringify({ version: 1, discardId: 'enviado', discardedAt: at }),
      }, 2),
      discardId: 'enviado',
    };
    const sent = await push(enabled, device, [sentDiscard], new QueryBudget());
    expect(sent.results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:discard117:estado' });
    expect(await readStored(sentProposal)).toMatchObject({ revision: 2, fields: confirmed });
    expect((await folioRow())?.order_id).toBe(reservationId);
  });

  it('#635: a counter sale checkout does not confirm when its quote update loses to a concurrent discard', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const enabled = {
      ...scoped,
      QUOTE_DRAFT_DISCARD117_ENABLED: 'true',
      ORDER_EXTENSIONS117_ENABLED: 'true',
    };
    const proposal = crypto.randomUUID();
    const now = Date.now();
    const at = new Date(now).toISOString();
    const header = makeHeader(device.uid, at);
    const pair = makePair(proposal);
    const fields = mustFields(pair, pair.scope, header);
    expect(await send(enabled, device, operation(device, proposal, 'create', fields, 0))).toBe('applied');

    const orderId = crypto.randomUUID();
    const paymentId = crypto.randomUUID();
    const folio = `${device.code}-0001`;
    const amountCents = Number(fields.finalPriceCents);
    const quoteAfter = counterSaleQuoteAfter117(fields, {
      version: 1,
      orderId,
      paymentId,
      folio,
      deliverNow: true,
      method: 'efectivo',
      amountCents,
      createdAt: at,
    });
    const saleOp: Operation = {
      opId: crypto.randomUUID(),
      deviceId: device.id,
      entity: 'order',
      entityId: orderId,
      kind: 'create',
      fields: {
        ...counterSaleOrderFields117(proposal, fields, {
          orderId,
          actor: device.uid,
          at,
          deliverNow: true,
          name: 'Lía ficticia',
        }),
        folio,
      },
      baseRevision: 0,
      prevOpId: null,
      protocolVersion: PROTOCOL_VERSION,
      counterSale117: { fields: quoteAfter, baseRevision: 1, prevOpId: null, deliverNow: true },
      initialPayment: {
        id: paymentId,
        fields: counterSalePaymentFields117({
          orderId,
          actor: device.uid,
          at,
          amountCents,
          method: 'efectivo',
          note: 'Pago ficticio',
        }),
      },
    };
    const marker = JSON.stringify({ version: 1, discardId: 'descarte-carrera', discardedAt: at });
    const discardOp: Operation = {
      ...operation(device, proposal, 'update', { discard117: marker }, 1),
      discardId: 'descarte-carrera',
    };

    const racing = withConcurrentWrite(enabled, async () => {
      expect(await send(enabled, device, discardOp)).toBe('applied');
    });
    const outcome = await push(racing, device, [saleOp], new QueryBudget(1000), now);

    expect(outcome).toMatchObject({ retries: 1 });
    expect(outcome.results[0]).toMatchObject({
      status: 'invalid',
      reason: 'bad_fields:discard117:estado',
      record: null,
    });
    expect(await serverRecord('order', orderId)).toBeNull();
    expect(await serverRecord('payment', paymentId)).toBeNull();
    expect(await env.DB.prepare('SELECT order_id FROM order_quote WHERE quote_id = ?').bind(proposal).first()).toBeNull();
    expect(await env.DB.prepare('SELECT folio FROM folios WHERE folio = ?').bind(folio).first()).toBeNull();
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM applied_ops WHERE op_id = ?')
      .bind(saleOp.opId).first<{ n: number }>()).toEqual({ n: 0 });
    const stored = await readStored(proposal);
    expect(stored).toEqual({ revision: 2, fields: { ...fields, discard117: marker } });
    expect(readCounterSaleMarker117(stored.fields)).toBeNull();
  });

  it('Apartar v1.18 links a new real client to the accepted quote and order in the same batch', async () => {
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const proposal = crypto.randomUUID();
    const now = Date.now();
    const createdAt = new Date(now).toISOString();
    const header = makeHeader(device.uid, createdAt);
    const oldClientId = crypto.randomUUID();
    const newClientId = crypto.randomUUID();
    const clientOp = (id: string, name: string, phone: string): Operation => ({
      opId: crypto.randomUUID(), deviceId: device.id, entity: 'client', entityId: id, kind: 'create',
      fields: clientFields(a, { name, phone, channel: 'facebook' }), protocolVersion: PROTOCOL_VERSION,
    });
    expect(await send(scoped, device, clientOp(oldClientId, 'Vieja Ficticia', '+525550000001'))).toBe('applied');
    expect(await send(scoped, device, clientOp(newClientId, 'Nueva Ficticia', '+525550000002'))).toBe('applied');

    const pair = makePair(proposal);
    const activePair: Pair117 = { ...pair, scope: { ...pair.scope, option: 'a' } };
    const draft = pairedFields117(activePair, activePair.scope, header, {
      job: 'Synthetic', channel: 'WhatsApp', names: [{ option: 'a', name: 'A' }, { option: 'b', name: 'B' }],
    })!;
    expect(await send(scoped, device, operation(device, proposal, 'create', { ...draft, clientId: oldClientId }, 0))).toBe('applied');
    const sentAt = new Date(now).toISOString();
    const validUntil = new Date(now + 7 * 86_400_000).toISOString().slice(0, 10);
    const folio = `${device.code}-0021`;
    const confirmation: Confirmation117 = {
      version: 'v1', percent: 50, terms: 'Synthetic terms', how: 'En el mensaje', folio,
      options: [{ option: 'a', size: '', source: 'none', key: null }, { option: 'b', size: '', source: 'none', key: null }],
    };
    const confirmed = confirmFields117({ ...draft, clientId: oldClientId }, origin(proposal), confirmation, sentAt, validUntil);
    if (confirmed === null) throw new Error('expected confirmed fields');
    expect(await send(scoped, device, operation(device, proposal, 'update', confirmed, 1))).toBe('applied');
    const r1 = await readStored(proposal);
    const acceptedB = answerFields117(r1.fields, origin(proposal), {
      kind: 'accepted', option: 'b', at: new Date(now + 1000).toISOString(), version: 'v1',
    });
    if (acceptedB === null) throw new Error('expected accepted b');
    expect(await send(scoped, device, operation(device, proposal, 'update', acceptedB, 2))).toBe('applied');
    const r2 = await readStored(proposal);
    const agreed = agreedOrder117(r2.fields, origin(proposal));
    if (agreed === null) throw new Error('expected agreed order');
    const total = Number(agreed.snapshot.itemsCents);
    const orderId = crypto.randomUUID();
    const paymentId = crypto.randomUUID();
    const orderAt = new Date(now + 2000).toISOString();
    const booking117 = encodeBooking117({
      version: agreed.version, option: agreed.option, answeredAt: agreed.answeredAt,
      job: 'Synthetic', buyer: 'Nueva Ficticia', channel: 'Mostrador', zone: '', shift: '',
      driver: '', surprise: false, paidAt: sentAt, reason: 'Synthetic',
    });
    if (booking117 === null) throw new Error('expected booking');
    const orderFields: Fields = {
      ...agreed.snapshot, clientId: newClientId, itemsCents: total, createdAt: orderAt, createdBy: device.uid,
      quoteId: proposal, origin: 'propio', folio, booking117, shippingCents: 0, totalCents: total,
      modality: 'recoleccion', deliveryDate: new Date(now + 86_400_000).toISOString().slice(0, 10),
      deliveryTime: '00:00', state: 'confirmado', stateHistory: '[]',
      ruleOverrides: JSON.stringify([{ rule: 'anticipo', reason: 'Synthetic', at: orderAt, by: device.uid }]),
    };
    const initialPayment = {
      id: paymentId,
      fields: {
        orderId, amountCents: 1, method: 'efectivo', effectiveDate: localDate(new Date(sentAt)),
        createdBy: device.uid, createdAt: orderAt, reverses: null, note: null,
      },
    };
    const orderOp = (baseRevision: number): Operation => ({
      opId: crypto.randomUUID(), deviceId: device.id, entity: 'order', entityId: orderId, kind: 'create',
      fields: orderFields, baseRevision: 0, prevOpId: null, protocolVersion: PROTOCOL_VERSION,
      initialPayment, bookingClient117: { clientId: newClientId, baseRevision },
    });
    expect(await send(scoped, device, orderOp(r2.revision - 1))).toBe('invalid');
    expect(await serverRecord('order', orderId)).toBeNull();
    expect(await serverRecord('payment', paymentId)).toBeNull();
    expect((await readStored(proposal)).fields.clientId).toBe(oldClientId);

    const valid = orderOp(r2.revision);
    const applied = await sendResult(scoped, device, valid);
    expect(applied).toMatchObject({ status: 'applied', record: { fields: { clientId: newClientId, folio } } });
    const storedQuote = await readStored(proposal);
    expect(storedQuote.fields.clientId).toBe(newClientId);
    expect(storedQuote.fields.draft117).toBe(r2.fields.draft117);
    const storedOrder = await serverRecord('order', orderId);
    expect(storedOrder).not.toBeNull();
    const storedFields = JSON.parse(String(storedOrder!.fields)) as Fields;
    expect(storedFields.clientId).toBe(newClientId);
    expect(readBooking117(storedFields.booking117)).toMatchObject({ buyer: 'Nueva Ficticia', channel: 'Mostrador', shift: '' });
    expect(await serverRecord('payment', paymentId)).not.toBeNull();
    expect((await env.DB.prepare('SELECT order_id FROM order_quote WHERE quote_id = ?').bind(proposal).first<{ order_id: string }>())?.order_id).toBe(orderId);

    const again = await sendResult(scoped, device, valid);
    expect(again).toMatchObject({ status: 'duplicate', record: { fields: { clientId: newClientId } } });
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity='order' AND id = ?").bind(orderId).first<{ n: number }>())?.n).toBe(1);
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity='payment' AND id = ?").bind(paymentId).first<{ n: number }>())?.n).toBe(1);
  });
});
