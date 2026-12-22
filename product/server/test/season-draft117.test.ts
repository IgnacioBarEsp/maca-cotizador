import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { pairedFields117, readPaired117 } from '../../shared/src/domain/paired-quote117';
import type { Pair117, Part117 } from '../../shared/src/domain/quote-options117';
import type { Fields, Operation } from '../../shared/src/protocol/types';
import { PROTOCOL_VERSION } from '../../shared/src/protocol/types';
import { confirmFields117 } from '../../shared/src/domain/sent-fields117';
import type { Confirmation117 } from '../../shared/src/domain/confirmation117';
import { QueryBudget } from '../src/db-budget';
import { push } from '../src/sync';
import { deviceOf, newClient, serverRecord } from './helpers';

type Device = Parameters<typeof push>[1];
type Header = Parameters<typeof pairedFields117>[2];
type Scope = Parameters<typeof pairedFields117>[1];
type Origin = Parameters<typeof readPaired117>[1];
type Database = Parameters<typeof push>[0];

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

const makePair = (proposal: string, packagePriceCents = 200, seasonApplied = false, workshop = 'w'): Pair117 => {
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
          seasonApplied,
        },
      }],
    },
    intent: { kind: 'fixed', source: 'typed', cents: 900, reason: 'synthetic' },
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

const readStored = async (proposal: string) => {
  const record = await serverRecord('quote', proposal);
  if (record === null) throw new Error('expected stored quote');
  return { revision: record.revision, fields: fieldsOf(record.fields), raw: record.fields };
};

const initializeWorkshopMeta117 = async (id = 'w'): Promise<void> => {
  await env.DB.prepare(
    "INSERT OR REPLACE INTO meta (key, value) VALUES ('workshop_id', ?)",
  ).bind(id).run();
};

function flippedFields(pair: Pair117, scope: Scope, device: Device, at: string, on = true): Fields {
  return mustFields(pair, scope, makeHeader(device.uid, at, on));
}

describe('season flip on paired quote drafts (Web opt-in contract)', () => {
  it('applies draft paired -> draft paired flag flip and keeps atomic revision/conflict/duplicate semantics', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const b = await newClient();
    const device = deviceOf(a);
    const other = deviceOf(b);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const proposal = crypto.randomUUID();
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at, false);
    const pair = makePair(proposal, 200, false);
    const initial = mustFields(pair, pair.scope, header);
    expect(await send(scoped, device, operation(device, proposal, 'create', initial, 0))).toBe('applied');

    const seasonal = makePair(proposal, 300, true);
    const flipped = flippedFields(seasonal, seasonal.scope, device, at, true);
    const op = operation(device, proposal, 'update', flipped, 1);
    const applied = await push(scoped, device, [op], new QueryBudget());
    expect(applied.results[0]?.status).toBe('applied');
    const stored = await readStored(proposal);
    expect(stored.revision).toBe(2);
    expect(stored.fields.useSeasonPrices).toBe(true);
    expect(readPaired117(stored.fields, origin(proposal))).toEqual(seasonal);

    // Idempotent replay of the same applied op.
    expect(await send(scoped, device, op)).toBe('duplicate');

    // Stale revision from another phone remains a conflict and writes nothing.
    const stalePair = makePair(proposal, 400, false);
    const staleFlipped = flippedFields(stalePair, stalePair.scope, device, at, false);
    const staleOp = operation(other, proposal, 'update', staleFlipped, 1);
    const stale = await push(scoped, other, [staleOp], new QueryBudget());
    expect(stale.results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    const after = await readStored(proposal);
    expect(after.revision).toBe(2);
    expect(after.fields).toEqual(stored.fields);
  });

  it('allows a stored recovered draft with discard117:null to flip season; still refuses active discard markers', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const enabled = { ...scoped, QUOTE_DRAFT_DISCARD117_ENABLED: 'true' };
    const proposal = crypto.randomUUID();
    const at = new Date().toISOString();
    const pair = makePair(proposal);
    const initial = mustFields(pair, pair.scope, makeHeader(device.uid, at, false));
    expect(await send(scoped, device, operation(device, proposal, 'create', initial, 0))).toBe('applied');

    // Legacy recovered row: discard117 exists as JSON null (readPaired117 normalizes it).
    const raw = await readStored(proposal);
    const legacy = { ...fieldsOf(raw.raw), discard117: null };
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'quote' AND id = ?")
      .bind(JSON.stringify(legacy), proposal).run();
    const flipped = flippedFields(makePair(proposal, 300, true), pair.scope, device, at, true);
    expect(await send(scoped, device, operation(device, proposal, 'update', flipped, 1))).toBe('applied');
    const stored = await readStored(proposal);
    expect(stored.revision).toBe(2);
    expect(stored.fields.useSeasonPrices).toBe(true);
    expect(stored.fields.discard117).toBeNull();
    expect(readPaired117(stored.fields, origin(proposal))).toEqual(makePair(proposal, 300, true));

    // A marked (active discard) draft cannot flip season.
    const markedProposal = crypto.randomUUID();
    const markedPair = makePair(markedProposal);
    expect(await send(scoped, device, operation(device, markedProposal, 'create', mustFields(markedPair, markedPair.scope, makeHeader(device.uid, at)), 0))).toBe('applied');
    const marker = JSON.stringify({ version: 1, discardId: 'd-1', discardedAt: at });
    const discardOp = operation(device, markedProposal, 'update', { discard117: marker }, 1);
    const discardResult = await push(enabled, device, [{ ...discardOp, discardId: 'd-1' }], new QueryBudget());
    expect(discardResult.results[0]).toMatchObject({ status: 'applied' });
    const markedBefore = await readStored(markedProposal);
    const markedFlip = { ...flippedFields(makePair(markedProposal, 300, true), markedPair.scope, device, at, true), discard117: marker };
    expect(await send(scoped, device, operation(device, markedProposal, 'update', markedFlip, 2))).toBe('invalid');
    expect(await readStored(markedProposal)).toEqual(markedBefore);

    // A mixed op that tries to restore discard and flip season in one write is rejected.
    const restoreAndFlip = { ...flippedFields(makePair(markedProposal, 300, true), markedPair.scope, device, at, true), discard117: null };
    expect(await send(enabled, device, { ...operation(device, markedProposal, 'update', restoreAndFlip, 2), discardId: 'd-1' })).toBe('invalid');
    expect(await readStored(markedProposal)).toEqual(markedBefore);
  });

  it('rejects season flip on sent versions, linked orders, entry/owner tamper, malformed flag and non-paired edits', async () => {
    await initializeWorkshopMeta117();
    const a = await newClient();
    const b = await newClient();
    const device = deviceOf(a);
    const scoped = { ...env, isolatedWorkshop: { id: 'w' } };
    const at = new Date().toISOString();
    const header = makeHeader(device.uid, at, false);

    // Sent version: flipping in the same op as sending is rejected, and a sent quote stays frozen.
    const sentProposal = crypto.randomUUID();
    const sentPair = makePair(sentProposal);
    const sentDraft = pairedFields117(sentPair, sentPair.scope, makeHeader(device.uid, at), {
      job: 'Synthetic', channel: 'WhatsApp', names: [],
    })!;
    expect(await send(scoped, device, operation(device, sentProposal, 'create', sentDraft, 0))).toBe('applied');
    const now = Date.now();
    const confirmation: Confirmation117 = {
      version: 'v1', percent: 50, terms: 'Synthetic', how: 'En el mensaje', folio: null,
      options: [{ option: 'a', size: '', source: 'none', key: null }],
    };
    const sentAt = new Date(now).toISOString();
    const validUntil = new Date(now + 3 * 86_400_000).toISOString().slice(0, 10);
    const flippedDraft = { ...sentDraft, useSeasonPrices: true };
    const sentWithFlip = confirmFields117(flippedDraft, origin(sentProposal), confirmation, sentAt, validUntil);
    if (!sentWithFlip) throw new Error('expected sent fields with flipped header');
    const sendFlip = await sendResult(scoped, device, operation(device, sentProposal, 'update', sentWithFlip, 1));
    expect(sendFlip).toMatchObject({ status: 'invalid', reason: 'bad_fields:draft117:datos' });
    expect(await readStored(sentProposal)).toMatchObject({ revision: 1, fields: sentDraft });

    const sent = confirmFields117(sentDraft, origin(sentProposal), confirmation, sentAt, validUntil)!;
    expect(await send(scoped, device, operation(device, sentProposal, 'update', sent, 1))).toBe('applied');
    const sentStored = await readStored(sentProposal);
    const sentFlipped = { ...sent, useSeasonPrices: true };
    expect(await send(scoped, device, operation(device, sentProposal, 'update', sentFlipped, 2))).toBe('invalid');
    expect(await readStored(sentProposal)).toEqual(sentStored);

    // Draft linked to an order cannot flip season.
    const linkedProposal = crypto.randomUUID();
    const linkedPair = makePair(linkedProposal);
    const linkedDraft = mustFields(linkedPair, linkedPair.scope, header);
    expect(await send(scoped, device, operation(device, linkedProposal, 'create', linkedDraft, 0))).toBe('applied');
    await env.DB.prepare('INSERT INTO order_quote (quote_id, order_id) VALUES (?, ?)').bind(linkedProposal, crypto.randomUUID()).run();
    const linkedFlip = flippedFields(makePair(linkedProposal, 300, true), linkedPair.scope, device, at, true);
    expect(await send(scoped, device, operation(device, linkedProposal, 'update', linkedFlip, 1))).toBe('invalid');
    expect(await readStored(linkedProposal)).toMatchObject({ revision: 1, fields: linkedDraft });

    // Entry / author / createdAt tamper, malformed flag, missing header and non-paired draft remain rejected.
    const tamperProposal = crypto.randomUUID();
    const tamperPair = makePair(tamperProposal);
    const tamperDraft = mustFields(tamperPair, tamperPair.scope, header);
    expect(await send(scoped, device, operation(device, tamperProposal, 'create', tamperDraft, 0))).toBe('applied');
    const flip = flippedFields(makePair(tamperProposal, 300, true), tamperPair.scope, device, at, true);
    expect(await send(scoped, device, operation(device, tamperProposal, 'update', { ...flip, entry: 'cero' }, 1))).toBe('invalid');
    expect(await send(scoped, device, operation(device, tamperProposal, 'update', { ...flip, createdBy: b.link.uid }, 1))).toBe('invalid');
    expect(await send(scoped, device, operation(device, tamperProposal, 'update', { ...flip, createdAt: new Date(now + 60_000).toISOString() }, 1))).toBe('invalid');
    expect(await send(scoped, device, operation(device, tamperProposal, 'update', { ...flip, useSeasonPrices: 'true' as unknown as boolean }, 1))).toBe('invalid');
    expect(await send(scoped, device, operation(device, tamperProposal, 'update', { ...flippedFields(tamperPair, tamperPair.scope, device, at, false) }, 1))).toBe('applied');
    const tamperStored = await readStored(tamperProposal);
    expect(tamperStored.fields.useSeasonPrices).toBe(false);

    // Another workshop cannot touch this quote record.
    const otherScope = { ...env, isolatedWorkshop: { id: 'x' } };
    const otherPair = makePair(tamperProposal, 300, true, 'x');
    const otherFlip = mustFields(otherPair, otherPair.scope, header);
    expect(await send(otherScope, device, operation(device, tamperProposal, 'update', otherFlip, 2))).toBe('invalid');
    expect(await readStored(tamperProposal)).toEqual(tamperStored);

    // Another role keeps its existing boundaries: without «pedidos»/«catálogo» it cannot touch orders/settings.
    const c = await newClient();
    await env.DB.prepare("UPDATE accounts SET status = 'activa', role = 'colaboradora', permissions = '[]' WHERE uid = ?")
      .bind(c.link.uid).run();
    const collaborator = { ...deviceOf(c), role: 'colaboradora' as const, permissions: [] as [] };
    const forbiddenOrder = { ...operation(collaborator, crypto.randomUUID(), 'update', { note: 'x' }, 1), entity: 'order' as const };
    const forbiddenSetting = { ...operation(collaborator, 'global', 'update', { quoteValidDays: 3 }, 1), entity: 'setting' as const };
    expect(await sendResult(scoped, collaborator, forbiddenOrder)).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
    expect(await sendResult(scoped, collaborator, forbiddenSetting)).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
  });
});
