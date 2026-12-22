import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { pairedFields117, readPaired117 } from '../../shared/src/domain/paired-quote117';
import type { Intent117 } from '../../shared/src/domain/editor-price117';
import type { Pair117, Part117 } from '../../shared/src/domain/quote-options117';
import type { Fields, Operation } from '../../shared/src/protocol/types';
import { PROTOCOL_VERSION } from '../../shared/src/protocol/types';
import { confirmFields117, answerFields117 } from '../../shared/src/domain/sent-fields117';
import type { Confirmation117 } from '../../shared/src/domain/confirmation117';
import { orderQuoteSnapshot } from '../../shared/src/domain/order';
import { storedNumbers, type QuoteSnapshotLine } from '../../shared/src/domain/quote';
import {
  QUOTE_DISCOUNT_ENTITY118,
  quoteDiscountFields118,
  quoteDiscountPartFingerprint118,
  readQuoteDiscount118,
  type QuoteDiscountBase118,
  type QuoteDiscountEntry118,
} from '../../shared/src/domain/discount-sidecar118';
import { QueryBudget } from '../src/db-budget';
import { push } from '../src/sync';
import { SyncEngine } from '../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../shared/src/protocol/memory-store';
import { clientFields, deviceOf, newClient, orderFields, serverRecord, WorkerTransport } from './helpers';

type Device = Parameters<typeof push>[1];
type Header = Parameters<typeof pairedFields117>[2];
type Scope = Parameters<typeof pairedFields117>[1];
type Origin = Parameters<typeof readPaired117>[1];
type Database = Parameters<typeof push>[0];

type QuoteDiscountCompanion118 = {
  kind: 'create' | 'update';
  baseRevision: number;
  prevOpId?: string | null;
  fields: Fields;
  previousFields?: Fields | null;
};

type DiscountOperation = Operation & { quoteDiscount118?: QuoteDiscountCompanion118 };

function racingEnv(base: Database, concurrentWrite: () => Promise<unknown>): Database {
  let fired = false;
  const DB = new Proxy(base.DB, {
    get(target, property) {
      if (property === 'batch') {
        return async (statements: D1PreparedStatement[]) => {
          if (!fired) {
            fired = true;
            await concurrentWrite();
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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const fieldsOf = (raw: string): Fields => {
  const value: unknown = JSON.parse(raw);
  if (!isRecord(value)) throw new Error('stored fields must be object');
  const out: Fields = {};
  for (const [key, entry] of Object.entries(value)) {
    if (entry === null || typeof entry === 'string' || typeof entry === 'number' || typeof entry === 'boolean') {
      out[key] = entry;
    } else {
      throw new Error('stored fields must be primitive');
    }
  }
  return out;
};

const makeHeader = (createdBy: string, createdAt: string, useSeasonPrices = false): Header => ({
  createdBy,
  createdAt,
  entry: 'modelo',
  useSeasonPrices,
});

const makePair = (
  proposal: string,
  intent: Intent117 = { kind: 'fixed', source: 'discount', cents: 900, reason: 'Clienta de casa' },
  packagePriceCents = 200,
  workshop = 'w',
): Pair117 => {
  const scope: Scope = { workshop, proposal, session: 's', option: 'a', revision: 0 };
  const part: Part117 = {
    id: 'a',
    model: null,
    size: null,
    recipe: {
      scope: { ...scope, option: 'a' },
      rows: [{
        id: 'row',
        line: {
          type: 'material',
          measure: 'unidad',
          qty: '2',
          materialId: 'm',
          name: 'Rosa',
          kind: 'flor',
          recipeUnit: 'pieza',
          packagePriceCents,
          unitsPerPackage: 1,
          applyFactor: true,
          seasonApplied: false,
        },
      }],
    },
    intent,
    status: 'ready',
    description: 'test',
    photoKey: null,
  };
  return {
    scope,
    parts: [part],
    budget: null,
    factors: [{ id: 'base', label: 'Base', multiplier: '2.6', isBase: true }],
  };
};

const mustFields = (pair: Pair117, expected: Scope, header: Header): Fields => {
  const fields = pairedFields117(pair, expected, header);
  if (fields === null) throw new Error('expected paired fields');
  return fields;
};

const mustPendingFields = (pair: Pair117, expected: Scope, header: Header): Fields => {
  const fields = pairedFields117(pair, expected, header, undefined, { pending: true });
  if (fields === null) throw new Error('expected pending paired fields');
  return fields;
};

const origin = (proposal: string, workshop = 'w'): Origin => ({ workshop, proposal, session: 's' });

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

const readStored = async (entity: 'quote' | 'order', proposal: string) => {
  const record = await serverRecord(entity, proposal);
  if (record === null) throw new Error('expected stored record');
  return { revision: record.revision, fields: fieldsOf(record.fields), raw: record.fields };
};

const initializeWorkshopMeta117 = async (id = 'w'): Promise<void> => {
  await env.DB.prepare(
    "INSERT OR REPLACE INTO meta (key, value) VALUES ('workshop_id', ?)",
  ).bind(id).run();
};

function mutateDraft(fields: Fields, mutate: (draft: Record<string, unknown>) => void): Fields {
  const draft = JSON.parse(String(fields.draft117)) as Record<string, unknown>;
  mutate(draft);
  return { ...fields, draft117: JSON.stringify(draft) };
}

const applyMutation = (pair: Pair117, expected: Scope, header: Header, mutate: (draft: Record<string, unknown>) => void): Fields => {
  const fields = mustFields(pair, expected, header);
  return mutateDraft(fields, mutate);
};

function discountCompanionFields(
  proposal: string,
  pair: Pair117,
  createdBy: string,
  createdAt: string,
  entries: readonly QuoteDiscountEntry118[],
): Fields {
  const fields = quoteDiscountFields118({ quoteId: proposal, createdBy, createdAt, entries });
  if (fields === null) throw new Error('expected canonical discount sidecar fields');
  return fields;
}

function v2Entry(pair: Pair117, partId: string, amountCents: number, reason: string, base: QuoteDiscountBase118): QuoteDiscountEntry118 {
  const part = pair.parts.find((candidate) => candidate.id === partId);
  if (!part) throw new Error('missing part');
  return {
    option: partId,
    mode: 'v2',
    amountCents,
    reason,
    base,
    fingerprint: quoteDiscountPartFingerprint118(pair, part),
  };
}

function legacyEntry(pair: Pair117, partId: string, target: QuoteDiscountBase118): QuoteDiscountEntry118 {
  const part = pair.parts.find((candidate) => candidate.id === partId);
  if (!part) throw new Error('missing part');
  return { option: partId, mode: 'legacy', target, fingerprint: quoteDiscountPartFingerprint118(pair, part) };
}

function opWithCompanion(
  device: Device,
  proposal: string,
  kind: 'create' | 'update',
  fields: Fields,
  baseRevision: number,
  companion?: QuoteDiscountCompanion118,
): Operation {
  const operationBase = operation(device, proposal, kind, fields, baseRevision);
  return (companion === undefined ? operationBase : { ...operationBase, quoteDiscount118: companion }) as Operation;
}

function discountOp(
  device: Device,
  proposal: string,
  kind: 'create' | 'update',
  fields: Fields,
  baseRevision: number,
  companion?: QuoteDiscountCompanion118,
): DiscountOperation {
  const base = operation(device, proposal, kind, fields, baseRevision);
  return (companion === undefined ? base : { ...base, quoteDiscount118: companion }) as DiscountOperation;
}

describe('descuento v1.18 en borradores paired (guarda de servidor)', () => {
  it('persiste el descuento legacy fijo con motivo y conserva compatibilidad sin motivo', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at);

    const proposal = crypto.randomUUID();
    const pair = makePair(proposal, { kind: 'fixed', source: 'discount', cents: 900, reason: 'Clienta de casa' });
    const fields = mustFields(pair, pair.scope, header);
    expect(await send(scoped, device, operation(device, proposal, 'create', fields, 0))).toBe('applied');
    const stored = await readStored('quote', proposal);
    expect(stored.revision).toBe(1);
    expect(readPaired117(stored.fields, origin(proposal))).toEqual(pair);

    const legacyNoReason = crypto.randomUUID();
    const noReasonPair = makePair(legacyNoReason, { kind: 'fixed', source: 'discount', cents: 900 });
    const noReasonFields = mustFields(noReasonPair, noReasonPair.scope, header);
    expect(await send(scoped, device, operation(device, legacyNoReason, 'create', noReasonFields, 0))).toBe('applied');
    const noReasonStored = await readStored('quote', legacyNoReason);
    expect(readPaired117(noReasonStored.fields, origin(legacyNoReason))).toEqual(noReasonPair);
  });

  it('rechaza dinero negativo, cero, no entero, proyecciones alteradas y motivos inválidos sin mutar el borrador', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at);

    const proposal = crypto.randomUUID();
    const pair = makePair(proposal);
    const valid = mustFields(pair, pair.scope, header);
    expect(await send(scoped, device, operation(device, proposal, 'create', valid, 0))).toBe('applied');
    const before = await readStored('quote', proposal);

    const setIntent = (patch: Record<string, unknown>) => applyMutation(pair, pair.scope, header, (draft) => {
      const parts = draft.parts as Record<string, unknown>[];
      const intent = parts[0]?.intent as Record<string, unknown>;
      Object.assign(intent, patch);
    });

    const invalidCases: Array<[string, Fields]> = [
      ['intent cents 0', setIntent({ cents: 0 })],
      ['intent cents negativo', setIntent({ cents: -1 })],
      ['intent cents decimal', setIntent({ cents: 900.5 })],
      ['intent cents inseguro', setIntent({ cents: Number.MAX_SAFE_INTEGER + 1 })],
      ['intent source desconocido', setIntent({ source: 'otro' })],
      ['intent reason largo', setIntent({ reason: 'x'.repeat(501) })],
      ['intent reason no texto', setIntent({ reason: 12 })],
      ['finalPriceCents negativo', { ...valid, finalPriceCents: -1 }],
      ['finalPriceCents alterado', { ...valid, finalPriceCents: 901 }],
      ['costCents negativo', { ...valid, costCents: -1 }],
      ['lines negativo', { ...valid, lines: String(valid.lines).replace('"packagePriceCents":200', '"packagePriceCents":-1') }],
      ['references negativo', { ...valid, references: String(valid.references).replace(/"priceCents":\d+/, '"priceCents":-1') }],
      ['draft malformed json', { ...valid, draft117: '{' }],
    ];

    for (const [label, fields] of invalidCases) {
      const result = await sendResult(scoped, device, operation(device, proposal, 'update', fields, 1));
      expect(result?.status, label).not.toBe('applied');
      expect(result?.status, label).toBe('invalid');
    }
    expect(await readStored('quote', proposal)).toEqual(before);
  });

  it('exige revisión vigente, respeta rol sin permisos y solo permite nuevos cambios en borradores paired autorizados', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const b = await newClient();
    const device = deviceOf(a);
    const other = deviceOf(b);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at);

    const proposal = crypto.randomUUID();
    const pair = makePair(proposal);
    const fields = mustFields(pair, pair.scope, header);
    const createOp = operation(device, proposal, 'create', fields, 0);
    expect(await send(scoped, device, createOp)).toBe('applied');
    expect(await send(scoped, device, createOp)).toBe('duplicate');
    const created = await readStored('quote', proposal);
    expect(created.revision).toBe(1);

    const nextPair = makePair(proposal, { kind: 'fixed', source: 'discount', cents: 850, reason: 'Promoción' });
    const nextFields = mustFields(nextPair, nextPair.scope, header);
    expect(await sendResult(scoped, other, operation(other, proposal, 'update', nextFields, 0)))
      .toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(await readStored('quote', proposal)).toEqual(created);
    const missing = { ...operation(device, proposal, 'update', nextFields, 1), baseRevision: undefined };
    expect(await send(scoped, device, missing)).toBe('invalid');
    expect(await readStored('quote', proposal)).toEqual(created);

    expect(await send(scoped, device, operation(device, proposal, 'update', nextFields, 1))).toBe('applied');
    const updated = await readStored('quote', proposal);
    expect(updated.revision).toBe(2);
    expect(readPaired117(updated.fields, origin(proposal))).toEqual(nextPair);

    // A collaborator without catalog/orders rights can edit a quote draft (daily quoting)...
    const c = await newClient();
    await env.DB.prepare("UPDATE accounts SET status = 'activa', role = 'colaboradora', permissions = '[]' WHERE uid = ?")
      .bind(c.link.uid).run();
    const collaborator = { ...deviceOf(c), role: 'colaboradora' as const, permissions: [] as [] };
    const collaboratorProposal = crypto.randomUUID();
    const collaboratorPair = makePair(collaboratorProposal);
    const collaboratorHeader = makeHeader(collaborator.uid, at);
    const collaboratorFields = mustFields(collaboratorPair, collaboratorPair.scope, collaboratorHeader);
    expect(await send(scoped, collaborator, operation(collaborator, collaboratorProposal, 'create', collaboratorFields, 0))).toBe('applied');

    // ...but cannot mutate orders/settings, even from a discounted quote.
    const forbiddenOrder = {
      ...operation(collaborator, crypto.randomUUID(), 'create', orderFields(a, proposal, fields), 0),
      entity: 'order' as const,
    };
    expect(await sendResult(scoped, collaborator, forbiddenOrder)).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
    const forbiddenSetting = {
      ...operation(collaborator, 'global', 'update', { quoteValidDays: 3 }, 1),
      entity: 'setting' as const,
    };
    expect(await sendResult(scoped, collaborator, forbiddenSetting)).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
  });

  it('congela la versión enviada y rechaza cualquier cambio de descuento o motivo en ella', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at);

    const details = { job: 'Synthetic', channel: 'WhatsApp' as const, names: [] as const };
    const proposal = crypto.randomUUID();
    const pair = makePair(proposal);
    const draft = pairedFields117(pair, pair.scope, header, details);
    if (!draft) throw new Error('expected paired draft with details');
    expect(await send(scoped, device, operation(device, proposal, 'create', draft, 0))).toBe('applied');

    const now = Date.now();
    const confirmation: Confirmation117 = {
      version: 'v1', percent: 50, terms: 'Synthetic', how: 'En el mensaje', folio: null,
      options: [{ option: 'a', size: '', source: 'none', key: null }],
    };
    const sentAt = new Date(now).toISOString();
    const validUntil = new Date(now + 3 * 86_400_000).toISOString().slice(0, 10);
    const sent = confirmFields117(draft, origin(proposal), confirmation, sentAt, validUntil);
    if (!sent) throw new Error('expected sent fields');
    expect(await send(scoped, device, operation(device, proposal, 'update', sent, 1))).toBe('applied');
    const sentStored = await readStored('quote', proposal);
    expect(sentStored.revision).toBe(2);
    expect(sentStored.fields.status).toBe('enviada');

    const changedPair = makePair(proposal, { kind: 'fixed', source: 'discount', cents: 850, reason: 'Otro' });
    const changedDraft = pairedFields117(changedPair, changedPair.scope, header, details);
    if (!changedDraft) throw new Error('expected changed draft with details');

    // A direct draft overwrite is rejected as an unsend without the exact cleared send fields.
    expect(await send(scoped, device, operation(device, proposal, 'update', changedDraft, 2))).toBe('invalid');
    expect(await send(scoped, device, operation(device, proposal, 'update', {
      ...changedDraft,
      sent117: null,
      sentAt: null,
      validUntil: null,
    }, 2))).toBe('invalid');

    // A reason-only change on the sent snapshot is rejected too.
    const mutatedSent = mutateDraft(sent, (draftJson) => {
      const parts = draftJson.parts as Record<string, unknown>[];
      const intent = parts[0]?.intent as Record<string, unknown>;
      intent.reason = 'Motivo alterado';
    });
    expect(await sendResult(scoped, device, operation(device, proposal, 'update', mutatedSent, 2)))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:sent117:datos' });
    expect(await readStored('quote', proposal)).toEqual(sentStored);

    // Sending from the old draft while trying to smuggle a new discount in the same operation is rejected.
    const fromDraft = crypto.randomUUID();
    const originalPair = makePair(fromDraft);
    const originalDraft = pairedFields117(originalPair, originalPair.scope, header, details);
    if (!originalDraft) throw new Error('expected original draft with details');
    expect(await send(scoped, device, operation(device, fromDraft, 'create', originalDraft, 0))).toBe('applied');
    const smuggled = makePair(fromDraft, { kind: 'fixed', source: 'discount', cents: 800, reason: 'Promoción' });
    const smuggledDraft = pairedFields117(smuggled, smuggled.scope, header, details);
    if (!smuggledDraft) throw new Error('expected smuggled draft with details');
    const smuggledSent = confirmFields117(smuggledDraft, origin(fromDraft), confirmation, sentAt, validUntil);
    if (!smuggledSent) throw new Error('expected smuggled sent fields');
    expect(await send(scoped, device, operation(device, fromDraft, 'update', smuggledSent, 1))).toBe('invalid');
    expect((await readStored('quote', fromDraft)).revision).toBe(1);

    // Accepted versions keep the same snapshot and cannot be discounted after the answer.
    const accepted = answerFields117(sent, origin(proposal), {
      kind: 'accepted', option: 'a', version: 'v1', at: new Date(now + 1000).toISOString(),
    });
    if (!accepted) throw new Error('expected accepted fields');
    expect(await send(scoped, device, operation(device, proposal, 'update', accepted, 2))).toBe('applied');
    const acceptedStored = await readStored('quote', proposal);
    expect(await send(scoped, device, operation(device, proposal, 'update', {
      ...accepted,
      finalPriceCents: 800,
      ...mutateDraft(accepted, (draftJson) => {
        const parts = draftJson.parts as Record<string, unknown>[];
        const intent = parts[0]?.intent as Record<string, unknown>;
        intent.cents = 800;
      }),
    }, 3))).toBe('invalid');
    expect(await readStored('quote', proposal)).toEqual(acceptedStored);
  });

  it('congela el pedido derivado y rechaza importes negativos o alterados en su snapshot', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const now = Date.now();
    const sentAt = new Date(now).toISOString();
    const validUntil = new Date(now + 3 * 86_400_000).toISOString().slice(0, 10);
    const clientId = crypto.randomUUID();
    const clientOp: Operation = {
      ...operation(device, clientId, 'create', clientFields(a), 0),
      entity: 'client',
    };
    expect(await send(scoped, device, clientOp)).toBe('applied');

    const lines: QuoteSnapshotLine[] = [{
      type: 'material', materialId: 'mat-ficticio', name: 'Flor ficticia', kind: 'flor', recipeUnit: 'tallo',
      measure: 'unidad', qty: '1', packagePriceCents: 100, unitsPerPackage: 1, seasonApplied: false, applyFactor: true,
    }];
    const factors = [{ id: 'f100', label: '100 %', multiplier: '2.6', isBase: true }];
    const discountedCents = 850;
    const numbers = storedNumbers(lines, factors, discountedCents);
    const quoteId = crypto.randomUUID();
    const quote: Fields = {
      createdBy: device.uid,
      createdAt: new Date(now).toISOString(),
      entry: 'modelo',
      title: 'Ramo ficticio',
      lines: JSON.stringify(lines),
      useSeasonPrices: false,
      costCents: numbers.costCents,
      references: JSON.stringify(numbers.references),
      finalPriceCents: discountedCents,
      effectiveFactor: numbers.effectiveFactor,
      status: 'borrador',
      shareImage: false,
      clientId,
    };
    expect(await send(scoped, device, operation(device, quoteId, 'create', quote, 0))).toBe('applied');
    const sentPatch = { status: 'enviada', sentAt, validUntil };
    expect(await send(scoped, device, operation(device, quoteId, 'update', sentPatch, 1))).toBe('applied');
    const acceptedPatch = { status: 'aceptada', acceptedAt: new Date(now + 1000).toISOString() };
    expect(await send(scoped, device, operation(device, quoteId, 'update', acceptedPatch, 2))).toBe('applied');
    const acceptedQuote = { ...quote, ...sentPatch, ...acceptedPatch };

    const createOrderOp = (id: string, fields: Fields): Operation => ({
      opId: crypto.randomUUID(),
      deviceId: device.id,
      entity: 'order',
      entityId: id,
      kind: 'create',
      fields,
      baseRevision: 0,
      prevOpId: null,
      protocolVersion: PROTOCOL_VERSION,
    });
    const orderId = crypto.randomUUID();
    const folio = `${device.code}-${1000 + Math.floor(Math.random() * 8000)}`;
    const order = orderFields(a, quoteId, acceptedQuote, { folio });
    expect((await push(scoped, device, [createOrderOp(orderId, order)], new QueryBudget(), now)).results[0])
      .toMatchObject({ status: 'applied' });
    const orderStored = await readStored('order', orderId);
    expect(orderStored.fields.itemsCents).toBe(discountedCents);
    expect(orderStored.fields.totalCents).toBe(discountedCents);

    const orderUpdateOp = (fields: Fields, baseRevision = 1): Operation => ({
      opId: crypto.randomUUID(),
      deviceId: device.id,
      entity: 'order',
      entityId: orderId,
      kind: 'update',
      fields,
      baseRevision,
      prevOpId: null,
      protocolVersion: PROTOCOL_VERSION,
    });
    expect(await sendResult(scoped, device, orderUpdateOp({
      itemsCents: 700,
      totalCents: 700,
    }), now)).toMatchObject({ status: 'invalid', reason: 'immutable_field:itemsCents' });
    expect(await sendResult(scoped, device, orderUpdateOp({
      itemsCents: -1,
      totalCents: -1,
    }), now)).toMatchObject({ status: 'invalid' });
    expect(await sendResult(scoped, device, orderUpdateOp({ totalCents: 700 }), now))
      .toMatchObject({ status: 'invalid' });
    expect(await sendResult(scoped, device, orderUpdateOp({
      lines: JSON.stringify([{ ...lines[0], packagePriceCents: 120 }]),
    }), now)).toMatchObject({ status: 'invalid', reason: 'immutable_field:lines' });
    expect(await sendResult(scoped, device, orderUpdateOp({ itemsCents: 700 }, 0), now))
      .toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(await readStored('order', orderId)).toEqual(orderStored);

    // A new order cannot carry a negative or mismatching discounted snapshot.
    const badOrderId = crypto.randomUUID();
    const badOrder = {
      ...orderFields(a, quoteId, acceptedQuote, { folio: `${device.code}-${9000 + Math.floor(Math.random() * 900)}` }),
      itemsCents: -discountedCents,
      totalCents: -discountedCents,
    };
    expect((await push(scoped, device, [createOrderOp(badOrderId, badOrder)], new QueryBudget(), now)).results[0]?.status)
      .toBe('invalid');
    expect(await serverRecord('order', badOrderId)).toBeNull();

    // Snapshot helper consistency: the frozen order's money comes from the quote snapshot.
    expect(orderQuoteSnapshot(acceptedQuote)).toMatchObject({ itemsCents: discountedCents });
  });

  it('escribe quote+lateral atómicamente en create/update, devuelve related en replay y tolera pull mezclado', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at);
    const proposal = crypto.randomUUID();
    const pair = makePair(proposal, { kind: 'fixed', source: 'discount', cents: 900, reason: 'Clienta de casa' });
    const draft = mustFields(pair, pair.scope, header);
    const entry = v2Entry(pair, 'a', 100, 'Clienta de casa', { kind: 'manual', cents: 1000 });
    const sidecar = discountCompanionFields(proposal, pair, device.uid, at, [entry]);
    const createOp = opWithCompanion(device, proposal, 'create', draft, 0, {
      kind: 'create', baseRevision: 0, fields: sidecar,
    });
    const created = await sendResult(scoped, device, createOp);
    expect(created).toMatchObject({ status: 'applied', record: { entity: 'quote', id: proposal, revision: 1 } });
    expect(created?.related?.find((record) => record.entity === QUOTE_DISCOUNT_ENTITY118)).toMatchObject({
      entity: QUOTE_DISCOUNT_ENTITY118, id: proposal, revision: 1, fields: sidecar,
    });
    const storedQuote = await readStored('quote', proposal);
    expect(readPaired117(storedQuote.fields, origin(proposal))).toEqual(pair);
    const sidecarRow = await env.DB.prepare('SELECT revision, last_op_id, fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, proposal).first<{ revision: number; last_op_id: string; fields: string }>();
    expect(sidecarRow?.revision).toBe(1);
    expect(sidecarRow?.last_op_id).toBe(createOp.opId);
    expect(readQuoteDiscount118(fieldsOf(sidecarRow?.fields ?? '{}'), proposal)?.entries).toEqual([entry]);

    // Replay idempotente: mismo ACK con quote y lateral, sin duplicar revisiones.
    const replay = await sendResult(scoped, device, createOp);
    expect(replay).toMatchObject({ status: 'duplicate', record: { entity: 'quote', id: proposal, revision: 1 } });
    expect(replay?.related?.some((record) => record.entity === QUOTE_DISCOUNT_ENTITY118 && record.revision === 1)).toBe(true);

    // Update atómico: cambia la proyección legacy y la metadata en la misma op/revisión.
    const nextPair = makePair(proposal, { kind: 'fixed', source: 'discount', cents: 850, reason: 'Promoción' });
    const nextDraft = mustFields(nextPair, nextPair.scope, header);
    const nextEntry = v2Entry(nextPair, 'a', 150, 'Promoción', { kind: 'manual', cents: 1000 });
    const nextSidecar = discountCompanionFields(proposal, nextPair, device.uid, at, [nextEntry]);
    const updateOp = opWithCompanion(device, proposal, 'update', nextDraft, 1, {
      kind: 'update', baseRevision: 1, fields: nextSidecar,
    });
    const updated = await sendResult(scoped, device, updateOp);
    expect(updated).toMatchObject({ status: 'applied', record: { entity: 'quote', id: proposal, revision: 2 } });
    expect(updated?.related?.find((record) => record.entity === QUOTE_DISCOUNT_ENTITY118)).toMatchObject({
      entity: QUOTE_DISCOUNT_ENTITY118, id: proposal, revision: 2, fields: nextSidecar,
    });
    expect(readPaired117((await readStored('quote', proposal)).fields, origin(proposal))).toEqual(nextPair);
    const sidecar2 = await env.DB.prepare('SELECT revision, last_op_id, fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, proposal).first<{ revision: number; last_op_id: string; fields: string }>();
    expect(sidecar2?.revision).toBe(2);
    expect(sidecar2?.last_op_id).toBe(updateOp.opId);
    expect(readQuoteDiscount118(fieldsOf(sidecar2?.fields ?? '{}'), proposal)?.entries).toEqual([nextEntry]);

    // Pull real mezclado con proyección v2 nueva: quote + lateral + otro registro; el engine receptor los aplica.
    const clientId = crypto.randomUUID();
    const clientOp: Operation = {
      ...operation(device, clientId, 'create', clientFields(a), 0),
      entity: 'client',
    };
    expect(await send(scoped, device, clientOp)).toBe('applied');
    const store = new MemoryRecordStore();
    const transport = new WorkerTransport(a.link.credential);
    const receiver = new SyncEngine(store, transport, { deviceId: a.link.deviceId, deviceCode: a.link.deviceCode }, () => crypto.randomUUID());
    const report = await receiver.sync();
    expect(report.state).toBe('synced');
    expect(report.pulled).toBeGreaterThanOrEqual(3);
    const pulledQuote = await store.getRecord('quote', proposal);
    if (!pulledQuote) throw new Error('expected pulled quote');
    expect(readPaired117(pulledQuote.fields, origin(proposal))).toEqual(nextPair);
    const pulledSidecar = await store.getRecord(QUOTE_DISCOUNT_ENTITY118, proposal);
    expect(pulledSidecar?.fields).toEqual(nextSidecar);
    expect(readQuoteDiscount118(pulledSidecar?.fields, proposal)?.entries).toEqual([nextEntry]);
    expect(await store.getRecord('client', clientId)).not.toBeNull();

    // Quitar: entries vacío y proyección base manual en el mismo write.
    const clearedPair = makePair(proposal, { kind: 'fixed', source: 'typed', cents: 1000 });
    const clearedDraft = mustFields(clearedPair, clearedPair.scope, header);
    const clearedSidecar = discountCompanionFields(proposal, clearedPair, device.uid, at, []);
    const cleared = await sendResult(scoped, device, opWithCompanion(device, proposal, 'update', clearedDraft, 2, {
      kind: 'update', baseRevision: 2, fields: clearedSidecar,
    }));
    expect(cleared).toMatchObject({ status: 'applied', record: { entity: 'quote', id: proposal, revision: 3 } });
    expect(cleared?.related?.find((record) => record.entity === QUOTE_DISCOUNT_ENTITY118)).toMatchObject({ revision: 3 });
    const sidecar3 = await env.DB.prepare('SELECT fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, proposal).first<{ fields: string }>();
    expect(readQuoteDiscount118(fieldsOf(sidecar3?.fields ?? '{}'), proposal)?.entries).toEqual([]);
    expect(readPaired117((await readStored('quote', proposal)).fields, origin(proposal))).toEqual(clearedPair);

    // Legacy con margen elegido: entrada mode legacy sobre proyección fija congelada.
    const legacyProposal = crypto.randomUUID();
    const legacyPair = makePair(legacyProposal, { kind: 'fixed', source: 'discount', cents: 800, reason: 'Promoción' });
    const legacyDraft = mustFields(legacyPair, legacyPair.scope, header);
    const legacy = legacyEntry(legacyPair, 'a', { kind: 'auto' });
    const legacySidecar = discountCompanionFields(legacyProposal, legacyPair, device.uid, at, [legacy]);
    expect(await send(scoped, device, opWithCompanion(device, legacyProposal, 'create', legacyDraft, 0, {
      kind: 'create', baseRevision: 0, fields: legacySidecar,
    }))).toBe('applied');
    const legacyRow = await env.DB.prepare('SELECT fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, legacyProposal).first<{ fields: string }>();
    expect(readQuoteDiscount118(fieldsOf(legacyRow?.fields ?? '{}'), legacyProposal)?.entries).toEqual([legacy]);
  });

  it('no superpone metadata stale tras edición de Android viejo y el siguiente save web la reemplaza atómicamente', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at);
    const proposal = crypto.randomUUID();
    const pair = makePair(proposal);
    const draft = mustFields(pair, pair.scope, header);
    const oldEntry = v2Entry(pair, 'a', 100, 'Clienta de casa', { kind: 'manual', cents: 1000 });
    const oldSidecar = discountCompanionFields(proposal, pair, device.uid, at, [oldEntry]);
    expect(await send(scoped, device, opWithCompanion(device, proposal, 'create', draft, 0, {
      kind: 'create', baseRevision: 0, fields: oldSidecar,
    }))).toBe('applied');

    // Android viejo edita el draft sin conocer el lateral: solo cambia quote/draft117.
    const androidPair = makePair(proposal, { kind: 'fixed', source: 'discount', cents: 880, reason: 'Promoción' });
    const androidDraft = mustFields(androidPair, androidPair.scope, header);
    expect(await send(scoped, device, operation(device, proposal, 'update', androidDraft, 1))).toBe('applied');
    const staleStored = await env.DB.prepare('SELECT revision, fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, proposal).first<{ revision: number; fields: string }>();
    expect(staleStored?.revision).toBe(1);
    const staleEntry = readQuoteDiscount118(fieldsOf(staleStored?.fields ?? '{}'), proposal)?.entries[0];
    const currentFingerprint = quoteDiscountPartFingerprint118(androidPair, androidPair.parts[0]!);
    expect(staleEntry?.fingerprint).not.toBe(currentFingerprint);

    // La web (que degrada a legacy congelado al ver huella stale) guarda quote+lateral nuevos atómicamente.
    const webEntry = v2Entry(androidPair, 'a', 120, 'Promoción', { kind: 'manual', cents: 1000 });
    const webSidecar = discountCompanionFields(proposal, androidPair, device.uid, at, [webEntry]);
    const saved = await sendResult(scoped, device, opWithCompanion(device, proposal, 'update', androidDraft, 2, {
      kind: 'update', baseRevision: 1, fields: webSidecar,
    }));
    expect(saved).toMatchObject({ status: 'applied', record: { entity: 'quote', id: proposal, revision: 3 } });
    expect(saved?.related?.find((record) => record.entity === QUOTE_DISCOUNT_ENTITY118)).toMatchObject({
      entity: QUOTE_DISCOUNT_ENTITY118, id: proposal, revision: 2, fields: webSidecar,
    });
    const after = await env.DB.prepare('SELECT revision, fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, proposal).first<{ revision: number; fields: string }>();
    expect(after?.revision).toBe(2);
    expect(readQuoteDiscount118(fieldsOf(after?.fields ?? '{}'), proposal)?.entries).toEqual([webEntry]);
    expect(readPaired117((await readStored('quote', proposal)).fields, origin(proposal))).toEqual(androidPair);
  });

  it('revierte el lote completo si falla el segundo write y rechaza huella/revisión stale sin mutar quote ni lateral', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at);
    const proposal = crypto.randomUUID();
    const pair = makePair(proposal);
    const draft = mustFields(pair, pair.scope, header);
    const entry = v2Entry(pair, 'a', 100, 'Clienta de casa', { kind: 'manual', cents: 1000 });
    const sidecar = discountCompanionFields(proposal, pair, device.uid, at, [entry]);
    expect(await send(scoped, device, opWithCompanion(device, proposal, 'create', draft, 0, {
      kind: 'create', baseRevision: 0, fields: sidecar,
    }))).toBe('applied');
    const quoteBefore = await readStored('quote', proposal);
    const sidecarBefore = await env.DB.prepare('SELECT revision, last_op_id, fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, proposal).first<{ revision: number; last_op_id: string; fields: string }>();

    const nextPair = makePair(proposal, { kind: 'fixed', source: 'discount', cents: 850, reason: 'Promoción' });
    const nextDraft = mustFields(nextPair, nextPair.scope, header);
    const nextEntry = v2Entry(nextPair, 'a', 150, 'Promoción', { kind: 'manual', cents: 1000 });
    const nextSidecar = discountCompanionFields(proposal, nextPair, device.uid, at, [nextEntry]);

    // Revisión stale del lateral: ni quote ni lateral cambian.
    expect(await sendResult(scoped, device, opWithCompanion(device, proposal, 'update', nextDraft, 1, {
      kind: 'update', baseRevision: 2, fields: nextSidecar,
    }))).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(await readStored('quote', proposal)).toEqual(quoteBefore);

    // Huella que no corresponde a la nueva proyección: rechazo total.
    const badEntry = { ...nextEntry, fingerprint: 'deadbeefdeadbeef' };
    const badSidecar = discountCompanionFields(proposal, nextPair, device.uid, at, [badEntry]);
    expect(await sendResult(scoped, device, opWithCompanion(device, proposal, 'update', nextDraft, 1, {
      kind: 'update', baseRevision: 1, fields: badSidecar,
    }))).toMatchObject({ status: 'invalid', reason: 'bad_fields:quoteDiscount118:datos' });
    expect(await readStored('quote', proposal)).toEqual(quoteBefore);

    // Revisión stale del quote con compañero válido: conflicto y nada escrito.
    expect(await sendResult(scoped, device, opWithCompanion(device, proposal, 'update', nextDraft, 0, {
      kind: 'update', baseRevision: 1, fields: nextSidecar,
    }))).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    const sidecarAfterInvalid = await env.DB.prepare('SELECT revision, last_op_id, fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, proposal).first<{ revision: number; last_op_id: string; fields: string }>();
    expect(sidecarAfterInvalid).toEqual(sidecarBefore);

    // Fallo del segundo write en el batch (carrera del lateral): D1 revierte también el update del quote.
    const concurrentSidecar = discountCompanionFields(proposal, pair, device.uid, at, []);
    const raced = racingEnv(scoped, async () => {
      await env.DB.prepare('UPDATE records SET revision = revision + 1, last_op_id = ?, updated_by = ?, fields = ? WHERE entity = ? AND id = ?')
        .bind('other-op', 'other-device', JSON.stringify(concurrentSidecar), QUOTE_DISCOUNT_ENTITY118, proposal).run();
    });
    const outcome = await push(raced, device, [opWithCompanion(device, proposal, 'update', nextDraft, 1, {
      kind: 'update', baseRevision: 1, fields: nextSidecar,
    })], new QueryBudget());
    expect(outcome.results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(outcome.retries).toBe(1);
    const quoteAfterRace = await readStored('quote', proposal);
    expect(quoteAfterRace).toEqual(quoteBefore);
    const sidecarAfterRace = await env.DB.prepare('SELECT revision, fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, proposal).first<{ revision: number; fields: string }>();
    expect(sidecarAfterRace?.revision).toBe(2);
    expect(sidecarAfterRace?.fields).toBe(JSON.stringify(concurrentSidecar));
    expect(readQuoteDiscount118(fieldsOf(sidecarAfterRace?.fields ?? '{}'), proposal)?.entries).toEqual([]);
  });

  it('rechaza op directa, compañero en enviada/pedido enlazado y metadata de revisión sin finalPriceCents null', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at);

    // Sidecar directo rechazado (sin escritura doble).
    const directProposal = crypto.randomUUID();
    const directPair = makePair(directProposal);
    const directFields = discountCompanionFields(directProposal, directPair, device.uid, at, [
      v2Entry(directPair, 'a', 100, '', { kind: 'manual', cents: 1000 }),
    ]);
    const directOp = {
      ...operation(device, directProposal, 'create', directFields, 0),
      entity: QUOTE_DISCOUNT_ENTITY118,
    } as Operation;
    expect(await sendResult(scoped, device, directOp)).toMatchObject({ status: 'invalid', reason: 'kind_not_allowed' });
    expect(await serverRecord(QUOTE_DISCOUNT_ENTITY118, directProposal)).toBeNull();

    // ReviewPrice con base < monto no puede guardarse con finalPriceCents positivo (solo null en R1).
    const reviewProposal = crypto.randomUUID();
    const reviewPair = makePair(reviewProposal, { kind: 'fixed', source: 'typed', cents: 1000 });
    const reviewDraft = mustFields(reviewPair, reviewPair.scope, header);
    const reviewEntry = v2Entry(reviewPair, 'a', 1200, '', { kind: 'manual', cents: 1000 });
    const reviewSidecar = discountCompanionFields(reviewProposal, reviewPair, device.uid, at, [reviewEntry]);
    expect(await sendResult(scoped, device, opWithCompanion(device, reviewProposal, 'create', reviewDraft, 0, {
      kind: 'create', baseRevision: 0, fields: reviewSidecar,
    }))).toMatchObject({ status: 'invalid', reason: 'bad_fields:quoteDiscount118:datos' });
    expect(await serverRecord('quote', reviewProposal)).toBeNull();
    expect(await serverRecord(QUOTE_DISCOUNT_ENTITY118, reviewProposal)).toBeNull();

    // Pedido enlazado: el compañero sobre ese borrador se rechaza y ni quote ni lateral cambian.
    const linkedProposal = crypto.randomUUID();
    const linkedPair = makePair(linkedProposal);
    const linkedHeader = makeHeader(device.uid, at);
    const linkedDraft = mustFields(linkedPair, linkedPair.scope, linkedHeader);
    const linkedSidecar = discountCompanionFields(linkedProposal, linkedPair, device.uid, at, [
      v2Entry(linkedPair, 'a', 100, '', { kind: 'manual', cents: 1000 }),
    ]);
    expect(await send(scoped, device, opWithCompanion(device, linkedProposal, 'create', linkedDraft, 0, {
      kind: 'create', baseRevision: 0, fields: linkedSidecar,
    }))).toBe('applied');
    await env.DB.prepare('INSERT INTO order_quote (quote_id, order_id) VALUES (?, ?)')
      .bind(linkedProposal, crypto.randomUUID()).run();
    const linkedBefore = await readStored('quote', linkedProposal);
    const linkedNextPair = makePair(linkedProposal, { kind: 'fixed', source: 'discount', cents: 850 });
    const linkedNextDraft = mustFields(linkedNextPair, linkedNextPair.scope, linkedHeader);
    const linkedNextSidecar = discountCompanionFields(linkedProposal, linkedNextPair, device.uid, at, [
      v2Entry(linkedNextPair, 'a', 150, '', { kind: 'manual', cents: 1000 }),
    ]);
    expect(await sendResult(scoped, device, opWithCompanion(device, linkedProposal, 'update', linkedNextDraft, 1, {
      kind: 'update', baseRevision: 1, fields: linkedNextSidecar,
    }))).toMatchObject({ status: 'invalid', reason: 'bad_fields:quoteDiscount118:estado' });
    expect(await readStored('quote', linkedProposal)).toEqual(linkedBefore);

    // Enviada: el compañero no puede viajar con el envío ni actualizar el lateral después.
    const sentProposal = crypto.randomUUID();
    const details = { job: 'Synthetic', channel: 'WhatsApp' as const, names: [] as const };
    const sentPair = makePair(sentProposal, { kind: 'fixed', source: 'discount', cents: 900, reason: 'Clienta de casa' });
    const sentDraft = pairedFields117(sentPair, sentPair.scope, header, details);
    if (!sentDraft) throw new Error('expected sent draft');
    const sentEntry = v2Entry(sentPair, 'a', 100, 'Clienta de casa', { kind: 'manual', cents: 1000 });
    const sentSidecar = discountCompanionFields(sentProposal, sentPair, device.uid, at, [sentEntry]);
    expect(await send(scoped, device, opWithCompanion(device, sentProposal, 'create', sentDraft, 0, {
      kind: 'create', baseRevision: 0, fields: sentSidecar,
    }))).toBe('applied');
    const now = Date.now();
    const confirmation: Confirmation117 = {
      version: 'v1', percent: 50, terms: 'Synthetic', how: 'En el mensaje', folio: null,
      options: [{ option: 'a', size: '', source: 'none', key: null }],
    };
    const sentAt = new Date(now).toISOString();
    const validUntil = new Date(now + 3 * 86_400_000).toISOString().slice(0, 10);
    const sent = confirmFields117(sentDraft, origin(sentProposal), confirmation, sentAt, validUntil);
    if (!sent) throw new Error('expected sent fields');
    expect(await sendResult(scoped, device, opWithCompanion(device, sentProposal, 'update', sent, 1, {
      kind: 'update', baseRevision: 1, fields: sentSidecar,
    }))).toMatchObject({ status: 'invalid', reason: 'bad_fields:quoteDiscount118:estado' });
    expect((await readStored('quote', sentProposal)).revision).toBe(1);
    expect(await send(scoped, device, operation(device, sentProposal, 'update', sent, 1))).toBe('applied');
    const sentBefore = await readStored('quote', sentProposal);
    const sentSidecarBefore = await env.DB.prepare('SELECT revision, fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, sentProposal).first<{ revision: number; fields: string }>();
    const accepted = answerFields117(sent, origin(sentProposal), {
      kind: 'accepted', option: 'a', version: 'v1', at: new Date(now + 1000).toISOString(),
    });
    if (!accepted) throw new Error('expected accepted fields');
    expect(await sendResult(scoped, device, opWithCompanion(device, sentProposal, 'update', accepted, 2, {
      kind: 'update', baseRevision: 1, fields: sentSidecar,
    }))).toMatchObject({ status: 'invalid', reason: 'bad_fields:quoteDiscount118:estado' });
    expect(await readStored('quote', sentProposal)).toEqual(sentBefore);
    const sentSidecarAfter = await env.DB.prepare('SELECT revision, fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, sentProposal).first<{ revision: number; fields: string }>();
    expect(sentSidecarAfter).toEqual(sentSidecarBefore);
  });

  it('R1: guarda borrador completo en Revisar precio con finalPriceCents null (nunca cero), lateral atómico y bloquea envío/apartar/pago', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at);
    const proposal = crypto.randomUUID();
    const basePair = makePair(proposal, { kind: 'fixed', source: 'typed', cents: 1000 });
    const pendingDraft = mustPendingFields(basePair, basePair.scope, header);
    expect(pendingDraft.finalPriceCents).toBeNull();
    expect(pendingDraft.effectiveFactor).toBeNull();
    const entry = v2Entry(basePair, 'a', 1200, 'Promoción', { kind: 'manual', cents: 1000 });
    const sidecar = discountCompanionFields(proposal, basePair, device.uid, at, [entry]);
    const createOp = opWithCompanion(device, proposal, 'create', pendingDraft, 0, {
      kind: 'create', baseRevision: 0, fields: sidecar,
    });
    const created = await sendResult(scoped, device, createOp);
    expect(created).toMatchObject({ status: 'applied', record: { entity: 'quote', id: proposal, revision: 1 } });
    const storedPending = await readStored('quote', proposal);
    expect(storedPending.fields.finalPriceCents).toBeNull();
    expect(storedPending.fields.finalPriceCents).not.toBe(0);
    expect(readPaired117(storedPending.fields, origin(proposal))).toEqual(basePair);
    const storedSidecar = await env.DB.prepare('SELECT revision, fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, proposal).first<{ revision: number; fields: string }>();
    expect(storedSidecar?.revision).toBe(1);
    expect(readQuoteDiscount118(fieldsOf(storedSidecar?.fields ?? '{}'), proposal)?.entries).toEqual([entry]);

    // Un borrador en Revisar precio nunca se envía ni aparta ni cobra: quote/draft y lateral intactos.
    const sentProposal = crypto.randomUUID();
    const sentPair = makePair(sentProposal, { kind: 'fixed', source: 'typed', cents: 1000 });
    const details = { job: 'Synthetic', channel: 'WhatsApp' as const, names: [] as const };
    const sentPending = pairedFields117(sentPair, sentPair.scope, header, details, { pending: true });
    if (!sentPending) throw new Error('expected pending draft with details');
    const sentEntry = v2Entry(sentPair, 'a', 1200, 'Promoción', { kind: 'manual', cents: 1000 });
    const sentSidecar = discountCompanionFields(sentProposal, sentPair, device.uid, at, [sentEntry]);
    expect(await send(scoped, device, opWithCompanion(device, sentProposal, 'create', sentPending, 0, {
      kind: 'create', baseRevision: 0, fields: sentSidecar,
    }))).toBe('applied');
    const now = Date.now();
    const sentAt = new Date(now).toISOString();
    const validUntil = new Date(now + 3 * 86_400_000).toISOString().slice(0, 10);
    const confirmation: Confirmation117 = {
      version: 'v1', percent: 50, terms: 'Synthetic', how: 'En el mensaje', folio: null,
      options: [{ option: 'a', size: '', source: 'none', key: null }],
    };
    const sentAttempt: Fields = {
      ...sentPending,
      status: 'enviada',
      shareImage: false,
      imageNotes: '{}',
      sent117: JSON.stringify(confirmation),
      sentAt,
      validUntil,
      imageKeys: '[]',
    };
    const sentBefore = await readStored('quote', sentProposal);
    expect(await sendResult(scoped, device, opWithCompanion(device, sentProposal, 'update', sentAttempt, 1, {
      kind: 'update', baseRevision: 1, fields: sentSidecar,
    }))).toMatchObject({ status: 'invalid', reason: 'bad_fields:finalPriceCents:obligatorio' });
    expect(await readStored('quote', sentProposal)).toEqual(sentBefore);
    const orderId = crypto.randomUUID();
    const orderAttempt: Operation = {
      ...operation(device, orderId, 'create', orderFields(a, proposal, pendingDraft, {
        folio: `${device.code}-${5000 + Math.floor(Math.random() * 900)}`,
        state: 'pendiente_anticipo',
        itemsCents: 1000,
        totalCents: 1000,
      }), 0),
      entity: 'order',
    };
    expect(await sendResult(scoped, device, orderAttempt))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:quoteDiscount118:estado' });
    expect(await serverRecord('order', orderId)).toBeNull();
    expect(await readStored('quote', proposal)).toEqual(storedPending);
    expect(await env.DB.prepare('SELECT revision, fields FROM records WHERE entity = ? AND id = ?')
      .bind(QUOTE_DISCOUNT_ENTITY118, proposal).first()).toEqual(storedSidecar);

    // Corregir base/margen con el mismo monto/motivo vuelve a precio positivo en el mismo write atómico.
    const fixedPair = makePair(proposal, { kind: 'fixed', source: 'discount', cents: 100, reason: 'Promoción' });
    const fixedDraft = mustFields(fixedPair, fixedPair.scope, header);
    const fixedEntry = v2Entry(fixedPair, 'a', 1200, 'Promoción', { kind: 'manual', cents: 1300 });
    const fixedSidecar = discountCompanionFields(proposal, fixedPair, device.uid, at, [fixedEntry]);
    const fixed = await sendResult(scoped, device, opWithCompanion(device, proposal, 'update', fixedDraft, 1, {
      kind: 'update', baseRevision: 1, fields: fixedSidecar,
    }));
    expect(fixed).toMatchObject({ status: 'applied', record: { entity: 'quote', id: proposal, revision: 2 } });
    expect((await readStored('quote', proposal)).fields.finalPriceCents).toBe(100);
    expect(fixed?.related?.find((record) => record.entity === QUOTE_DISCOUNT_ENTITY118)).toMatchObject({ revision: 2 });

    // Quitar restaura la base manual (precio positivo) y limpia entries en el mismo lote.
    const clearedPair = makePair(proposal, { kind: 'fixed', source: 'typed', cents: 1300 });
    const clearedDraft = mustFields(clearedPair, clearedPair.scope, header);
    const clearedSidecar = discountCompanionFields(proposal, clearedPair, device.uid, at, []);
    expect(await sendResult(scoped, device, opWithCompanion(device, proposal, 'update', clearedDraft, 2, {
      kind: 'update', baseRevision: 2, fields: clearedSidecar,
    }))).toMatchObject({ status: 'applied', record: { entity: 'quote', id: proposal, revision: 3 } });
    expect((await readStored('quote', proposal)).fields.finalPriceCents).toBe(1300);

    // Rechazos R1: pendiente sin lateral, metadata incoherente (no review), final cero y update pendiente sin compañero.
    const orphanProposal = crypto.randomUUID();
    const orphanPair = makePair(orphanProposal, { kind: 'fixed', source: 'typed', cents: 1000 });
    const orphanDraft = mustPendingFields(orphanPair, orphanPair.scope, header);
    expect(await sendResult(scoped, device, operation(device, orphanProposal, 'create', orphanDraft, 0)))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:quoteDiscount118:estado' });

    const badProposal = crypto.randomUUID();
    const badPair = makePair(badProposal, { kind: 'fixed', source: 'typed', cents: 1000 });
    const badDraft = mustPendingFields(badPair, badPair.scope, header);
    const badEntry = v2Entry(badPair, 'a', 900, '', { kind: 'manual', cents: 1000 });
    const badSidecar = discountCompanionFields(badProposal, badPair, device.uid, at, [badEntry]);
    expect(await sendResult(scoped, device, opWithCompanion(device, badProposal, 'create', badDraft, 0, {
      kind: 'create', baseRevision: 0, fields: badSidecar,
    }))).toMatchObject({ status: 'invalid', reason: 'bad_fields:quoteDiscount118:datos' });
    expect(await serverRecord('quote', badProposal)).toBeNull();
    expect(await serverRecord(QUOTE_DISCOUNT_ENTITY118, badProposal)).toBeNull();

    const zeroProposal = crypto.randomUUID();
    const zeroPair = makePair(zeroProposal, { kind: 'fixed', source: 'discount', cents: 900 });
    const zeroDraft = { ...mustFields(zeroPair, zeroPair.scope, header), finalPriceCents: 0 } as Fields;
    const zeroEntry = v2Entry(zeroPair, 'a', 100, '', { kind: 'manual', cents: 1000 });
    const zeroSidecar = discountCompanionFields(zeroProposal, zeroPair, device.uid, at, [zeroEntry]);
    expect(await sendResult(scoped, device, opWithCompanion(device, zeroProposal, 'create', zeroDraft, 0, {
      kind: 'create', baseRevision: 0, fields: zeroSidecar,
    }))).toMatchObject({ status: 'invalid' });
    expect(await serverRecord('quote', zeroProposal)).toBeNull();

    const pendingNoCompanion = crypto.randomUUID();
    const pendingNoPair = makePair(pendingNoCompanion, { kind: 'fixed', source: 'typed', cents: 1000 });
    const pendingNoFields = mustPendingFields(pendingNoPair, pendingNoPair.scope, header);
    expect(await sendResult(scoped, device, operation(device, pendingNoCompanion, 'create', pendingNoFields, 0)))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:quoteDiscount118:estado' });
  });
});
